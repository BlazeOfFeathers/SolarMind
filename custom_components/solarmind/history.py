"""History and analytics data for SolarMind.

Kept in one JSON document (Home Assistant Store) with three parts:

* ``samples``: one row per minute with PV, grid and per-load power, for the timeline.
* ``days``: daily totals per load and for the house, kept long term.
* ``quarters``: 15-minute average import per day, for the capacity tariff view.
* ``sessions``: EV charging sessions (plug in to plug out).
* ``months``: monthly totals (energy and money), kept for good: lifetime savings.

Money is booked per day at the price of the moment (``money`` per day, ``saving_eur``
and ``cost_eur`` per load), so changing a price later does not rewrite the past. A
month priced at a monthly average (variable contract) is priced again with
:meth:`HistoryData.reprice_month` once the average is known.

The minute samples are saved per day in their own store (see the coordinator);
``sample_dirty`` tells which days changed.

This module has no Home Assistant imports.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any

SAMPLE_DAYS = 14
DAY_KEEP_DAYS = 800
QUARTER_KEEP_DAYS = 400
SESSION_KEEP = 300


def day_key(dt: datetime) -> str:
    return dt.strftime("%Y-%m-%d")


@dataclass
class _LoadAcc:
    energy_ws: float = 0.0
    solar_ws: float = 0.0
    seconds: float = 0.0
    reason: str = "idle"
    on: bool = False
    value: float | None = None  # temperature or SoC


@dataclass
class _MinuteAcc:
    minute_ts: float = 0.0
    seconds: float = 0.0
    pv_ws: float = 0.0
    grid_ws: float = 0.0
    loads: dict[str, _LoadAcc] = field(default_factory=dict)


@dataclass
class LoadSample:
    power_w: float
    solar_w: float
    on: bool
    reason: str
    value: float | None = None
    plugged: bool | None = None
    soc: float | None = None
    discharge_w: float = 0.0  # battery only


class HistoryData:
    def __init__(self, data: dict[str, Any] | None = None) -> None:
        data = data or {}
        self.samples: dict[str, list[list[Any]]] = data.get("samples", {})
        self.days: dict[str, dict[str, Any]] = data.get("days", {})
        self.quarters: dict[str, list[list[float]]] = data.get("quarters", {})
        self.sessions: list[dict[str, Any]] = data.get("sessions", [])
        self.open_sessions: dict[str, dict[str, Any]] = data.get("open_sessions", {})
        # Planner: what was predicted per quarter (start_ts -> [pv W, house W]), for "predicted vs measured"
        self.predictions: dict[str, list[float]] = data.get("predictions", {})
        self.months: dict[str, dict[str, Any]] = data.get("months", {})
        # Energy counter readings at the last recorded cycle: {"ts": .., "values": {"pv": kWh, ...}}
        self.counters: dict[str, Any] = data.get("counters", {})
        self._acc = _MinuteAcc()
        self._last_on: dict[str, bool] = {}
        self.dirty = False
        # Days whose minute samples changed since the last save (stored per day).
        self.sample_dirty: set[str] = set(self.samples) if data.get("samples") else set()
        self.removed_sample_days: set[str] = set()

    def to_dict(self, include_samples: bool = False) -> dict[str, Any]:
        out = {
            "days": self.days,
            "quarters": self.quarters,
            "sessions": self.sessions,
            "open_sessions": self.open_sessions,
            "predictions": self.predictions,
            "months": self.months,
            "counters": self.counters,
        }
        if include_samples:
            out["samples"] = self.samples
        return out

    def last_sample_ts(self) -> float | None:
        for key in sorted(self.samples, reverse=True):
            if self.samples[key]:
                return float(self.samples[key][-1][0]) + 60
        return None

    def add_prediction(self, slot_ts: float, pv_w: float, base_w: float) -> None:
        """Keep the prediction for a quarter as it was made at its start (first one wins)."""
        key = str(int(slot_ts))
        if key not in self.predictions:
            self.predictions[key] = [round(pv_w), round(base_w)]
            self.dirty = True

    def prediction_rows(self, start_ts: float, end_ts: float) -> list[list[float]]:
        return sorted([int(k), v[0], v[1]] for k, v in self.predictions.items() if start_ts <= int(k) < end_ts)

    # ------------------------------------------------------------------ record

    def record(
        self,
        local_now: datetime,
        dt_s: float,
        pv_w: float | None,
        grid_w: float,
        loads: dict[str, LoadSample],
        price: Any = None,
    ) -> None:
        """Add one control cycle of ``dt_s`` seconds.

        ``price`` (a :class:`tariff.PriceNow`) books the money of this cycle.
        """
        ts = local_now.timestamp()
        minute = ts - (ts % 60)
        if self._acc.minute_ts and minute != self._acc.minute_ts:
            self._flush(local_now)
        if not self._acc.minute_ts or minute != self._acc.minute_ts:
            self._acc = _MinuteAcc(minute_ts=minute)

        dt_s = max(0.0, min(dt_s, 120.0))
        a = self._acc
        a.seconds += dt_s
        a.pv_ws += (pv_w or 0.0) * dt_s
        a.grid_ws += grid_w * dt_s

        day = self._day(day_key(local_now))
        house = day["house"]
        pv_kwh = max(0.0, pv_w or 0.0) * dt_s / 3.6e6
        imp_kwh = max(0.0, grid_w) * dt_s / 3.6e6
        exp_kwh = max(0.0, -grid_w) * dt_s / 3.6e6
        self_kwh = max(0.0, pv_kwh - exp_kwh)
        if "self_kwh" not in house:  # day started before this version
            house["self_kwh"] = max(0.0, house["pv_kwh"] - house["export_kwh"])
        house["pv_kwh"] += pv_kwh
        house["import_kwh"] += imp_kwh
        house["export_kwh"] += exp_kwh
        house["self_kwh"] += self_kwh
        if price is not None:
            self._book_house(day, price, pv_kwh, imp_kwh, exp_kwh, self_kwh)

        for lid, s in loads.items():
            la = a.loads.setdefault(lid, _LoadAcc())
            la.energy_ws += (s.power_w - s.discharge_w) * dt_s
            la.solar_ws += s.solar_w * dt_s
            la.seconds += dt_s
            la.reason = s.reason
            la.on = la.on or s.on
            la.value = s.value

            d = day["loads"].setdefault(lid, _empty_load_day())
            kwh = s.power_w * dt_s / 3.6e6
            solar = min(kwh, s.solar_w * dt_s / 3.6e6)
            d["kwh"] += kwh
            d["solar_kwh"] += solar
            discharge = s.discharge_w * dt_s / 3.6e6
            if s.discharge_w > 0 or "discharge_kwh" in d:
                d["discharge_kwh"] = d.get("discharge_kwh", 0.0) + discharge
            if price is not None:
                cost, saving = _load_money(kwh, solar, discharge if "discharge_kwh" in d else None,
                                           price.import_price, price.export_price)
                d["cost_eur"] = d.get("cost_eur", 0.0) + cost
                d["saving_eur"] = d.get("saving_eur", 0.0) + saving
            if s.on and s.power_w > 1:
                d["runtime_s"] += dt_s
            was_on = self._last_on.get(lid)
            if s.on and was_on is False:
                d["starts"] += 1
            self._last_on[lid] = s.on
            if s.value is not None:
                d["max_value"] = s.value if d["max_value"] is None else max(d["max_value"], s.value)
                d["min_value"] = s.value if d["min_value"] is None else min(d["min_value"], s.value)
            d["reasons"][s.reason] = d["reasons"].get(s.reason, 0) + dt_s
            self._track_session(lid, s, ts, dt_s)
        self.dirty = True

    @staticmethod
    def _book_house(day: dict[str, Any], price: Any, pv_kwh: float, imp_kwh: float, exp_kwh: float, self_kwh: float) -> None:
        m = day.setdefault("money", _empty_money())
        m["import_eur"] += imp_kwh * price.import_price
        m["export_eur"] += exp_kwh * price.export_price
        m["solar_eur"] += self_kwh * price.import_price + exp_kwh * price.export_price
        if price.spot is not None:
            m["pv_spot"] += pv_kwh * price.spot
            m["pv_spot_kwh"] += pv_kwh
            m["imp_spot"] += imp_kwh * price.spot
            m["imp_spot_kwh"] += imp_kwh
        m["final"] = bool(price.final)
        m["source"] = price.source
        m.pop("estimated", None)

    # ------------------------------------------------------------ money

    def seal_legacy_days(self, price_import: float, price_export: float) -> int:
        """Days recorded before money was booked get it at the given prices (marked estimated)."""
        n = 0
        for day in self.days.values():
            if "money" not in day:
                _price_day(day, price_import, price_export, final=True)
                day["money"]["estimated"] = True
                day["money"]["source"] = "estimate"
                n += 1
        if n:
            self.refresh_months(None)
            self.dirty = True
        return n

    def reprice_month(self, mk: str, price_import: float, price_export: float, final: bool, source: str = "spot") -> int:
        """Price every day of month ``mk`` again at one import and one export price."""
        n = 0
        for key, day in self.days.items():
            if key.startswith(mk + "-"):
                spot = {k: day.get("money", {}).get(k, 0.0) for k in ("pv_spot", "pv_spot_kwh", "imp_spot", "imp_spot_kwh")}
                _price_day(day, price_import, price_export, final=final)
                day["money"].update(spot)
                day["money"]["source"] = source
                n += 1
        if n:
            self.refresh_months([mk])
            self.dirty = True
        return n

    def month_weights(self, mk: str) -> dict[str, float]:
        """Sums for weighted monthly averages: production and consumption times spot price."""
        w = {"pv_spot": 0.0, "pv_kwh": 0.0, "imp_spot": 0.0, "imp_kwh": 0.0}
        for key, day in self.days.items():
            if key.startswith(mk + "-"):
                m = day.get("money", {})
                w["pv_spot"] += m.get("pv_spot", 0.0)
                w["pv_kwh"] += m.get("pv_spot_kwh", 0.0)
                w["imp_spot"] += m.get("imp_spot", 0.0)
                w["imp_kwh"] += m.get("imp_spot_kwh", 0.0)
        return w

    def refresh_months(self, keys: list[str] | None) -> None:
        """(Re)build the monthly totals from the days. ``None``: every month with days."""
        months = sorted({k[:7] for k in self.days}) if keys is None else keys
        for mk in months:
            days = {k: v for k, v in self.days.items() if k.startswith(mk + "-")}
            if not days:
                continue
            old = self.months.get(mk)
            agg = month_totals(days)
            if old and old.get("days", 0) > agg["days"]:
                continue  # older days of this month were pruned: keep what we had
            self.months[mk] = agg
            self.dirty = True

    def set_forecast(self, key: str, kwh: float | None) -> None:
        if kwh is None:
            return
        house = self._day(key)["house"]
        if house.get("forecast_kwh") != round(kwh, 2):
            house["forecast_kwh"] = round(kwh, 2)
            self.dirty = True

    def add_unguarded_peak(self, key: str, avg_w: float) -> None:
        house = self._day(key)["house"]
        house["peak_unguarded_w"] = max(house.get("peak_unguarded_w", 0.0), round(avg_w, 1))
        self.dirty = True

    def add_house_energy(self, local: datetime, pv_kwh: float, imp_kwh: float, exp_kwh: float, price: Any = None) -> None:
        """Energy measured outside the control loop (restart gaps filled from the recorder)."""
        day = self._day(day_key(local))
        house = day["house"]
        self_kwh = max(0.0, pv_kwh - exp_kwh)
        if "self_kwh" not in house:
            house["self_kwh"] = max(0.0, house["pv_kwh"] - house["export_kwh"])
        house["pv_kwh"] += pv_kwh
        house["import_kwh"] += imp_kwh
        house["export_kwh"] += exp_kwh
        house["self_kwh"] += self_kwh
        house["backfilled_kwh"] = round(house.get("backfilled_kwh", 0.0) + pv_kwh + imp_kwh + exp_kwh, 4)
        if price is not None:
            self._book_house(day, price, pv_kwh, imp_kwh, exp_kwh, self_kwh)
        self.dirty = True

    def clear_day(self, key: str) -> bool:
        found = key in self.days or key in self.samples or key in self.quarters
        self.days.pop(key, None)
        self.quarters.pop(key, None)
        if self.samples.pop(key, None) is not None:
            self.removed_sample_days.add(key)
            self.sample_dirty.discard(key)
        if found:
            self.refresh_months([key[:7]])
            if not any(k.startswith(key[:7] + "-") for k in self.days):
                self.months.pop(key[:7], None)
            self.dirty = True
        return found

    def set_house_day(self, key: str, pv_kwh: float, imp_kwh: float, exp_kwh: float, money: dict[str, Any] | None) -> None:
        """Replace a day's house totals (recomputed from the recorder)."""
        day = self._day(key)
        house = day["house"]
        house.update(pv_kwh=pv_kwh, import_kwh=imp_kwh, export_kwh=exp_kwh, self_kwh=max(0.0, pv_kwh - exp_kwh))
        house["recomputed"] = True
        if money is not None:
            day["money"] = {**_empty_money(), **money}
        self.refresh_months([key[:7]])
        self.dirty = True

    def add_quarters(self, quarters: list[tuple[float, float]], tz_offset_of) -> None:
        """Store finished quarter averages. ``tz_offset_of(ts)`` returns a local datetime."""
        for start, avg in quarters:
            local = tz_offset_of(start)
            key = day_key(local)
            self.quarters.setdefault(key, []).append([start, round(avg, 1)])
            day = self._day(key)
            day["house"]["peak_w"] = max(day["house"]["peak_w"], round(avg, 1))
            self.dirty = True

    def _track_session(self, lid: str, s: LoadSample, ts: float, dt_s: float) -> None:
        if s.plugged is None:
            return
        sess = self.open_sessions.get(lid)
        if s.plugged and sess is None:
            self.open_sessions[lid] = {
                "load_id": lid,
                "start": ts,
                "end": None,
                "kwh": 0.0,
                "solar_kwh": 0.0,
                "soc_start": s.soc,
                "soc_end": s.soc,
            }
        elif s.plugged and sess is not None:
            sess["kwh"] += s.power_w * dt_s / 3.6e6
            sess["solar_kwh"] += s.solar_w * dt_s / 3.6e6
            if s.soc is not None:
                sess["soc_end"] = s.soc
                if sess["soc_start"] is None:
                    sess["soc_start"] = s.soc
        elif not s.plugged and sess is not None:
            sess["end"] = ts
            if sess["kwh"] > 0.05:
                self.sessions.append(sess)
                self.sessions = self.sessions[-SESSION_KEEP:]
            del self.open_sessions[lid]

    def _flush(self, local_now: datetime) -> None:
        a = self._acc
        if a.seconds <= 0:
            return
        start = datetime.fromtimestamp(a.minute_ts, tz=local_now.tzinfo)
        row_loads: dict[str, list[Any]] = {}
        for lid, la in a.loads.items():
            sec = la.seconds or a.seconds
            row_loads[lid] = [
                round(la.energy_ws / sec),
                round(la.solar_ws / sec),
                la.reason,
                1 if la.on else 0,
                None if la.value is None else round(la.value, 1),
            ]
        row = [int(a.minute_ts), round(a.pv_ws / a.seconds), round(a.grid_ws / a.seconds), row_loads]
        self.samples.setdefault(day_key(start), []).append(row)
        self.sample_dirty.add(day_key(start))
        self.dirty = True

    def _day(self, key: str) -> dict[str, Any]:
        day = self.days.get(key)
        if day is None:
            day = {
                "house": {"pv_kwh": 0.0, "import_kwh": 0.0, "export_kwh": 0.0, "self_kwh": 0.0, "peak_w": 0.0},
                "loads": {},
            }
            self.days[key] = day
        return day

    # ------------------------------------------------------------------- prune

    def prune(self, local_now: datetime) -> None:
        def cutoff(days: int) -> str:
            return day_key(local_now - timedelta(days=days))

        for store, keep in ((self.samples, SAMPLE_DAYS), (self.days, DAY_KEEP_DAYS), (self.quarters, QUARTER_KEEP_DAYS)):
            limit = cutoff(keep)
            for key in [k for k in store if k < limit]:
                del store[key]
                if store is self.samples:
                    self.removed_sample_days.add(key)
                    self.sample_dirty.discard(key)
                self.dirty = True
        oldest = (local_now - timedelta(days=SAMPLE_DAYS)).timestamp()
        for key in [k for k in self.predictions if int(k) < oldest]:
            del self.predictions[key]
            self.dirty = True

    def remove_load(self, lid: str) -> None:
        for key, rows in self.samples.items():
            for row in rows:
                if row[3].pop(lid, None) is not None:
                    self.sample_dirty.add(key)
        for day in self.days.values():
            day["loads"].pop(lid, None)
        self.sessions = [s for s in self.sessions if s.get("load_id") != lid]
        self.open_sessions.pop(lid, None)
        self.dirty = True

    # ------------------------------------------------------------------- query

    def timeline(self, start_ts: float, end_ts: float, load_id: str | None = None) -> dict[str, Any]:
        """Minute rows between two timestamps; optionally only one load."""
        out: list[list[Any]] = []
        for key in sorted(self.samples):
            for row in self.samples[key]:
                if start_ts <= row[0] < end_ts:
                    loads = row[3] if load_id is None else {load_id: row[3][load_id]} if load_id in row[3] else {}
                    out.append([row[0], row[1], row[2], loads])
        return {"columns": ["ts", "pv_w", "grid_w", "loads"], "load_columns": ["power_w", "solar_w", "reason", "on", "value"], "rows": out}

    def quarter_actuals(self, start_ts: float, end_ts: float) -> list[list[Any]]:
        """Measured average per quarter: [start_ts, pv W, house W (without managed loads), {load: W}]."""
        acc: dict[int, list[Any]] = {}
        for key in sorted(self.samples):
            for row in self.samples[key]:
                if not start_ts <= row[0] < end_ts:
                    continue
                q = int(row[0] - row[0] % 900)
                a = acc.setdefault(q, [0, 0.0, 0.0, {}])
                managed = sum((ld[0] or 0) for ld in row[3].values())
                a[0] += 1
                a[1] += row[1] or 0
                a[2] += max(0.0, (row[1] or 0) + (row[2] or 0) - managed)
                for lid, ld in row[3].items():
                    a[3][lid] = a[3].get(lid, 0.0) + max(0.0, ld[0] or 0)
        return [
            [q, round(a[1] / a[0]), round(a[2] / a[0]), {lid: round(w / a[0]) for lid, w in a[3].items()}]
            for q, a in sorted(acc.items())
        ]

    def day_totals(self, start_key: str, end_key: str) -> dict[str, dict[str, Any]]:
        return {k: v for k, v in sorted(self.days.items()) if start_key <= k <= end_key}

    def quarter_rows(self, start_key: str, end_key: str) -> dict[str, list[list[float]]]:
        return {k: v for k, v in sorted(self.quarters.items()) if start_key <= k <= end_key}

    def load_sessions(self, load_id: str | None = None) -> list[dict[str, Any]]:
        sess = [s for s in self.sessions if load_id is None or s.get("load_id") == load_id]
        sess += [s for s in self.open_sessions.values() if load_id is None or s.get("load_id") == load_id]
        return sess


