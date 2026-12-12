import { LitElement, css, html } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { clearDay, download, exportCsv, getPrices, notifyTest, recomputeDay, refreshPrices, repriceMonth, saveSettings } from "../api";
import { t } from "../i18n";
import { cardStyles, currencySymbol, fmtEur, fmtNum, fmtPrice, tokens } from "../styles/tokens";
import type { Hass, Settings } from "../types";
import type { FieldSpec } from "./shared/sm-form";
import "./shared/sm-form";
import "./shared/sm-list-row";
import "./sm-logs";

interface Category {
  id: string;
  group: string;
  icon: string;
  fields: FieldSpec[];
  summary: (s: Settings, hass: Hass, site: Record<string, any>) => string;
}

const isSpot = (d: Settings) => d.price_mode === "spot";
const isMonthly = (d: Settings) => isSpot(d) && d.spot_period !== "quarter";
const perKwh = () => `${currencySymbol()}/kWh`;

/** Groups of the settings list, in this order. */
const GROUPS = ["measure", "control", "info", "system"];

const kwh = (v: number | null | undefined) => (v == null ? "–" : `${v.toFixed(1)} kWh`);
const forecastOn = (d: Settings) => !!(d.forecast_ev_priority || d.forecast_ev_floor_pause);

const opt = (key: string, values: string[]) => values.map((v) => ({ value: v, label: t(`s.${key}.${v}`) }));
const ent = (hass: Hass, id?: string | null) => (id ? (hass.states[id]?.attributes.friendly_name ?? id) : t("detail.not_set"));

const notifyOptions = (hass: Hass) =>
  Object.keys(hass.services?.notify ?? {})
    .filter((s) => !["send_message", "persistent_notification"].includes(s))
    .sort((a, b) => Number(b.startsWith("mobile_app_")) - Number(a.startsWith("mobile_app_")) || a.localeCompare(b))
    .map((s) => ({
      value: `notify.${s}`,
      label: s.startsWith("mobile_app_") ? `📱 ${s.slice(11).replace(/_/g, " ")}` : s.replace(/_/g, " "),
    }));

