"""Tests for the tariff model and price parsing."""

from datetime import date, datetime, timedelta, timezone

import pytest

from custom_components.solarmind.tariff import (
    QUARTER_S,
    fixed_prices,
    month_days,
    month_price,
    nordpool_response,
    parse_price_attributes,
    previous_month,
    spot_export,
    spot_import,
    to_quarters,
    unit_scale,
)

TZ = timezone(timedelta(hours=1))

# A Belgian variable contract: monthly average x 1.085, 6 % VAT, grid fees and levies 0.1194 per kWh;
# injection at the solar weighted average x 0.96 - 0.01.
VARIABLE = {
    "price_mode": "spot", "spot_period": "month",
    "spot_import_factor": 1.085, "spot_import_adder": 0.0, "spot_vat_pct": 6, "spot_import_fixed": 0.1194,
    "spot_export_factor": 0.96, "spot_export_adder": 0.01, "spot_export_weighting": "solar",
}


def test_formulas_match_a_real_invoice():
    assert spot_import(0.23286, VARIABLE) == pytest.approx(0.38722, abs=1e-4)
    assert spot_export(0.2335, VARIABLE) == pytest.approx(0.21416, abs=1e-4)
    # never below zero (default), unless allowed
    assert spot_export(-0.05, VARIABLE) == 0.0
    assert spot_export(-0.05, {**VARIABLE, "spot_export_floor_zero": False}) == pytest.approx(-0.058)


def test_unit_scale():
    assert unit_scale("EUR/MWh") == 0.001
    assert unit_scale("€/kWh") == 1.0
    assert unit_scale("ct/kWh") == 0.01
    assert unit_scale("c/kWh") == 0.01
    assert unit_scale("öre/kWh") == 0.01
    assert unit_scale("EUR/kWh", "mwh") == 0.001


def test_fixed_dual_tariff():
    s = {"price_import": 0.35, "price_export": 0.05, "price_dual": True, "price_import_low": 0.25,
         "price_export_low": 0.03, "price_low_start": "22:00", "price_low_end": "07:00", "price_low_weekend": True}
    assert fixed_prices(s, datetime(2026, 12, 9, 12, 0, tzinfo=TZ)) == (0.35, 0.05)  # Wednesday noon
    assert fixed_prices(s, datetime(2026, 12, 9, 23, 0, tzinfo=TZ)) == (0.25, 0.03)
    assert fixed_prices(s, datetime(2026, 12, 12, 12, 0, tzinfo=TZ)) == (0.25, 0.03)  # Saturday
    assert fixed_prices({**s, "price_dual": False}, datetime(2026, 12, 9, 23, 0, tzinfo=TZ)) == (0.35, 0.05)


def _month_spot(mk: str, value_of) -> dict[int, float]:
    y, m = (int(p) for p in mk.split("-"))
    start = datetime(y, m, 1, tzinfo=TZ).timestamp()
    return {int(start + i * QUARTER_S): value_of(i) for i in range(month_days(mk) * 96)}


def test_month_price_flat_and_weighted():
    spot = _month_spot("2026-11", lambda i: 0.2 if (i // 96) % 2 else 0.3)  # alternating days
    flat = month_price("2026-11", spot, VARIABLE, TZ)
    assert flat.complete
    assert flat.spot_avg == pytest.approx(0.25)
    # Production only on the cheap days: the solar weighted average is 0.2
    w = {"pv_spot": 100 * 0.2, "pv_kwh": 100, "imp_spot": 0.0, "imp_kwh": 0.0}
    mp = month_price("2026-11", spot, VARIABLE, TZ, w)
    assert mp.spot_export_avg == pytest.approx(0.2)
    assert mp.export_price == pytest.approx(0.2 * 0.96 - 0.01)
    assert mp.import_price == pytest.approx(0.25 * 1.085 * 1.06 + 0.1194)
    # consumption weighting for import
    mp2 = month_price("2026-11", spot, {**VARIABLE, "spot_import_weighting": "consumption"},
                      TZ, {"pv_spot": 0, "pv_kwh": 0, "imp_spot": 50 * 0.3, "imp_kwh": 50})
    assert mp2.spot_avg == pytest.approx(0.3)
    assert mp2.spot_export_avg == pytest.approx(0.25)  # no production known: flat


def test_month_price_incomplete():
    spot = {k: v for k, v in _month_spot("2026-12", lambda i: 0.1).items() if k < datetime(2026, 12, 13, tzinfo=TZ).timestamp()}
    mp = month_price("2026-12", spot, VARIABLE, TZ)
    assert not mp.complete and mp.quarters == 12 * 96
    assert month_price("2027-01", spot, VARIABLE, TZ).import_price is None


def test_months():
    assert previous_month("2026-01") == "2025-12"
    assert previous_month("2026-12") == "2026-11"
    assert month_days("2028-02") == 29


def test_parse_nordpool_hacs_raw():
    day = date(2026, 12, 12)
    attrs = {
        "unit_of_measurement": "EUR/kWh",
        "raw_today": [{"start": datetime(2026, 12, 12, h, tzinfo=TZ), "end": datetime(2026, 12, 12, h, tzinfo=TZ) + timedelta(hours=1),
                       "value": 0.1 + h / 100} for h in range(24)],
        "raw_tomorrow": [],
    }
    periods = parse_price_attributes(attrs, TZ, day)
    assert len(periods) == 24
    q = to_quarters(periods, unit_scale(attrs["unit_of_measurement"]))
    assert len(q) == 96
    assert q[int(datetime(2026, 12, 12, 5, 30, tzinfo=TZ).timestamp())] == pytest.approx(0.15)


def test_parse_entsoe_and_plain_lists():
    day = date(2026, 12, 12)
    attrs = {"prices_today": [{"time": (datetime(2026, 12, 12, 0, tzinfo=TZ) + timedelta(minutes=15 * i)).isoformat(),
                               "price": 0.05} for i in range(96)]}
    periods = parse_price_attributes(attrs, TZ, day)
    assert len(periods) == 96 and periods[0][1] - periods[0][0] == 900
    plain = parse_price_attributes({"today": [10.0] * 24, "tomorrow": [20.0] * 24}, TZ, day)
    assert len(plain) == 48
    assert plain[24][2] == 20.0
    assert plain[0][0] == datetime(2026, 12, 12, tzinfo=TZ).timestamp()


def test_nordpool_core_response():
    resp = {"BE": [{"start": "2026-12-11T23:00:00+00:00", "end": "2026-12-11T23:15:00+00:00", "price": 95.12},
                   {"start": "2026-12-11T23:15:00+00:00", "end": "2026-12-11T23:30:00+00:00", "price": 90.0}]}
    periods = nordpool_response(resp, "BE")
    q = to_quarters(periods, unit_scale(None, "mwh"))
    assert q[int(datetime(2026, 12, 12, 0, 0, tzinfo=TZ).timestamp())] == pytest.approx(0.09512)
    assert nordpool_response({}, "BE") == []
