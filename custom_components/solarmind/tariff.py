"""Energy prices: the tariff model and parsing of spot price data.

Pure Python, no Home Assistant imports, so every formula is easy to test.

Three ways to price a kWh (setting ``price_mode``):

* ``fixed``: one import and one export price, optionally with a low tariff window
  (night and/or weekend) for dual-rate meters.
* ``entity``: the price comes from a sensor or input_number (any integration,
  a template, Tibber, Octopus, ...). If that sensor carries price lists in its
  attributes, the planner can use them too.
* ``spot``: day-ahead market prices (Nord Pool, ENTSO-e, ...) turned into what
  you pay with a formula::

      import = (spot * import_factor + import_adder) * (1 + VAT) + import_fixed
      export = spot * export_factor - export_adder      (not below zero if wanted)

  With ``spot_period = quarter`` (dynamic contract) the spot price of the
  quarter is used. With ``spot_period = month`` (variable contract) it is the
  average of the month: arithmetic or weighted by your own consumption for
  import, and weighted by your solar production (the "solar peak price") or
  arithmetic for export. Until the month is over that average is provisional;
  at the start of the next month it becomes final and the month is priced again.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from typing import Any

QUARTER_S = 900

PRICE_FIXED = "fixed"
PRICE_ENTITY = "entity"
PRICE_SPOT = "spot"
PRICE_MODES = [PRICE_FIXED, PRICE_ENTITY, PRICE_SPOT]

SPOT_MONTH = "month"
SPOT_QUARTER = "quarter"


@dataclass
class PriceNow:
    """What a kWh costs (import) and earns (export) right now, in the HA currency."""

    import_price: float
    export_price: float
    spot: float | None = None  # raw spot price (per kWh), when known
    final: bool = True  # False: a monthly average that can still change
    source: str = PRICE_FIXED

    def to_dict(self) -> dict[str, Any]:
        return {
            "import": round(self.import_price, 5),
            "export": round(self.export_price, 5),
            "spot": None if self.spot is None else round(self.spot, 5),
            "final": self.final,
            "source": self.source,
        }


# --------------------------------------------------------------------- times


def _hhmm(value: Any) -> tuple[int, int]:
    try:
        h, m = str(value).split(":")[:2]
        return int(h) % 24, int(m) % 60
    except (ValueError, AttributeError):
        return 0, 0


def in_window(local: datetime, start: str, end: str) -> bool:
    sh, sm = _hhmm(start)
    eh, em = _hhmm(end)
    cur = local.hour * 60 + local.minute
    s, e = sh * 60 + sm, eh * 60 + em
    if s == e:
        return False
    if s < e:
        return s <= cur < e
    return cur >= s or cur < e


def quarter_of(ts: float) -> int:
    return int(ts - (ts % QUARTER_S))


def month_key(local: datetime | date) -> str:
    return f"{local.year:04d}-{local.month:02d}"


def month_days(mk: str) -> int:
    y, m = (int(p) for p in mk.split("-"))
    nxt = date(y + (m == 12), m % 12 + 1, 1)
    return (nxt - date(y, m, 1)).days


def previous_month(mk: str) -> str:
    y, m = (int(p) for p in mk.split("-"))
    return f"{y - (m == 1):04d}-{(m - 2) % 12 + 1:02d}"


# --------------------------------------------------------------------- units


def unit_scale(unit: str | None, override: str | None = "auto") -> float:
    """Factor that turns a price in ``unit`` into a price per kWh.

    ``override`` wins unless it is ``auto``: ``mwh`` (per MWh), ``kwh`` or ``ct_kwh``.
    """
    if override and override != "auto":
        return {"mwh": 0.001, "kwh": 1.0, "ct_kwh": 0.01}.get(override, 1.0)
    u = (unit or "").lower().replace(" ", "")
    if "mwh" in u:
        return 0.001
    if "ct" in u or "cent" in u or "pence" in u or u.startswith(("c/", "p/")) or any(x in u for x in ("øre", "öre", "ore/")):
        return 0.01
    return 1.0


# ------------------------------------------------------------- the formulas


def _f(settings: dict[str, Any], key: str, default: float = 0.0) -> float:
    try:
        v = settings.get(key)
        return default if v is None or v == "" else float(v)
    except (TypeError, ValueError):
        return default


def spot_import(spot: float, settings: dict[str, Any]) -> float:
    energy = spot * _f(settings, "spot_import_factor", 1.0) + _f(settings, "spot_import_adder")
    return energy * (1 + _f(settings, "spot_vat_pct") / 100) + _f(settings, "spot_import_fixed")


def spot_export(spot: float, settings: dict[str, Any]) -> float:
    value = spot * _f(settings, "spot_export_factor", 1.0) - _f(settings, "spot_export_adder")
    if settings.get("spot_export_floor_zero", True):
        value = max(0.0, value)
    return value


def fixed_prices(settings: dict[str, Any], local: datetime) -> tuple[float, float]:
    imp = _f(settings, "price_import", 0.30)
    exp = _f(settings, "price_export", 0.04)
    if settings.get("price_dual") and is_low_tariff(settings, local):
        imp = _f(settings, "price_import_low", imp)
        exp = _f(settings, "price_export_low", exp)
    return imp, exp


def is_low_tariff(settings: dict[str, Any], local: datetime) -> bool:
    if settings.get("price_low_weekend") and local.weekday() >= 5:
        return True
    return in_window(local, settings.get("price_low_start") or "22:00", settings.get("price_low_end") or "07:00")


# ------------------------------------------------------- monthly averages


@dataclass
class MonthPrice:
    month: str
    spot_avg: float | None  # import side: the (weighted) average spot price
    spot_export_avg: float | None  # export side: solar weighted (or arithmetic)
    import_price: float | None
    export_price: float | None
    quarters: int  # spot quarters seen in the month
    complete: bool  # every quarter of the month is known

    def to_dict(self) -> dict[str, Any]:
        r = lambda v: None if v is None else round(v, 6)
        return {
            "month": self.month,
            "spot_avg": r(self.spot_avg),
            "spot_export_avg": r(self.spot_export_avg),
            "import": r(self.import_price),
            "export": r(self.export_price),
            "quarters": self.quarters,
            "complete": self.complete,
        }


def month_price(
    mk: str,
    spot: dict[int, float],
    settings: dict[str, Any],
    tz: Any,
    weights: dict[str, float] | None = None,
) -> MonthPrice:
    """Average spot prices of month ``mk`` and the resulting import and export price.

    ``spot`` maps quarter start (epoch s) to the spot price per kWh. ``weights`` holds
    the sums the history kept for that month: ``pv_spot`` / ``pv_kwh`` (production
    weighted) and ``imp_spot`` / ``imp_kwh`` (consumption weighted).
    """
    y, m = (int(p) for p in mk.split("-"))
    start = datetime(y, m, 1, tzinfo=tz).timestamp()
    end = datetime(y + (m == 12), m % 12 + 1, 1, tzinfo=tz).timestamp()
    vals = [v for ts, v in spot.items() if start <= ts < end]
    n = len(vals)
    expected = round((end - start) / QUARTER_S)
    flat = sum(vals) / n if n else None
    w = weights or {}

    def weighted(sum_key: str, kwh_key: str) -> float | None:
        kwh = float(w.get(kwh_key) or 0.0)
        return float(w.get(sum_key) or 0.0) / kwh if kwh > 1.0 else None

    imp_avg = flat
    if settings.get("spot_import_weighting") == "consumption":
        imp_avg = weighted("imp_spot", "imp_kwh") or flat
    exp_avg = flat
    if settings.get("spot_export_weighting", "solar") == "solar":
        exp_avg = weighted("pv_spot", "pv_kwh") or flat
    return MonthPrice(
        month=mk,
        spot_avg=imp_avg,
        spot_export_avg=exp_avg,
        import_price=None if imp_avg is None else spot_import(imp_avg, settings),
        export_price=None if exp_avg is None else spot_export(exp_avg, settings),
        quarters=n,
        complete=n >= expected,
    )


# ------------------------------------------------------- parsing price lists


def _ts(value: Any, tz: Any) -> float | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        dt = value
    elif isinstance(value, (int, float)):
        v = float(value)
        return v / 1000 if v > 1e11 else v
    else:
        try:
            dt = datetime.fromisoformat(str(value))
        except ValueError:
            return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=tz or UTC)
    return dt.timestamp()


_START_KEYS = ("start", "startsAt", "starts_at", "start_time", "startTime", "from", "time", "datetime", "hour", "valid_from")
_END_KEYS = ("end", "endsAt", "ends_at", "end_time", "endTime", "till", "to", "valid_to")
_VALUE_KEYS = ("value", "price", "total", "price_per_kwh", "price_eur_kwh", "value_inc_vat", "value_exc_vat", "electricity_price")


def _num(item: dict[str, Any], keys: tuple[str, ...]) -> float | None:
    for k in keys:
        if k in item and item[k] is not None:
            try:
                v = float(item[k])
            except (TypeError, ValueError):
                continue
            if not math.isnan(v):
                return v
    return None


def _first(item: dict[str, Any], keys: tuple[str, ...]) -> Any:
    for k in keys:
        if k in item and item[k] is not None:
            return item[k]
    return None


def _periods_from_dicts(items: list[Any], tz: Any) -> list[tuple[float, float, float]]:
    rows: list[tuple[float, float | None, float]] = []
    for it in items:
        if not isinstance(it, dict):
            continue
        start = _ts(_first(it, _START_KEYS), tz)
        value = _num(it, _VALUE_KEYS)
        if start is None or value is None:
            continue
        rows.append((start, _ts(_first(it, _END_KEYS), tz), value))
    rows.sort(key=lambda r: r[0])
    out = []
    for i, (s, e, v) in enumerate(rows):
        if e is None or e <= s:
            nxt = rows[i + 1][0] if i + 1 < len(rows) else None
            step = (nxt - s) if nxt and 0 < nxt - s <= 3600 else (out[-1][1] - out[-1][0] if out else 3600)
            e = s + step
        out.append((s, e, v))
    return out


def _periods_from_list(values: list[Any], day: date, tz: Any) -> list[tuple[float, float, float]]:
    nums = []
    for v in values:
        try:
            nums.append(None if v is None else float(v))
        except (TypeError, ValueError):
            nums.append(None)
    n = len(nums)
    if n == 0:
        return []
    start = datetime(day.year, day.month, day.day, tzinfo=tz).timestamp()
    end = (datetime(day.year, day.month, day.day, tzinfo=tz) + timedelta(days=1)).timestamp()
    step = (end - start) / n  # 24/23/25 hours or 96/92/100 quarters
    return [(start + i * step, start + (i + 1) * step, v) for i, v in enumerate(nums) if v is not None]


def parse_price_attributes(attrs: dict[str, Any], tz: Any, today: date) -> list[tuple[float, float, float]]:
    """Price periods (start_ts, end_ts, value) from a price sensor's attributes.

    Understands the common shapes: Nord Pool (HACS) ``raw_today``/``raw_tomorrow``,
    ENTSO-e ``prices_today``/``prices_tomorrow``/``prices``, Tibber/Octopus/EnergyZero
    style ``prices``/``forecast``/``data``/``rates`` lists of dicts, and plain
    ``today``/``tomorrow`` lists of numbers.
    """
    periods: list[tuple[float, float, float]] = []
    seen_dict_keys = False
    for key in ("raw_today", "raw_tomorrow", "prices_today", "prices_tomorrow", "prices", "forecast", "data",
                "rates", "today_prices", "tomorrow_prices", "price_list"):
        val = attrs.get(key)
        if isinstance(val, list) and val and isinstance(val[0], dict):
            seen_dict_keys = True
            periods += _periods_from_dicts(val, tz)
    if not seen_dict_keys:
        for key, day in (("today", today), ("tomorrow", today + timedelta(days=1))):
            val = attrs.get(key)
            if isinstance(val, list) and val and not isinstance(val[0], dict):
                periods += _periods_from_list(val, day, tz)
    # de-duplicate (prices + prices_today often hold the same data)
    uniq: dict[float, tuple[float, float, float]] = {}
    for p in periods:
        uniq[p[0]] = p
    return [uniq[k] for k in sorted(uniq)]


def to_quarters(periods: list[tuple[float, float, float]], scale: float = 1.0) -> dict[int, float]:
    """Spread price periods (hour or quarter) over quarter starts, scaled to per kWh."""
    out: dict[int, float] = {}
    for start, end, value in periods:
        q = quarter_of(start)
        while q < end:
            out[q] = value * scale
            q += QUARTER_S
    return out


def nordpool_response(resp: dict[str, Any], area: str | None) -> list[tuple[float, float, float]]:
    """Periods from the core Nord Pool integration's ``get_prices_for_date`` response."""
    if not isinstance(resp, dict) or not resp:
        return []
    rows = resp.get(area) if area and area in resp else next(iter(resp.values()))
    return _periods_from_dicts(rows if isinstance(rows, list) else [], UTC)
