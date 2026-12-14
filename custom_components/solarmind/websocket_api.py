"""Websocket API used by the SolarMind panel."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.util import dt as dt_util

from .const import (
    BATTERY_MODES,
    DEFAULT_LOAD,
    DEFAULT_SETTINGS,
    DOMAIN,
    LOAD_MODES,
    LOAD_TYPES,
    MODES,
    REASONS,
    VERSION,
)
from .history import day_key, days_csv, periods, rhythm, summarize
from .logbuffer import async_get_log_buffer
from .simulate import simulate
from .tariff import PRICE_FIXED, PRICE_SPOT, SPOT_MONTH, SPOT_QUARTER


def _coord(hass: HomeAssistant):
    return hass.data.get(DOMAIN, {}).get("coordinator")


def _not_ready(connection, msg) -> None:
    connection.send_error(msg["id"], "not_ready", "SolarMind is not set up yet")


def _config_payload(coordinator) -> dict[str, Any]:
    return {
        "version": VERSION,
        "currency": coordinator.hass.config.currency,
        "settings": coordinator.store.settings,
        "loads": coordinator.store.loads,
        "defaults": {"load": DEFAULT_LOAD, "settings": DEFAULT_SETTINGS},
        "modes": MODES,
        "load_modes": LOAD_MODES,
        "battery_modes": BATTERY_MODES,
        "load_types": LOAD_TYPES,
        "reasons": REASONS,
        "live": coordinator.live,
    }


@websocket_api.websocket_command({vol.Required("type"): "solarmind/config"})
@websocket_api.require_admin
@callback
def ws_config(hass: HomeAssistant, connection, msg) -> None:
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    connection.send_result(msg["id"], _config_payload(coordinator))


@websocket_api.websocket_command({vol.Required("type"): "solarmind/subscribe"})
@websocket_api.require_admin
@callback
def ws_subscribe(hass: HomeAssistant, connection, msg) -> None:
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)

    @callback
    def _send(live: dict[str, Any]) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], live))

    connection.subscriptions[msg["id"]] = coordinator.add_ws_listener(_send)
    connection.send_result(msg["id"])
    _send(coordinator.live)


@websocket_api.websocket_command(
    {vol.Required("type"): "solarmind/settings/save", vol.Required("settings"): dict}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_settings_save(hass: HomeAssistant, connection, msg) -> None:
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    settings = await coordinator.store.async_update_settings(msg["settings"])
    coordinator.settings_changed()
    await coordinator.async_request_refresh()
    connection.send_result(msg["id"], {"settings": settings})


@websocket_api.websocket_command({vol.Required("type"): "solarmind/loads/save", vol.Required("load"): dict})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_load_save(hass: HomeAssistant, connection, msg) -> None:
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    data = msg["load"]
    if data.get("type", DEFAULT_LOAD["type"]) not in LOAD_TYPES:
        connection.send_error(msg["id"], "invalid", "Unknown load type")
        return
    existing = coordinator.store.get_load(data["id"]) if data.get("id") else None
    old_name = existing["name"] if existing else None
    load = await coordinator.store.async_save_load(data)
    connection.send_result(msg["id"], {"load": load})
    if existing is None or old_name != load["name"]:
        # New load or renamed: entities change, reload the integration.
        await hass.config_entries.async_reload(coordinator.entry.entry_id)
    else:
        coordinator.rebuild_drivers()
        await coordinator.async_request_refresh()


@websocket_api.websocket_command({vol.Required("type"): "solarmind/loads/delete", vol.Required("load_id"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_load_delete(hass: HomeAssistant, connection, msg) -> None:
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    ok = await coordinator.store.async_delete_load(msg["load_id"])
    if ok:
        coordinator.remove_load_history(msg["load_id"])
        from homeassistant.helpers import entity_registry as er

        reg = er.async_get(hass)
        for ent in list(er.async_entries_for_config_entry(reg, coordinator.entry.entry_id)):
            if ent.unique_id.startswith(f"{msg['load_id']}_"):
                reg.async_remove(ent.entity_id)
    connection.send_result(msg["id"], {"deleted": ok})
    if ok:
        await hass.config_entries.async_reload(coordinator.entry.entry_id)


@websocket_api.websocket_command(
    {vol.Required("type"): "solarmind/loads/reorder", vol.Required("order"): [str]}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_load_reorder(hass: HomeAssistant, connection, msg) -> None:
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    await coordinator.store.async_reorder(msg["order"])
    await coordinator.async_request_refresh()
    connection.send_result(msg["id"], {"order": [item["id"] for item in coordinator.store.loads]})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "solarmind/loads/set_mode",
        vol.Required("load_id"): str,
        vol.Required("mode"): vol.In(MODES),  # checked per load type in the store
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_load_set_mode(hass: HomeAssistant, connection, msg) -> None:
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    await coordinator.store.async_set_mode(msg["load_id"], msg["mode"])
    await coordinator.async_request_refresh()
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "solarmind/loads/set_ev_on_current",
        vol.Required("load_id"): str,
        vol.Required("current"): vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=1, max=80))),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_load_set_ev_on_current(hass: HomeAssistant, connection, msg) -> None:
    """Charging current of a car in mode On (None: the maximum)."""
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    await coordinator.store.async_set_ev_on_current(msg["load_id"], msg["current"])
    await coordinator.async_request_refresh()
    connection.send_result(msg["id"], {"load": coordinator.store.get_load(msg["load_id"])})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "solarmind/loads/set_ev_min_power",
        vol.Required("load_id"): str,
        vol.Required("power_w"): vol.Any(None, vol.All(vol.Coerce(float), vol.Range(min=0, max=50000))),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_load_set_ev_min_power(hass: HomeAssistant, connection, msg) -> None:
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    await coordinator.store.async_set_ev_min_power(msg["load_id"], msg["power_w"])
    await coordinator.async_request_refresh()
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command({vol.Required("type"): "solarmind/notify/test"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_notify_test(hass: HomeAssistant, connection, msg) -> None:
    from .notifier import async_send, notify_targets

    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    settings = coordinator.store.settings
    targets = notify_targets(settings)
    if not targets:
        connection.send_error(msg["id"], "no_target", "No notification service selected")
        return
    await async_send(hass, settings, [coordinator.notifier.test_message()])
    connection.send_result(msg["id"], {"sent_to": targets})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "solarmind/analytics",
        vol.Optional("load_id"): vol.Any(str, None),
        vol.Optional("start"): vol.Coerce(float),
        vol.Optional("end"): vol.Coerce(float),
    }
)
@websocket_api.require_admin
@callback
def ws_analytics(hass: HomeAssistant, connection, msg) -> None:
    """Timeline (minute rows), daily totals, summary, quarters, sessions and rhythm."""
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    now = dt_util.now()
    end_ts = msg.get("end") or now.timestamp()
    start_ts = msg.get("start") or (dt_util.start_of_local_day(now).timestamp())
    start_local = dt_util.as_local(dt_util.utc_from_timestamp(start_ts))
    end_local = dt_util.as_local(dt_util.utc_from_timestamp(end_ts - 1))
    sk, ek = day_key(start_local), day_key(end_local)
    hist = coordinator.history
    settings = coordinator.store.settings
    load_id = msg.get("load_id")
    days = hist.day_totals(sk, ek)
    # Limit the timeline to at most 14 days of minute data.
    tl_start = max(start_ts, end_ts - 14 * 86400)
    payload: dict[str, Any] = {
        "start": start_ts,
        "end": end_ts,
        "timeline": hist.timeline(tl_start, end_ts, load_id),
        "days": days,
        "summary": summarize(days, settings.get("price_import", 0.3), settings.get("price_export", 0.04)),
        "periods": periods(hist.months, settings),
        "savings": coordinator.savings,
        "currency": hass.config.currency,
        "quarters": hist.quarter_rows(sk, ek),
        "sessions": [s for s in hist.load_sessions(load_id) if (s.get("end") or end_ts) >= start_ts and s["start"] <= end_ts],
        "rhythm": {},
    }
    rh_start = day_key(now - timedelta(days=13))
    for cfg in coordinator.store.loads:
        if load_id is None or cfg["id"] == load_id:
            payload["rhythm"][cfg["id"]] = rhythm(hist.samples, cfg["id"], rh_start, day_key(now), dt_util.get_default_time_zone())
    connection.send_result(msg["id"], payload)


@websocket_api.websocket_command({vol.Required("type"): "solarmind/plan"})
@websocket_api.require_admin
@callback
def ws_plan(hass: HomeAssistant, connection, msg) -> None:
    """The plan for the coming hours, and today's predictions next to what was measured."""
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    now = dt_util.now()
    day_start = dt_util.start_of_local_day(now).timestamp()
    plan = coordinator.planning.plan
    hist = coordinator.history
    connection.send_result(
        msg["id"],
        {
            "enabled": bool(coordinator.store.settings.get("plan_enabled")),
            "plan": plan.to_dict() if plan else None,
            "info": coordinator.planning.info,
            "predicted": hist.prediction_rows(day_start, now.timestamp()),
            "measured": hist.quarter_actuals(day_start, now.timestamp()),
        },
    )


