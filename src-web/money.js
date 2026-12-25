// SparKompass: Rechenregeln, Datenmodell, Bon- und Kontoauszug-Erkennung, Sicherung (ohne Oberfläche).
import { ACCOUNTS, BUCKETS, CATEGORIES, DEBTS, INTERVALS, PAYMENTS, SHOPS, TYPES } from "./data.js";

// ---------- Datum ----------
const DAY = 86400000;
export const today = (n = new Date()) => Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / DAY);
const utc = (d) => new Date(d * DAY);
export const iso = (d) => utc(d).toISOString().slice(0, 10);
export function fromIso(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return null; const d = Date.UTC(+m[1], m[2] - 1, +m[3]) / DAY; return iso(d) === s ? d : null; }
export const ymd = (y, m, d) => Date.UTC(y, m - 1, d) / DAY;
const parts = (d) => { const x = utc(d); return [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()]; };
export const dayOf = (d) => parts(d)[2];
export const weekday = (d) => (((d + 3) % 7) + 7) % 7;
const f = (d, o) => utc(d).toLocaleDateString("de-DE", { ...o, timeZone: "UTC" });
export const date = (d) => f(d, { day: "2-digit", month: "2-digit", year: "numeric" });
export const dayShort = (d) => dayOf(d) + "." + parts(d)[1] + ".";
export const dayLong = (d) => f(d, { weekday: "long", day: "numeric", month: "long" });
export const clock = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const monthEndDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

// ---------- Geldmonat: beginnt am 1. oder am Zahltag ----------
/** Laufende Nummer des Geldmonats, in dem der Tag liegt. */
export const periodOf = (d, start = 1) => { const [y, m, t] = parts(d); return y * 12 + m - 1 - (t < start ? 1 : 0); };
export const periodFrom = (n, start = 1) => ymd(Math.floor(n / 12), (n % 12) + 1, start);
export const periodTo = (n, start = 1) => periodFrom(n + 1, start) - 1;
export const periodName = (n, start = 1) => (start === 1 ? f(periodFrom(n), { month: "long", year: "numeric" }) : dayShort(periodFrom(n, start)) + " bis " + dayShort(periodTo(n, start)));
export const periodShort = (n, start = 1) => f(periodTo(n, start) - 14, { month: "short" }).replace(".", "").slice(0, 3);

