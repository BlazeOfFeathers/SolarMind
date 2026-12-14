"""SolarMind coordinator: the control loop."""

from __future__ import annotations

import logging
import time
from collections import deque
from datetime import datetime, timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator
from homeassistant.util import dt as dt_util

from .backfill import counter_delta, day_from_recorder, power_profile, read_counters, spread
from .const import (
    DOMAIN,
    GRID_SIGN_EXPORT_POSITIVE,
    HISTORY_STORAGE_KEY,
    LOAD_BATTERY,
    LOAD_EV,
    LOAD_SWITCH,
    MODE_SOLAR_NIGHT,
    R_NO_SURPLUS,
    R_PEAK,
    R_VACATION,
    STORAGE_VERSION,
    UPDATE_INTERVAL,
)
from .control.allocator import (
    INF,
    Decision,
    LoadRuntime,
    LoadState,
    SiteState,
    actual_power,
    allocate,
    ev_on_current,
    evaluate_night_need,
)
from .control.eta import MIN_CHARGING_W, CapacityLearner, PowerAverager, capacity_from_car_estimate, time_to_soc_s
from .control.forecast import ForecastPlan, apply_order, make_plan, remaining_today
from .control.peak import PeakTracker, month_key_of
from .drivers import BaseDriver, make_driver, read_float
from .history import (
    SAMPLE_DAYS,
    HistoryData,
    LoadSample,
    capacity_cost,
    day_key,
    learned_forecast_factor,
    savings_overview,
)
from .issues import SignWatch, missing_entities, set_issue, sync_missing
from .notifier import NotificationTracker, async_send, notify_targets
from .planning import PlanningEngine
from .prices import PriceEngine
from .statistics import StatsPusher
from .store import SolarMindStore
from .tariff import PRICE_SPOT, PriceNow

_LOGGER = logging.getLogger(__name__)

HISTORY_SAVE_DELAY = 300
SAMPLES_STORAGE_PREFIX = f"{DOMAIN}_samples_"
BACKFILL_WAIT_S = 900  # wait this long after a start for the energy counters
ISSUE_CHECK_S = 600
ISSUE_GRACE_S = 300  # other integrations may still be starting
MONTHS_REFRESH_S = 60
FORECAST_CAPTURE_HOUR = 9  # the forecast for today is frozen at this hour (the morning forecast)


BASE_AVG_S = 90  # window of the averaged house load used to ride out clouds

def battery_live(cfg: dict[str, Any], st: LoadState, dec: Decision) -> dict[str, Any]:
    """Setpoint and time to full / to the reserve at the present power."""
    cap = float(cfg.get("bat_capacity_kwh") or 0)
    p = st.power_w or 0.0
    out: dict[str, Any] = {
        "setpoint_w": None if dec.setpoint_w is None else round(dec.setpoint_w),
        "capacity_kwh": cap or None,
        "stored_kwh": round(cap * st.soc / 100, 2) if cap and st.soc is not None else None,
        "eta_full_s": None,
        "eta_empty_s": None,
    }
    if not cap or st.soc is None:
        return out
    if p > MIN_CHARGING_W:
        top = float(cfg.get("bat_max_soc", 100))
        out["eta_full_s"] = round(max(0.0, top - st.soc) / 100 * cap * 3.6e6 / p) if st.soc < top else None
    elif p < -MIN_CHARGING_W:
        floor = float(cfg.get("bat_min_soc", 10))
        out["eta_empty_s"] = round(max(0.0, st.soc - floor) / 100 * cap * 3.6e6 / -p) if st.soc > floor else None
    return out


def withheld_power(cfg: dict[str, Any], dec: Decision, voltage: float) -> float:
    """What the peak guard held back from a load in this cycle (W, an estimate)."""
    if dec.reason != R_PEAK or cfg["type"] == LOAD_BATTERY:
        return 0.0
    if cfg["type"] == LOAD_EV:
        wpa = voltage * max(1, int(cfg.get("ev_phases", 1)))
        if dec.on and dec.current_a is not None:
            return max(0.0, (cfg.get("ev_max_current", 16) - dec.current_a) * wpa)
        return cfg.get("ev_min_current", 6) * wpa
    return 0.0 if dec.on else float(cfg.get("nominal_power_w") or 0.0)


def vacation_active(settings: dict[str, Any], local: datetime) -> bool:
    """Vacation until the evening before the return date (the boilers heat up that night)."""
    if not settings.get("vacation_enabled"):
        return False
    until = settings.get("vacation_until")
    if not until:
        return True
    try:
        d = datetime.strptime(str(until)[:10], "%Y-%m-%d")
    except ValueError:
        return True
    h, m = parse_hhmm(settings.get("night_start", "22:00"))
    resume = (d - timedelta(days=1)).replace(hour=h, minute=m, tzinfo=local.tzinfo)
    return local < resume


def parse_hhmm(value: str) -> tuple[int, int]:
    try:
        h, m = str(value).split(":")[:2]
        return int(h) % 24, int(m) % 60
    except (ValueError, AttributeError):
        return 0, 0