def _empty_load_day() -> dict[str, Any]:
    return {
        "kwh": 0.0,
        "solar_kwh": 0.0,
        "runtime_s": 0.0,
        "starts": 0,
        "max_value": None,
        "min_value": None,
        "reasons": {},
    }


def _empty_money() -> dict[str, Any]:
    return {
        "import_eur": 0.0,  # paid for import
        "export_eur": 0.0,  # earned with export
        "solar_eur": 0.0,  # saved by the sun: self-consumed x import price + export income
        "pv_spot": 0.0,  # production x spot price (solar weighted monthly average)
        "pv_spot_kwh": 0.0,
        "imp_spot": 0.0,  # import x spot price (consumption weighted monthly average)
        "imp_spot_kwh": 0.0,
        "final": True,
        "source": "fixed",
    }


def _load_money(kwh: float, solar: float, discharge: float | None, p_imp: float, p_exp: float) -> tuple[float, float]:
    """(cost, saving) of a load's energy: grid at the import price, sun at the export income given up."""
    grid = max(0.0, kwh - solar)
    cost = grid * p_imp + solar * p_exp
    if discharge is not None:
        # Battery: what it delivered was not bought, minus what charging it cost.
        return cost, discharge * p_imp - cost
    return cost, solar * (p_imp - p_exp)


