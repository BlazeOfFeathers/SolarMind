"""Price engine: what a kWh costs now, in every quarter ahead and per month.

Glue between Home Assistant and :mod:`tariff`. Spot prices come from the core
Nord Pool integration (its ``get_prices_for_date`` action) or from any price
sensor that lists prices in its attributes (ENTSO-e, Nord Pool from HACS, ...).
They are kept per quarter in a store of their own, so a restart loses nothing and
a whole month can be averaged.
"""

from __future__ import annotations

import logging
from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN, STORAGE_VERSION
from .tariff import (
    PRICE_ENTITY,
    PRICE_FIXED,
    PRICE_SPOT,
    SPOT_MONTH,
    SPOT_QUARTER,
    MonthPrice,
    PriceNow,
    fixed_prices,
    month_days,
    month_key,
    month_price,
    nordpool_response,
    parse_price_attributes,
    previous_month,
    quarter_of,
    spot_export,
    spot_import,
    to_quarters,
    unit_scale,
)

_LOGGER = logging.getLogger(__name__)

PRICES_STORAGE_KEY = f"{DOMAIN}_prices"
REFRESH_S = 900
SPOT_KEEP_DAYS = 100
FETCH_PER_REFRESH = 12
RETRY_S = 3600
FINALIZE_AFTER_DAYS = 3  # finalize a month with incomplete data after this many days


def _state_float(hass: HomeAssistant, entity_id: str | None) -> tuple[float | None, dict[str, Any]]:
    st = hass.states.get(entity_id) if entity_id else None
    if st is None:
        return None, {}
    try:
        value = float(st.state)
    except (TypeError, ValueError):
        value = None
    return value, dict(st.attributes)