# ------------------------------------------------------------------ prices


@websocket_api.websocket_command({vol.Required("type"): "solarmind/prices"})
@websocket_api.require_admin
@callback
def ws_prices(hass: HomeAssistant, connection, msg) -> None:
    """Price now, this month's (provisional) average, the spot prices of today and tomorrow."""
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    info = coordinator.prices.info(coordinator.store.settings, dt_util.now(), coordinator.history)
    info["nordpool"] = [
        {"entry_id": e.entry_id, "title": e.title, "areas": e.data.get("areas", []), "loaded": e.state.value == "loaded"}
        for e in hass.config_entries.async_entries("nordpool")
    ]
    connection.send_result(msg["id"], info)


@websocket_api.websocket_command({vol.Required("type"): "solarmind/prices/refresh", vol.Optional("force", default=False): bool})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_prices_refresh(hass: HomeAssistant, connection, msg) -> None:
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    await coordinator.prices.async_refresh(coordinator.store.settings, coordinator.history, force=msg["force"])
    info = coordinator.prices.info(coordinator.store.settings, dt_util.now(), coordinator.history)
    connection.send_result(msg["id"], info)


@websocket_api.websocket_command(
    {vol.Required("type"): "solarmind/prices/reprice", vol.Required("month"): vol.Match(r"^\d{4}-\d{2}$")}
)
@websocket_api.require_admin
@callback
def ws_prices_reprice(hass: HomeAssistant, connection, msg) -> None:
    """Price a month again from the stored spot prices (after changing the formula)."""
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    settings = coordinator.store.settings
    if settings.get("price_mode") != PRICE_SPOT or settings.get("spot_period", SPOT_MONTH) != SPOT_MONTH:
        connection.send_error(msg["id"], "not_monthly", "Only months priced at a monthly average can be priced again")
        return
    mp = coordinator.prices.reprice(settings, msg["month"], coordinator.history)
    if mp is None:
        connection.send_error(msg["id"], "no_prices", "No spot prices stored for this month")
        return
    coordinator.hass.async_create_task(coordinator.async_request_refresh())
    connection.send_result(msg["id"], mp.to_dict())