def _price_day(day: dict[str, Any], p_imp: float, p_exp: float, final: bool) -> None:
    """Book a whole day at one import and one export price."""
    h = day["house"]
    exp = h.get("export_kwh", 0.0)
    self_kwh = h.get("self_kwh", max(0.0, h.get("pv_kwh", 0.0) - exp))
    m = day.setdefault("money", _empty_money())
    m["import_eur"] = h.get("import_kwh", 0.0) * p_imp
    m["export_eur"] = exp * p_exp
    m["solar_eur"] = self_kwh * p_imp + exp * p_exp
    m["final"] = final
    m["price"] = [round(p_imp, 6), round(p_exp, 6)]
    for d in day.get("loads", {}).values():
        d["cost_eur"], d["saving_eur"] = _load_money(d.get("kwh", 0.0), d.get("solar_kwh", 0.0), d.get("discharge_kwh"), p_imp, p_exp)


def _day_money(day: dict[str, Any], p_imp: float, p_exp: float) -> dict[str, Any]:
    """The day's booked money, or an estimate at the given prices for a day without it."""
    if "money" in day:
        return day["money"]
    tmp = {"house": day["house"], "loads": {}}
    _price_day(tmp, p_imp, p_exp, final=False)
    tmp["money"]["estimated"] = True
    return tmp["money"]


