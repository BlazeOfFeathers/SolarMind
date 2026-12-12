"""Repairs: problems with the configuration shown under Settings > Repairs.

* ``missing_entity``: a sensor or switch set in SolarMind does not exist (anymore).
* ``grid_sign``: the house would use less than nothing, so the grid meter's sign
  (or the PV sensor) is most likely wrong.
* ``price_source``: spot prices are configured but cannot be read.

Pure checks (``missing_entities``, ``SignWatch``) are separated from the calls to the
issue registry so they can be tested.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir

from .const import DOMAIN

SETTING_ENTITIES = (
    "grid_power_entity", "grid_import_entity", "grid_export_entity", "pv_power_entity", "pv_forecast_today_entity",
    "pv_forecast_tomorrow_entity", "pv_forecast_remaining_entity", "price_import_entity", "price_export_entity",
    "spot_entity", "grid_import_energy_entity", "grid_export_energy_entity", "pv_energy_entity",
)
LOAD_ENTITIES = (
    "switch_entity", "power_entity", "temperature_entity", "ev_charge_switch_entity", "ev_current_entity", "ev_soc_entity",
    "ev_plugged_entity", "ev_charge_limit_entity", "bat_soc_entity", "bat_power_entity", "bat_setpoint_entity",
    "bat_mode_entity", "bat_charge_entity", "bat_discharge_entity",
)

SIGN_NEGATIVE_W = -150.0  # house consumption below this ...
SIGN_RAISE_S = 900  # ... for this long raises the issue
SIGN_CLEAR_S = 3600  # sensible values this long clear it


def used_entities(settings: dict[str, Any], loads: list[dict[str, Any]]) -> list[tuple[str, str, str]]:
    """(entity_id, where, setting key) for every entity SolarMind is set to use."""
    out = []
    if settings.get("grid_mode") == "split":
        skip = {"grid_power_entity"}
    else:
        skip = {"grid_import_entity", "grid_export_entity"}
    if (settings.get("price_mode") or "fixed") != "entity":
        skip |= {"price_import_entity", "price_export_entity"}
    if settings.get("spot_source", "nordpool") != "entity":
        skip.add("spot_entity")
    for key in SETTING_ENTITIES:
        if key not in skip and isinstance(settings.get(key), str) and settings[key]:
            out.append((settings[key], "SolarMind", key))
    for cfg in loads:
        for key in LOAD_ENTITIES:
            value = cfg.get(key)
            if isinstance(value, str) and "." in value:
                out.append((value, cfg.get("name") or cfg["id"], key))
    return out


def missing_entities(hass: HomeAssistant, settings: dict[str, Any], loads: list[dict[str, Any]]) -> list[tuple[str, str, str]]:
    reg = er.async_get(hass)
    return [
        item for item in used_entities(settings, loads)
        if hass.states.get(item[0]) is None and reg.async_get(item[0]) is None
    ]


@dataclass
class SignWatch:
    """Watches for a house that seems to consume less than nothing."""

    bad_since: float | None = None
    good_since: float | None = None
    raised: bool = False

    def update(self, now: float, consumption_w: float | None) -> bool | None:
        """Returns True to raise, False to clear, None for no change."""
        if consumption_w is None:
            return None
        if consumption_w < SIGN_NEGATIVE_W:
            self.good_since = None
            if self.bad_since is None:
                self.bad_since = now
            if not self.raised and now - self.bad_since >= SIGN_RAISE_S:
                self.raised = True
                return True
        else:
            self.bad_since = None
            if self.good_since is None:
                self.good_since = now
            if self.raised and now - self.good_since >= SIGN_CLEAR_S:
                self.raised = False
                return False
        return None

    def reset(self) -> None:
        self.bad_since = self.good_since = None
        self.raised = False


def sync_missing(hass: HomeAssistant, missing: list[tuple[str, str, str]], known: set[str]) -> set[str]:
    """Create an issue per missing entity and delete the ones that are fixed. Returns the open ids."""
    now_ids = set()
    for entity_id, where, key in missing:
        issue_id = f"missing_{entity_id}"
        now_ids.add(issue_id)
        ir.async_create_issue(
            hass, DOMAIN, issue_id, is_fixable=False, severity=ir.IssueSeverity.WARNING,
            translation_key="missing_entity",
            translation_placeholders={"entity": entity_id, "where": where, "setting": key},
        )
    for issue_id in known - now_ids:
        ir.async_delete_issue(hass, DOMAIN, issue_id)
    return now_ids


def set_issue(hass: HomeAssistant, issue_id: str, on: bool, placeholders: dict[str, str] | None = None) -> None:
    if on:
        ir.async_create_issue(
            hass, DOMAIN, issue_id, is_fixable=False, severity=ir.IssueSeverity.WARNING,
            translation_key=issue_id, translation_placeholders=placeholders or {},
        )
    else:
        ir.async_delete_issue(hass, DOMAIN, issue_id)