const categories = (hass: Hass, prices: any): Category[] => [
  // Meten
  {
    id: "meter", group: "measure", icon: "mdi:meter-electric-outline",
    fields: [
      { key: "grid_mode", kind: "select", options: opt("grid_mode", ["single", "split"]) },
      { key: "grid_power_entity", kind: "entity", domains: ["sensor"], show: (d) => d.grid_mode !== "split" },
      { key: "grid_sign", kind: "select", options: opt("grid_sign", ["import_positive", "export_positive"]), show: (d) => d.grid_mode !== "split" },
      { key: "grid_import_entity", kind: "entity", domains: ["sensor"], show: (d) => d.grid_mode === "split" },
      { key: "grid_export_entity", kind: "entity", domains: ["sensor"], show: (d) => d.grid_mode === "split" },
      { key: "voltage", kind: "number", unit: "V" },
    ],
    summary: (s, h) => ent(h, s.grid_mode === "split" ? s.grid_import_entity : s.grid_power_entity),
  },
  {
    id: "pv", group: "measure", icon: "mdi:solar-power-variant",
    fields: [{ key: "pv_power_entity", kind: "entity", domains: ["sensor"], helper: t("s.pv_power_entity.help") }],
    summary: (s, h) => ent(h, s.pv_power_entity),
  },
  {
    id: "counters", group: "measure", icon: "mdi:counter",
    fields: [
      { key: "grid_import_energy_entity", kind: "entity", domains: ["sensor"] },
      { key: "grid_export_energy_entity", kind: "entity", domains: ["sensor"] },
      { key: "pv_energy_entity", kind: "entity", domains: ["sensor"] },
      { key: "backfill_enabled", kind: "bool", helper: t("s.backfill_enabled.help") },
    ],
    summary: (s) => {
      const n = ["grid_import_energy_entity", "grid_export_energy_entity", "pv_energy_entity"].filter((k) => s[k]).length;
      return n ? t("s.counters.summary").replace("{n}", String(n)) : t("detail.not_set");
    },
  },
  // Slim sturen
  {
    id: "general", group: "control", icon: "mdi:power",
    fields: [{ key: "enabled", kind: "bool", helper: t("s.enabled.help") }],
    summary: (s) => (s.enabled ? t("s.enabled") : t("site.disabled")),
  },
  {
    id: "forecast", group: "control", icon: "mdi:weather-partly-cloudy",
    fields: [
      { key: "pv_forecast_remaining_entity", kind: "entity", domains: ["sensor"], helper: t("s.pv_forecast_remaining_entity.help") },
      { key: "pv_forecast_today_entity", kind: "entity", domains: ["sensor"], helper: t("s.pv_forecast_today_entity.help") },
      { key: "pv_forecast_tomorrow_entity", kind: "entity", domains: ["sensor"], helper: t("s.pv_forecast_tomorrow_entity.help") },
      { key: "forecast_ev_priority", kind: "bool", helper: t("s.forecast_ev_priority.help") },
      { key: "forecast_ev_floor_pause", kind: "bool", helper: t("s.forecast_ev_floor_pause.help") },
      { key: "forecast_ev_floor_kwh", kind: "number", unit: "kWh", step: 0.5, helper: t("s.forecast_ev_floor_kwh.help"), show: (d) => !!d.forecast_ev_floor_pause },
      { key: "forecast_factor_auto", kind: "bool", helper: t("s.forecast_factor_auto.help") },
      { key: "forecast_factor_pct", kind: "number", unit: "%", step: 5, helper: t("s.forecast_factor_pct.help"), show: (d) => forecastOn(d) && !d.forecast_factor_auto },
      { key: "forecast_house_kwh", kind: "number", unit: "kWh", step: 0.5, helper: t("s.forecast_house_kwh.help"), show: forecastOn },
    ],
    summary: (s, h, site) => {
      const f = site?.forecast;
      if (f?.remaining_kwh != null) return t("s.forecast.summary").replace("{kwh}", kwh(f.remaining_kwh));
      if (s.pv_forecast_remaining_entity || s.pv_forecast_today_entity) return ent(h, s.pv_forecast_remaining_entity || s.pv_forecast_today_entity);
      return t("detail.not_set");
    },
  },
  {
    id: "planning", group: "control", icon: "mdi:calendar-clock",
    fields: [
      { key: "plan_enabled", kind: "bool", helper: t("s.plan_enabled.help") },
      { key: "plan_boiler_night", kind: "bool", helper: t("s.plan_boiler_night.help") },
      { key: "plan_ev", kind: "bool", helper: t("s.plan_ev.help") },
      { key: "plan_battery_night", kind: "bool", helper: t("s.plan_battery_night.help") },
      { key: "plan_peak_spread", kind: "bool", helper: t("s.plan_peak_spread.help") },
      { key: "plan_use_prices", kind: "bool", helper: t("s.plan_use_prices.help") },
      { key: "plan_learn_base", kind: "bool", helper: t("s.plan_learn_base.help") },
      { key: "plan_base_w", kind: "number", unit: "W", step: 50, show: (d) => !d.plan_learn_base },
      { key: "plan_pv_estimate", kind: "select", options: opt("plan_pv_estimate", ["pv_estimate", "pv_estimate10"]), helper: t("s.plan_pv_estimate.help") },
      { key: "forecast_factor_pct", kind: "number", unit: "%", step: 5, helper: t("s.forecast_factor_pct.help"), show: (d) => !d.forecast_factor_auto },
      { key: "plan_horizon_h", kind: "number", unit: "u", step: 6, helper: t("s.plan_horizon_h.help") },
    ],
    summary: (s, _h, site) => {
      if (!s.plan_enabled) return t("s.planning.trial");
      const n = Object.values(site?.plan?.loads ?? {}).filter((p: any) => p.grid_kwh > 0.01).length;
      return n ? t("s.planning.summary").replace("{n}", String(n)) : t("s.planning.on");
    },
  },
  {
    id: "peak", group: "control", icon: "mdi:chart-bell-curve-cumulative",
    fields: [
      { key: "peak_guard_enabled", kind: "bool", helper: t("s.peak.help") },
      { key: "peak_limit_w", kind: "number", unit: "W", step: 100, show: (d) => d.peak_guard_enabled },
      { key: "peak_margin_w", kind: "number", unit: "W", step: 50, show: (d) => d.peak_guard_enabled },
      { key: "peak_follow_month_max", kind: "bool", helper: t("s.peak_follow.help"), show: (d) => d.peak_guard_enabled },
    ],
    summary: (s) => (s.peak_guard_enabled ? `${(s.peak_limit_w / 1000).toFixed(1)} kW` : t("detail.off")),
  },
  {
    id: "night", group: "control", icon: "mdi:weather-night",
    fields: [
      { key: "night_start", kind: "time" },
      { key: "night_end", kind: "time" },
    ],
    summary: (s) => `${s.night_start} – ${s.night_end}`,
  },
  {
    id: "cheap", group: "control", icon: "mdi:cash-minus",
    fields: [
      { key: "negative_price_on", kind: "bool", helper: t("s.negative_price_on.help") },
      { key: "negative_price_threshold", kind: "number", unit: perKwh(), step: 0.01, helper: t("s.negative_price_threshold.help"), show: (d) => !!d.negative_price_on },
    ],
    summary: (s) => (s.negative_price_on ? `≤ ${fmtPrice(s.negative_price_threshold ?? 0)}` : t("detail.off")),
  },
  {
    id: "vacation", group: "control", icon: "mdi:palm-tree",
    fields: [
      { key: "vacation_enabled", kind: "bool", helper: t("s.vacation_enabled.help") },
      { key: "vacation_until", kind: "date", helper: t("s.vacation_until.help"), show: (d) => !!d.vacation_enabled },
    ],
    summary: (s, _h, site) => (s.vacation_enabled ? (site?.vacation ? t("s.vacation.active") : t("s.vacation.planned")) + (s.vacation_until ? ` · ${s.vacation_until}` : "") : t("detail.off")),
  },
  // Kosten en meldingen
  {
    id: "prices", group: "info", icon: "mdi:cash-multiple",
    fields: [
      { key: "price_mode", kind: "select", options: opt("price_mode", ["fixed", "entity", "spot"]), helper: t("s.price_mode.help") },
      // fixed (also the fallback of the other modes)
      { key: "price_import", kind: "number", unit: perKwh(), step: 0.01, helper: t("s.price_import.help") },
      { key: "price_export", kind: "number", unit: perKwh(), step: 0.01 },
      { key: "price_dual", kind: "bool", helper: t("s.price_dual.help"), show: (d) => (d.price_mode ?? "fixed") === "fixed" },
      { key: "price_import_low", kind: "number", unit: perKwh(), step: 0.01, show: (d) => (d.price_mode ?? "fixed") === "fixed" && !!d.price_dual },
      { key: "price_export_low", kind: "number", unit: perKwh(), step: 0.01, show: (d) => (d.price_mode ?? "fixed") === "fixed" && !!d.price_dual },
      { key: "price_low_start", kind: "time", show: (d) => (d.price_mode ?? "fixed") === "fixed" && !!d.price_dual },
      { key: "price_low_end", kind: "time", show: (d) => (d.price_mode ?? "fixed") === "fixed" && !!d.price_dual },
      { key: "price_low_weekend", kind: "bool", show: (d) => (d.price_mode ?? "fixed") === "fixed" && !!d.price_dual },
      // a price sensor
      { key: "price_import_entity", kind: "entity", domains: ["sensor", "input_number"], helper: t("s.price_import_entity.help"), show: (d) => d.price_mode === "entity" },
      { key: "price_export_entity", kind: "entity", domains: ["sensor", "input_number"], show: (d) => d.price_mode === "entity" },
      // spot prices
      { key: "spot_source", kind: "select", options: opt("spot_source", ["nordpool", "entity"]), show: isSpot },
      { key: "spot_nordpool_entry", kind: "select", show: (d) => isSpot(d) && d.spot_source !== "entity",
        options: [{ value: "", label: t("s.spot_nordpool_entry.auto") }].concat(
          (prices?.nordpool ?? []).map((e: any) => ({ value: e.entry_id, label: `${e.title} (${(e.areas ?? []).join(", ")})` }))),
        helper: (prices?.nordpool ?? []).length ? undefined : t("s.spot_nordpool_entry.none") },
      { key: "spot_nordpool_area", kind: "text", helper: t("s.spot_nordpool_area.help"), show: (d) => isSpot(d) && d.spot_source !== "entity" },
      { key: "spot_entity", kind: "entity", domains: ["sensor"], helper: t("s.spot_entity.help"), show: (d) => isSpot(d) && d.spot_source === "entity" },
      { key: "spot_unit", kind: "select", options: opt("spot_unit", ["auto", "mwh", "kwh", "ct_kwh"]), show: isSpot },
      { key: "spot_period", kind: "select", options: opt("spot_period", ["month", "quarter"]), helper: t("s.spot_period.help"), show: isSpot },
      { key: "spot_import_factor", kind: "number", step: 0.001, show: isSpot },
      { key: "spot_import_adder", kind: "number", unit: perKwh(), step: 0.001, show: isSpot },
      { key: "spot_vat_pct", kind: "number", unit: "%", step: 1, show: isSpot },
      { key: "spot_import_fixed", kind: "number", unit: perKwh(), step: 0.001, helper: t("s.spot_import_fixed.help"), show: isSpot },
      { key: "spot_import_weighting", kind: "select", options: opt("spot_import_weighting", ["flat", "consumption"]), show: isMonthly },
      { key: "spot_export_factor", kind: "number", step: 0.001, show: isSpot },
      { key: "spot_export_adder", kind: "number", unit: perKwh(), step: 0.001, show: isSpot },
      { key: "spot_export_weighting", kind: "select", options: opt("spot_export_weighting", ["solar", "flat"]), show: isMonthly },
      { key: "spot_export_floor_zero", kind: "bool", show: isSpot },
    ],
    summary: (s, _h, site) => {
      const p = site?.price;
      const mode = t(`s.price_mode.${s.price_mode ?? "fixed"}`);
      return p ? `${fmtPrice(p.import)} / ${fmtPrice(p.export)} · ${mode}` : mode;
    },
  },
  {
    id: "capacity_cost", group: "info", icon: "mdi:chart-bell-curve",
    fields: [
      { key: "capacity_price_kw_year", kind: "number", unit: `${currencySymbol()}/kW/j`, step: 0.01, helper: t("s.capacity_price_kw_year.help") },
      { key: "capacity_min_kw", kind: "number", unit: "kW", step: 0.1 },
    ],
    summary: (s, _h, site) => (s.capacity_price_kw_year ? `${fmtEur(site?.capacity_month_eur)} ${t("s.capacity.this_month")}` : t("detail.off")),
  },
  {
    id: "savings", group: "info", icon: "mdi:piggy-bank-outline",
    fields: [
      { key: "saving_offset", kind: "number", unit: currencySymbol(), step: 1, helper: t("s.saving_offset.help") },
      { key: "install_cost", kind: "number", unit: currencySymbol(), step: 1, helper: t("s.install_cost.help") },
      { key: "install_date", kind: "date" },
    ],
    summary: (_s, _h, site) => (site?.savings?.total_eur != null ? `${fmtEur(site.savings.total_eur, 0)} ${t("s.savings.total")}` : t("detail.not_set")),
  },
  {
    id: "notify", group: "info", icon: "mdi:bell-outline",
    fields: [
      { key: "notify_services", kind: "multi", options: notifyOptions(hass), helper: t("s.notify_services.help") },
      { key: "notify_peak", kind: "bool", helper: t("s.notify_peak.help") },
      { key: "notify_ev", kind: "bool", helper: t("s.notify_ev.help") },
      { key: "notify_faults", kind: "bool", helper: t("s.notify_faults.help") },
      { key: "notify_pv", kind: "bool", helper: t("s.notify_pv.help") },
    ],
    summary: (s) => {
      const n = (s.notify_services ?? []).length;
      return n ? t("s.notify.summary").replace("{n}", String(n)) : t("detail.off");
    },
  },
  // Systeem
  {
    id: "data", group: "system", icon: "mdi:database-outline",
    fields: [],
    summary: () => t("s.cat.data.summary"),
  },
  {
    id: "debug", group: "system", icon: "mdi:bug-outline",
    fields: [],
    summary: () => `${t("s.cat.debug.summary")} · ${t("s.version").replace("{v}", __PANEL_VERSION__)}`,
  },
];

