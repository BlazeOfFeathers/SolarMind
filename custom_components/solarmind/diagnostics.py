"""Diagnostics download (Settings > Devices & services > SolarMind > Download diagnostics)."""

from __future__ import annotations

from typing import Any

from homeassistant.components.diagnostics import async_redact_data
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import __version__ as HA_VERSION
from homeassistant.core import HomeAssistant
from homeassistant.helpers import issue_registry as ir
from homeassistant.util import dt as dt_util

from .const import DOMAIN, VERSION
from .issues import used_entities

TO_REDACT = {"ev_vin", "ev_proxy_url", "notify_services"}


def _entity_states(hass: HomeAssistant, settings: dict[str, Any], loads: list[dict[str, Any]]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for entity_id, _where, key in used_entities(settings, loads):
        st = hass.states.get(entity_id)
        out[f"{key}:{entity_id}"] = None if st is None else {
            "state": st.state,
            "unit": st.attributes.get("unit_of_measurement"),
            "last_updated": st.last_updated.isoformat(),
        }
    return out


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry: ConfigEntry) -> dict[str, Any]:
    coordinator = hass.data.get(DOMAIN, {}).get(entry.entry_id)
    if coordinator is None:
        return {"version": VERSION, "error": "not loaded"}
    hist = coordinator.history
    settings = coordinator.store.settings
    loads = coordinator.store.loads
    issues = [
        {"id": i.issue_id, "key": i.translation_key, "placeholders": i.translation_placeholders}
        for i in ir.async_get(hass).issues.values() if i.domain == DOMAIN
    ]
    return {
        "version": VERSION,
        "home_assistant": HA_VERSION,
        "currency": hass.config.currency,
        "settings": async_redact_data(settings, TO_REDACT),
        "loads": async_redact_data(loads, TO_REDACT),
        "entities": _entity_states(hass, settings, loads),
        "live": coordinator.live,
        "runtime": coordinator.store.runtime,
        "prices": coordinator.prices.info(settings, dt_util.now(), hist),
        "history": {
            "days": len(hist.days),
            "first_day": min(hist.days) if hist.days else None,
            "sample_days": sorted(hist.samples),
            "months": hist.months,
            "sessions": len(hist.sessions),
            "counters": hist.counters,
        },
        "backfill": coordinator.backfill_info,
        "plan_info": coordinator.planning.info,
        "issues": issues,
    }