def summarize(days: dict[str, dict[str, Any]], price_import: float, price_export: float) -> dict[str, Any]:
    """Totals over a range of days for the analytics summary.

    Money comes from what was booked per day; days without it are estimated at the given prices.
    """
    house: dict[str, Any] = {"pv_kwh": 0.0, "import_kwh": 0.0, "export_kwh": 0.0, "self_kwh": 0.0, "peak_w": 0.0,
                             "peak_unguarded_w": 0.0, "import_eur": 0.0, "export_eur": 0.0, "solar_eur": 0.0,
                             "forecast_kwh": 0.0, "estimated": False, "provisional": False}
    loads: dict[str, dict[str, Any]] = {}
    for day in days.values():
        h = day["house"]
        for k in ("pv_kwh", "import_kwh", "export_kwh"):
            house[k] += h.get(k, 0.0)
        house["self_kwh"] += h.get("self_kwh", max(0.0, h.get("pv_kwh", 0.0) - h.get("export_kwh", 0.0)))
        house["forecast_kwh"] += h.get("forecast_kwh") or 0.0
        house["peak_w"] = max(house["peak_w"], h.get("peak_w", 0.0))
        house["peak_unguarded_w"] = max(house["peak_unguarded_w"], h.get("peak_unguarded_w", 0.0), h.get("peak_w", 0.0))
        m = _day_money(day, price_import, price_export)
        for k in ("import_eur", "export_eur", "solar_eur"):
            house[k] += m.get(k, 0.0)
        house["estimated"] = house["estimated"] or bool(m.get("estimated"))
        house["provisional"] = house["provisional"] or not m.get("final", True)
        for lid, d in day["loads"].items():
            t = loads.setdefault(lid, {"kwh": 0.0, "solar_kwh": 0.0, "runtime_s": 0.0, "starts": 0, "reasons": {},
                                       "cost": 0.0, "saving": 0.0})
            t["kwh"] += d["kwh"]
            t["solar_kwh"] += d["solar_kwh"]
            t["runtime_s"] += d["runtime_s"]
            t["starts"] += d["starts"]
            if "discharge_kwh" in d:
                t["discharge_kwh"] = t.get("discharge_kwh", 0.0) + d["discharge_kwh"]
            if "cost_eur" in d:
                cost, saving = d["cost_eur"], d.get("saving_eur", 0.0)
            else:
                cost, saving = _load_money(d["kwh"], d["solar_kwh"], d.get("discharge_kwh"), price_import, price_export)
            t["cost"] += cost
            t["saving"] += saving
            for r, sec in d.get("reasons", {}).items():
                t["reasons"][r] = t["reasons"].get(r, 0) + sec
    for t in loads.values():
        t["grid_kwh"] = max(0.0, t["kwh"] - t["solar_kwh"])
        t["solar_share"] = t["solar_kwh"] / t["kwh"] if t["kwh"] > 0 else None
        if "discharge_kwh" in t:
            t["efficiency"] = t["discharge_kwh"] / t["kwh"] if t["kwh"] > 0 else None
    consumption = house["pv_kwh"] - house["export_kwh"] + house["import_kwh"]
    house["consumption_kwh"] = consumption
    house["self_consumption"] = (
        (house["pv_kwh"] - house["export_kwh"]) / house["pv_kwh"] if house["pv_kwh"] > 0 else None
    )
    house["self_sufficiency"] = (
        (consumption - house["import_kwh"]) / consumption if consumption > 0 else None
    )
    house["net_cost_eur"] = house["import_eur"] - house["export_eur"]
    return {"house": house, "loads": loads}


