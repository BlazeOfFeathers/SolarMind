"""Tests for 0.3.0: cheap prices, vacation, price aware planning, unguarded peak,
simulation, backfill helpers, repairs checks and production notifications."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest

from custom_components.solarmind.backfill import counter_delta, spread
from custom_components.solarmind.const import (
    LOAD_EV,
    LOAD_SWITCH,
    MODE_SOLAR,
    MODE_SOLAR_NIGHT,
    R_CHEAP,
    R_NIGHT,
    R_PEAK,
)
from custom_components.solarmind.control.allocator import Decision, LoadRuntime, LoadState
from custom_components.solarmind.control.peak import PeakTracker
from custom_components.solarmind.control.planner import PlanLoad, make_plan
from custom_components.solarmind.control.predict import SLOT_S
from custom_components.solarmind.coordinator import vacation_active, withheld_power
from custom_components.solarmind.issues import SIGN_CLEAR_S, SIGN_RAISE_S, SignWatch, used_entities
from custom_components.solarmind.notifier import PV_STALE_S, NotificationTracker
from custom_components.solarmind.simulate import simulate

from .test_allocator import boiler, ev, run
from .test_battery import battery

TZ = timezone(timedelta(hours=1))
T0 = 1_700_000_100.0 - (1_700_000_100.0 % SLOT_S)


# ---------------------------------------------------------------- cheap prices


def test_cheap_price_runs_sun_loads_on_the_grid():
    loads = [boiler("b1", mode=MODE_SOLAR), ev("ev", mode=MODE_SOLAR_NIGHT), boiler("b2", mode="off")]
    states = {"b1": LoadState(), "ev": LoadState(soc=50, charge_limit=80, plugged=True), "b2": LoadState()}
    d, _ = run(500, loads, states, cheap_grid=True)
    assert d["b1"].on and d["b1"].reason == R_CHEAP
    assert d["ev"].on and d["ev"].current_a == 16 and d["ev"].reason == R_CHEAP
    assert d["b2"].on is False
    # the car at its own limit: no cheap charging
    states["ev"] = LoadState(soc=80, charge_limit=80, plugged=True)
    d, _ = run(500, loads, states, cheap_grid=True)
    assert d["ev"].reason != R_CHEAP


def test_cheap_price_charges_the_battery():
    loads = [battery("bat", bat_max_soc=95)]
    d, _ = run(300, loads, {"bat": LoadState(soc=40, power_w=0)}, cheap_grid=True)
    assert d["bat"].reason == R_CHEAP and d["bat"].setpoint_w == 3000
    d, _ = run(300, loads, {"bat": LoadState(soc=96, power_w=0)}, cheap_grid=True)
    assert d["bat"].reason != R_CHEAP


def test_cheap_price_respects_the_peak_guard():
    loads = [boiler("b1", mode=MODE_SOLAR)]
    d, _ = run(1000, loads, {"b1": LoadState()}, cheap_grid=True, grid_budget_w=1500)
    assert d["b1"].on is False and d["b1"].reason == R_PEAK


# ---------------------------------------------------------------- vacation


def test_vacation_skips_the_boiler_night_top_up():
    cfg = boiler("b1", mode=MODE_SOLAR_NIGHT)
    rt = {"b1": LoadRuntime(night_needed=True)}
    d, _ = run(300, [cfg], {"b1": LoadState()}, runtimes=rt, in_night=True)
    assert d["b1"].reason == R_NIGHT
    d, _ = run(300, [cfg], {"b1": LoadState()}, runtimes={"b1": LoadRuntime(night_needed=True)}, in_night=True, vacation=True)
    assert d["b1"].on is False


def test_vacation_window():
    s = {"vacation_enabled": True, "vacation_until": "2026-12-20", "night_start": "22:00"}
    assert vacation_active(s, datetime(2026, 12, 19, 21, 59, tzinfo=TZ))
    assert not vacation_active(s, datetime(2026, 12, 19, 22, 0, tzinfo=TZ))  # the night before: heat up again
    assert vacation_active({"vacation_enabled": True}, datetime(2026, 12, 19, tzinfo=TZ))
    assert not vacation_active({"vacation_enabled": False}, datetime(2026, 12, 19, tzinfo=TZ))


# ---------------------------------------------------------------- planning with prices


def test_boiler_takes_the_cheapest_quarters():
    n = 16
    prices = [0.30] * n
    prices[3] = prices[4] = 0.10
    pl = PlanLoad("b1", LOAD_SWITCH, 2000, need_kwh=1.0, grid=True)
    plan = make_plan(T0, [0.0] * n, [300.0] * n, [pl], limit_w=5000, prices=prices)
    on = [i for i, w in enumerate(plan.grid_w["b1"]) if w > 0]
    assert on == [3, 4]
    # without prices: as late as possible
    plan = make_plan(T0, [0.0] * n, [300.0] * n, [PlanLoad("b1", LOAD_SWITCH, 2000, need_kwh=1.0, grid=True)], limit_w=5000)
    assert [i for i, w in enumerate(plan.grid_w["b1"]) if w > 0] == [n - 2, n - 1]


def test_car_fills_cheap_quarters_first_unknown_last():
    n = 12
    prices = [0.30] * 4 + [0.05] * 4 + [None] * 4
    pl = PlanLoad("ev", LOAD_EV, 3680, min_w=1380, need_kwh=2.0, grid=True)
    plan = make_plan(T0, [0.0] * n, [300.0] * n, [pl], limit_w=10000, prices=prices)
    g = plan.grid_w["ev"]
    assert sum(g[4:8]) > 0 and sum(g[:4]) == 0 and sum(g[8:]) == 0
    assert round(sum(g) * SLOT_S / 3.6e6, 3) == 2.0
    assert plan.to_dict()["prices"][4] == 0.05


def test_flat_prices_change_nothing():
    n = 8
    pl = PlanLoad("b1", LOAD_SWITCH, 2000, need_kwh=1.0, grid=True)
    plan = make_plan(T0, [0.0] * n, [300.0] * n, [pl], limit_w=5000, prices=[0.3] * n)
    assert [i for i, w in enumerate(plan.grid_w["b1"]) if w > 0] == [n - 2, n - 1]


# ---------------------------------------------------------------- peak without the guard


def test_unguarded_peak_estimate():
    t = PeakTracker()
    q0 = 900 * 1000
    t.update(q0, 2000, "m")
    t.update(q0 + 450, 2000, "m", withheld_w=2000)  # guard holds 2 kW back for the second half
    t.update(q0 + 900, 2000, "m", withheld_w=2000)
    assert t.pop_finished() == [(q0, pytest.approx(2000))]
    (start, avg), = t.pop_unguarded()
    assert start == q0 and avg == pytest.approx(3000)


def test_withheld_power():
    b = boiler("b1", nominal_power_w=2500)
    assert withheld_power(b, Decision("b1", False, reason=R_PEAK), 230) == 2500
    assert withheld_power(b, Decision("b1", True, reason="solar"), 230) == 0
    car = ev("ev", ev_max_current=16, ev_phases=3)
    assert withheld_power(car, Decision("ev", True, current_a=10, reason=R_PEAK), 230) == pytest.approx(6 * 690)


# ---------------------------------------------------------------- simulation


def test_simulate_tariffs():
    start = datetime(2026, 12, 1, tzinfo=TZ).timestamp()
    rows = [[start + i * 60, 0, 1000, {}] for i in range(120)]  # 2 h importing 1 kW
    spot = {int(start + q * 900): (0.10 if q < 4 else 0.30) for q in range(31 * 96)}
    base = {"price_import": 0.25, "price_export": 0.05, "spot_import_factor": 1.0, "spot_vat_pct": 0, "spot_import_fixed": 0.1,
            "spot_export_factor": 1.0}
    res = simulate({"2026-12-01": rows}, spot, {
        "fixed": {**base, "price_mode": "fixed"},
        "dynamic": {**base, "price_mode": "spot", "spot_period": "quarter"},
        "monthly": {**base, "price_mode": "spot", "spot_period": "month"},
    }, start, start + 7200, TZ)
    assert res["energy"]["import_kwh"] == pytest.approx(2.0)
    sc = res["scenarios"]
    assert sc["fixed"]["import_eur"] == pytest.approx(0.50)
    assert sc["dynamic"]["import_eur"] == pytest.approx(1 * 0.20 + 1 * 0.40)
    avg = (4 * 0.10 + (31 * 96 - 4) * 0.30) / (31 * 96)
    assert sc["monthly"]["import_eur"] == pytest.approx(2 * (avg + 0.1), abs=0.01)


# ---------------------------------------------------------------- backfill


def test_counter_delta():
    saved = {"pv": 100.0, "imp": 50.0, "exp": 30.0}
    now = {"pv": 102.0, "imp": 49.0, "exp": 31.5}
    d = counter_delta(saved, now, {"exp": 0.5})
    assert d == {"pv": 2.0, "imp": 0.0, "exp": 1.0}  # imp went down: counter reset


def test_spread_even_and_shaped():
    parts = spread(1.0, 0, 1200, None)
    assert [round(k, 4) for _, k in parts] == [0.25, 0.25, 0.25, 0.25]
    shaped = spread(1.0, 0, 1200, {0: 0, 300: 1000, 600: 1000, 900: 0})
    assert [round(k, 3) for _, k in shaped] == [0.5, 0.5]
    # the recorder saw too little of the gap: evenly
    assert len(spread(1.0, 0, 1200, {300: 1000})) == 4


# ---------------------------------------------------------------- repairs


def test_sign_watch():
    w = SignWatch()
    assert w.update(0, -500) is None
    assert w.update(SIGN_RAISE_S, -500) is True
    assert w.update(SIGN_RAISE_S + 10, 300) is None
    assert w.update(SIGN_RAISE_S + 10 + SIGN_CLEAR_S, 300) is False


def test_used_entities():
    settings = {"grid_mode": "single", "grid_power_entity": "sensor.grid", "grid_import_entity": "sensor.old",
                "price_mode": "fixed", "price_import_entity": "sensor.price", "pv_power_entity": "sensor.pv"}
    loads = [{"id": "b1", "name": "Boiler", "switch_entity": "switch.b", "power_entity": None}]
    ids = {e for e, _, _ in used_entities(settings, loads)}
    assert ids == {"sensor.grid", "sensor.pv", "switch.b"}


# ---------------------------------------------------------------- production notifications


def test_pv_notifications():
    tr = NotificationTracker(lang="en")
    site = {"available": True}
    tr.update(0, {"site": site, "loads": {}}, [], {})
    msgs = tr.update(10, {"site": {**site, "pv_stale_s": PV_STALE_S + 1}, "loads": {}}, [], {})
    assert len(msgs) == 1 and "production sensor" in msgs[0].message
    assert tr.update(20, {"site": {**site, "pv_stale_s": PV_STALE_S + 11}, "loads": {}}, [], {}) == []
    msgs = tr.update(30, {"site": {**site, "pv_stale_s": None}, "loads": {}}, [], {})
    assert len(msgs) == 1 and "works again" in msgs[0].message
    chk = {"day": "2026-06-01", "pv_kwh": 2.0, "forecast_kwh": 20.0}
    msgs = tr.update(40, {"site": {**site, "pv_check": chk}, "loads": {}}, [], {})
    assert len(msgs) == 1 and "2.0 kWh" in msgs[0].message
    assert tr.update(50, {"site": {**site, "pv_check": chk}, "loads": {}}, [], {}) == []  # once per day
    assert tr.update(60, {"site": {**site, "pv_check": {**chk, "day": "x", "pv_kwh": 15.0}}, "loads": {}}, [], {}) == []
    assert tr.update(70, {"site": {**site, "pv_stale_s": 99999}, "loads": {}}, [], {"notify_pv": False}) == []