def in_window(local: datetime, start: str, end: str) -> bool:
    sh, sm = parse_hhmm(start)
    eh, em = parse_hhmm(end)
    cur = local.hour * 60 + local.minute
    s = sh * 60 + sm
    e = eh * 60 + em
    if s == e:
        return False
    if s < e:
        return s <= cur < e
    return cur >= s or cur < e


class SolarMindCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    def __init__(self, hass: HomeAssistant, entry: ConfigEntry, store: SolarMindStore) -> None:
        super().__init__(hass, _LOGGER, name=DOMAIN, update_interval=timedelta(seconds=UPDATE_INTERVAL))
        self.entry = entry
        self.store = store
        self._history_store: Store[dict] = Store(hass, STORAGE_VERSION, HISTORY_STORAGE_KEY)
        self.history = HistoryData()
        self.drivers: dict[str, BaseDriver] = {}
        self.runtimes: dict[str, LoadRuntime] = {}
        self.peak = PeakTracker()
        self._last_ts: float | None = None
        self._was_night: bool | None = None
        self.plan = ForecastPlan()
        self._last_prune_day = ""
        self.live: dict[str, Any] = {"site": {}, "loads": {}}
        self._listeners_ws: set[Any] = set()
        self._base_hist: deque[tuple[float, float]] = deque()  # (ts, house base W) for cloud bridging
        self.notifier = NotificationTracker(lang="nl" if str(hass.config.language).startswith("nl") else "en")
        self._ev_power: dict[str, PowerAverager] = {}
        self._ev_capacity: dict[str, CapacityLearner] = {}
        self.planning = PlanningEngine(hass)
        self.prices = PriceEngine(hass)
        self.stats = StatsPusher(hass)
        self.price_now = PriceNow(0.0, 0.0)
        self._sample_stores: dict[str, Store[dict]] = {}
        self._pending_sample_days: set[str] = set()
        self._started = time.time()
        self._backfill: dict[str, Any] | None = None  # saved counters waiting to be compared
        self._since_start: dict[str, float] = {"pv": 0.0, "imp": 0.0, "exp": 0.0}
        self.backfill_info: dict[str, Any] = {}
        self._issue_ids: set[str] = set()
        self._last_issue_check = 0.0
        self.sign_watch = SignWatch()
        self._last_months = 0.0
        self.savings: dict[str, Any] = {}
        self.forecast_learned: dict[str, Any] = {"factor": None, "days": 0}
        self._withheld_w = 0.0
        self._next_hist_save = 0.0
        self._next_store_save = 0.0
        self._sun_was_up: bool | None = None
        self.pv_check: dict[str, Any] | None = None

    async def async_setup(self) -> None:
        raw = await self._history_store.async_load() or {}
        self.history = HistoryData(raw)
        if not raw.get("samples"):
            # Minute samples live in one store per day (only today's is rewritten).
            today = dt_util.now()
            for i in range(SAMPLE_DAYS + 1):
                key = day_key(today - timedelta(days=i))
                data = await self._sample_store(key).async_load()
                if data and data.get("rows"):
                    self.history.samples[key] = data["rows"]
        counters = raw.get("counters")
        if counters and self.store.settings.get("backfill_enabled", True):
            self._backfill = counters
        self.history.counters = counters or {}
        await self.prices.async_load()
        self.history.seal_legacy_days(float(self.store.settings.get("price_import", 0.3)),
                                      float(self.store.settings.get("price_export", 0.04)))
        if not self.history.months:
            self.history.refresh_months(None)
        rt = self.store.runtime
        self.peak = PeakTracker.from_dict(rt.get("peak"))
        for lid, data in rt.get("loads", {}).items():
            self.runtimes[lid] = LoadRuntime.from_dict(data)
        self._was_night = rt.get("was_night")
        for lid, data in rt.get("ev_capacity", {}).items():
            self._ev_capacity[lid] = CapacityLearner.from_dict(data)
        self.planning.load(rt.get("planning"))
        self.planning.price_source = lambda slots: self.prices.slot_import_prices(self._eff_settings, slots)
        self._eff_settings: dict[str, Any] = dict(self.store.settings)
        self.stats.load(rt.get("stats"))
        await self.stats.async_prime()
        if self._backfill is not None:
            self.stats.hold()
        self.rebuild_drivers()

    def rebuild_drivers(self) -> None:
        old = self.drivers
        self.drivers = {cfg["id"]: make_driver(self.hass, cfg) for cfg in self.store.loads}
        for lid, drv in old.items():
            if lid not in self.drivers:
                # A removed battery must not stay in remote control.
                self.hass.async_create_task(drv.async_close())
        for lid in list(self.runtimes):
            if self.store.get_load(lid) is None:
                del self.runtimes[lid]

    async def async_shutdown_save(self) -> None:
        for drv in self.drivers.values():
            await drv.async_close()
        self._persist_runtime()
        await self.store.async_save()
        await self._history_store.async_save(self.history.to_dict())
        days = self._pending_sample_days | self.history.sample_dirty
        self.history.sample_dirty.clear()
        self._pending_sample_days.clear()
        for key in days:
            if key in self.history.samples:
                await self._sample_store(key).async_save({"rows": self.history.samples[key]})
        await self.prices.async_save()

    # ------------------------------------------------------------- storage

    def _sample_store(self, key: str) -> Store[dict]:
        store = self._sample_stores.get(key)
        if store is None:
            store = self._sample_stores[key] = Store(self.hass, STORAGE_VERSION, f"{SAMPLES_STORAGE_PREFIX}{key}")
        return store

    def _save_history(self, delay: float = HISTORY_SAVE_DELAY) -> None:
        self.history.dirty = False
        self._history_store.async_delay_save(self.history.to_dict, delay)
        for key in list(self.history.sample_dirty):
            self._pending_sample_days.add(key)
            self._sample_store(key).async_delay_save(lambda key=key: {"rows": self.history.samples.get(key, [])}, delay)
        self.history.sample_dirty.clear()
        for key in list(self.history.removed_sample_days):
            self._pending_sample_days.discard(key)
            self.hass.async_create_task(self._sample_store(key).async_remove())
            self._sample_stores.pop(key, None)
        self.history.removed_sample_days.clear()

    async def async_request_refresh(self) -> None:
        """Settings, loads or modes changed: plan again on the next cycle."""
        self.planning.dirty = True
        await super().async_request_refresh()

    def remove_load_history(self, load_id: str) -> None:
        self.history.remove_load(load_id)
        self._save_history(5)

    # ------------------------------------------------------------- history tools

    async def async_recompute_day(self, key: str) -> dict[str, Any] | None:
        """Replace a day's house totals with the recorder's hourly statistics."""
        hours = await day_from_recorder(self.hass, self.store.settings, key)
        if not hours:
            return None
        day = self.history.days.get(key, {})
        old = day.get("money")
        money = {"import_eur": 0.0, "export_eur": 0.0, "solar_eur": 0.0, "pv_spot": 0.0, "pv_spot_kwh": 0.0,
                 "imp_spot": 0.0, "imp_spot_kwh": 0.0, "final": True, "source": "recorder"}
        pv = imp = exp = 0.0
        for ts, p, i, e in hours:
            local = dt_util.as_local(dt_util.utc_from_timestamp(ts))
            price = self._price_at(local, old)
            self_kwh = max(0.0, p - e)
            pv, imp, exp = pv + p, imp + i, exp + e
            money["import_eur"] += i * price.import_price
            money["export_eur"] += e * price.export_price
            money["solar_eur"] += self_kwh * price.import_price + e * price.export_price
            if price.spot is not None:
                money["pv_spot"] += p * price.spot
                money["pv_spot_kwh"] += p
                money["imp_spot"] += i * price.spot
                money["imp_spot_kwh"] += i
            money["final"] = money["final"] and price.final
        self.history.set_house_day(key, pv, imp, exp, money)
        self._save_history(5)
        return {"pv_kwh": round(pv, 3), "import_kwh": round(imp, 3), "export_kwh": round(exp, 3), "hours": len(hours)}

    def clear_day(self, key: str) -> bool:
        ok = self.history.clear_day(key)
        if ok:
            self._save_history(5)
        return ok

    def _price_at(self, local: datetime, booked: dict[str, Any] | None = None) -> PriceNow:
        """Price at a past moment: the month's booked price, else the present model at that time."""
        if booked and booked.get("price") and booked.get("source") not in ("fixed", "entity", "spot_quarter"):
            p = booked["price"]
            return PriceNow(float(p[0]), float(p[1]), spot=self.prices.spot.get(int(local.timestamp() - local.timestamp() % 900)),
                            final=bool(booked.get("final", True)), source="booked")
        return self.prices.current(self.store.settings, local)

    async def _async_backfill(self, now: float, settings: dict[str, Any]) -> None:
        """Energy that passed while SolarMind was not running, from the energy counters."""
        saved = self._backfill or {}
        current = read_counters(self.hass, settings)
        if current is None:
            if now - self._started < BACKFILL_WAIT_S:
                return  # counters not there yet: try again next cycle
            self.backfill_info = {"ts": now, "result": "no_counters"}
        else:
            start = float(saved.get("ts") or 0)
            delta = counter_delta(saved.get("values", {}), current, self._since_start)
            gap_end = self._started
            if start and gap_end - start >= 120 and any(v > 0.001 for v in delta.values()):
                profile = await power_profile(self.hass, settings, start, gap_end)
                parts: dict[float, list[float]] = {}
                for idx, key in enumerate(("pv", "imp", "exp")):
                    for ts, kwh in spread(delta.get(key, 0.0), start, gap_end, profile.get(key)):
                        parts.setdefault(ts, [0.0, 0.0, 0.0])[idx] += kwh
                for ts in sorted(parts):
                    p, i, e = parts[ts]
                    local = dt_util.as_local(dt_util.utc_from_timestamp(ts))
                    price = self.prices.current(settings, local)
                    self.history.add_house_energy(local, p, i, e, price)
                    self.stats.add(ts, self._money(price, p, i, e), live=False)
                self.history.refresh_months(sorted({day_key(dt_util.as_local(dt_util.utc_from_timestamp(t)))[:7] for t in parts}))
                self.backfill_info = {"ts": now, "result": "filled", "from": start, "to": gap_end,
                                      **{k: round(v, 3) for k, v in delta.items()}}
                _LOGGER.info("SolarMind: filled the gap %s - %s from the energy counters: %s",
                             dt_util.utc_from_timestamp(start), dt_util.utc_from_timestamp(gap_end), delta)
            else:
                self.backfill_info = {"ts": now, "result": "nothing"}
        self._backfill = None
        self.stats.release()

    @staticmethod
    def _money(price: PriceNow, pv_kwh: float, imp_kwh: float, exp_kwh: float) -> dict[str, float]:
        self_kwh = max(0.0, pv_kwh - exp_kwh)
        return {
            "import_cost": imp_kwh * price.import_price,
            "export_income": exp_kwh * price.export_price,
            "solar_saving": self_kwh * price.import_price + exp_kwh * price.export_price,
        }

    def _effective_settings(self, settings: dict[str, Any], local: datetime) -> dict[str, Any]:
        """Settings with what SolarMind learned or decided filled in (never saved)."""
        eff = dict(settings)
        if settings.get("forecast_factor_auto") and self.forecast_learned.get("factor"):
            eff["forecast_factor_pct"] = round(self.forecast_learned["factor"] * 100)
        eff["_vacation"] = vacation_active(settings, local)
        return eff

    def _sun(self) -> tuple[bool | None, float | None]:
        st = self.hass.states.get("sun.sun")
        if st is None:
            return None, None
        try:
            elev = float(st.attributes.get("elevation"))
        except (TypeError, ValueError):
            elev = None
        return st.state == "above_horizon", elev

    def _pv_stale_s(self, settings: dict[str, Any], local: datetime, now: float) -> float | None:
        ent = settings.get("pv_power_entity")
        st = self.hass.states.get(ent) if ent else None
        if st is None:
            return None
        up, elev = self._sun()
        daylight = (elev is not None and elev > 10) if up is not None else 9 <= local.hour < 16
        if not daylight:
            return None
        if st.state in ("unavailable", "unknown"):
            return now - st.last_changed.timestamp()
        last = getattr(st, "last_reported", None) or st.last_updated
        return now - last.timestamp()

    def _check_issues(self, now: float) -> None:
        if now - self._started < ISSUE_GRACE_S or now - self._last_issue_check < ISSUE_CHECK_S:
            return
        self._last_issue_check = now
        try:
            missing = missing_entities(self.hass, self.store.settings, self.store.loads)
            self._issue_ids = sync_missing(self.hass, missing, self._issue_ids)
            settings = self.store.settings
            price_error = settings.get("price_mode") == PRICE_SPOT and self.prices.last_error in ("nordpool_missing", "spot_entity_missing")
            set_issue(self.hass, "price_source", price_error)
        except Exception:
            _LOGGER.exception("SolarMind: checking repairs failed")

    def settings_changed(self) -> None:
        """Re-check the repairs and the prices soon after a settings change."""
        self._last_issue_check = 0.0
        self.sign_watch.reset()
        set_issue(self.hass, "grid_sign", False)
        self.prices._last_refresh = 0.0
        self.prices._provisional = None

    # ------------------------------------------------------------- measuring

    def _read_grid(self) -> float | None:
        s = self.store.settings
        if s.get("grid_mode") == "split":
            imp = read_float(self.hass, s.get("grid_import_entity"), to_watts=True)
            exp = read_float(self.hass, s.get("grid_export_entity"), to_watts=True)
            if imp is None and exp is None:
                return None
            return (imp or 0.0) - (exp or 0.0)
        value = read_float(self.hass, s.get("grid_power_entity"), to_watts=True)
        if value is None:
            return None
        if s.get("grid_sign") == GRID_SIGN_EXPORT_POSITIVE:
            value = -value
        return value

    # ------------------------------------------------------------ the loop

    async def _async_update_data(self) -> dict[str, Any]:
        stored = self.store.settings
        now = time.time()
        local = dt_util.now()
        dt_s = 0.0 if self._last_ts is None else now - self._last_ts
        self._last_ts = now
        settings = self._eff_settings = self._effective_settings(stored, local)
        if stored.get("vacation_enabled") and stored.get("vacation_until") and str(stored["vacation_until"])[:10] <= local.strftime("%Y-%m-%d"):
            self.hass.async_create_task(self.store.async_update_settings({"vacation_enabled": False}))
        if self._backfill is not None:
            await self._async_backfill(now, stored)
        if self.prices.due(now):
            self.hass.async_create_task(self.prices.async_refresh(stored, self.history))
        price = self.price_now = self.prices.current(stored, local)
        cheap = bool(stored.get("negative_price_on")) and price.import_price <= float(stored.get("negative_price_threshold") or 0.0)

        grid = self._read_grid()
        pv = read_float(self.hass, settings.get("pv_power_entity"), to_watts=True)
        forecast_tomorrow = read_float(self.hass, settings.get("pv_forecast_tomorrow_entity"))
        voltage = float(settings.get("voltage", 230))

        loads = [cfg for cfg in self.store.loads]
        for cfg in loads:
            if cfg["id"] not in self.drivers or self.drivers[cfg["id"]].cfg is not cfg:
                self.drivers[cfg["id"]] = make_driver(self.hass, cfg)
        states: dict[str, LoadState] = {}
        for cfg in loads:
            try:
                states[cfg["id"]] = await self.drivers[cfg["id"]].async_read()
            except Exception:
                _LOGGER.exception("Reading load %s failed", cfg.get("name"))
                states[cfg["id"]] = LoadState(available=False)

        # Night window transitions
        is_night = in_window(local, settings.get("night_start", "22:00"), settings.get("night_end", "07:00"))
        site = SiteState(
            now=now,
            grid_w=grid if grid is not None else 0.0,
            in_night=is_night,
            forecast_tomorrow_kwh=forecast_tomorrow,
            voltage=voltage,
            cheap_grid=cheap,
            vacation=settings["_vacation"],
        )
        day_ended = not is_night and self._was_night is True
        if is_night and self._was_night is not True:
            for cfg in loads:
                rt = self.runtimes.setdefault(cfg["id"], LoadRuntime())
                rt.night_kwh = 0.0
                rt.night_needed = evaluate_night_need(cfg, states[cfg["id"]], rt, site)
        elif day_ended:
            for cfg in loads:
                rt = self.runtimes.setdefault(cfg["id"], LoadRuntime())
                rt.solar_kwh_day = 0.0
                rt.night_needed = None
        elif self._was_night is None and is_night:
            for cfg in loads:
                rt = self.runtimes.setdefault(cfg["id"], LoadRuntime())
                if rt.night_needed is None:
                    rt.night_needed = evaluate_night_need(cfg, states[cfg["id"]], rt, site)
        self._was_night = is_night

        # Capacity tariff peak guard
        import_w = max(0.0, grid or 0.0)
        if self.peak.last_ts is None:
            self.peak.resume(now, import_w)
        self.peak.update(now, import_w, month_key_of(local), self._withheld_w)
        if settings.get("peak_guard_enabled", True) and grid is not None:
            site.grid_budget_w = self.peak.budget_w(now, settings)
        finished = self.peak.pop_finished()
        if finished:
            self.history.add_quarters(finished, lambda ts: dt_util.as_local(dt_util.utc_from_timestamp(ts)))
        for start, avg in self.peak.pop_unguarded():
            self.history.add_unguarded_peak(day_key(dt_util.as_local(dt_util.utc_from_timestamp(start))), avg)

        if grid is None:
            # Without a grid measurement we cannot judge surplus: keep everything as it is.
            result_decisions = [Decision(cfg["id"], None, reason="unavailable") for cfg in loads]
            base_w = surplus_w = 0.0
            headroom = INF
        else:
            while self._base_hist and now - self._base_hist[0][0] > BASE_AVG_S:
                self._base_hist.popleft()
            if self._base_hist:
                site.base_avg_w = sum(b for _, b in self._base_hist) / len(self._base_hist)
            house_today = self.history.days.get(local.strftime("%Y-%m-%d"), {}).get("house", {})
            remaining = remaining_today(
                read_float(self.hass, settings.get("pv_forecast_remaining_entity")),
                read_float(self.hass, settings.get("pv_forecast_today_entity")),
                house_today.get("pv_kwh") if settings.get("pv_power_entity") else None,
            )
            self.plan = make_plan(settings, loads, states, self.runtimes, remaining, is_night, self.plan)
            site.ev_floor_paused = self.plan.ev_floor_paused
            order = apply_order(loads, self.plan)
            self._update_planning(now, local, settings, order, states, forecast_tomorrow, house_today, voltage)
            site.plan_grid_w = self.planning.controls(settings, now)
            result = allocate(site, order, states, self.runtimes)
            for dec in result.decisions:
                self.planning.label(dec, now)
                cfg = self.store.get_load(dec.load_id)
                if site.vacation and dec.reason == R_NO_SURPLUS and cfg and cfg["type"] == LOAD_SWITCH and cfg.get("mode") == MODE_SOLAR_NIGHT:
                    dec.reason = R_VACATION  # waiting for sun only: no night top-up while away
            by_id = {d.load_id: d for d in result.decisions}
            result_decisions = [by_id[cfg["id"]] for cfg in loads]
            base_w, surplus_w, headroom = result.base_w, result.surplus_w, result.grid_headroom_w
            self._base_hist.append((now, base_w))

        self._withheld_w = sum(withheld_power(cfg, dec, voltage) for cfg, dec in zip(loads, result_decisions, strict=True))

        # A battery SolarMind cannot steer (disabled, no grid reading, master switch off)
        # goes back to the inverter's own control instead of keeping its last setpoint.
        control_on = settings.get("enabled", True) and grid is not None
        for i, cfg in enumerate(loads):
            if cfg["type"] == LOAD_BATTERY and (not control_on or not cfg.get("enabled", True)) and states[cfg["id"]].available:
                result_decisions[i] = Decision(cfg["id"], False, reason=result_decisions[i].reason)
                if not control_on:
                    try:
                        await self.drivers[cfg["id"]].async_apply(states[cfg["id"]], result_decisions[i])
                    except Exception:
                        _LOGGER.exception("Releasing battery %s failed", cfg.get("name"))

        # Apply
        if control_on:
            for cfg, dec in zip(loads, result_decisions, strict=True):
                st = states[cfg["id"]]
                if not st.available:
                    continue
                rt = self.runtimes[cfg["id"]]
                try:
                    if dec.on and dec.current_a is not None and st.current_a is not None and int(round(st.current_a)) != dec.current_a:
                        rt.last_current_change_ts = now
                    if await self.drivers[cfg["id"]].async_apply(st, dec):
                        rt.last_switch_ts = now
                except Exception:
                    _LOGGER.exception("Controlling load %s failed", cfg.get("name"))

        # Energy accounting: managed loads get solar first after the house base load.
        # A discharging battery is not solar: what it delivers counts like grid import.
        powers = {c["id"]: actual_power(c, states[c["id"]], voltage) if states[c["id"]].available else 0.0 for c in loads}
        managed_total = sum(powers.values())
        consumers = sum(max(0.0, p) for p in powers.values())
        discharge_total = sum(-p for p in powers.values() if p < 0)
        grid_for_managed = min(consumers, max(0.0, grid or 0.0) + discharge_total)
        solar_frac = 1.0 - (grid_for_managed / consumers) if consumers > 0 else 0.0
        samples: dict[str, LoadSample] = {}
        loads_live: dict[str, Any] = {}
        for cfg, dec in zip(loads, result_decisions, strict=True):
            st = states[cfg["id"]]
            rt = self.runtimes.setdefault(cfg["id"], LoadRuntime())
            signed_p = powers[cfg["id"]]
            p = max(0.0, signed_p)
            discharge_p = max(0.0, -signed_p)
            solar_p = p * solar_frac
            if dt_s > 0:
                rt.solar_kwh_day += solar_p * dt_s / 3.6e6
                if is_night:
                    rt.night_kwh += p * dt_s / 3.6e6
            value = st.soc if cfg["type"] in (LOAD_EV, LOAD_BATTERY) else st.temperature
            samples[cfg["id"]] = LoadSample(
                power_w=p, solar_w=solar_p, on=st.is_on, reason=dec.reason, value=value, plugged=st.plugged, soc=st.soc,
                discharge_w=discharge_p,
            )
            loads_live[cfg["id"]] = {
                "available": st.available,
                "is_on": st.is_on,
                "power_w": round(signed_p, 1),
                "solar_w": round(solar_p, 1),
                "current_a": st.current_a,
                "target_current_a": dec.current_a,
                "soc": st.soc,
                "temperature": st.temperature,
                "plugged": st.plugged,
                "reason": dec.reason,
                "wants_on": dec.on,
                "allocated_w": round(dec.allocated_w, 1),
                "is_full": rt.is_full,
                "night_needed": rt.night_needed,
                "solar_kwh_day": round(rt.solar_kwh_day, 3),
                "night_kwh": round(rt.night_kwh, 3),
                "last_hot_ts": rt.last_hot_ts or None,
                "car_state": st.car_state,
                "driver_error": getattr(self.drivers.get(cfg["id"]), "last_error", None),
            }
            plan = self.planning.plan
            learner = self.planning.learners.get(cfg["id"])
            loads_live[cfg["id"]]["plan"] = plan.loads.get(cfg["id"]) if plan else None
            loads_live[cfg["id"]]["plan_active"] = self.planning.active
            loads_live[cfg["id"]]["need_learned_kwh"] = (
                round(learner.learned_kwh, 2) if learner and learner.learned_kwh else None
            )
            if cfg["type"] == LOAD_EV:
                loads_live[cfg["id"]].update(self._ev_eta(cfg, st, p, now, dt_s, voltage))
            elif cfg["type"] == LOAD_BATTERY:
                loads_live[cfg["id"]].update(battery_live(cfg, st, dec))
        if grid is not None and dt_s > 0:
            self.history.record(local, dt_s, pv, grid, samples, price=price)
            pv_kwh = max(0.0, pv or 0.0) * min(dt_s, 120.0) / 3.6e6
            imp_kwh = max(0.0, grid) * min(dt_s, 120.0) / 3.6e6
            exp_kwh = max(0.0, -grid) * min(dt_s, 120.0) / 3.6e6
            self.stats.add(now, self._money(price, pv_kwh, imp_kwh, exp_kwh))
            if self._backfill is not None:
                for k, v in (("pv", pv_kwh), ("imp", imp_kwh), ("exp", exp_kwh)):
                    self._since_start[k] += v
            else:
                counters = read_counters(self.hass, stored)
                if counters:
                    self.history.counters = {"ts": now, "values": counters}
            # The house would use less than nothing: the grid sign (or the PV sensor) is wrong.
            if pv is not None:
                bat = sum(p for c, p in powers.items() if (cfg := self.store.get_load(c)) and cfg["type"] == LOAD_BATTERY)
                verdict = self.sign_watch.update(now, pv + grid - bat)
                if verdict is not None:
                    set_issue(self.hass, "grid_sign", verdict)
        self.planning.learn(loads, self.runtimes, powers, dt_s, day_ended)
        self._track_forecast(stored, local, now, is_night)
        self._check_issues(now)

        today = local.strftime("%Y-%m-%d")
        if today != self._last_prune_day:
            self._last_prune_day = today
            self.history.prune(local)
            self.history.refresh_months([today[:7], (local.replace(day=1) - timedelta(days=1)).strftime("%Y-%m")])
            self.forecast_learned = learned_forecast_factor(self.history.days, today)
        if now - self._last_months >= MONTHS_REFRESH_S:
            self._last_months = now
            self.history.refresh_months([today[:7]])
            self.savings = savings_overview(self.history.months, stored, local)
        day = self.history.days.get(today, {"loads": {}, "house": {}})
        for lid, live in loads_live.items():
            d = day["loads"].get(lid, {})
            live["kwh_today"] = round(d.get("kwh", 0.0), 3)
            live["solar_kwh_today"] = round(d.get("solar_kwh", 0.0), 3)
            live["runtime_today_s"] = round(d.get("runtime_s", 0.0))
            live["saving_today"] = round(d.get("saving_eur", 0.0), 3)
            if "discharge_kwh" in d:
                live["discharge_kwh_today"] = round(d["discharge_kwh"], 3)

        self.live = {
            "site": {
                "available": grid is not None,
                "enabled": settings.get("enabled", True),
                "grid_w": grid,
                "pv_w": pv,
                "base_w": round(base_w, 1),
                "surplus_w": round(surplus_w, 1),
                "managed_w": round(managed_total, 1),
                "grid_headroom_w": None if headroom == INF else round(headroom, 1),
                "grid_budget_w": None if site.grid_budget_w == INF else round(site.grid_budget_w, 1),
                "in_night": is_night,
                "quarter_average_w": round(self.peak.current_average_w(now), 1),
                "quarter_projected_w": round(self.peak.projected_w(now), 1),
                "peak_limit_w": round(self.peak.limit_w(settings), 1),
                "month_peak_w": round(self.peak.month_peak_w, 1),
                "month_peak_ts": self.peak.month_peak_ts or None,
                "forecast_tomorrow_kwh": forecast_tomorrow,
                "forecast": self.plan.to_dict(),
                "plan": self._plan_live(),
                "today": day.get("house", {}),
                "money_today": day.get("money", {}),
                "price": price.to_dict(),
                "currency": self.hass.config.currency,
                "cheap": cheap,
                "vacation": settings["_vacation"],
                "savings": self.savings,
                "forecast_factor": {**self.forecast_learned, "used_pct": settings.get("forecast_factor_pct"),
                                    "auto": bool(stored.get("forecast_factor_auto"))},
                "pv_stale_s": self._pv_stale_s(stored, local, now),
                "pv_check": self.pv_check,
                "peak_withheld_w": round(self._withheld_w),
                "capacity_month_eur": round(capacity_cost(self.peak.month_peak_w, stored), 2),
                "backfill": self.backfill_info or None,
            },
            "loads": loads_live,
            "order": [cfg["id"] for cfg in loads],
        }

        self._notify(now, loads, settings)
        self._persist_runtime()
        # Store.async_delay_save postpones a pending write when called again with a later
        # time: schedule once per period, else nothing is written until Home Assistant stops.
        if now >= self._next_store_save:
            self._next_store_save = now + 60
            self.store.schedule_save(60)
        if (self.history.dirty or self.history.sample_dirty or self.history.removed_sample_days) and now >= self._next_hist_save:
            self._next_hist_save = now + HISTORY_SAVE_DELAY
            self._save_history()
        self._notify_ws()
        return self.live

    def _track_forecast(self, settings: dict[str, Any], local: datetime, now: float, is_night: bool) -> None:
        """Keep the morning forecast per day, and compare it with the production at sunset."""
        key = day_key(local)
        fc = read_float(self.hass, settings.get("pv_forecast_today_entity"))
        house = self.history.days.get(key, {}).get("house", {})
        if fc is not None and (local.hour < FORECAST_CAPTURE_HOUR or "forecast_kwh" not in house):
            self.history.set_forecast(key, fc)
        up, _ = self._sun()
        if up is None:
            up = not is_night
        if self._sun_was_up and not up and settings.get("pv_power_entity"):
            h = self.history.days.get(key, {}).get("house", {})
            self.pv_check = {"day": key, "pv_kwh": round(h.get("pv_kwh", 0.0), 2), "forecast_kwh": h.get("forecast_kwh")}
        self._sun_was_up = up

    def ev_capacity_kwh(self, cfg: dict[str, Any]) -> float | None:
        learner = self._ev_capacity.get(cfg["id"])
        return cfg.get("ev_battery_kwh") or (learner.learned_kwh or learner.guess_kwh if learner else None)

    def _update_planning(
        self,
        now: float,
        local: datetime,
        settings: dict[str, Any],
        order: list[dict[str, Any]],
        states: dict[str, LoadState],
        forecast_tomorrow: float | None,
        house_today: dict[str, Any],
        voltage: float,
    ) -> None:
        limit = self.peak.limit_w(settings) if settings.get("peak_guard_enabled", True) else None
        try:
            plan = self.planning.update(
                now, local, settings, order, states, self.runtimes,
                {c["id"]: self.ev_capacity_kwh(c) for c in order if c["type"] == LOAD_EV},
                forecast_tomorrow, house_today.get("pv_kwh") if settings.get("pv_power_entity") else None,
                limit, self.history, voltage,
            )
        except Exception:
            _LOGGER.exception("SolarMind: planning failed")
            self.planning.plan = None
            return
        if plan is not None and plan.slots:
            self.history.add_prediction(plan.slots[0], plan.pv_w[0], plan.base_w[0])

    def _plan_live(self) -> dict[str, Any] | None:
        plan = self.planning.plan
        if plan is None:
            return None
        return {
            "created": plan.created,
            "active": self.planning.active,
            "loads": plan.loads,
            "pv_source": self.planning.info.get("pv_source"),
        }

    def _ev_eta(self, cfg: dict[str, Any], st: LoadState, power_w: float, now: float, dt_s: float, voltage: float) -> dict[str, Any]:
        """Time to 100 % (and to the car's charge limit) at the current charging power."""
        lid = cfg["id"]
        avg = self._ev_power.setdefault(lid, PowerAverager())
        learner = self._ev_capacity.setdefault(lid, CapacityLearner())
        charging = st.available and st.is_on and power_w >= MIN_CHARGING_W
        if charging:
            avg.add(now, power_w)
        else:
            avg.reset()
        if st.available:
            learner.update(st.soc, st.plugged, power_w * dt_s / 3.6e6 if charging else 0.0)
        capacity = cfg.get("ev_battery_kwh") or learner.learned_kwh
        source = "set" if cfg.get("ev_battery_kwh") else "learned" if capacity else None
        if not capacity and charging:
            # Until we learned it: derive it from the car's own time-to-limit estimate.
            guess = capacity_from_car_estimate(st.soc, st.charge_limit, st.car_time_to_limit_h, avg.average())
            if guess:
                learner.guess_kwh = guess
        if not capacity and learner.guess_kwh:
            capacity, source = learner.guess_kwh, "car"
        out: dict[str, Any] = {
            "battery_kwh": round(capacity, 1) if capacity else None,
            "battery_kwh_source": source,
            "battery_kwh_learned": round(learner.learned_kwh, 1) if learner.learned_kwh else None,
            "charge_limit": st.charge_limit,
            "eta_full_s": None,
            "eta_limit_s": None,
            "eta_estimated": False,
            "eta_source": None,
        }
        if not st.available or st.soc is None or st.plugged is False:
            return out
        limit = st.charge_limit if st.charge_limit is not None and st.soc < st.charge_limit else None
        car_s = st.car_time_to_limit_h * 3600 if charging and limit and st.car_time_to_limit_h else None
        if car_s:
            # The car's own estimate (Tesla) is the most accurate for the part up to its limit.
            out["eta_source"] = "car"
            if limit < 100:
                out["eta_limit_s"] = round(car_s)
                rest = time_to_soc_s(limit, 100.0, capacity, avg.average() or power_w) if capacity else None
                out["eta_full_s"] = None if rest is None else round(car_s + rest)
            else:
                out["eta_full_s"] = round(car_s)
            return out
        if not capacity:
            return out
        out["eta_source"] = "calc"
        power = avg.average() if charging else None
        if power is None:
            # Paused: estimate at the minimum the car would charge with.
            wpa = voltage * max(1, int(cfg.get("ev_phases", 1)))
            min_w = cfg.get("ev_min_power_w") if cfg.get("mode") == "solar" else None
            power = max(float(min_w or 0), cfg.get("ev_min_current", 6) * wpa)
            if cfg.get("mode") == "on":
                power = ev_on_current(cfg) * wpa  # "On" charges at the chosen current
            out["eta_estimated"] = True
        full = time_to_soc_s(st.soc, 100.0, capacity, power)
        out["eta_full_s"] = None if full is None else round(full)
        if limit is not None and limit < 100:
            lim = time_to_soc_s(st.soc, limit, capacity, power)
            out["eta_limit_s"] = None if lim is None else round(lim)
        return out

    def _notify(self, now: float, loads: list[dict[str, Any]], settings: dict[str, Any]) -> None:
        try:
            messages = self.notifier.update(now, self.live, loads, settings)
        except Exception:
            _LOGGER.exception("SolarMind: evaluating notifications failed")
            return
        if messages and notify_targets(settings):
            self.hass.async_create_task(async_send(self.hass, settings, messages))

    def _persist_runtime(self) -> None:
        self.store.runtime = {
            "peak": self.peak.to_dict(),
            "was_night": self._was_night,
            "loads": {lid: rt.to_dict() for lid, rt in self.runtimes.items()},
            "planning": self.planning.to_dict(),
            "ev_capacity": {
                lid: c.to_dict() for lid, c in self._ev_capacity.items() if self.store.get_load(lid) is not None
            },
            "stats": self.stats.to_dict(),
        }

    # --------------------------------------------------- websocket live feed

    @callback
    def add_ws_listener(self, cb: Any) -> Any:
        self._listeners_ws.add(cb)

        @callback
        def _remove() -> None:
            self._listeners_ws.discard(cb)

        return _remove

    @callback
    def _notify_ws(self) -> None:
        for cb in list(self._listeners_ws):
            try:
                cb(self.live)
            except Exception:
                _LOGGER.debug("Live listener failed", exc_info=True)
