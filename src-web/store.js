import { LISTS, advance, bookBill, make, periodFrom, periodOf, today } from "./money.js";
import { CATEGORIES } from "./data.js";

const KEY = "sparkompass.state.v2";
export const defaultSettings = () => ({ onboardingDone: false, theme: "messing", darkMode: false, highContrast: false, reducedMotion: false, pinHash: null, biometricsEnabled: false, monthStart: 1, startedDay: 0, hide: false, accountId: 0, autoBook: false, remindBills: false, remindDaily: false, dailyMinute: 1200, names: {} });
export function emptyState() { const s = { settings: defaultSettings() }; for (const k of LISTS) s[k] = []; return s; }
export function loadState() { try { const p = JSON.parse(localStorage.getItem(KEY)); if (p) return { ...emptyState(), ...p, settings: { ...defaultSettings(), ...p.settings } }; } catch {} return emptyState(); }
export const saveState = (s) => localStorage.setItem(KEY, JSON.stringify(s));
export const savedRaw = () => localStorage.getItem(KEY);
export const clearState = () => localStorage.removeItem(KEY);

/** Beispiel: ein Gehalt, übliche feste Kosten, drei Monate Einkäufe, Umschläge und zwei Sparziele. */
export function exampleState(settings) {
  const s = emptyState(), T = today(), n = periodOf(T); s.settings = { ...settings, onboardingDone: true, monthStart: 1, startedDay: 0 };
  const giro = make(s, "accounts", { name: "Girokonto", initialBalanceCents: 148000 }).id, cash = make(s, "accounts", { name: "Bargeld", type: "CASH", initialBalanceCents: 21500, sortOrder: 1 }).id, save = make(s, "accounts", { name: "Tagesgeld", type: "SAVINGS", initialBalanceCents: 420000, sortOrder: 2 }).id; s.settings.accountId = giro;
  const bill = (title, category, cents, day, interval = "MONTHLY", back = 3, more = {}) => { const b = make(s, "recurringBills", { title, category, amountCents: cents, interval, accountId: giro, nextDueEpochDay: periodFrom(n - back) + day - 1, ...more }); while (b.nextDueEpochDay <= T) bookBill(s, b); return b; };
  bill("Gehalt", "SALARY", 278000, 1, "MONTHLY", 3, { type: "INCOME", provider: "Arbeitgeber" }); bill("Miete", "HOUSING", 82000, 2, "MONTHLY", 3, { noticeDays: 90 }); bill("Strom", "ENERGY_INTERNET", 9200, 3, "MONTHLY", 3, { provider: "Stadtwerke" }); bill("Internet", "ENERGY_INTERNET", 3999, 5); bill("Deutschlandticket", "MOBILITY", 6300, 1); bill("Streaming", "SUBSCRIPTIONS", 1399, 18, "MONTHLY", 3, { noticeDays: 1 }); bill("Fitnessstudio", "LEISURE", 2490, 16); bill("Rundfunkbeitrag", "HOUSING", 5508, 15, "QUARTERLY", 2, { noticeDays: 0 }); const ins = make(s, "recurringBills", { title: "Haftpflicht", category: "INSURANCE", amountCents: 6400, interval: "YEARLY", accountId: giro, nextDueEpochDay: advance(periodFrom(n + 2), "MONTHLY"), noticeDays: 90 }); void ins;
  const week = [[1, "Rewe", "GROCERIES", 6840], [1, "Bäckerei", "DINING", 640], [3, "dm", "DRUGSTORE", 1895], [4, "Lidl", "GROCERIES", 4275], [5, "Trattoria Milano", "DINING", 3860], [6, "Rewe", "GROCERIES", 5310], [8, "Aral", "MOBILITY", 5420], [9, "Bäckerei", "DINING", 780], [10, "Kino", "LEISURE", 2650], [11, "Lidl", "GROCERIES", 3890], [12, "Bäckerei", "DINING", 560], [13, "Rewe", "GROCERIES", 6215], [15, "Fressnapf", "PETS", 2990], [17, "Rewe", "GROCERIES", 7120], [18, "Bäckerei", "DINING", 640], [19, "H&M", "SHOPPING", 4990], [21, "Lidl", "GROCERIES", 4480], [22, "Apotheke", "HEALTH", 1295], [23, "Rewe", "GROCERIES", 5875], [24, "Trattoria Milano", "DINING", 4320], [26, "dm", "DRUGSTORE", 2340], [27, "Buchladen", "GIFTS", 2200], [28, "Rewe", "GROCERIES", 6430]];
  for (let m = 3; m >= 0; m--) {
    week.forEach(([day, shop, cat, c], i) => { const d = periodFrom(n - m) + day - 1; if (d <= T) make(s, "transactions", { title: shop, merchant: shop, category: cat, budgetBucket: CATEGORIES[cat][1], amountCents: m ? Math.round(c * (0.92 + ((i * 7 + m * 5) % 9) / 40)) : c, accountId: shop === "Bäckerei" ? cash : giro, paymentMethod: shop === "Bäckerei" ? "CASH" : "GIROCARD", dateEpochDay: d }); });
    const d = periodFrom(n - m) + 1; if (d <= T) make(s, "transactions", { type: "TRANSFER", title: "Sparrate", category: "SAVINGS_TRANSFER", budgetBucket: "SAVING", amountCents: 35000, accountId: giro, toAccountId: save, dateEpochDay: d, paymentMethod: "BANK_TRANSFER" });
  }
  for (const [category, monthlyLimitCents, rolloverEnabled] of [["GROCERIES", 48000, false], ["DINING", 12000, false], ["DRUGSTORE", 5000, true], ["MOBILITY", 13000, false], ["LEISURE", 8000, true], ["SHOPPING", 6000, true]]) make(s, "budgets", { category, monthlyLimitCents, rolloverEnabled });
  const goal = (title, target, now, monthly, months) => { const g = make(s, "savingsGoals", { title, targetAmountCents: target, currentAmountCents: now, monthlyContributionCents: monthly, targetEpochDay: periodFrom(n + months), linkedAccountId: save }); for (let m = 3; m >= 0; m--) { const d = periodFrom(n - m) + 1; if (d <= T) make(s, "savingsContributions", { goalId: g.id, amountCents: monthly, dateEpochDay: d }); } };
  goal("Notgroschen", 550000, 418000, 20000, 7); goal("Sommerurlaub", 180000, 97500, 15000, 8);
  make(s, "debtsSplits", { title: "Konzertkarten", personName: "Kim", amountCents: 6400, direction: "OWED_TO_ME", dueEpochDay: T + 9 }); return s;
}