# ------------------------------------------------------------------ history tools


@websocket_api.websocket_command(
    {vol.Required("type"): "solarmind/history/export", vol.Optional("start"): str, vol.Optional("end"): str}
)
@websocket_api.require_admin
@callback
def ws_history_export(hass: HomeAssistant, connection, msg) -> None:
    """Daily totals as CSV (``start``/``end`` as YYYY-MM-DD, default everything)."""
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    settings = coordinator.store.settings
    days = coordinator.history.day_totals(msg.get("start") or "0000", msg.get("end") or "9999")
    csv = days_csv(days, coordinator.store.loads, settings.get("price_import", 0.3), settings.get("price_export", 0.04))
    connection.send_result(msg["id"], {"csv": csv, "filename": f"solarmind-{dt_util.now().strftime('%Y%m%d')}.csv"})


@websocket_api.websocket_command(
    {vol.Required("type"): "solarmind/history/recompute_day", vol.Required("day"): vol.Match(r"^\d{4}-\d{2}-\d{2}$")}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_history_recompute(hass: HomeAssistant, connection, msg) -> None:
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    result = await coordinator.async_recompute_day(msg["day"])
    if result is None:
        connection.send_error(msg["id"], "no_statistics", "The recorder has no statistics for this day")
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {vol.Required("type"): "solarmind/history/clear_day", vol.Required("day"): vol.Match(r"^\d{4}-\d{2}-\d{2}$")}
)
@websocket_api.require_admin
@callback
def ws_history_clear(hass: HomeAssistant, connection, msg) -> None:
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    connection.send_result(msg["id"], {"cleared": coordinator.clear_day(msg["day"])})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "solarmind/simulate",
        vol.Optional("start"): vol.Coerce(float),
        vol.Optional("end"): vol.Coerce(float),
        vol.Optional("fixed_import"): vol.Coerce(float),
        vol.Optional("fixed_export"): vol.Coerce(float),
    }
)
@websocket_api.require_admin
@callback
def ws_simulate(hass: HomeAssistant, connection, msg) -> None:
    """The recorded energy (last 14 days at most) priced under other tariffs."""
    coordinator = _coord(hass)
    if coordinator is None:
        return _not_ready(connection, msg)
    now = dt_util.now().timestamp()
    end = min(msg.get("end") or now, now)
    start = max(msg.get("start") or end - 7 * 86400, end - 14 * 86400)
    settings = dict(coordinator.store.settings)
    fixed = {**settings, "price_mode": PRICE_FIXED, "price_dual": False,
             "price_import": msg.get("fixed_import", settings.get("price_import", 0.3)),
             "price_export": msg.get("fixed_export", settings.get("price_export", 0.04))}
    scenarios = {"current": settings, "fixed": fixed}
    # Spot scenarios need the contract formula: without grid fees a raw spot price would look far too cheap.
    formula = settings.get("price_mode") == PRICE_SPOT or any(
        float(settings.get(k) or 0) for k in ("spot_import_adder", "spot_import_fixed", "spot_vat_pct")
    ) or float(settings.get("spot_import_factor") or 1) != 1
    if coordinator.prices.spot and formula:
        scenarios["dynamic"] = {**settings, "price_mode": PRICE_SPOT, "spot_period": SPOT_QUARTER}
        scenarios["monthly"] = {**settings, "price_mode": PRICE_SPOT, "spot_period": SPOT_MONTH}
    if settings.get("price_mode") == "entity":
        scenarios.pop("current")  # a price sensor's past values are not kept: use the booked money instead
    result = simulate(coordinator.history.samples, coordinator.prices.spot, scenarios, start, end, dt_util.get_default_time_zone())
    result.update(start=start, end=end, currency=hass.config.currency, spot_available=bool(coordinator.prices.spot),
                  spot_formula=formula)
    connection.send_result(msg["id"], result)