def month_totals(days: dict[str, dict[str, Any]]) -> dict[str, Any]:
    """Compact monthly record (kept for good, also after the days are pruned)."""
    s = summarize(days, 0.0, 0.0)
    h = s["house"]
    r = lambda v: round(v, 4)
    return {
        "days": len(days),
        "pv_kwh": r(h["pv_kwh"]),
        "import_kwh": r(h["import_kwh"]),
        "export_kwh": r(h["export_kwh"]),
        "self_kwh": r(h["self_kwh"]),
        "import_eur": r(h["import_eur"]),
        "export_eur": r(h["export_eur"]),
        "solar_eur": r(h["solar_eur"]),
        "peak_w": h["peak_w"],
        "peak_unguarded_w": h["peak_unguarded_w"],
        "final": not h["provisional"],
        "estimated": h["estimated"],
        "loads": {lid: {"kwh": r(t["kwh"]), "solar_kwh": r(t["solar_kwh"]), "saving_eur": r(t["saving"]),
                        "cost_eur": r(t["cost"])} for lid, t in s["loads"].items()},
    }


def capacity_cost(peak_w: float, settings: dict[str, Any]) -> float:
    """Monthly capacity tariff for a month peak (W): max(peak, minimum) x price per kW-year / 12."""
    price = float(settings.get("capacity_price_kw_year") or 0.0)
    if price <= 0:
        return 0.0
    kw = max(peak_w / 1000.0, float(settings.get("capacity_min_kw") or 0.0))
    return kw * price / 12.0


