"""Numbers per load: the charging current of a car in mode On."""

from __future__ import annotations

from typing import Any

from homeassistant.components.number import NumberEntity, NumberMode
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import UnitOfElectricCurrent
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN, LOAD_EV
from .control.allocator import ev_on_current
from .entity import SolarMindLoadEntity


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    coordinator = hass.data[DOMAIN][entry.entry_id]
    async_add_entities(EvOnCurrentNumber(coordinator, load) for load in coordinator.store.loads if load["type"] == LOAD_EV)


class EvOnCurrentNumber(SolarMindLoadEntity, NumberEntity):
    """Charging current when the car is in mode On (the maximum until you choose one)."""

    _attr_icon = "mdi:current-ac"
    _attr_mode = NumberMode.SLIDER
    _attr_native_step = 1
    _attr_native_unit_of_measurement = UnitOfElectricCurrent.AMPERE

    def __init__(self, coordinator, load: dict[str, Any]) -> None:
        super().__init__(coordinator, load, "on_current")

    @property
    def native_min_value(self) -> float:
        return float((self.cfg or {}).get("ev_min_current", 6))

    @property
    def native_max_value(self) -> float:
        return float((self.cfg or {}).get("ev_max_current", 16))

    @property
    def native_value(self) -> float | None:
        cfg = self.cfg
        return float(ev_on_current(cfg)) if cfg else None

    async def async_set_native_value(self, value: float) -> None:
        cfg = self.cfg or {}
        # The maximum is the default: store "nothing chosen" so a higher maximum later applies too.
        current = None if round(value) >= int(cfg.get("ev_max_current", 16)) else round(value)
        await self.coordinator.store.async_set_ev_on_current(self.load_id, current)
        await self.coordinator.async_request_refresh()