// ---------- Beträge ----------
export const eur = (c, sign = false) => (c < 0 ? "−" : sign && c > 0 ? "+" : "") + (Math.abs(c) / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
export const eur0 = (c) => (Math.round(c / 100) < 0 ? "−" : "") + Math.abs(Math.round(c / 100)).toLocaleString("de-DE") + " €";
export const plain = (c) => (c / 100).toLocaleString("de-DE", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2, useGrouping: false });
/** „1.234,56“, „12.34“ und „1.200“ in Cent; null bei Unsinn. */
export function cents(v) {
  let s = String(v ?? "").trim().replace(/[−–]/g, "-").replace(/\s|€|EUR/gi, ""); if (!s) return null;
  if (s.includes(",") && s.includes(".")) s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (s.includes(",")) s = s.replace(",", "."); else if (/^[+-]?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return null; const n = Math.round(Number(s) * 100); return Number.isSafeInteger(n) && Math.abs(n) <= 1e11 ? n : null;
}

// ---------- Datenmodell (gleiche Felder wie die Android-App) ----------
export const LISTS = ["accounts", "transactions", "budgets", "recurringBills", "savingsGoals", "savingsContributions", "debtsSplits"];
export const DEFAULTS = {
  accounts: { name: "", type: "GIRO", initialBalanceCents: 0, colorKey: "emerald", ibanLast4: "", notes: "", isArchived: false, sortOrder: 0, createdAtMillis: 0 },
  transactions: { type: "EXPENSE", amountCents: 0, title: "", merchant: "", category: "OTHER", accountId: 0, toAccountId: null, dateEpochDay: 0, paymentMethod: "GIROCARD", budgetBucket: "NEED", isRecurring: false, recurringId: null, receiptPath: null, ocrRawText: "", tags: "", notes: "", isDeleted: false, deletedAtMillis: null, createdAtMillis: 0 },
  budgets: { category: "OTHER", monthlyLimitCents: 0, rolloverEnabled: false, alertThresholdPercent: 80, notes: "" },
  recurringBills: { title: "", provider: "", amountCents: 0, type: "EXPENSE", category: "HOUSING", interval: "MONTHLY", nextDueEpochDay: 0, accountId: 0, autoRemindDaysBefore: 3, noticeDays: 30, isActive: true, lastBookedEpochDay: null, notes: "" },
  savingsGoals: { title: "", colorKey: "emerald", targetAmountCents: 0, currentAmountCents: 0, monthlyContributionCents: 0, targetEpochDay: null, linkedAccountId: null, isCompleted: false, notes: "", createdAtMillis: 0 },
  savingsContributions: { goalId: 0, amountCents: 0, dateEpochDay: 0, note: "", createdAtMillis: 0 },
  debtsSplits: { title: "", personName: "", amountCents: 0, paidCents: 0, direction: "I_OWE", dueEpochDay: null, isSettled: false, notes: "", createdAtMillis: 0 },
};
export function make(state, list, values) { const id = state[list].reduce((a, x) => Math.max(a, x.id), 0) + 1, x = { ...DEFAULTS[list], id, ...("createdAtMillis" in DEFAULTS[list] ? { createdAtMillis: Date.now() } : {}), ...values }; state[list].push(x); return x; }
export const live = (state) => state.transactions.filter((t) => !t.isDeleted);
export const isFixed = (t) => t.isRecurring || t.recurringId != null;
export const label = (t) => t.merchant || t.title || CATEGORIES[t.category][0];
const sum = (l, g = (x) => x.amountCents) => l.reduce((a, x) => a + g(x), 0);
const between = (l, a, b) => l.filter((t) => t.dateEpochDay >= a && t.dateEpochDay <= b);

// ---------- Konten ----------
export function balances(state, now) {
  const by = new Map(state.accounts.map((a) => [a.id, a.initialBalanceCents])), add = (id, c) => by.has(id) && by.set(id, by.get(id) + c);
  for (const t of live(state)) if (t.dateEpochDay <= now) { if (t.type === "INCOME") add(t.accountId, t.amountCents); else { add(t.accountId, -t.amountCents); if (t.type === "TRANSFER") add(t.toAccountId, t.amountCents); } }
  return by;
}

// ---------- Feste Kosten ----------
export const perYear = (b) => b.amountCents * INTERVALS[b.interval][1];
export const perMonth = (b) => Math.round(perYear(b) / 12);
/** Nächster Termin. Der Monatsletzte bleibt erhalten: Nach dem 28. Februar folgt der 31. März, wenn zuletzt am 31. gebucht wurde. */
export function advance(due, interval, last = null) {
  if (interval === "WEEKLY") return due + 7; if (interval === "BIWEEKLY") return due + 14;
  const n = { MONTHLY: 1, QUARTERLY: 3, SEMIANNUAL: 6, YEARLY: 12 }[interval], [y, m, t] = parts(due), k = y * 12 + m - 1 + n, yy = Math.floor(k / 12), mm = (k % 12) + 1, want = t === monthEndDay(y, m) && last != null ? Math.max(t, dayOf(last)) : t;
  return ymd(yy, mm, Math.min(want, monthEndDay(yy, mm)));
}
/** Offene Termine bis zu einem Tag, überfällige eingeschlossen. */
export function dues(b, to) { const out = []; if (!b.isActive) return out; for (let d = b.nextDueEpochDay, l = b.lastBookedEpochDay; d <= to && out.length < 60;) { out.push(d); const n = advance(d, b.interval, l); l = d; d = n; } return out; }
export function bookBill(state, b, amount = b.amountCents, day = b.nextDueEpochDay) {
  const t = make(state, "transactions", { type: b.type, amountCents: amount, title: b.title, merchant: b.provider || b.title, category: b.category, budgetBucket: CATEGORIES[b.category][1], accountId: b.accountId, dateEpochDay: day, paymentMethod: "SEPA_DIRECT_DEBIT", isRecurring: true, recurringId: b.id });
  const n = advance(b.nextDueEpochDay, b.interval, b.lastBookedEpochDay); b.lastBookedEpochDay = b.nextDueEpochDay; b.nextDueEpochDay = n; return t;
}
export function fixedSummary(state) { const l = state.recurringBills.filter((b) => b.isActive && b.type === "EXPENSE"), y = sum(l, perYear); return { month: Math.round(y / 12), year: y, reserve: sum(l.filter((b) => INTERVALS[b.interval][1] < 12), perMonth), count: l.length }; }

// ---------- Kompass ----------
/**
 * Was im Geldmonat frei ist: Einnahmen minus feste Kosten minus geplantes Sparen, geteilt durch die Tage.
 * Im ersten Monat zählt nur der Rest ab dem Einrichten; feste Posten, die vorher lagen, gelten als erledigt.
 */
export function course(state, n, now) {
  const s = state.settings, from = periodFrom(n, s.monthStart), to = periodTo(n, s.monthStart), tx = between(live(state), from, to), begun = s.startedDay > from && s.startedDay <= to, begin = begun ? s.startedDay : from;
  const of = (type, fixed) => sum(tx.filter((t) => t.type === type && isFixed(t) === fixed)); let income = of("INCOME", true), fixed = of("EXPENSE", true);
  if (to >= now) for (const b of state.recurringBills) { const k = dues(b, to).length, seen = begun && !k && b.isActive && b.interval === "MONTHLY" && b.lastBookedEpochDay == null ? 1 : 0, c = b.amountCents * (k + seen); if (b.type === "INCOME") income += c; else fixed += c; }
  const paid = sum(between(state.savingsContributions, from, to)), goals = to >= now ? sum(state.savingsGoals.filter((g) => !done(g)), (g) => g.monthlyContributionCents) : 0, saving = Math.max(goals, paid, 0), extra = of("INCOME", false);
  const len = to - begin + 1, share = begun ? len / (to - from + 1) : 1, pool = Math.round((income - fixed - saving) * share) + extra, varied = tx.filter((t) => t.type === "EXPENSE" && !isFixed(t) && t.dateEpochDay >= begin), spent = sum(varied);
  const r = { from, to, begin, income: income + extra, fixed, saving, pool, spent, left: pool - spent, known: income + extra > 0, current: now >= from && now <= to };
  if (!r.current) return r;
  r.daysLeft = to - now + 1; r.spentToday = sum(varied.filter((t) => t.dateEpochDay === now)); r.perDay = Math.floor((pool - (spent - r.spentToday)) / r.daysLeft); r.today = r.perDay - r.spentToday;
  r.over = Math.round(sum(varied.filter((t) => t.dateEpochDay <= now)) - (pool * (now - begin + 1)) / len); r.needle = pool > 0 ? Math.max(-1, Math.min(1, r.over / ((pool / len) * 7))) : 1; return r;
}
/** Ausgaben je Tag ohne feste Kosten. */
export function daily(state, a, b) { const out = Array(b - a + 1).fill(0); for (const t of between(live(state), a, b)) if (t.type === "EXPENSE" && !isFixed(t)) out[t.dateEpochDay - a] += t.amountCents; return out; }
/** Tage in Folge (bis gestern), an denen höchstens das durchschnittliche Tagesbudget ausgegeben wurde. */
export function streak(state, c, now) { if (!c.current || c.pool <= 0) return 0; const first = live(state).reduce((a, t) => Math.min(a, t.dateEpochDay), Infinity), a = Math.max(c.begin, first); if (a >= now) return 0; const l = daily(state, a, now - 1), max = c.pool / (c.to - c.begin + 1); let n = 0; while (n < l.length && l[l.length - 1 - n] <= max) n++; return n; }

// ---------- Umschläge ----------
export function envelopes(state, n) {
  const s = state.settings.monthStart, ex = live(state).filter((t) => t.type === "EXPENSE"), first = ex.reduce((a, t) => Math.min(a, t.dateEpochDay), Infinity), start = first === Infinity ? n : Math.max(n - 12, periodOf(first, s) + 1), used = (cat, k) => sum(between(ex, periodFrom(k, s), periodTo(k, s)).filter((t) => t.category === cat));
  return state.budgets.map((b) => { let carry = 0; if (b.rolloverEnabled) for (let k = start; k < n; k++) carry = Math.max(0, carry + b.monthlyLimitCents - used(b.category, k)); const total = b.monthlyLimitCents + carry, spent = used(b.category, n), pct = total > 0 ? (100 * spent) / total : spent ? 100 : 0; return { ...b, carry, total, spent, left: total - spent, pct, level: spent > total ? "over" : pct >= b.alertThresholdPercent ? "low" : "ok" }; });
}
/** Vorschläge aus dem Durchschnitt der letzten drei vollen Monate, auf 10 € gerundet. */
export function suggestBudgets(state, now) {
  const s = state.settings.monthStart, n = periodOf(now, s), ex = live(state).filter((t) => t.type === "EXPENSE" && !isFixed(t)), have = new Set(state.budgets.map((b) => b.category)), out = {}, first = ex.reduce((a, t) => Math.min(a, t.dateEpochDay), Infinity); if (first === Infinity) return [];
  const k = Math.min(3, n - periodOf(first, s)), list = k ? between(ex, periodFrom(n - k, s), periodFrom(n, s) - 1) : between(ex, periodFrom(n, s), now); for (const t of list) if (!have.has(t.category)) out[t.category] = (out[t.category] || 0) + t.amountCents;
  return Object.entries(out).map(([c, v]) => [c, Math.max(1000, Math.ceil(v / Math.max(1, k) / 1000) * 1000)]).sort((a, b) => b[1] - a[1]).slice(0, 8);
}

// ---------- Sparen ----------
export const done = (g) => g.targetAmountCents > 0 && g.currentAmountCents >= g.targetAmountCents;
export function goalPlan(g, now) {
  const left = Math.max(0, g.targetAmountCents - g.currentAmountCents), pct = g.targetAmountCents ? Math.min(100, (100 * g.currentAmountCents) / g.targetAmountCents) : 0, months = left ? (g.monthlyContributionCents > 0 ? Math.ceil(left / g.monthlyContributionCents) : null) : 0; let need = null;
  if (g.targetEpochDay != null && left) { const [y, m] = parts(g.targetEpochDay), [a, b] = parts(now); need = Math.ceil(left / Math.max(1, (y - a) * 12 + m - b)); } return { left, pct, months, need };
}
export function putAside(state, g, amount, day, note = "") { g.currentAmountCents = Math.max(0, g.currentAmountCents + amount); g.isCompleted = done(g); make(state, "savingsContributions", { goalId: g.id, amountCents: amount, dateEpochDay: day, note }); }
/** Wie viele Monate das Ersparte reicht, gemessen an den Ausgaben der letzten drei vollen Monate (sonst an den festen Kosten). */
export function cushion(state, now) {
  const by = balances(state, now), saved = sum(state.accounts.filter((a) => !a.isArchived && /^(SAVINGS|SPARKONTO)$/.test(a.type)), (a) => Math.max(0, by.get(a.id))), s = state.settings.monthStart, n = periodOf(now, s), ex = live(state).filter((t) => t.type === "EXPENSE"), first = ex.reduce((a, t) => Math.min(a, t.dateEpochDay), Infinity), k = first === Infinity ? 0 : Math.min(3, n - periodOf(first, s)), month = k ? sum(between(ex, periodFrom(n - k, s), periodFrom(n, s) - 1)) / k : fixedSummary(state).month;
  return { saved, month: Math.round(month), months: month > 0 ? saved / month : null };
}

// ---------- Auswertung ----------
export function breakdown(state, a, b) {
  const l = between(live(state), a, b), ex = l.filter((t) => t.type === "EXPENSE"), cat = {}, shop = {}, bucket = { NEED: 0, WANT: 0, SAVING: 0 };
  for (const t of ex) { cat[t.category] = (cat[t.category] || 0) + t.amountCents; bucket[CATEGORIES[t.category][1]] += t.amountCents; const k = label(t).trim(); (shop[k] ||= [0, 0])[0] += t.amountCents; shop[k][1]++; }
  const income = sum(l.filter((t) => t.type === "INCOME")), expense = sum(ex); bucket.SAVING += Math.max(0, income - expense);
  return { income, expense, rest: income - expense, cats: Object.entries(cat).sort((x, y) => y[1] - x[1]), shops: Object.entries(shop).map(([k, [c, n]]) => [k, c, n]).sort((x, y) => y[1] - x[1]), bucket, count: l.length };
}
export const trend = (state, n, k = 6) => Array.from({ length: k }, (_, i) => { const p = n - k + 1 + i, s = state.settings.monthStart, x = breakdown(state, periodFrom(p, s), periodTo(p, s)); return { n: p, income: x.income, expense: x.expense, rest: x.rest }; });
/** Häufige Buchungen der letzten 90 Tage zum erneuten Eintragen. */
export function repeats(state, now) { const m = new Map(); for (const t of between(live(state), now - 90, now)) if (t.type === "EXPENSE" && !isFixed(t)) { const k = label(t).toLowerCase() + t.category, x = m.get(k); if (!x) m.set(k, { t, n: 1 }); else { x.n++; if (t.dateEpochDay > x.t.dateEpochDay) x.t = t; } } return [...m.values()].filter((x) => x.n > 1).sort((a, b) => b.n - a.n || b.t.dateEpochDay - a.t.dateEpochDay).slice(0, 6).map((x) => x.t); }
/** Gleicher Betrag beim gleichen Empfänger in drei Monaten hintereinander: vermutlich ein Abo. */
export function findSubscriptions(state, now) {
  const m = new Map(), have = state.recurringBills.flatMap((b) => [b.title, b.provider]).map((x) => x.toLowerCase()).filter(Boolean); for (const t of between(live(state), now - 130, now)) if (t.type === "EXPENSE" && !isFixed(t)) { const k = label(t).toLowerCase() + "|" + t.amountCents; (m.get(k) || m.set(k, []).get(k)).push(t); }
  return [...m.values()].filter((l) => { l.sort((a, b) => a.dateEpochDay - b.dateEpochDay); return l.length >= 3 && l.every((t, i) => !i || Math.abs(t.dateEpochDay - l[i - 1].dateEpochDay - 30) <= 4) && !have.includes(label(l[0]).toLowerCase()); }).map((l) => l[l.length - 1]);
}

// ---------- Rechner ----------
export function compound(start, monthly, percent, years) { const y = Math.max(1, Math.min(50, Math.round(years))), r = percent / 1200, rows = []; let v = start; for (let i = 1; i <= y; i++) { for (let m = 0; m < 12; m++) v = v * (1 + r) + monthly; rows.push(Math.round(v)); } const paid = start + monthly * 12 * y; return { end: Math.round(v), paid, interest: Math.round(v) - paid, rows }; }
export const split = (cost, a, b) => { const x = a + b > 0 ? Math.round((cost * a) / (a + b)) : Math.round(cost / 2); return [x, cost - x]; };

// ---------- Händler, Bons und Kontoauszüge ----------
const rx = SHOPS.map(([k, n, c]) => [new RegExp("(?<![\\p{L}\\d])(" + k.replace(/[.*+?^$()[\]\\]/g, "\\$&") + ")(?![\\p{L}\\d])", "iu"), n, c]);
export function shop(text) { for (const [r, name, cat] of rx) if (r.test(text)) return { name, cat }; return null; }
/** Kategorie wie beim letzten Mal beim gleichen Empfänger. */
export function learned(state, name) { const k = name.trim().toLowerCase(); let hit = null; if (k) for (const t of live(state)) if (t.type !== "TRANSFER" && label(t).trim().toLowerCase() === k && (!hit || t.dateEpochDay >= hit.dateEpochDay)) hit = t; return hit?.category || null; }
const AMOUNT = /(?<![\d.,])(\d{1,3}(?:\.\d{3})+,\d{2}|\d{1,5}\s?[.,]\s?\d{2})(?![\d])/g;
export function readReceipt(raw, now) {
  const lines = String(raw || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean), found = shop(lines.slice(0, 6).join("\n")) || shop(lines.join("\n")), values = (l) => [...l.replace(/\d{1,2}\.\d{1,2}\.\d{2,4}/g, " ").matchAll(AMOUNT)].map((m) => cents(m[1].replace(/\s/g, ""))).filter((c) => c > 0), skip = /mwst|ust\b|steuer|netto|rückgeld|rueckgeld|wechselgeld|gegeben|\bbar\b|rabatt|ersparnis|punkte|guthaben/i, total = /zu zahlen|gesamt|summe|\btotal\b|endbetrag|betrag/i; let amount = null;
  for (let i = lines.length - 1; i >= 0 && amount == null; i--) if (total.test(lines[i]) && !skip.test(lines[i])) { const v = values(lines[i]); amount = v.length ? v[v.length - 1] : /^\D+$/.test(lines[i]) && lines[i + 1] && !/[a-zäöü]{4}/i.test(lines[i + 1]) ? values(lines[i + 1])[0] ?? null : null; }
  if (amount == null) amount = Math.max(0, ...lines.filter((l) => !skip.test(l)).flatMap(values)) || null;
  let day = null; for (const m of lines.join("\n").matchAll(/(?<!\d)(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?!\d)/g)) { const d = fromIso((m[3].length === 2 ? "20" : "") + m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0")); if (d != null && d <= now && d > now - 1100) { day = d; break; } }
  const first = lines.find((l) => l.length >= 3 && l.length <= 34 && /\p{L}{3}/u.test(l) && !values(l).length); return { merchant: found?.name || first || "", category: found?.cat || "OTHER", amount, day };
}
function table(text) { const head = text.slice(0, 4000), sep = [";", "\t", ","].sort((a, b) => head.split(b).length - head.split(a).length)[0], rows = []; let row = [], c = "", q = false; for (let i = 0; i <= text.length; i++) { const x = text[i]; if (q) { if (x === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else q = false; } else if (x !== undefined) c += x; } else if (x === '"' && !c.trim()) { q = true; c = ""; } else if (x === sep) { row.push(c.trim()); c = ""; } else if (x === "\n" || x === undefined) { row.push(c.trim()); c = ""; if (row.some(Boolean)) rows.push(row); row = []; } else if (x !== "\r") c += x; } return rows; }
export const decodeText = (bytes) => { try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes).replace(/^\uFEFF/, ""); } catch { return new TextDecoder("windows-1252").decode(bytes); } };
const bankDay = (s) => { const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})$/.exec(s); return fromIso(m ? (m[3].length === 2 ? "20" : "") + m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : s.slice(0, 10)); };
/** Liest die CSV-Datei, die Banken im Online-Banking zum Herunterladen anbieten. */
export function readBank(text, state) {
  const rows = table(text), col = (r, re, not) => r.findIndex((x) => re.test(x) && !(not && not.test(x))), at = rows.findIndex((r) => r.length > 2 && col(r, /buchung|datum|date|valuta/i) >= 0 && col(r, /betrag|umsatz in|^umsatz$|amount/i) >= 0); if (at < 0) return null;
  const h = rows[at], cDay = [/^buchungs(tag|datum)|^buchung$|^date$|booking date/i, /datum|date|valuta/i].map((r) => col(h, r)).find((i) => i >= 0), cAmount = col(h, /betrag|umsatz in|^umsatz$|amount/i, /foreign|ursprung|fremd|original/i), cTo = col(h, /empf(ä|ae)nger|beg(ü|ue)nstigter|payee|partner|^name/i, /iban|kontonummer|konto-/i), cFrom = col(h, /zahlungspflichtige|auftraggeber/i, /iban|bic|kontonummer/i), cUse = col(h, /verwendungszweck|zweck|beschreibung|description|reference/i), cText = col(h, /buchungstext|umsatztyp|vorgang/i), cSign = col(h, /soll.*haben|^s\/h$/i), out = [], used = new Set(), linked = new Set(), have = live(state);
  for (const r of rows.slice(at + 1)) {
    const day = bankDay(r[cDay] || ""); let c = cents(r[cAmount]); if (day == null || !c) continue; if (cSign >= 0 && /^s/i.test(r[cSign] || "") && c > 0) c = -c;
    const other = ((c > 0 && cFrom >= 0 ? r[cFrom] : r[cTo]) || r[cTo] || r[cFrom] || "").trim(), use = (r[cUse] || "").trim(), all = [other, use, r[cText]].join(" "), s = shop(other) || shop(all), name = (s && s.cat !== "SALARY" ? s.name : other || use || r[cText] || "Umsatz").replace(/\s+/g, " ").slice(0, 60), type = c > 0 ? "INCOME" : "EXPENSE", amount = Math.abs(c);
    const old = have.find((t) => !used.has(t.id) && t.amountCents === amount && Math.abs(t.dateEpochDay - day) <= 3 && (t.type === "TRANSFER" || t.type === type)); if (old) used.add(old.id);
    const bill = old ? null : state.recurringBills.find((b) => b.isActive && !linked.has(b.id) && b.type === type && Math.abs(b.nextDueEpochDay - day) <= 6 && (b.amountCents === amount || ([b.title, b.provider].some((x) => x.length > 2 && all.toLowerCase().includes(x.toLowerCase())) && Math.abs(b.amountCents - amount) < b.amountCents / 5))); if (bill) linked.add(bill.id);
    let category = bill?.category || learned(state, name) || s?.cat || (type === "INCOME" ? "SIDE_INCOME" : "OTHER"); if (type === "INCOME" && !/SALARY|SIDE_INCOME|FAMILY_BENEFIT|OTHER/.test(category)) category = "SIDE_INCOME"; if (type === "EXPENSE" && /SALARY|SIDE_INCOME|FAMILY_BENEFIT/.test(category)) category = "OTHER";
    out.push({ day, amount, type, name, category, billId: bill?.id ?? null, dup: Boolean(old), use: !old });
  }
  return out;
}

