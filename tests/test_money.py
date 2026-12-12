"""Tests for booking money in the history: prices, monthly repricing, savings and payback."""

from datetime import datetime, timedelta, timezone

import pytest

from custom_components.solarmind.history import (
    HistoryData,
    LoadSample,
    capacity_cost,
    days_csv,
    learned_forecast_factor,
    periods,
    savings_overview,
    summarize,
)
from custom_components.solarmind.tariff import PriceNow

TZ = timezone(timedelta(hours=1))


def _hour(h: HistoryData, start: datetime, pv: float, grid: float, price: PriceNow, loads=None) -> None:
    """One hour in 60 s cycles."""
    for i in range(60):
        h.record(start + timedelta(minutes=i), 60, pv, grid, loads or {}, price=price)


def test_money_booked_at_the_price_of_the_moment():
    h = HistoryData()
    t = datetime(2026, 6, 1, 12, 0, tzinfo=TZ)
    # 1 h: 3 kW sun, exporting 1 kW -> 2 kWh self-consumed, 1 kWh exported
    _hour(h, t, 3000, -1000, PriceNow(0.30, 0.05))
    # 1 h later at another price: importing 1 kW at night
    _hour(h, t + timedelta(hours=10), 0, 1000, PriceNow(0.20, 0.05))
    m = h.days["2026-06-01"]["money"]
    assert m["import_eur"] == pytest.approx(0.20, abs=1e-3)
    assert m["export_eur"] == pytest.approx(0.05, abs=1e-3)
    assert m["solar_eur"] == pytest.approx(2 * 0.30 + 0.05, abs=1e-3)
    s = summarize(h.days, 9, 9)  # booked money wins over the fallback prices
    assert s["house"]["solar_eur"] == pytest.approx(0.65, abs=1e-3)
    assert s["house"]["net_cost_eur"] == pytest.approx(0.15, abs=1e-3)


def test_load_money_and_battery():
    h = HistoryData()
    t = datetime(2026, 6, 1, 12, 0, tzinfo=TZ)
    loads = {"b": LoadSample(power_w=2000, solar_w=1500, on=True, reason="solar")}
    _hour(h, t, 3000, 500, PriceNow(0.30, 0.05), loads)
    d = h.days["2026-06-01"]["loads"]["b"]
    assert d["saving_eur"] == pytest.approx(1.5 * 0.25, abs=1e-3)
    assert d["cost_eur"] == pytest.approx(0.5 * 0.30 + 1.5 * 0.05, abs=1e-3)
    bat = {"bat": LoadSample(power_w=0, solar_w=0, on=True, reason="self_consumption", discharge_w=1000)}
    _hour(h, t + timedelta(hours=8), 0, 0, PriceNow(0.30, 0.05), bat)
    assert h.days["2026-06-01"]["loads"]["bat"]["saving_eur"] == pytest.approx(0.30, abs=1e-3)


def test_reprice_month_and_months():
    h = HistoryData()
    for d in (1, 2):
        _hour(h, datetime(2026, 11, d, 12, tzinfo=TZ), 2000, -1000, PriceNow(0.30, 0.05, spot=0.1, final=False, source="spot_month"))
        _hour(h, datetime(2026, 11, d, 20, tzinfo=TZ), 0, 1000, PriceNow(0.30, 0.05, spot=0.2, final=False, source="spot_month"))
    w = h.month_weights("2026-11")
    assert w["pv_spot"] / w["pv_kwh"] == pytest.approx(0.1)
    assert w["imp_spot"] / w["imp_kwh"] == pytest.approx(0.2)
    n = h.reprice_month("2026-11", 0.40, 0.08, final=True)
    assert n == 2
    m = h.days["2026-11-01"]["money"]
    assert m["final"] and m["import_eur"] == pytest.approx(0.40, abs=1e-3)
    assert m["solar_eur"] == pytest.approx(1 * 0.40 + 1 * 0.08, abs=1e-3)
    assert m["pv_spot"] == pytest.approx(0.2, abs=1e-3)  # weights survive repricing
    month = h.months["2026-11"]
    assert month["days"] == 2 and month["final"]
    assert month["solar_eur"] == pytest.approx(2 * 0.48, abs=1e-3)