/** Settings as categories (list) with the chosen category's form next to it. Saves on change. */
@customElement("sm-settings")
export class SmSettings extends LitElement {
  @property({ attribute: false }) hass!: Hass;
  @property({ attribute: false }) settings!: Settings;
  @property({ attribute: false }) site: Record<string, any> = {};
  @property({ type: Boolean }) narrow = false;
  @state() private _cat: string | null = null;
  @state() private _draft: Settings = {};
  @state() private _testMsg = "";
  @state() private _prices: any = null;
  @state() private _busy = "";
  @state() private _msg = "";
  @state() private _day = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  @state() private _confirmClear = false;

  static styles = [
    tokens,
    cardStyles,
    css`
      :host { display: block; }
      .md { display: grid; grid-template-columns: minmax(0, 360px) minmax(0, 1fr); gap: 16px; align-items: start; }
      .md.single { grid-template-columns: 1fr; max-width: 720px; }
      .nav { padding: 4px 0 8px; }
      .group { padding: 16px 16px 4px; font-size: 12px; font-weight: 500; letter-spacing: 0.06em; text-transform: uppercase; color: var(--secondary-text-color); }
      .group + sm-list-row { margin-top: 0; }
      .nav hr { border: none; border-top: 1px solid var(--sm-border); margin: 8px 0 0; }
      .plan { margin: 0 0 16px; padding: 12px 14px; border-radius: var(--sm-radius); background: var(--sm-fill); font-size: 14px; line-height: 1.55; }
      .plan b { font-weight: 500; }
      .plan .on { color: var(--sm-solar); }
      sm-list-row.sel { background: var(--sm-fill-primary); }
      .detail .card-body { padding-top: 4px; }
      .back { display: flex; align-items: center; gap: 4px; }
      .test { display: flex; align-items: center; gap: 12px; margin-top: 16px; font-size: 13px; color: var(--secondary-text-color); }
      .desc { font-size: 14px; color: var(--secondary-text-color); margin: 0 0 16px; line-height: 1.5; }
      .price { margin: 0 0 16px; padding: 12px 14px; border-radius: var(--sm-radius); background: var(--sm-fill); font-size: 14px; line-height: 1.6; }
      .price b { font-weight: 500; font-variant-numeric: tabular-nums; }
      .price table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
      .price td, .price th { padding: 4px 6px; text-align: right; font-variant-numeric: tabular-nums; }
      .price td:first-child, .price th:first-child { text-align: left; }
      .price th { font-weight: 500; color: var(--secondary-text-color); }
      .row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin: 12px 0; }
      .row input[type="date"] { font: inherit; height: 40px; padding: 0 10px; border-radius: var(--sm-radius-sm); border: 1px solid var(--sm-border-strong); background: var(--sm-surface); color: var(--primary-text-color); }
      .msg { font-size: 13px; color: var(--secondary-text-color); }
      .muted { color: var(--secondary-text-color); }
      h3 { font-size: 14px; font-weight: 500; margin: 20px 0 4px; }
    `,
  ];

