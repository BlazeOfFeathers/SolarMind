"""Master switch and per-load enable switch."""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN
from .entity import SolarMindEntity, SolarMindLoadEntity


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    coordinator = hass.data[DOMAIN][entry.entry_id]
    entities: list[SwitchEntity] = [MasterSwitch(coordinator), SettingSwitch(coordinator, "vacation", "vacation_enabled", "mdi:palm-tree"),
                                    SettingSwitch(coordinator, "cheap_price_control", "negative_price_on", "mdi:cash-minus")]
    entities += [LoadEnabledSwitch(coordinator, load) for load in coordinator.store.loads]
    async_add_entities(entities)


class MasterSwitch(SolarMindEntity, SwitchEntity):
    _attr_icon = "mdi:solar-power-variant"

    def __init__(self, coordinator) -> None:
        super().__init__(coordinator, "control_enabled")

    @property
    def is_on(self) -> bool:
        return bool(self.coordinator.store.settings.get("enabled", True))

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.store.async_update_settings({"enabled": True})
        await self.coordinator.async_request_refresh()

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.store.async_update_settings({"enabled": False})
        await self.coordinator.async_request_refresh()


class SettingSwitch(SolarMindEntity, SwitchEntity):
    """A switch for one boolean setting (vacation mode, cheap price control)."""

    def __init__(self, coordinator, key: str, setting: str, icon: str) -> None:
        super().__init__(coordinator, key)
        self._setting = setting
        self._attr_icon = icon

    @property
    def is_on(self) -> bool:
        return bool(self.coordinator.store.settings.get(self._setting))

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        if self._setting == "vacation_enabled":
            return {"until": self.coordinator.store.settings.get("vacation_until"), "active": self.site.get("vacation")}
        return None

    async def _set(self, value: bool) -> None:
        await self.coordinator.store.async_update_settings({self._setting: value})
        await self.coordinator.async_request_refresh()

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self._set(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self._set(False)


class LoadEnabledSwitch(SolarMindLoadEntity, SwitchEntity):
    def __init__(self, coordinator, load: dict[str, Any]) -> None:
        super().__init__(coordinator, load, "load_enabled")

    @property
    def is_on(self) -> bool | None:
        cfg = self.cfg
        return bool(cfg.get("enabled", True)) if cfg else None

    async def _set(self, value: bool) -> None:
        cfg = self.cfg
        if cfg is None:
            return
        await self.coordinator.store.async_save_load({**cfg, "enabled": value})
        self.coordinator.rebuild_drivers()
        await self.coordinator.async_request_refresh()

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self._set(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self._set(False)
