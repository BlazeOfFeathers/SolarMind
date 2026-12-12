"""Energy SolarMind did not see itself: restart gaps and recomputed days.

* **Restart gaps.** With energy counters configured (kWh sensors of the grid meter
  and the inverter) SolarMind keeps their readings next to its history. After a
  restart the difference with the readings now is exactly what happened while it
  was not running. It is spread over the gap in the shape the recorder's 5-minute
  statistics of the power sensors show (or evenly when there are none) and booked
  at the price of each moment.
* **Recomputing a day.** The recorder's hourly statistics replace the house totals
  of a day (energy counters when set, else the mean of the power sensors).

All recorder access is optional: without the recorder these functions return None.
"""

from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from .const import GRID_SIGN_EXPORT_POSITIVE

_LOGGER = logging.getLogger(__name__)

SHORT_TERM_DAYS = 9  # the recorder keeps 5-minute statistics ~10 days
MIN_GAP_S = 120

COUNTER_KEYS = {"pv": "pv_energy_entity", "imp": "grid_import_energy_entity", "exp": "grid_export_energy_entity"}


def read_counters(hass: HomeAssistant, settings: dict[str, Any]) -> dict[str, float] | None:
    """Current kWh readings of the configured energy counters (None when one is missing)."""
    out: dict[str, float] = {}
    for key, setting in COUNTER_KEYS.items():
        ent = settings.get(setting)
        if not ent:
            continue
        st = hass.states.get(ent)
        try:
            value = float(st.state) if st is not None else None
        except (TypeError, ValueError):
            value = None
        if value is None:
            return None
        unit = (st.attributes.get("unit_of_measurement") or "kWh").lower()
        out[key] = value * (1000.0 if unit == "mwh" else 0.001 if unit == "wh" else 1.0)
    return out


def counter_delta(saved: dict[str, float], now: dict[str, float], seen: dict[str, float]) -> dict[str, float]:
    """Energy per counter between the saved and the present reading, minus what was recorded since.

    A counter that went down was reset or replaced: it gives nothing.
    """
    out: dict[str, float] = {}
    for key, value in now.items():
        if key not in saved:
            continue
        d = value - float(saved[key]) - seen.get(key, 0.0)
        out[key] = d if 0.0 < d < 1000.0 else 0.0
    return out


def spread(total: float, start: float, end: float, profile: dict[float, float] | None, step: float = 300.0) -> list[tuple[float, float]]:
    """Spread ``total`` kWh over [start, end) in steps, shaped by ``profile`` (ts -> weight) if any."""
    if total <= 0 or end <= start:
        return []
    slots = []
    t = start
    while t < end:
        slots.append((t, min(end, t + step)))
        t += step
    if profile:
        keys = [s - (s % step) for s, _ in slots]
        covered = sum(1 for k in keys if k in profile)
        w = [max(0.0, profile.get(k, 0.0)) * (e - s) for k, (s, e) in zip(keys, slots, strict=True)]
        # Only when the recorder saw most of the gap (HA kept running): else spread evenly.
        if covered >= 0.5 * len(slots) and sum(w) > 0:
            tot = sum(w)
            return [(s, total * wi / tot) for (s, _), wi in zip(slots, w, strict=True) if wi > 0]
    span = end - start
    return [(s, total * (e - s) / span) for s, e in slots]


async def _stats(hass: HomeAssistant, ids: set[str], start: datetime, end: datetime, period: str, types: set[str]) -> dict[str, list[Any]]:
    if not ids or "recorder" not in hass.config.components:
        return {}
    try:
        from homeassistant.components.recorder import get_instance
        from homeassistant.components.recorder.statistics import statistics_during_period
    except ImportError:
        return {}
    try:
        return await get_instance(hass).async_add_executor_job(
            statistics_during_period, hass, start, end, ids, period, {"energy": "kWh", "power": "W"}, types
        )
    except Exception:
        _LOGGER.debug("SolarMind: reading statistics failed", exc_info=True)
        return {}


def _row_start(row: Any) -> float:
    s = row["start"]
    return s.timestamp() if isinstance(s, datetime) else float(s)


async def power_profile(hass: HomeAssistant, settings: dict[str, Any], start: float, end: float) -> dict[str, dict[float, float]]:
    """5-minute mean power (W) of PV, import and export between two timestamps (when recorded)."""
    if end - start < 300 or dt_util.utcnow().timestamp() - start > SHORT_TERM_DAYS * 86400:
        return {}
    ids = _power_ids(settings)
    rows = await _stats(hass, set(ids.values()) - {None}, dt_util.utc_from_timestamp(start - 300),
                        dt_util.utc_from_timestamp(end), "5minute", {"mean"})
    return _split_power(settings, ids, rows)


def _power_ids(settings: dict[str, Any]) -> dict[str, str | None]:
    if settings.get("grid_mode") == "split":
        return {"pv": settings.get("pv_power_entity"), "imp": settings.get("grid_import_entity"),
                "exp": settings.get("grid_export_entity")}
    return {"pv": settings.get("pv_power_entity"), "grid": settings.get("grid_power_entity")}


def _split_power(settings: dict[str, Any], ids: dict[str, str | None], rows: dict[str, list[Any]]) -> dict[str, dict[float, float]]:
    out: dict[str, dict[float, float]] = {"pv": {}, "imp": {}, "exp": {}}
    for key, ent in ids.items():
        for row in rows.get(ent or "", []):
            mean = row.get("mean")
            if mean is None:
                continue
            ts = _row_start(row)
            if key == "grid":
                if settings.get("grid_sign") == GRID_SIGN_EXPORT_POSITIVE:
                    mean = -mean
                out["imp"][ts] = max(0.0, mean)
                out["exp"][ts] = max(0.0, -mean)
            else:
                out[key][ts] = max(0.0, mean)
    return out


async def day_from_recorder(hass: HomeAssistant, settings: dict[str, Any], day: str) -> list[tuple[float, float, float, float]] | None:
    """Hourly (start_ts, pv kWh, import kWh, export kWh) of a local day from the recorder."""
    tz = dt_util.get_default_time_zone()
    d0 = datetime.strptime(day, "%Y-%m-%d").replace(tzinfo=tz)
    start, end = d0, d0 + timedelta(days=1)
    hours: dict[float, list[float]] = {}
    counters = {k: settings.get(v) for k, v in COUNTER_KEYS.items() if settings.get(v)}
    if counters:
        rows = await _stats(hass, set(counters.values()), start, end, "hour", {"change"})
        for key, ent in counters.items():
            for row in rows.get(ent, []):
                if row.get("change") is not None:
                    hours.setdefault(_row_start(row), [0.0, 0.0, 0.0])[("pv", "imp", "exp").index(key)] = max(0.0, row["change"])
    missing = [k for k in ("pv", "imp", "exp") if k not in counters]
    if missing:
        ids = _power_ids(settings)
        rows = await _stats(hass, set(ids.values()) - {None}, start, end, "hour", {"mean"})
        power = _split_power(settings, ids, rows)
        for key in missing:
            for ts, w in power[key].items():
                hours.setdefault(ts, [0.0, 0.0, 0.0])[("pv", "imp", "exp").index(key)] = w / 1000.0
    if not hours:
        return None
    return [(ts, v[0], v[1], v[2]) for ts, v in sorted(hours.items())]