  willUpdate(changed: Map<string, unknown>) {
    if (changed.has("settings")) this._draft = { ...this.settings };
    if (this._cat === null && !this.narrow) this._cat = "meter";
  }

  updated(changed: Map<string, unknown>) {
    if (changed.has("_cat") && this._cat === "prices") this._loadPrices();
  }

  private async _loadPrices() {
    try {
      this._prices = await getPrices(this.hass);
    } catch {
      this._prices = null;
    }
  }

  private async _run(name: string, fn: () => Promise<string>) {
    this._busy = name;
    this._msg = "";
    try {
      this._msg = await fn();
    } catch (err: any) {
      this._msg = err?.message ?? String(err);
    } finally {
      this._busy = "";
    }
  }

  /** Price now, the month's average and the fetched months (prices category). */
  private _pricePanel() {
    const p = this._prices;
    const live = this.site?.price;
    const months = Object.entries(p?.months ?? {}).reverse() as [string, any][];
    const monthly = isMonthly(this._draft);
    return html`<div class="price">
      ${live ? html`${t("s.price.now")} <b>${fmtPrice(live.import)}</b> / <b>${fmtPrice(live.export)}</b>
        <span class="muted">· ${t(`s.price.source.${live.source}`)}${live.final ? "" : ` · ${t("s.price.provisional")}`}</span><br />` : ""}
      ${isSpot(this._draft) && p
        ? html`${p.month?.import != null
              ? html`${t("s.price.month_avg")} <b>${fmtPrice(p.month.spot_avg)}</b> ${t("s.price.spot")} → <b>${fmtPrice(p.month.import)}</b> / <b>${fmtPrice(p.month.export)}</b>
                  <span class="muted">(${p.month.quarters} ${t("s.price.quarters")}${p.month.complete ? "" : `, ${t("s.price.provisional")}`})</span><br />`
              : html`${t("s.price.no_spot")}<br />`}
            ${p.error ? html`<span class="muted">${t("s.price.error")}: ${p.error}</span><br />` : ""}
            <div class="row">
              <button class="text" ?disabled=${!!this._busy} @click=${() => this._run("refresh", async () => {
                this._prices = { ...this._prices, ...(await refreshPrices(this.hass, true)) };
                return t("s.price.refreshed");
              })}>${t("s.price.refresh")}</button>
              <span class="msg">${this._busy === "refresh" ? "…" : this._msg}</span>
            </div>
            ${monthly && months.length
              ? html`<table>
                  <tr><th>${t("s.price.month")}</th><th>${t("s.price.spot")}</th><th>${t("s.price_import")}</th><th>${t("s.price_export")}</th><th></th></tr>
                  ${months.map(([mk, m]) => html`<tr><td>${mk}${m.final ? "" : " *"}</td><td>${fmtPrice(m.spot_avg)}</td><td>${fmtPrice(m.import)}</td>
                    <td>${fmtPrice(m.export)}</td><td><button class="text" ?disabled=${!!this._busy}
                      @click=${() => this._run("reprice", async () => {
                        await repriceMonth(this.hass, mk);
                        await this._loadPrices();
                        return t("s.price.repriced").replace("{m}", mk);
                      })}>${t("s.price.reprice")}</button></td></tr>`)}
                </table><span class="muted">* ${t("s.price.provisional")}</span>`
              : ""}`
        : ""}
    </div>`;
  }