def periods(months: dict[str, dict[str, Any]], settings: dict[str, Any]) -> dict[str, Any]:
    """Month and year rows with energy, money, capacity cost and savings."""
    rows = []
    for mk in sorted(months):
        m = months[mk]
        cap = capacity_cost(m.get("peak_w", 0.0), settings)
        cap_free = capacity_cost(max(m.get("peak_unguarded_w", 0.0), m.get("peak_w", 0.0)), settings)
        rows.append({
            "month": mk, **{k: m.get(k) for k in ("days", "pv_kwh", "import_kwh", "export_kwh", "self_kwh", "import_eur",
                                                  "export_eur", "solar_eur", "peak_w", "peak_unguarded_w", "final",
                                                  "estimated")},
            "capacity_eur": round(cap, 2),
            "peak_saving_eur": round(max(0.0, cap_free - cap), 2),
            "loads": m.get("loads", {}),
        })
    years: dict[str, dict[str, Any]] = {}
    for row in rows:
        y = years.setdefault(row["month"][:4], {"year": row["month"][:4], "pv_kwh": 0.0, "import_kwh": 0.0, "export_kwh": 0.0,
                                                 "self_kwh": 0.0, "import_eur": 0.0, "export_eur": 0.0, "solar_eur": 0.0,
                                                 "capacity_eur": 0.0, "peak_saving_eur": 0.0, "months": 0, "final": True})
        for k in ("pv_kwh", "import_kwh", "export_kwh", "self_kwh", "import_eur", "export_eur", "solar_eur",
                  "capacity_eur", "peak_saving_eur"):
            y[k] += row.get(k) or 0.0
        y["months"] += 1
        y["final"] = y["final"] and bool(row.get("final", True))
    return {"months": rows, "years": [years[k] for k in sorted(years)]}