def test_months_survive_pruning():
    h = HistoryData()
    _hour(h, datetime(2024, 1, 5, 12, tzinfo=TZ), 2000, -1000, PriceNow(0.30, 0.05))
    h.refresh_months(None)
    before = h.months["2024-01"]["solar_eur"]
    h.prune(datetime(2026, 12, 1, tzinfo=TZ))
    assert "2024-01-05" not in h.days
    h.refresh_months(None)
    assert h.months["2024-01"]["solar_eur"] == before


def test_seal_legacy_days():
    h = HistoryData({"days": {"2026-01-01": {"house": {"pv_kwh": 10, "import_kwh": 5, "export_kwh": 4, "peak_w": 0}, "loads": {}}}})
    assert h.seal_legacy_days(0.3, 0.05) == 1
    m = h.days["2026-01-01"]["money"]
    assert m["estimated"] and m["solar_eur"] == pytest.approx(6 * 0.3 + 4 * 0.05)
    assert h.months["2026-01"]["estimated"]


def test_savings_payback_and_capacity():
    months = {
        "2026-01": {"days": 31, "solar_eur": 31.0, "peak_w": 3000, "peak_unguarded_w": 4000, "loads": {"b": {"kwh": 10, "solar_kwh": 5, "saving_eur": 2}}},
        "2026-02": {"days": 28, "solar_eur": 28.0, "peak_w": 2000, "peak_unguarded_w": 2000, "loads": {}},
    }
    settings = {"saving_offset": 100, "install_cost": 1000, "capacity_price_kw_year": 60, "capacity_min_kw": 2.5}
    sv = savings_overview(months, settings, datetime(2026, 2, 15, tzinfo=TZ))
    assert sv["month_eur"] == 28 and sv["year_eur"] == 59 and sv["total_eur"] == 159
    assert sv["loads_year"]["b"]["solar_share"] == 0.5
    pb = sv["payback"]
    assert pb["progress"] == pytest.approx(0.159)
    assert pb["per_year_eur"] == pytest.approx(365.0)
    assert pb["eta_days"] == round(841 / 1.0)
    assert capacity_cost(2000, settings) == pytest.approx(2.5 * 60 / 12)  # minimum 2.5 kW
    rows = periods(months, settings)
    assert rows["months"][0]["peak_saving_eur"] == pytest.approx(5.0)  # (4 - 3) kW x 60 / 12
    assert rows["years"][0]["solar_eur"] == 59


def test_learned_forecast_factor():
    days = {f"2026-06-{d:02d}": {"house": {"pv_kwh": 8.0, "forecast_kwh": 10.0}, "loads": {}} for d in range(1, 8)}
    days["2026-06-08"] = {"house": {"pv_kwh": 1.0, "forecast_kwh": 0.5}, "loads": {}}  # tiny forecast: ignored
    assert learned_forecast_factor(days, "2026-06-09") == {"factor": 0.8, "days": 7}
    assert learned_forecast_factor(days, "2026-06-03")["factor"] is None  # only 2 days before


def test_csv_and_clear_day():
    h = HistoryData()
    _hour(h, datetime(2026, 6, 1, 12, tzinfo=TZ), 2000, -1000, PriceNow(0.30, 0.05),
          {"b": LoadSample(power_w=1000, solar_w=1000, on=True, reason="solar")})
    csv = days_csv(h.days, [{"id": "b", "name": "Boiler, upstairs"}], 0.3, 0.05)
    lines = csv.strip().split("\n")
    assert lines[0].startswith("date,pv_kwh") and "Boiler  upstairs kWh" in lines[0]
    assert lines[1].startswith("2026-06-01,2,")
    assert "2026-06-01" in h.sample_dirty
    assert h.clear_day("2026-06-01")
    assert "2026-06-01" not in h.days and "2026-06-01" in h.removed_sample_days
    assert "2026-06" not in h.months


def test_backfilled_energy_is_booked():
    h = HistoryData()
    h.add_house_energy(datetime(2026, 6, 1, 3, tzinfo=TZ), 0.0, 2.0, 0.0, PriceNow(0.25, 0.05))
    day = h.days["2026-06-01"]
    assert day["house"]["import_kwh"] == 2.0 and day["house"]["backfilled_kwh"] == 2.0
    assert day["money"]["import_eur"] == pytest.approx(0.5)
