import type { ConfigPayload, Hass, Live, Load, Mode, Settings } from "./types";

export const getConfig = (hass: Hass) => hass.connection.sendMessagePromise<ConfigPayload>({ type: "solarmind/config" });
export const saveSettings = (hass: Hass, settings: Settings) =>
  hass.connection.sendMessagePromise({ type: "solarmind/settings/save", settings });
export const saveLoad = (hass: Hass, load: Partial<Load>) =>
  hass.connection.sendMessagePromise<{ load: Load }>({ type: "solarmind/loads/save", load });
export const deleteLoad = (hass: Hass, load_id: string) =>
  hass.connection.sendMessagePromise({ type: "solarmind/loads/delete", load_id });
export const reorderLoads = (hass: Hass, order: string[]) =>
  hass.connection.sendMessagePromise({ type: "solarmind/loads/reorder", order });
export const setMode = (hass: Hass, load_id: string, mode: Mode) =>
  hass.connection.sendMessagePromise({ type: "solarmind/loads/set_mode", load_id, mode });
export const setEvOnCurrent = (hass: Hass, load_id: string, current: number | null) =>
  hass.connection.sendMessagePromise({ type: "solarmind/loads/set_ev_on_current", load_id, current });
export const setEvMinPower = (hass: Hass, load_id: string, power_w: number | null) =>
  hass.connection.sendMessagePromise({ type: "solarmind/loads/set_ev_min_power", load_id, power_w });
export const notifyTest = (hass: Hass) => hass.connection.sendMessagePromise({ type: "solarmind/notify/test" });
export const getAnalytics = (hass: Hass, start: number, end: number, load_id: string | null) =>
  hass.connection.sendMessagePromise<any>({ type: "solarmind/analytics", start, end, load_id });
export const getPlan = (hass: Hass) => hass.connection.sendMessagePromise<any>({ type: "solarmind/plan" });
export const getPrices = (hass: Hass) => hass.connection.sendMessagePromise<any>({ type: "solarmind/prices" });
export const refreshPrices = (hass: Hass, force = false) =>
  hass.connection.sendMessagePromise<any>({ type: "solarmind/prices/refresh", force });
export const repriceMonth = (hass: Hass, month: string) =>
  hass.connection.sendMessagePromise<any>({ type: "solarmind/prices/reprice", month });
export const exportCsv = (hass: Hass, start?: string, end?: string) =>
  hass.connection.sendMessagePromise<{ csv: string; filename: string }>({ type: "solarmind/history/export", ...(start ? { start } : {}), ...(end ? { end } : {}) });
export const recomputeDay = (hass: Hass, day: string) =>
  hass.connection.sendMessagePromise<any>({ type: "solarmind/history/recompute_day", day });
export const clearDay = (hass: Hass, day: string) =>
  hass.connection.sendMessagePromise<{ cleared: boolean }>({ type: "solarmind/history/clear_day", day });
export const simulate = (hass: Hass, start: number, end: number, fixed_import?: number, fixed_export?: number) =>
  hass.connection.sendMessagePromise<any>({
    type: "solarmind/simulate", start, end,
    ...(fixed_import != null ? { fixed_import } : {}), ...(fixed_export != null ? { fixed_export } : {}),
  });
/** Offer a text file for download in the browser. */
export const download = (filename: string, text: string, mime = "text/csv") => {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
export const subscribeLive = (hass: Hass, cb: (live: Live) => void) =>
  hass.connection.subscribeMessage<Live>(cb, { type: "solarmind/subscribe" });
export interface LogEntry { seq: number; ts: number; level: string; source: string; message: string }
export interface LogsPayload { entries: LogEntry[]; verbose: boolean; max: number }
export const getLogs = (hass: Hass) => hass.connection.sendMessagePromise<LogsPayload>({ type: "solarmind/logs" });
export const clearLogs = (hass: Hass) => hass.connection.sendMessagePromise<LogsPayload>({ type: "solarmind/logs/clear" });
export const setVerboseLogs = (hass: Hass, enabled: boolean) =>
  hass.connection.sendMessagePromise<LogsPayload>({ type: "solarmind/logs/verbose", enabled });