// ---------- Ausgabe ----------
const cell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?\d/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export function csv(state, list) { const acc = new Map(state.accounts.map((a) => [a.id, a.name])); return [["Datum", "Art", "Betrag", "Kategorie", "Empfänger", "Titel", "Konto", "Nach Konto", "Notiz"], ...list.map((t) => [date(t.dateEpochDay), TYPES[t.type], (t.type === "EXPENSE" ? "-" : "") + (t.amountCents / 100).toFixed(2).replace(".", ","), CATEGORIES[t.category][0], t.merchant, t.title, acc.get(t.accountId) || "", acc.get(t.toAccountId) || "", t.notes])].map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n"; }

// ---------- Sicherung (gleiches Format wie die Android-App) ----------
export function payload(state) { const p = { version: 1, app: "SparKompass", exportedAtMillis: Date.now() }; for (const k of LISTS) p[k] = state[k]; return p; }
const ENUMS = { transactions: { type: TYPES, category: CATEGORIES, paymentMethod: PAYMENTS, budgetBucket: BUCKETS }, accounts: { type: ACCOUNTS }, budgets: { category: CATEGORIES }, recurringBills: { type: TYPES, category: CATEGORIES, interval: INTERVALS }, debtsSplits: { direction: DEBTS } };
export function readPayload(p) {
  if (!p || (p.app && p.app !== "SparKompass") || !Array.isArray(p.accounts) || !Array.isArray(p.transactions)) throw new Error("In dieser Datei sind keine SparKompass-Daten.");
  const out = {}; for (const k of LISTS) out[k] = (Array.isArray(p[k]) ? p[k] : []).filter((x) => x && Number.isInteger(x.id)).map((x) => { const y = { ...DEFAULTS[k] }; for (const [a, v] of Object.entries(x)) if (a === "id" || (a in y && (v === null ? y[a] === null : y[a] === null || typeof v === typeof y[a]))) y[a] = typeof v === "number" ? Math.round(v) : v; for (const [a, m] of Object.entries(ENUMS[k] || {})) if (!m[y[a]]) y[a] = DEFAULTS[k][a]; return y; });
  if (!out.accounts.length) make(out, "accounts", { name: "Girokonto" });
  const first = out.accounts[0].id, ok = new Set(out.accounts.map((a) => a.id)), goals = new Set(out.savingsGoals.map((g) => g.id)); for (const k of ["transactions", "recurringBills"]) { out[k] = out[k].filter((x) => x.amountCents > 0); for (const x of out[k]) if (!ok.has(x.accountId)) x.accountId = first; }
  out.transactions = out.transactions.filter((t) => t.type !== "TRANSFER" || (ok.has(t.toAccountId) && t.toAccountId !== t.accountId)); out.savingsContributions = out.savingsContributions.filter((c) => goals.has(c.goalId)); return out;
}
const MAGIC = [83, 75, 66, 49], C = globalThis.crypto;
async function key(pw, salt) { const k = await C.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]); return C.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 65536, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); }
export async function encrypt(p, pw) { const salt = C.getRandomValues(new Uint8Array(16)), iv = C.getRandomValues(new Uint8Array(12)), data = new Uint8Array(await C.subtle.encrypt({ name: "AES-GCM", iv }, await key(pw, salt), new TextEncoder().encode(JSON.stringify(p)))), out = new Uint8Array(32 + data.length); out.set(MAGIC); out.set(salt, 4); out.set(iv, 20); out.set(data, 32); return out; }
export async function decrypt(b, pw) { if (b.length < 49 || MAGIC.some((x, i) => b[i] !== x)) throw new Error("Das ist keine SparKompass-Sicherung."); return JSON.parse(new TextDecoder().decode(await C.subtle.decrypt({ name: "AES-GCM", iv: b.slice(20, 32) }, await key(pw, b.slice(4, 20)), b.slice(32)))); }
export const toBase64 = (b) => { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
export function hashPin(pin) { let h = 2166136261; const s = "SK-PIN:" + String(pin || ""); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, "0"); }
export const verifyPin = (pin, hash) => Boolean(pin && hash && hashPin(pin) === hash);
