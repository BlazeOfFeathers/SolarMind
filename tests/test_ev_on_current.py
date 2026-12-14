"""Mode On: the car charges at the chosen current (or the maximum), within the peak limit."""

from __future__ import annotations

from unittest.mock import patch

from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.solarmind.const import DOMAIN, MODE_ON, R_ALWAYS_ON, R_PEAK
from custom_components.solarmind.control.allocator import LoadState, ev_on_current

from .test_allocator import ev, run


def test_on_current_helper():
    assert ev_on_current(ev(ev_on_current=None)) == 16
    assert ev_on_current(ev(ev_on_current=0)) == 16
    assert ev_on_current(ev(ev_on_current=10)) == 10
    assert ev_on_current(ev(ev_on_current=4)) == 6  # never below the minimum
    assert ev_on_current(ev(ev_on_current=32)) == 16  # nor above the maximum


def test_mode_on_charges_at_the_chosen_current():
    st = {"ev": LoadState(soc=50, charge_limit=80, plugged=True)}
    d, _ = run(500, [ev(mode=MODE_ON)], st)
    assert d["ev"].current_a == 16 and d["ev"].reason == R_ALWAYS_ON
    d, _ = run(500, [ev(mode=MODE_ON, ev_on_current=10)], st)
    assert d["ev"].current_a == 10 and d["ev"].reason == R_ALWAYS_ON
    # plenty of sun does not push it above the chosen current
    d, _ = run(-5000, [ev(mode=MODE_ON, ev_on_current=10)], st)
    assert d["ev"].current_a == 10


def test_mode_on_current_still_under_the_peak_guard():
    st = {"ev": LoadState(soc=50, charge_limit=80, plugged=True)}
    d, _ = run(0, [ev(mode=MODE_ON, ev_on_current=12)], st, grid_budget_w=230 * 8)
    assert d["ev"].current_a == 8 and d["ev"].reason == R_PEAK


async def test_number_entity_and_ws(hass: HomeAssistant, hass_ws_client) -> None:
    await async_setup_component(hass, "http", {})
    await async_setup_component(hass, "websocket_api", {})
    hass.config.components.add("frontend")
    hass.states.async_set("sensor.grid", "500", {"unit_of_measurement": "W"})
    hass.states.async_set("switch.car", "off")
    hass.states.async_set("number.car_amps", "16", {"min": 0, "max": 32})
    entry = MockConfigEntry(domain=DOMAIN, data={}, unique_id=DOMAIN)
    entry.add_to_hass(hass)
    with patch("custom_components.solarmind._async_register_panel"):
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        client = await hass_ws_client(hass)
        await client.send_json({"id": 1, "type": "solarmind/settings/save",
                                "settings": {"grid_power_entity": "sensor.grid", "peak_guard_enabled": False}})
        assert (await client.receive_json())["success"]
        await client.send_json({"id": 2, "type": "solarmind/loads/save", "load": {
            "name": "Auto", "type": "ev", "ev_charge_switch_entity": "switch.car", "ev_current_entity": "number.car_amps",
            "mode": "on", "ev_min_current": 6, "ev_max_current": 16, "start_delay_s": 0, "min_off_s": 0,
            "ev_current_step_interval_s": 0}})
        res = await client.receive_json()
        assert res["success"], res
        lid = res["result"]["load"]["id"]
        await hass.async_block_till_done()

    num = hass.states.get("number.auto_charging_current_in_on_mode")
    assert num is not None, [s.entity_id for s in hass.states.async_all("number")]
    assert float(num.state) == 16 and num.attributes["min"] == 6 and num.attributes["max"] == 16

    await hass.services.async_call("number", "set_value", {"entity_id": num.entity_id, "value": 10}, blocking=True)
    coordinator = hass.data[DOMAIN][entry.entry_id]
    assert coordinator.store.get_load(lid)["ev_on_current"] == 10
    await coordinator.async_refresh()
    await hass.async_block_till_done()
    live = coordinator.live["loads"][lid]
    assert live["allocated_w"] == 10 * 230, live  # the decision: 10 A

    client = await hass_ws_client(hass)
    await client.send_json({"id": 3, "type": "solarmind/loads/set_ev_on_current", "load_id": lid, "current": None})
    res = await client.receive_json()
    assert res["success"] and res["result"]["load"]["ev_on_current"] is None
    await hass.services.async_call("number", "set_value", {"entity_id": num.entity_id, "value": 16}, blocking=True)
    assert coordinator.store.get_load(lid)["ev_on_current"] is None  # the maximum is stored as "nothing chosen"