def _logs_payload(hass: HomeAssistant) -> dict[str, Any]:
    buffer = async_get_log_buffer(hass.data.setdefault(DOMAIN, {}))
    return {"entries": list(buffer.entries), "verbose": buffer.verbose, "max": buffer.entries.maxlen}


@websocket_api.websocket_command({vol.Required("type"): "solarmind/logs"})
@websocket_api.require_admin
@callback
def ws_logs(hass: HomeAssistant, connection, msg) -> None:
    connection.send_result(msg["id"], _logs_payload(hass))


@websocket_api.websocket_command({vol.Required("type"): "solarmind/logs/clear"})
@websocket_api.require_admin
@callback
def ws_logs_clear(hass: HomeAssistant, connection, msg) -> None:
    async_get_log_buffer(hass.data.setdefault(DOMAIN, {})).clear()
    connection.send_result(msg["id"], _logs_payload(hass))


@websocket_api.websocket_command({vol.Required("type"): "solarmind/logs/verbose", vol.Required("enabled"): bool})
@websocket_api.require_admin
@callback
def ws_logs_verbose(hass: HomeAssistant, connection, msg) -> None:
    async_get_log_buffer(hass.data.setdefault(DOMAIN, {})).set_verbose(msg["enabled"])
    connection.send_result(msg["id"], _logs_payload(hass))


def async_register_websocket_commands(hass: HomeAssistant) -> None:
    data = hass.data.setdefault(DOMAIN, {})
    if data.get("ws_registered"):
        return
    for handler in (
        ws_config,
        ws_subscribe,
        ws_settings_save,
        ws_load_save,
        ws_load_delete,
        ws_notify_test,
        ws_load_set_ev_min_power,
        ws_load_set_ev_on_current,
        ws_load_reorder,
        ws_load_set_mode,
        ws_analytics,
        ws_plan,
        ws_logs,
        ws_logs_clear,
        ws_logs_verbose,
        ws_prices,
        ws_prices_refresh,
        ws_prices_reprice,
        ws_history_export,
        ws_history_recompute,
        ws_history_clear,
        ws_simulate,
    ):
        websocket_api.async_register_command(hass, handler)
    data["ws_registered"] = True
