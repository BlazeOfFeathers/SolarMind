"""End-to-end: prices from Nord Pool and from a price sensor, money sensors, history tools."""

from __future__ import annotations

from datetime import datetime, timedelta
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.solarmind.const import DOMAIN, VERSION
from custom_components.solarmind.diagnostics import async_get_config_entry_diagnostics


async def _setup(hass: HomeAssistant):
    await async_setup_component(hass, "http", {})
    await async_setup_component(hass, "websocket_api", {})
    hass.config.components.add("frontend")
    hass.config.currency = "EUR"
    hass.states.async_set("sensor.grid", "-1000", {"unit_of_measurement": "W"})
    hass.states.async_set("sensor.pv", "3000", {"unit_of_measurement": "W"})
    entry = MockConfigEntry(domain=DOMAIN, data={}, unique_id=DOMAIN)
    entry.add_to_hass(hass)
    with patch("custom_components.solarmind._async_register_panel"):
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
    return entry, hass.data[DOMAIN][entry.entry_id]


def _quarters_today(value_of):
    start = dt_util.start_of_local_day()
    return [
        {"start": (start + timedelta(minutes=15 * i)).isoformat(), "end": (start + timedelta(minutes=15 * (i + 1))).isoformat(),
         "price": value_of(i)}
        for i in range(96)
    ]


async def test_nordpool_dynamic_prices(hass: HomeAssistant, hass_ws_client) -> None:
    # A stand-in for the Nord Pool config entry (the real integration needs its library).
    np_entry = SimpleNamespace(entry_id="np1", data={"areas": ["BE"]}, title="Nord Pool", state=ConfigEntryState.LOADED)
    calls: list[ServiceCall] = []

    async def get_prices(call: ServiceCall):
        calls.append(call)
        if call.data["date"] != dt_util.now().date().isoformat():
            return {"BE": []}
        return {"BE": _quarters_today(lambda i: 100.0)}  # 100 EUR/MWh

    hass.services.async_register("nordpool", "get_prices_for_date", get_prices, supports_response=SupportsResponse.ONLY)
    _entry, coordinator = await _setup(hass)
    coordinator.prices._nordpool_entry = lambda settings: np_entry
    client = await hass_ws_client(hass)
    await client.send_json({"id": 1, "type": "solarmind/settings/save", "settings": {
        "grid_power_entity": "sensor.grid", "pv_power_entity": "sensor.pv", "price_mode": "spot", "spot_period": "quarter",
        "spot_import_factor": 1.0, "spot_import_adder": 0.02, "spot_vat_pct": 6, "spot_import_fixed": 0.10,
        "spot_export_factor": 0.9, "spot_export_adder": 0.01}})
    assert (await client.receive_json())["success"]
    await client.send_json({"id": 2, "type": "solarmind/prices/refresh"})
    res = await client.receive_json()
    assert res["success"], res
    assert calls and calls[0].data["config_entry"] == np_entry.entry_id and calls[0].data["areas"] == ["BE"]
    assert res["result"]["spot_quarters"] >= 92
    await coordinator.async_refresh()
    await hass.async_block_till_done()
    price = coordinator.live["site"]["price"]
    assert price["source"] == "spot_quarter"
    assert price["import"] == pytest.approx((0.1 + 0.02) * 1.06 + 0.10, abs=1e-4)
    assert price["export"] == pytest.approx(0.1 * 0.9 - 0.01, abs=1e-4)
    st = hass.states.get("sensor.solarmind_import_price")
    assert st is not None and float(st.state) == pytest.approx(0.2272, abs=1e-4)
    assert st.attributes["unit_of_measurement"] == "EUR/kWh"
    await client.send_json({"id": 3, "type": "solarmind/prices"})
    info = (await client.receive_json())["result"]
    assert len(info["today"]) >= 92 and info["currency"] == "EUR"