  /** Data tools: CSV, recompute or clear a day, the last restart gap. */
  private _dataPanel() {
    const bf = this.site?.backfill;
    return html`
      <h3>${t("s.data.export")}</h3>
      <p class="desc">${t("s.data.export.desc")}</p>
      <div class="row"><button class="text" ?disabled=${!!this._busy} @click=${() => this._run("csv", async () => {
        const r = await exportCsv(this.hass);
        download(r.filename, r.csv);
        return t("s.data.exported");
      })}>${t("s.data.export.button")}</button></div>
      <h3>${t("s.data.day")}</h3>
      <p class="desc">${t("s.data.day.desc")}</p>
      <div class="row">
        <input type="date" .value=${this._day} @change=${(e: Event) => { this._day = (e.target as HTMLInputElement).value; this._confirmClear = false; }} />
        <button class="text" ?disabled=${!!this._busy || !this._day} @click=${() => this._run("recompute", async () => {
          const r = await recomputeDay(this.hass, this._day);
          return t("s.data.recomputed").replace("{pv}", fmtNum(r.pv_kwh)).replace("{imp}", fmtNum(r.import_kwh)).replace("{exp}", fmtNum(r.export_kwh));
        })}>${t("s.data.recompute")}</button>
        <button class="text" ?disabled=${!!this._busy || !this._day} @click=${() => {
          if (!this._confirmClear) { this._confirmClear = true; this._msg = t("s.data.clear_confirm"); return; }
          this._confirmClear = false;
          this._run("clear", async () => ((await clearDay(this.hass, this._day)).cleared ? t("s.data.cleared") : t("s.data.nothing")));
        }}>${this._confirmClear ? t("s.data.clear_sure") : t("s.data.clear")}</button>
      </div>
      <div class="msg">${this._busy ? "…" : this._msg}</div>
      ${bf ? html`<p class="desc">${t("s.data.backfill")}: ${t(`s.data.backfill.${bf.result}`)}</p>` : ""}`;
  }

