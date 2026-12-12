"""Sensors for SolarMind."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorEntityDescription, SensorStateClass
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import PERCENTAGE, UnitOfEnergy, UnitOfPower, UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN, LOAD_EV, REASONS
from .entity import SolarMindEntity, SolarMindLoadEntity


@dataclass(frozen=True, kw_only=True)
class SMSensorDescription(SensorEntityDescription):
    value: Callable[[dict[str, Any]], Any]
    unit: str | None = None  # "currency" or "price": filled in from the Home Assistant currency
    attrs: Callable[[dict[str, Any]], dict[str, Any] | None] | None = None


def _sav(key: str) -> Callable[[dict[str, Any]], Any]:
    return lambda s: (s.get("savings") or {}).get(key)


def _money_today(key: str) -> Callable[[dict[str, Any]], Any]:
    return lambda s: round((s.get("money_today") or {}).get(key, 0.0), 2) if s.get("money_today") is not None else None


def _price(key: str) -> Callable[[dict[str, Any]], Any]:
    return lambda s: (s.get("price") or {}).get(key)


def _payback(s: dict[str, Any]) -> Any:
    pb = (s.get("savings") or {}).get("payback")
    return None if not pb else round(100 * pb["progress"], 1)


SITE_SENSORS = [
    SMSensorDescription(key="surplus", device_class=SensorDeviceClass.POWER, native_unit_of_measurement=UnitOfPower.WATT,
                        state_class=SensorStateClass.MEASUREMENT, value=lambda s: s.get("surplus_w")),
    SMSensorDescription(key="managed_power", device_class=SensorDeviceClass.POWER, native_unit_of_measurement=UnitOfPower.WATT,
                        state_class=SensorStateClass.MEASUREMENT, value=lambda s: s.get("managed_w")),
    SMSensorDescription(key="quarter_average", device_class=SensorDeviceClass.POWER, native_unit_of_measurement=UnitOfPower.WATT,
                        state_class=SensorStateClass.MEASUREMENT, value=lambda s: s.get("quarter_average_w")),
    SMSensorDescription(key="quarter_projected", device_class=SensorDeviceClass.POWER, native_unit_of_measurement=UnitOfPower.WATT,
                        state_class=SensorStateClass.MEASUREMENT, value=lambda s: s.get("quarter_projected_w")),
    SMSensorDescription(key="month_peak", device_class=SensorDeviceClass.POWER, native_unit_of_measurement=UnitOfPower.WATT,
                        value=lambda s: s.get("month_peak_w")),
    SMSensorDescription(key="peak_limit", device_class=SensorDeviceClass.POWER, native_unit_of_measurement=UnitOfPower.WATT,
                        value=lambda s: s.get("peak_limit_w")),
    SMSensorDescription(key="self_consumption_today", native_unit_of_measurement=PERCENTAGE, suggested_display_precision=0,
                        value=lambda s: _pct(s.get("today", {}), "self_consumption")),
    # Prices and money
    SMSensorDescription(key="price_import", unit="price", suggested_display_precision=4, state_class=SensorStateClass.MEASUREMENT,
                        value=_price("import"), attrs=lambda s: s.get("price")),
    SMSensorDescription(key="price_export", unit="price", suggested_display_precision=4, state_class=SensorStateClass.MEASUREMENT,
                        value=_price("export")),
    SMSensorDescription(key="import_cost_today", unit="currency", device_class=SensorDeviceClass.MONETARY,
                        suggested_display_precision=2, value=_money_today("import_eur")),
    SMSensorDescription(key="export_income_today", unit="currency", device_class=SensorDeviceClass.MONETARY,
                        suggested_display_precision=2, value=_money_today("export_eur")),
    SMSensorDescription(key="solar_saving_today", unit="currency", device_class=SensorDeviceClass.MONETARY,
                        suggested_display_precision=2, value=_money_today("solar_eur")),
    SMSensorDescription(key="solar_saving_month", unit="currency", device_class=SensorDeviceClass.MONETARY,
                        suggested_display_precision=2, value=_sav("month_eur")),
    SMSensorDescription(key="solar_saving_year", unit="currency", device_class=SensorDeviceClass.MONETARY,
                        suggested_display_precision=2, value=_sav("year_eur")),
    SMSensorDescription(key="solar_saving_total", unit="currency", device_class=SensorDeviceClass.MONETARY,
                        state_class=SensorStateClass.TOTAL, suggested_display_precision=2, value=_sav("total_eur"),
                        attrs=lambda s: {k: (s.get("savings") or {}).get(k) for k in ("recorded_eur", "offset_eur", "peak_saving_eur")}),
    SMSensorDescription(key="capacity_cost_month", unit="currency", device_class=SensorDeviceClass.MONETARY,
                        suggested_display_precision=2, value=lambda s: s.get("capacity_month_eur")),
    SMSensorDescription(key="payback", native_unit_of_measurement=PERCENTAGE, suggested_display_precision=1, value=_payback,
                        attrs=lambda s: (s.get("savings") or {}).get("payback")),
    SMSensorDescription(key="forecast_factor", native_unit_of_measurement=PERCENTAGE, suggested_display_precision=0,
                        value=lambda s: (s.get("forecast_factor") or {}).get("used_pct"),
                        attrs=lambda s: s.get("forecast_factor")),
]

LOAD_SENSORS = [
    SMSensorDescription(key="power", device_class=SensorDeviceClass.POWER, native_unit_of_measurement=UnitOfPower.WATT,
                        state_class=SensorStateClass.MEASUREMENT, value=lambda d: d.get("power_w")),
    SMSensorDescription(key="energy_today", device_class=SensorDeviceClass.ENERGY, native_unit_of_measurement=UnitOfEnergy.KILO_WATT_HOUR,
                        state_class=SensorStateClass.TOTAL_INCREASING, suggested_display_precision=2, value=lambda d: d.get("kwh_today")),
    SMSensorDescription(key="solar_energy_today", device_class=SensorDeviceClass.ENERGY, native_unit_of_measurement=UnitOfEnergy.KILO_WATT_HOUR,
                        state_class=SensorStateClass.TOTAL_INCREASING, suggested_display_precision=2, value=lambda d: d.get("solar_kwh_today")),
    SMSensorDescription(key="solar_share_today", native_unit_of_measurement=PERCENTAGE, suggested_display_precision=0,
                        value=lambda d: round(100 * d["solar_kwh_today"] / d["kwh_today"]) if d.get("kwh_today") else None),
    SMSensorDescription(key="status", device_class=SensorDeviceClass.ENUM, options=REASONS, value=lambda d: d.get("reason")),
    SMSensorDescription(key="saving_today", unit="currency", device_class=SensorDeviceClass.MONETARY, suggested_display_precision=2,
                        value=lambda d: d.get("saving_today")),
    SMSensorDescription(key="saving_year", unit="currency", device_class=SensorDeviceClass.MONETARY, suggested_display_precision=2,
                        value=lambda d: (d.get("year") or {}).get("saving_eur")),
    SMSensorDescription(key="solar_share_year", native_unit_of_measurement=PERCENTAGE, suggested_display_precision=0,
                        value=lambda d: None if (d.get("year") or {}).get("solar_share") is None else round(100 * d["year"]["solar_share"], 1)),
]

EV_SENSORS = [
    SMSensorDescription(key="time_to_full", device_class=SensorDeviceClass.DURATION, native_unit_of_measurement=UnitOfTime.MINUTES,
                        suggested_display_precision=0,
                        value=lambda d: None if d.get("eta_full_s") is None or d.get("eta_estimated") else round(d["eta_full_s"] / 60)),
    SMSensorDescription(key="time_to_limit", device_class=SensorDeviceClass.DURATION, native_unit_of_measurement=UnitOfTime.MINUTES,
                        suggested_display_precision=0,
                        value=lambda d: None if d.get("eta_limit_s") is None or d.get("eta_estimated") else round(d["eta_limit_s"] / 60)),
]


def _pct(house: dict[str, Any], key: str) -> float | None:
    pv = house.get("pv_kwh", 0.0)
    if key == "self_consumption" and pv:
        return round(100 * (pv - house.get("export_kwh", 0.0)) / pv, 1)
    return None


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback) -> None:
    coordinator = hass.data[DOMAIN][entry.entry_id]
    entities: list[SensorEntity] = [SiteSensor(coordinator, d) for d in SITE_SENSORS]
    for load in coordinator.store.loads:
        entities += [LoadSensor(coordinator, load, d) for d in LOAD_SENSORS]
        if load["type"] == LOAD_EV:
            entities += [LoadSensor(coordinator, load, d) for d in EV_SENSORS]
    async_add_entities(entities)


def _unit(coordinator, description: SMSensorDescription) -> str | None:
    if description.unit == "currency":
        return coordinator.hass.config.currency
    if description.unit == "price":
        return f"{coordinator.hass.config.currency}/{UnitOfEnergy.KILO_WATT_HOUR}"
    return description.native_unit_of_measurement


class SiteSensor(SolarMindEntity, SensorEntity):
    entity_description: SMSensorDescription

    def __init__(self, coordinator, description: SMSensorDescription) -> None:
        super().__init__(coordinator, description.key)
        self.entity_description = description
        self._attr_native_unit_of_measurement = _unit(coordinator, description)

    @property
    def native_value(self) -> Any:
        return self.entity_description.value(self.site)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        fn = self.entity_description.attrs
        return fn(self.site) if fn else None


class LoadSensor(SolarMindLoadEntity, SensorEntity):
    entity_description: SMSensorDescription

    def __init__(self, coordinator, load: dict[str, Any], description: SMSensorDescription) -> None:
        super().__init__(coordinator, load, description.key)
        self.entity_description = description
        self._attr_native_unit_of_measurement = _unit(coordinator, description)

    @property
    def native_value(self) -> Any:
        live = self.live
        if self.entity_description.key in ("saving_year", "solar_share_year"):
            year = ((self.coordinator.data or {}).get("site", {}).get("savings") or {}).get("loads_year", {}).get(self.load_id)
            live = {**live, "year": year}
        return self.entity_description.value(live)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        if self.entity_description.key != "status":
            return None
        live = self.live
        return {k: live.get(k) for k in ("is_on", "allocated_w", "current_a", "target_current_a", "soc", "temperature",
                                          "plugged", "is_full", "night_needed", "night_kwh", "solar_kwh_day",
                                          "car_state", "driver_error")}