def savings_overview(months: dict[str, dict[str, Any]], settings: dict[str, Any], today: Any) -> dict[str, Any]:
    """Solar savings this month / year / for good, and the payback of the installation."""
    mk = today.strftime("%Y-%m")
    year = today.strftime("%Y")
    offset = float(settings.get("saving_offset") or 0.0)
    month = sum(m.get("solar_eur", 0.0) for k, m in months.items() if k == mk)
    this_year = sum(m.get("solar_eur", 0.0) for k, m in months.items() if k.startswith(year))
    recorded = sum(m.get("solar_eur", 0.0) for m in months.values())
    peak = sum(r["peak_saving_eur"] for r in periods(months, settings)["months"])
    total = offset + recorded
    loads_year: dict[str, dict[str, float]] = {}
    for k, m in months.items():
        if k.startswith(year):
            for lid, d in m.get("loads", {}).items():
                t = loads_year.setdefault(lid, {"kwh": 0.0, "solar_kwh": 0.0, "saving_eur": 0.0})
                for f in t:
                    t[f] += d.get(f, 0.0)
    for t in loads_year.values():
        t["solar_share"] = round(t["solar_kwh"] / t["kwh"], 4) if t["kwh"] > 0 else None
        t["saving_eur"] = round(t["saving_eur"], 2)
    out: dict[str, Any] = {
        "loads_year": loads_year,
        "month_eur": round(month, 2),
        "year_eur": round(this_year, 2),
        "recorded_eur": round(recorded, 2),
        "offset_eur": round(offset, 2),
        "total_eur": round(total, 2),
        "peak_saving_eur": round(peak, 2),
        "payback": None,
    }
    cost = float(settings.get("install_cost") or 0.0)
    if cost > 0:
        # Rate: the last 12 recorded months (fewer at the start).
        recent = [months[k] for k in sorted(months)[-12:]]
        days = sum(m.get("days", 0) for m in recent)
        rate = sum(m.get("solar_eur", 0.0) for m in recent) / days if days >= 14 else None
        left = max(0.0, cost - total)
        eta_days = None if not rate or rate <= 0 else left / rate
        out["payback"] = {
            "cost_eur": round(cost, 2),
            "progress": round(min(1.0, total / cost), 4),
            "left_eur": round(left, 2),
            "per_year_eur": None if rate is None else round(rate * 365, 2),
            "eta_days": None if eta_days is None else round(eta_days),
            "install_date": settings.get("install_date"),
            "paid_back": total >= cost,
        }
    return out