  private async _change(key: string, value: any) {
    this._draft = { ...this._draft, [key]: value };
    this.dispatchEvent(new CustomEvent("saving", { bubbles: true, composed: true }));
    try {
      await saveSettings(this.hass, { [key]: value });
      this.dispatchEvent(new CustomEvent("settings-saved", { detail: { settings: this._draft }, bubbles: true, composed: true }));
    } catch (err: any) {
      this.dispatchEvent(new CustomEvent("save-error", { detail: { error: err?.message ?? String(err) }, bubbles: true, composed: true }));
    }
  }

  private async _test() {
    this._testMsg = "";
    try {
      await notifyTest(this.hass);
      this._testMsg = t("s.notify.test_sent");
    } catch (err: any) {
      this._testMsg = err?.message ?? String(err);
    }
  }

  /** What the forecast planning decides right now. */
  private _plan() {
    const f = this.site?.forecast;
    if (!f || f.remaining_kwh == null) return html`<div class="plan">${t("s.plan.none")}</div>`;
    const yes = (on: boolean) => html`<b class=${on ? "on" : ""}>${on ? t("s.plan.yes") : t("s.plan.no")}</b>`;
    return html`<div class="plan">
      ${t("s.plan.remaining")} <b>${kwh(f.remaining_kwh)}</b>, ${t("s.plan.usable")} <b>${kwh(f.usable_kwh)}</b><br />
      ${t("s.plan.boilers")} <b>${kwh(f.boiler_need_kwh)}</b><br />
      ${this._draft.forecast_ev_priority ? html`${t("s.plan.ev_first")} ${yes(f.ev_first)}<br />` : ""}
      ${this._draft.forecast_ev_floor_pause ? html`${t("s.plan.floor_paused")} ${yes(f.ev_floor_paused)}` : ""}
    </div>`;
  }

