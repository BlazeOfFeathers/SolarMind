"""PriceEngine: booking the running month provisionally and the previous month finally."""

from __future__ import annotations

from datetime import datetime, timedelta

import pytest
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.solarmind.history import HistoryData
from custom_components.solarmind.prices import PriceEngine
from custom_components.solarmind.tariff import QUARTER_S, PriceNow, month_days

SETTINGS = {"price_mode": "spot", "spot_period": "month", "spot_source": "nordpool", "spot_import_factor": 1.0,
            "spot_vat_pct": 0, "spot_import_fixed": 0.1, "spot_export_factor": 1.0, "spot_export_adder": 0.0,
            "spot_export_weighting": "flat"}


def _fill(engine: PriceEngine, mk: str, value: float, share: float = 1.0) -> None:
    tz = dt_util.get_default_time_zone()
    y, m = (int(p) for p in mk.split("-"))
    start = datetime(y, m, 1, tzinfo=tz).timestamp()
    n = int(month_days(mk) * 96 * share)
    for i in range(n):
        engine.spot[int(start + i * QUARTER_S)] = value


def _history() -> HistoryData:
    tz = dt_util.get_default_time_zone()
    h = HistoryData()
    for d in (datetime(2026, 11, 5, 20, tzinfo=tz), datetime(2026, 12, 5, 20, tzinfo=tz)):
        for i in range(60):
            h.record(d + timedelta(minutes=i), 60, 0, 1000, {}, price=PriceNow(0.30, 0.05))
    return h


async def test_previous_month_final_and_running_month_provisional(hass: HomeAssistant) -> None:
    engine = PriceEngine(hass)
    _fill(engine, "2026-11", 0.20)
    _fill(engine, "2026-12", 0.30, share=0.4)
    h = _history()
    local = datetime(2026, 12, 12, 12, tzinfo=dt_util.get_default_time_zone())
    engine.book_months(SETTINGS, local, h)
    assert engine.months["2026-11"]["final"] is True
    assert engine.months["2026-12"]["final"] is False
    nov = h.days["2026-11-05"]["money"]
    assert nov["final"] and nov["import_eur"] == pytest.approx(1.0 * 0.30, abs=1e-3)  # 0.20 + 0.10
    dec = h.days["2026-12-05"]["money"]
    assert not dec["final"] and dec["import_eur"] == pytest.approx(1.0 * 0.40, abs=1e-3)
    assert engine.current(SETTINGS, local).source == "spot_month"


async def test_incomplete_month_waits_while_prices_can_still_be_fetched(hass: HomeAssistant) -> None:
    engine = PriceEngine(hass)
    _fill(engine, "2026-11", 0.20, share=0.5)
    h = _history()
    local = datetime(2026, 12, 12, 12, tzinfo=dt_util.get_default_time_zone())
    engine.book_months(SETTINGS, local, h)
    assert not engine.months.get("2026-11", {}).get("final")
    # A price sensor cannot give old days: a few days into the month the month is closed with what there is.
    engine.book_months({**SETTINGS, "spot_source": "entity"}, local, h)
    assert engine.months["2026-11"]["final"] is True