async def test_price_sensor_month_average_and_tools(hass: HomeAssistant, hass_ws_client) -> None:
    hass.states.async_set("sensor.spot", "0.1", {"unit_of_measurement": "EUR/kWh", "raw_today": [
        {"start": datetime.fromisoformat(r["start"]), "end": datetime.fromisoformat(r["end"]), "value": 0.1 if i % 2 else 0.2}
        for i, r in enumerate(_quarters_today(lambda i: 0))]})
    entry, coordinator = await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json({"id": 1, "type": "solarmind/settings/save", "settings": {
        "grid_power_entity": "sensor.grid", "pv_power_entity": "sensor.pv", "price_mode": "spot", "spot_source": "entity",
        "spot_entity": "sensor.spot", "spot_period": "month", "spot_export_weighting": "flat",
        "capacity_price_kw_year": 60, "saving_offset": 1000, "install_cost": 5000}})
    assert (await client.receive_json())["success"]
    await client.send_json({"id": 2, "type": "solarmind/prices/refresh"})
    assert (await client.receive_json())["success"]
    for _ in range(3):
        coordinator._last_ts = (coordinator._last_ts or 0) - 60  # pretend a minute passed
        coordinator._last_months = 0
        await coordinator.async_refresh()
    await hass.async_block_till_done()
    site = coordinator.live["site"]
    assert site["price"]["source"] == "spot_month" and site["price"]["final"] is False
    assert site["price"]["import"] == pytest.approx(0.15, abs=1e-4)  # average of 0.1 and 0.2, no formula terms
    assert site["money_today"]["solar_eur"] > 0
    assert site["savings"]["total_eur"] >= 1000
    assert hass.states.get("sensor.solarmind_solar_saving_total").attributes["unit_of_measurement"] == "EUR"
    assert hass.states.get("switch.solarmind_vacation_mode") is not None

    await client.send_json({"id": 3, "type": "solarmind/analytics"})
    res = (await client.receive_json())["result"]
    assert res["periods"]["months"] and res["currency"] == "EUR"
    assert res["summary"]["house"]["solar_eur"] > 0

    await client.send_json({"id": 4, "type": "solarmind/history/export"})
    csv = (await client.receive_json())["result"]["csv"]
    assert csv.startswith("date,") and dt_util.now().strftime("%Y-%m-%d") in csv

    await client.send_json({"id": 5, "type": "solarmind/simulate", "fixed_import": 0.3, "fixed_export": 0.05})
    sim = await client.receive_json()
    assert sim["success"], sim
    assert {"current", "fixed", "dynamic", "monthly"} <= set(sim["result"]["scenarios"])

    month = dt_util.now().strftime("%Y-%m")
    await client.send_json({"id": 6, "type": "solarmind/prices/reprice", "month": month})
    assert (await client.receive_json())["success"]

    # no recorder in this test: recomputing a day has nothing to read
    await client.send_json({"id": 7, "type": "solarmind/history/recompute_day", "day": dt_util.now().strftime("%Y-%m-%d")})
    assert (await client.receive_json())["error"]["code"] == "no_statistics"

    diag = await async_get_config_entry_diagnostics(hass, entry)
    assert diag["version"] == VERSION and diag["history"]["days"] >= 1

    # minute samples are stored per day, the main history store holds no samples
    await coordinator.async_shutdown_save()
    key = dt_util.now().strftime("%Y-%m-%d")
    assert coordinator._sample_store(key) is not None
    assert "samples" not in coordinator.history.to_dict()

    await client.send_json({"id": 8, "type": "solarmind/history/clear_day", "day": key})
    assert (await client.receive_json())["result"]["cleared"] is True


async def test_vacation_label_and_switch(hass: HomeAssistant, hass_ws_client) -> None:
    hass.states.async_set("switch.boiler", "off")
    _entry, coordinator = await _setup(hass)
    hass.states.async_set("sensor.grid", "400", {"unit_of_measurement": "W"})  # no surplus
    client = await hass_ws_client(hass)
    await client.send_json({"id": 1, "type": "solarmind/settings/save", "settings": {
        "grid_power_entity": "sensor.grid", "pv_power_entity": "sensor.pv", "night_start": "00:00", "night_end": "00:01"}})
    assert (await client.receive_json())["success"]
    with patch("custom_components.solarmind._async_register_panel"):
        await client.send_json({"id": 2, "type": "solarmind/loads/save", "load": {
            "name": "Boiler", "switch_entity": "switch.boiler", "mode": "solar_night", "start_delay_s": 0, "min_off_s": 0}})
        assert (await client.receive_json())["success"]
        await hass.async_block_till_done()
    coordinator = hass.data[DOMAIN][_entry.entry_id]  # reloaded after adding a load
    await hass.services.async_call("switch", "turn_on", {"entity_id": "switch.solarmind_vacation_mode"}, blocking=True)
    await coordinator.async_refresh()
    await hass.async_block_till_done()
    assert coordinator.store.settings["vacation_enabled"] is True
    assert coordinator.live["site"]["vacation"] is True
    lid = coordinator.store.loads[0]["id"]
    assert coordinator.live["loads"][lid]["reason"] == "vacation"