def learned_forecast_factor(days: dict[str, dict[str, Any]], today_key: str, window: int = 14, min_days: int = 5) -> dict[str, Any]:
    """How much of the forecast the panels really produced, over the last complete days.

    Uses days with a morning forecast of at least 1 kWh. Returns the factor (0.3 - 1.3)
    or None while there are fewer than ``min_days`` such days.
    """
    used = []
    for key in sorted(days, reverse=True):
        if key >= today_key:
            continue
        h = days[key]["house"]
        fc = h.get("forecast_kwh")
        if fc and fc >= 1.0 and h.get("pv_kwh", 0.0) > 0:
            used.append((h["pv_kwh"], fc))
        if len(used) >= window:
            break
    if len(used) < min_days:
        return {"factor": None, "days": len(used)}
    ratio = sum(p for p, _ in used) / sum(f for _, f in used)
    return {"factor": round(min(1.3, max(0.3, ratio)), 3), "days": len(used)}


CSV_COLUMNS = ["date", "pv_kwh", "import_kwh", "export_kwh", "self_kwh", "consumption_kwh", "forecast_kwh", "peak_w",
               "import_eur", "export_eur", "solar_eur", "price_final"]


def days_csv(days: dict[str, dict[str, Any]], loads: list[dict[str, Any]], price_import: float, price_export: float) -> str:
    """Daily totals as CSV (one row per day, per load energy, solar share and saving)."""
    header = list(CSV_COLUMNS)
    for cfg in loads:
        name = (cfg.get("name") or cfg["id"]).replace(";", " ").replace(",", " ")
        header += [f"{name} kWh", f"{name} solar kWh", f"{name} saving"]
    lines = [",".join(header)]
    for key in sorted(days):
        day = days[key]
        h = day["house"]
        m = _day_money(day, price_import, price_export)
        self_kwh = h.get("self_kwh", max(0.0, h.get("pv_kwh", 0.0) - h.get("export_kwh", 0.0)))
        row = [key, h.get("pv_kwh", 0.0), h.get("import_kwh", 0.0), h.get("export_kwh", 0.0), self_kwh,
               h.get("pv_kwh", 0.0) - h.get("export_kwh", 0.0) + h.get("import_kwh", 0.0), h.get("forecast_kwh"),
               h.get("peak_w", 0.0), m.get("import_eur"), m.get("export_eur"), m.get("solar_eur"),
               "estimate" if m.get("estimated") else ("final" if m.get("final", True) else "provisional")]
        for cfg in loads:
            d = day["loads"].get(cfg["id"])
            if d is None:
                row += ["", "", ""]
                continue
            saving = d.get("saving_eur")
            if saving is None:
                saving = _load_money(d["kwh"], d["solar_kwh"], d.get("discharge_kwh"), price_import, price_export)[1]
            row += [d["kwh"], d["solar_kwh"], saving]
        lines.append(",".join(_csv_cell(v) for v in row))
    return "\n".join(lines) + "\n"


def _csv_cell(v: Any) -> str:
    if v is None:
        return ""
    if isinstance(v, float):
        return f"{v:.4f}".rstrip("0").rstrip(".") if v else "0"
    return str(v)


def rhythm(samples: dict[str, list[list[Any]]], load_id: str, start_key: str, end_key: str, tz: Any = None) -> list[float]:
    """Average power per hour of day for one load."""
    sums = [0.0] * 24
    counts = [0] * 24
    for key, rows in samples.items():
        if not start_key <= key <= end_key:
            continue
        for row in rows:
            ld = row[3].get(load_id)
            if ld is None:
                continue
            hour = datetime.fromtimestamp(row[0], tz=tz).hour
            sums[hour] += ld[0]
            counts[hour] += 1
    return [round(sums[h] / counts[h]) if counts[h] else 0.0 for h in range(24)]
