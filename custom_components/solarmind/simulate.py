"""What would the last days have cost with another tariff?

Replays the recorded minute rows (grid and PV power, the last 14 days) under other
price settings: a fixed price, a dynamic (per quarter) contract or a monthly average
contract. The energy stays what it was; only the price changes, so the answer is exact
for the energy you really used. (How the loads would have been steered differently
under another tariff is not simulated: a boiler's temperature or a car's charge cannot
be replayed truthfully.)

Pure Python, no Home Assistant imports.
"""

from __future__ import annotations

from datetime import datetime
from typing import Any

from .tariff import (
    PRICE_SPOT,
    SPOT_QUARTER,
    fixed_prices,
    month_key,
    month_price,
    quarter_of,
    spot_export,
    spot_import,
)


def _rows(samples: dict[str, list[list[Any]]], start: float, end: float) -> list[list[Any]]:
    out = []
    for key in sorted(samples):
        out += [r for r in samples[key] if start <= r[0] < end]
    return out


def simulate(
    samples: dict[str, list[list[Any]]],
    spot: dict[int, float],
    scenarios: dict[str, dict[str, Any]],
    start: float,
    end: float,
    tz: Any,
) -> dict[str, Any]:
    """Cost per scenario over [start, end). Each scenario is a full settings dict."""
    rows = _rows(samples, start, end)
    energy = {"pv_kwh": 0.0, "import_kwh": 0.0, "export_kwh": 0.0, "minutes": len(rows)}
    per_min = []
    for r in rows:
        pv = max(0.0, r[1] or 0.0) / 60000.0
        grid = (r[2] or 0.0) / 60000.0
        imp, exp = max(0.0, grid), max(0.0, -grid)
        energy["pv_kwh"] += pv
        energy["import_kwh"] += imp
        energy["export_kwh"] += exp
        per_min.append((r[0], pv, imp, exp))
    out: dict[str, Any] = {"energy": {k: round(v, 3) if isinstance(v, float) else v for k, v in energy.items()}, "scenarios": {}}
    for name, settings in scenarios.items():
        out["scenarios"][name] = _cost(per_min, spot, settings, tz)
    return out


def _cost(per_min: list[tuple[float, float, float, float]], spot: dict[int, float], settings: dict[str, Any], tz: Any) -> dict[str, Any]:
    mode = settings.get("price_mode") or "fixed"
    imp_eur = exp_eur = self_eur = 0.0
    missing = 0
    month_cache: dict[str, Any] = {}
    if mode == PRICE_SPOT and settings.get("spot_period") != SPOT_QUARTER:
        # Weights from the replayed energy itself (production / consumption x spot price).
        weights: dict[str, dict[str, float]] = {}
        for ts, pv, imp, _ in per_min:
            q = spot.get(quarter_of(ts))
            if q is None:
                continue
            w = weights.setdefault(month_key(datetime.fromtimestamp(ts, tz=tz)),
                                   {"pv_spot": 0.0, "pv_kwh": 0.0, "imp_spot": 0.0, "imp_kwh": 0.0})
            w["pv_spot"] += pv * q
            w["pv_kwh"] += pv
            w["imp_spot"] += imp * q
            w["imp_kwh"] += imp
        for mk, w in weights.items():
            month_cache[mk] = month_price(mk, spot, settings, tz, w)
    for ts, pv, imp, exp in per_min:
        local = datetime.fromtimestamp(ts, tz=tz)
        if mode == PRICE_SPOT:
            q = spot.get(quarter_of(ts))
            if settings.get("spot_period") == SPOT_QUARTER:
                if q is None:
                    missing += 1
                    continue
                p_imp, p_exp = spot_import(q, settings), spot_export(q, settings)
            else:
                mp = month_cache.get(month_key(local))
                if mp is None or mp.import_price is None:
                    missing += 1
                    continue
                p_imp, p_exp = mp.import_price, mp.export_price or 0.0
        else:
            p_imp, p_exp = fixed_prices(settings, local)
        imp_eur += imp * p_imp
        exp_eur += exp * p_exp
        self_eur += max(0.0, pv - exp) * p_imp + exp * p_exp
    return {
        "import_eur": round(imp_eur, 2),
        "export_eur": round(exp_eur, 2),
        "net_eur": round(imp_eur - exp_eur, 2),
        "solar_eur": round(self_eur, 2),
        "missing_minutes": missing,
    }
