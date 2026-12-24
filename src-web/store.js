import { todayEpochDay, GERMAN_TEMPLATES } from "./domain.js";
const KEY = "sparkompass.state.v1";

export function defaultSettings() {
  return { onboardingDone: false, accentTheme: "teal", pinHash: null, biometricsEnabled: false, privacyScreen: false };
}

export function createDemoData() {
  const t = todayEpochDay();
  return {
    accounts: [
      { id: "a1", name: "Girokonto Alltag", type: "GIRO", initialBalanceCents: 245000, sortOrder: 1 },
      { id: "a2", name: "Tagesgeld Notgroschen", type: "SAVINGS", initialBalanceCents: 650000, sortOrder: 2 },
      { id: "a3", name: "Bargeld", type: "CASH", initialBalanceCents: 18500, sortOrder: 3 },
    ],
    transactions: [
      { id: "t1", type: "INCOME", accountId: "a1", category: "SALARY", merchant: "Arbeitgeber", amountCents: 315000, dateEpochDay: t - 18, note: "Gehalt" },
      { id: "t2", type: "EXPENSE", accountId: "a1", category: "HOUSING", merchant: "Vermieter", amountCents: 95000, dateEpochDay: t - 15, note: "Warmmiete" },
      { id: "t3", type: "EXPENSE", accountId: "a1", category: "GROCERIES", merchant: "REWE", amountCents: 14850, dateEpochDay: t - 10, note: "Wocheneinkauf" },
      { id: "t4", type: "EXPENSE", accountId: "a1", category: "MOBILITY", merchant: "ARAL", amountCents: 6840, dateEpochDay: t - 6, note: "Tanken" },
      { id: "t5", type: "EXPENSE", accountId: "a1", category: "DINING", merchant: "Bäckerei & Café", amountCents: 4200, dateEpochDay: t - 3, note: "" },
      { id: "t6", type: "TRANSFER", accountId: "a1", toAccountId: "a2", category: "SAVINGS", merchant: "Umbuchung", amountCents: 40000, dateEpochDay: t - 2, note: "Sparrate" },
    ],
    budgets: [
      { id: "b1", category: "GROCERIES", limitCents: 45000 },
      { id: "b2", category: "DINING", limitCents: 15000 },
      { id: "b3", category: "LEISURE", limitCents: 12000 },
    ],
    recurringBills: GERMAN_TEMPLATES.recurringBills.map((r, i) => ({ id: "rb" + i, ...r, nextDueDateIso: "2027-01-01", isPaused: false })),
    savingsGoals: GERMAN_TEMPLATES.savingsGoals.map((g, i) => ({ id: "sg" + i, ...g })),
    settings: { ...defaultSettings(), onboardingDone: true },
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { accounts: [], transactions: [], budgets: [], recurringBills: [], savingsGoals: [], settings: defaultSettings() };
    const p = JSON.parse(raw);
    return { accounts: p.accounts || [], transactions: p.transactions || [], budgets: p.budgets || [], recurringBills: p.recurringBills || [], savingsGoals: p.savingsGoals || [], settings: { ...defaultSettings(), ...(p.settings || {}) } };
  } catch {
    return { accounts: [], transactions: [], budgets: [], recurringBills: [], savingsGoals: [], settings: defaultSettings() };
  }
}
export function saveState(st) { localStorage.setItem(KEY, JSON.stringify(st)); }
export function resetState() { localStorage.removeItem(KEY); }