class PriceEngine:
    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store[dict] = Store(hass, STORAGE_VERSION, PRICES_STORAGE_KEY)
        self.spot: dict[int, float] = {}
        self.months: dict[str, dict[str, Any]] = {}  # month -> MonthPrice dict + "final"
        self._fetched: dict[str, float] = {}  # day -> ts of a successful complete fetch
        self._failed: dict[str, float] = {}  # day -> ts of the last failed fetch
        self._empty: set[str] = set()  # days Nord Pool answered without (enough) prices
        self._last_refresh = 0.0
        self._refreshing = False
        self.last_error: str | None = None
        self._provisional: MonthPrice | None = None
        self._entity_forecast: dict[int, float] = {}

    # ------------------------------------------------------------- persist

    async def async_load(self) -> None:
        data = await self._store.async_load() or {}
        self.spot = {int(k): float(v) for k, v in data.get("spot", {}).items()}
        self.months = data.get("months", {})
        self._fetched = data.get("fetched", {})

    def _data(self) -> dict[str, Any]:
        return {"spot": {str(k): round(v, 6) for k, v in self.spot.items()}, "months": self.months, "fetched": self._fetched}

    def schedule_save(self) -> None:
        self._store.async_delay_save(self._data, 30)

    async def async_save(self) -> None:
        await self._store.async_save(self._data())

    # ------------------------------------------------------------- now

    def current(self, settings: dict[str, Any], local: datetime) -> PriceNow:
        mode = settings.get("price_mode") or PRICE_FIXED
        q = quarter_of(local.timestamp())
        spot = self.spot.get(q)
        if mode == PRICE_ENTITY:
            imp, attrs = _state_float(self.hass, settings.get("price_import_entity"))
            exp, eattrs = _state_float(self.hass, settings.get("price_export_entity"))
            if imp is not None:
                imp *= unit_scale(attrs.get("unit_of_measurement"))
                exp = exp * unit_scale(eattrs.get("unit_of_measurement")) if exp is not None else fixed_prices(settings, local)[1]
                return PriceNow(imp, exp, spot=spot, final=True, source=PRICE_ENTITY)
        elif mode == PRICE_SPOT:
            if settings.get("spot_period", SPOT_MONTH) == SPOT_QUARTER:
                if spot is not None:
                    return PriceNow(spot_import(spot, settings), spot_export(spot, settings), spot=spot, final=True,
                                    source="spot_quarter")
            else:
                mp = self._provisional
                if mp is None or mp.month != month_key(local):
                    mp = self._provisional = self.month(settings, month_key(local), None)
                if mp.import_price is not None:
                    return PriceNow(mp.import_price, mp.export_price or 0.0, spot=spot, final=False, source="spot_month")
        imp, exp = fixed_prices(settings, local)
        return PriceNow(imp, exp, spot=spot, final=True,
                        source=PRICE_FIXED if mode == PRICE_FIXED else "fallback")

    def month(self, settings: dict[str, Any], mk: str, history: Any) -> MonthPrice:
        weights = history.month_weights(mk) if history is not None else None
        return month_price(mk, self.spot, settings, dt_util.get_default_time_zone(), weights)

    def slot_import_prices(self, settings: dict[str, Any], slots: list[float]) -> list[float | None] | None:
        """Import price per planner quarter, or None when the price does not vary by time."""
        mode = settings.get("price_mode") or PRICE_FIXED
        tz = dt_util.get_default_time_zone()
        if mode == PRICE_SPOT and settings.get("spot_period") == SPOT_QUARTER:
            vals = [self.spot.get(quarter_of(s)) for s in slots]
            return [None if v is None else spot_import(v, settings) for v in vals] if any(v is not None for v in vals) else None
        if mode == PRICE_FIXED and settings.get("price_dual"):
            return [fixed_prices(settings, datetime.fromtimestamp(s, tz=tz))[0] for s in slots]
        if mode == PRICE_ENTITY and self._entity_forecast:
            vals = [self._entity_forecast.get(quarter_of(s)) for s in slots]
            return vals if any(v is not None for v in vals) else None
        return None

    def info(self, settings: dict[str, Any], local: datetime, history: Any) -> dict[str, Any]:
        mk = month_key(local)
        now = self.current(settings, local)
        out: dict[str, Any] = {
            "now": now.to_dict(),
            "currency": self.hass.config.currency,
            "mode": settings.get("price_mode") or PRICE_FIXED,
            "error": self.last_error,
            "spot_quarters": len(self.spot),
            "months": {k: v for k, v in sorted(self.months.items())[-14:]},
        }
        if settings.get("price_mode") == PRICE_SPOT:
            out["month"] = self.month(settings, mk, history).to_dict()
            start = quarter_of(dt_util.start_of_local_day(local).timestamp())
            out["today"] = [[q, round(self.spot[q], 5)] for q in sorted(self.spot) if start <= q < start + 2 * 86400]
        return out

    # ------------------------------------------------------------- refresh

    def due(self, now: float) -> bool:
        return not self._refreshing and now - self._last_refresh >= REFRESH_S

    async def async_refresh(self, settings: dict[str, Any], history: Any, force: bool = False) -> None:
        """Fetch spot prices and book the monthly average. Never raises."""
        if self._refreshing:
            return
        self._refreshing = True
        self._last_refresh = dt_util.utcnow().timestamp()
        try:
            local = dt_util.now()
            mode = settings.get("price_mode") or PRICE_FIXED
            if mode == PRICE_ENTITY:
                self._read_entity_forecast(settings, local)
            # Also without spot pricing: with Nord Pool installed the prices feed the tariff comparison.
            needs_spot = mode == PRICE_SPOT or (
                settings.get("spot_entity") if settings.get("spot_source") == "entity" else self._nordpool_entry(settings) is not None
            )
            if needs_spot:
                if settings.get("spot_source", "nordpool") == "entity":
                    self._read_spot_entity(settings, local)
                else:
                    await self._fetch_nordpool(settings, local, force)
                self._prune(local)
                self.schedule_save()
            if mode == PRICE_SPOT and settings.get("spot_period", SPOT_MONTH) == SPOT_MONTH and history is not None:
                self.book_months(settings, local, history, force)
        except Exception as err:
            self.last_error = str(err)
            _LOGGER.exception("SolarMind: refreshing prices failed")
        finally:
            self._refreshing = False

    def book_months(self, settings: dict[str, Any], local: datetime, history: Any, force: bool = False) -> None:
        """Price the running month at its provisional average, the previous one at its final average."""
        cur = month_key(local)
        mp = self.month(settings, cur, history)
        self._provisional = mp
        stored = self.months.get(cur, {})
        if mp.import_price is not None and (
            force or stored.get("import") is None
            or abs(stored["import"] - mp.import_price) > 1e-5 or abs((stored.get("export") or 0) - (mp.export_price or 0)) > 1e-5
        ):
            history.reprice_month(cur, mp.import_price, mp.export_price or 0.0, final=False)
            self.months[cur] = {**mp.to_dict(), "final": False}
        prev = previous_month(cur)
        has_days = any(k.startswith(prev + "-") for k in history.days)
        if has_days and (force or not self.months.get(prev, {}).get("final")):
            pm = self.month(settings, prev, history)
            expected = month_days(prev) * 96
            fetching = settings.get("spot_source", "nordpool") != "entity" and not self._month_fetched(prev)
            # Final when complete; a few days into the month also when (nearly) complete or
            # when nothing more can be fetched (a price sensor only gives today and tomorrow).
            late = local.day > FINALIZE_AFTER_DAYS and (pm.quarters >= 0.9 * expected or not fetching)
            if pm.import_price is not None and (pm.complete or late):
                history.reprice_month(prev, pm.import_price, pm.export_price or 0.0, final=True)
                self.months[prev] = {**pm.to_dict(), "final": True}
                _LOGGER.info("SolarMind: %s priced at %.4f / %.4f per kWh (final)", prev, pm.import_price, pm.export_price or 0)

    def _month_fetched(self, mk: str) -> bool:
        """Every day of the month was fetched (or tried and found empty)."""
        y, m = (int(p) for p in mk.split("-"))
        for d in range(1, month_days(mk) + 1):
            key = date(y, m, d).isoformat()
            if key not in self._fetched and key not in self._empty:
                return False
        return True

    def reprice(self, settings: dict[str, Any], mk: str, history: Any) -> MonthPrice | None:
        """Price one month again from the stored spot prices (after a formula change)."""
        mp = self.month(settings, mk, history)
        if mp.import_price is None:
            return None
        final = mk < month_key(dt_util.now())
        history.reprice_month(mk, mp.import_price, mp.export_price or 0.0, final=final)
        self.months[mk] = {**mp.to_dict(), "final": final}
        self.schedule_save()
        return mp

    def _prune(self, local: datetime) -> None:
        limit = (local - timedelta(days=SPOT_KEEP_DAYS)).timestamp()
        for q in [q for q in self.spot if q < limit]:
            del self.spot[q]
        cut = (local - timedelta(days=SPOT_KEEP_DAYS)).strftime("%Y-%m-%d")
        for d in [d for d in self._fetched if d < cut]:
            del self._fetched[d]

    def _read_spot_entity(self, settings: dict[str, Any], local: datetime) -> None:
        value, attrs = _state_float(self.hass, settings.get("spot_entity"))
        if not attrs and value is None:
            self.last_error = "spot_entity_missing"
            return
        scale = unit_scale(attrs.get("unit_of_measurement"), settings.get("spot_unit", "auto"))
        periods = parse_price_attributes(attrs, dt_util.get_default_time_zone(), local.date())
        if periods:
            self.spot.update(to_quarters(periods, scale))
        elif value is not None:
            self.spot[quarter_of(local.timestamp())] = value * scale  # only the present price
        self.last_error = None

    def _read_entity_forecast(self, settings: dict[str, Any], local: datetime) -> None:
        _, attrs = _state_float(self.hass, settings.get("price_import_entity"))
        periods = parse_price_attributes(attrs, dt_util.get_default_time_zone(), local.date()) if attrs else []
        self._entity_forecast = to_quarters(periods, unit_scale(attrs.get("unit_of_measurement"))) if periods else {}

    def _nordpool_entry(self, settings: dict[str, Any]) -> Any:
        entries = self.hass.config_entries.async_entries("nordpool")
        wanted = settings.get("spot_nordpool_entry")
        for entry in entries:
            if (not wanted or entry.entry_id == wanted) and entry.state is ConfigEntryState.LOADED:
                return entry
        return None

    async def _fetch_nordpool(self, settings: dict[str, Any], local: datetime, force: bool) -> None:
        if not self.hass.services.has_service("nordpool", "get_prices_for_date"):
            self.last_error = "nordpool_missing"
            return
        entry = self._nordpool_entry(settings)
        if entry is None:
            self.last_error = "nordpool_missing"
            return
        area = settings.get("spot_nordpool_area") or (entry.data.get("areas") or [None])[0]
        scale = unit_scale(None, settings.get("spot_unit") if settings.get("spot_unit") not in (None, "auto") else "mwh")
        today = local.date()
        first = date(today.year, today.month, 1)
        prev_first = (first - timedelta(days=1)).replace(day=1)
        days = [today + timedelta(days=1), today]
        d = today - timedelta(days=1)
        while d >= prev_first:
            days.append(d)
            d -= timedelta(days=1)
        now = local.timestamp()
        calls = 0
        tz = dt_util.get_default_time_zone()
        for day in days:
            key = day.isoformat()
            if calls >= FETCH_PER_REFRESH:
                break
            if not force and key in self._fetched and day < today:
                continue
            if not force and now - self._failed.get(key, 0) < RETRY_S and day < today:
                continue
            start = datetime(day.year, day.month, day.day, tzinfo=tz).timestamp()
            known = sum(1 for q in self.spot if start <= q < start + 86400)
            if not force and day <= today and known >= 92 and key in self._fetched:
                continue
            if day > today and (local.hour < 12 or known >= 92):
                continue  # tomorrow's prices come out around noon
            calls += 1
            try:
                resp = await self.hass.services.async_call(
                    "nordpool", "get_prices_for_date",
                    {"config_entry": entry.entry_id, "date": key, **({"areas": [area]} if area else {})},
                    blocking=True, return_response=True,
                )
            except Exception as err:  # noqa: BLE001
                self._failed[key] = now
                self.last_error = f"nordpool: {err}"
                _LOGGER.debug("SolarMind: Nord Pool prices for %s failed: %s", key, err)
                continue
            periods = nordpool_response(resp or {}, area)
            if periods:
                self.spot.update(to_quarters(periods, scale))
                self.last_error = None
            if len(periods) >= 23:
                self._fetched[key] = now
            else:
                self._failed[key] = now
                if day < today:
                    self._empty.add(key)
