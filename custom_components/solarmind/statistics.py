"""Long-term statistics of SolarMind's money: hourly cost, income and solar savings.

They appear in Home Assistant as external statistics (``solarmind:import_cost``,
``solarmind:export_income``, ``solarmind:solar_saving``), usable in a statistics
graph card and as cost / compensation statistics in the Energy dashboard.

Hours are pushed once they are over, with a running sum that continues after a
restart (read back from the recorder).
"""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

STATS = {
    "import_cost": "SolarMind import cost",
    "export_income": "SolarMind export income",
    "solar_saving": "SolarMind solar saving",
}


def statistic_id(key: str) -> str:
    return f"{DOMAIN}:{key}"


class StatsPusher:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.hour: float | None = None  # start of the hour being collected (epoch s)
        self.values: dict[str, float] = dict.fromkeys(STATS, 0.0)
        self.sums: dict[str, float] = {}
        self.last_start: dict[str, float] = {}
        self.ready = False
        self.enabled = True
        self._held: list[tuple[float, dict[str, float]]] | None = None

    def hold(self) -> None:
        """Buffer live money until older (backfilled) money was added first."""
        if self._held is None:
            self._held = []

    def release(self) -> None:
        held, self._held = self._held or [], None
        for ts, values in held:
            self.add(ts, values)

    def to_dict(self) -> dict[str, Any]:
        return {"hour": self.hour, "values": self.values}

    def load(self, data: dict[str, Any] | None) -> None:
        if data and data.get("hour"):
            self.hour = float(data["hour"])
            self.values = {k: float(data.get("values", {}).get(k, 0.0)) for k in STATS}

    async def async_prime(self) -> None:
        """Read the last sums back from the recorder."""
        if "recorder" not in self.hass.config.components:
            self.enabled = False
            return
        try:
            from homeassistant.components.recorder import get_instance
            from homeassistant.components.recorder.statistics import get_last_statistics
        except ImportError:
            self.enabled = False
            return
        for key in STATS:
            try:
                last = await get_instance(self.hass).async_add_executor_job(
                    get_last_statistics, self.hass, 1, statistic_id(key), False, {"sum"}
                )
            except Exception:
                _LOGGER.debug("SolarMind: reading last statistics failed", exc_info=True)
                last = {}
            rows = last.get(statistic_id(key)) or []
            if rows:
                start = rows[0]["start"]
                self.last_start[key] = start.timestamp() if hasattr(start, "timestamp") else float(start)
                self.sums[key] = float(rows[0].get("sum") or 0.0)
            else:
                self.sums[key] = 0.0
        self.ready = True

    def add(self, ts: float, values: dict[str, float], live: bool = True) -> None:
        """Book money at time ``ts``; closes the previous hour when a new one starts."""
        if live and self._held is not None:
            self._held.append((ts, values))
            return
        hour = ts - (ts % 3600)
        if self.hour is None:
            self.hour = hour
        if hour > self.hour:
            self._flush()
            self.hour = hour
        elif hour < self.hour:
            return  # older than what is being collected: already pushed
        for k, v in values.items():
            if k in self.values:
                self.values[k] += v

    def _flush(self) -> None:
        if self.hour is None:
            return
        values, self.values = self.values, dict.fromkeys(STATS, 0.0)
        if not (self.enabled and self.ready):
            return
        try:
            from homeassistant.components.recorder.models import StatisticData, StatisticMetaData
            from homeassistant.components.recorder.statistics import async_add_external_statistics
        except ImportError:
            self.enabled = False
            return
        mean_type: Any = None
        try:
            from homeassistant.components.recorder.models import StatisticMeanType

            mean_type = StatisticMeanType.NONE
        except ImportError:  # older Home Assistant
            mean_type = None
        currency = self.hass.config.currency
        start = dt_util.utc_from_timestamp(self.hour)
        for key, name in STATS.items():
            if self.last_start.get(key, -1) >= self.hour:
                continue  # already there (restart within the hour)
            self.sums[key] = self.sums.get(key, 0.0) + values.get(key, 0.0)
            meta: dict[str, Any] = {
                "has_sum": True,
                "name": name,
                "source": DOMAIN,
                "statistic_id": statistic_id(key),
                "unit_of_measurement": currency,
                "unit_class": None,
            }
            if mean_type is not None:
                meta["mean_type"] = mean_type
            else:
                meta["has_mean"] = False
            try:
                async_add_external_statistics(
                    self.hass, StatisticMetaData(**meta),
                    [StatisticData(start=start, state=round(values.get(key, 0.0), 5), sum=round(self.sums[key], 5))],
                )
                self.last_start[key] = self.hour
            except Exception:
                _LOGGER.debug("SolarMind: adding statistics failed", exc_info=True)