  render() {
    const cats = categories(this.hass, this._prices);
    const cat = cats.find((c) => c.id === this._cat);
    const showNav = !this.narrow || !cat;
    const showDetail = !!cat;
    return html`<div class="md ${this.narrow ? "single" : ""}">
      ${showNav
        ? html`<div class="card nav">
            ${GROUPS.map(
              (g, i) => html`${i ? html`<hr />` : ""}<div class="group">${t(`s.group.${g}`)}</div>
                ${cats.filter((c) => c.group === g).map(
                  (c) => html`<sm-list-row class=${c.id === this._cat && !this.narrow ? "sel" : ""} .icon=${c.icon} .heading=${t(`s.cat.${c.id}`)}
                    .secondary=${c.summary(this._draft, this.hass, this.site ?? {})} clickable @row-click=${() => (this._cat = c.id)}></sm-list-row>`,
                )}`,
            )}
          </div>`
        : ""}
      ${showDetail
        ? html`<div class="card detail">
            <div class="card-head">
              ${this.narrow ? html`<button class="icon" @click=${() => (this._cat = null)}><ha-icon icon="mdi:arrow-left"></ha-icon></button>` : ""}
              <h2>${t(`s.cat.${cat!.id}`)}</h2>
            </div>
            <div class="card-body">
              <p class="desc">${t(`s.cat.${cat!.id}.desc`)}</p>
              ${cat!.id === "forecast" ? this._plan() : ""}
              ${cat!.id === "prices" ? this._pricePanel() : ""}
              ${cat!.id === "forecast" && this.site?.forecast_factor?.factor != null
                ? html`<div class="plan">${t("s.forecast_factor.learned").replace("{pct}", String(Math.round(this.site.forecast_factor.factor * 100))).replace("{days}", String(this.site.forecast_factor.days))}</div>`
                : ""}
              ${cat!.id === "debug"
                ? html`<sm-logs .hass=${this.hass}></sm-logs>`
                : cat!.id === "data"
                ? this._dataPanel()
                : html`<sm-form .hass=${this.hass} prefix="s" .fields=${cat!.fields} .data=${this._draft}
                    @value-changed=${(e: CustomEvent) => this._change(e.detail.key, e.detail.value)}></sm-form>`}
              ${cat!.id === "notify"
                ? html`<div class="test"><button class="text" ?disabled=${!(this._draft.notify_services ?? []).length}
                    @click=${this._test}>${t("s.notify.test")}</button><span>${this._testMsg}</span></div>`
                : ""}
            </div>
          </div>`
        : ""}
    </div>`;
  }
}
