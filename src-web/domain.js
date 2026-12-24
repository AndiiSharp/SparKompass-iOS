/**
 * SparKompass iOS - Offline Finance Domain Engine
 * 1:1 port of FinanceCalculator, FinancialSimulators, GermanReceiptOcrParser,
 * GermanTemplates, Exporters, BackupManager (AES-256-GCM).
 * Copyright (c) 2026 Andrej Uvalic. Alle Rechte vorbehalten.
 */

export const ACCOUNT_TYPES = {
  GIRO: { id: "GIRO", label: "Girokonto" },
  CASH: { id: "CASH", label: "Bargeld / Portemonnaie" },
  SAVINGS: { id: "SAVINGS", label: "Tagesgeld / Sparkonto" },
  CREDIT_CARD: { id: "CREDIT_CARD", label: "Kreditkarte" },
  DEPOT: { id: "DEPOT", label: "Depot / ETF" },
};

export const CATEGORIES = {
  HOUSING: { id: "HOUSING", label: "Wohnen & Miete", bucket: "NEEDS" },
  GROCERIES: { id: "GROCERIES", label: "Lebensmittel", bucket: "NEEDS" },
  MOBILITY: { id: "MOBILITY", label: "Mobilität & Tanken", bucket: "NEEDS" },
  UTILITIES: { id: "UTILITIES", label: "Strom, Gas & Internet", bucket: "NEEDS" },
  INSURANCE: { id: "INSURANCE", label: "Versicherungen", bucket: "NEEDS" },
  HEALTH: { id: "HEALTH", label: "Gesundheit & Drogerie", bucket: "NEEDS" },
  DINING: { id: "DINING", label: "Restaurant & Café", bucket: "WANTS" },
  LEISURE: { id: "LEISURE", label: "Freizeit & Hobby", bucket: "WANTS" },
  SHOPPING: { id: "SHOPPING", label: "Shopping & Kleidung", bucket: "WANTS" },
  SUBSCRIPTIONS: { id: "SUBSCRIPTIONS", label: "Abos & Streaming", bucket: "WANTS" },
  SAVINGS: { id: "SAVINGS", label: "Sparen & Anlage", bucket: "SAVINGS" },
  SALARY: { id: "SALARY", label: "Gehalt / Einkommen", bucket: "INCOME" },
  OTHER: { id: "OTHER", label: "Sonstiges", bucket: "WANTS" },
};

export const BILL_INTERVALS = {
  MONTHLY: { id: "MONTHLY", label: "Monatlich", months: 1 },
  QUARTERLY: { id: "QUARTERLY", label: "Quartalsweise", months: 3 },
  HALF_YEARLY: { id: "HALF_YEARLY", label: "Halbjährlich", months: 6 },
  YEARLY: { id: "YEARLY", label: "Jährlich", months: 12 },
};

export const GERMAN_TEMPLATES = {
  accounts: [
    { name: "Girokonto Alltag", type: "GIRO", initialBalanceCents: 245000 },
    { name: "Tagesgeld Notgroschen", type: "SAVINGS", initialBalanceCents: 650000 },
    { name: "Bargeld", type: "CASH", initialBalanceCents: 18500 },
  ],
  recurringBills: [
    { title: "Warmmiete", category: "HOUSING", amountCents: 95000, interval: "MONTHLY" },
    { title: "Strom & Gas Abschlag", category: "UTILITIES", amountCents: 14500, interval: "MONTHLY" },
    { title: "Internet & Mobilfunk", category: "UTILITIES", amountCents: 5500, interval: "MONTHLY" },
    { title: "Deutschlandticket", category: "MOBILITY", amountCents: 5800, interval: "MONTHLY" },
    { title: "Rundfunkbeitrag (ARD/ZDF)", category: "UTILITIES", amountCents: 5508, interval: "QUARTERLY" },
    { title: "Kfz-Versicherung", category: "INSURANCE", amountCents: 54000, interval: "YEARLY" },
  ],
  savingsGoals: [
    { title: "Notgroschen (3–6 Monatsausgaben)", targetCents: 1000000, currentCents: 650000, monthlyPlanCents: 25000 },
    { title: "Urlaubskasse 2027", targetCents: 250000, currentCents: 90000, monthlyPlanCents: 15000 },
  ],
};

export const ACCENT_THEMES = [
  { id: "teal", name: "Kompass-Petrol", primary: "#34D399", secondary: "#0D9488" },
  { id: "gold", name: "Spar-Gold", primary: "#FBBF24", secondary: "#D97706" },
  { id: "sky", name: "Ozean-Klar", primary: "#38BDF8", secondary: "#0284C7" },
  { id: "violet", name: "Platin-Violett", primary: "#A78BFA", secondary: "#7C3AED" },
];

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function epochDayFromIso(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "").trim());
  if (!m) return null;
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000);
}

export function isoFromEpochDay(day) {
  const d = new Date(day * 86400000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export function todayEpochDay() {
  const n = new Date();
  return Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 86400000);
}

export function currentYearMonth() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`;
}

export function monthBounds(ym) {
  const [y, m] = String(ym).split("-").map(Number);
  const start = Math.floor(Date.UTC(y, m - 1, 1) / 86400000);
  const end = Math.floor(Date.UTC(y, m, 0) / 86400000);
  return { start, end, year: y, month: m };
}

export function parseEuroToCents(input) {
  if (typeof input === "number") return Math.round(input * 100);
  let s = String(input || "").trim().replace(/[€EUR\s]/gi, "");
  if (!s) return null;
  const neg = s.startsWith("-");
  if (neg) s = s.slice(1);
  if (s.includes(",") && s.includes(".")) {
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) s = s.replace(/\./g, "").replace(",", ".");
    else s = s.replace(/,/g, "");
  } else if (s.includes(",")) {
    s = s.replace(",", ".");
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return (neg ? -1 : 1) * Math.round(n * 100);
}

export function formatCentsDe(cents) {
  const val = Number(cents || 0) / 100;
  const sign = val < 0 ? "-" : "";
  const abs = Math.abs(val).toFixed(2);
  const [intPart, decPart] = abs.split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}${grouped},${decPart} €`;
}

export function calculateAccountSummaries(accounts, transactions, selectedYm) {
  const activeTx = (transactions || []).filter((t) => !t.isDeleted);
  const { start, end } = monthBounds(selectedYm);
  return [...(accounts || [])].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)).map((acc) => {
    let balance = acc.initialBalanceCents || 0;
    let monthDelta = 0;
    for (const tx of activeTx) {
      const inM = tx.dateEpochDay >= start && tx.dateEpochDay <= end;
      let delta = 0;
      if (tx.type === "INCOME" && tx.accountId === acc.id) delta = tx.amountCents;
      else if (tx.type === "EXPENSE" && tx.accountId === acc.id) delta = -tx.amountCents;
      else if (tx.type === "TRANSFER") {
        if (tx.accountId === acc.id && tx.toAccountId !== acc.id) delta = -tx.amountCents;
        else if (tx.toAccountId === acc.id && tx.accountId !== acc.id) delta = tx.amountCents;
      }
      balance += delta;
      if (inM) monthDelta += delta;
    }
    return { ...acc, balanceCents: balance, monthDeltaCents: monthDelta };
  });
}

export function calculateMonthOverview(transactions, accountSummaries, selectedYm) {
  const { start, end } = monthBounds(selectedYm);
  const inMonth = (transactions || []).filter((t) => !t.isDeleted && t.dateEpochDay >= start && t.dateEpochDay <= end);
  let incomeCents = 0, expenseCents = 0;
  for (const tx of inMonth) {
    if (tx.type === "INCOME") incomeCents += tx.amountCents;
    else if (tx.type === "EXPENSE") expenseCents += tx.amountCents;
    // TRANSFER deliberately excluded from income/expense
  }
  const netCents = incomeCents - expenseCents;
  const savingsRatePercent = incomeCents > 0 ? Math.round((netCents / incomeCents) * 100) : 0;
  const totalBalanceCents = (accountSummaries || []).reduce((a, b) => a + (b.balanceCents || 0), 0);
  return { incomeCents, expenseCents, netCents, savingsRatePercent, totalBalanceCents, txCount: inMonth.length };
}

export function evaluateBudgetStatuses(budgets, transactions, selectedYm) {
  const { start, end } = monthBounds(selectedYm);
  const expenses = (transactions || []).filter((t) => !t.isDeleted && t.type === "EXPENSE" && t.dateEpochDay >= start && t.dateEpochDay <= end);
  return (budgets || []).map((b) => {
    const spentCents = expenses.filter((t) => t.category === b.category).reduce((a, t) => a + t.amountCents, 0);
    const ratio = b.limitCents > 0 ? spentCents / b.limitCents : 0;
    const status = ratio >= 1.0 ? "EXCEEDED" : ratio >= 0.8 ? "WARNING" : "OK";
    return { ...b, spentCents, remainingCents: b.limitCents - spentCents, percent: Math.round(ratio * 100), status };
  });
}

export function normalizeFixedCostMonthly(amountCents, interval) {
  const months = BILL_INTERVALS[interval]?.months || 1;
  return Math.round((amountCents || 0) / months);
}

export function advanceDueDate(isoDate, interval) {
  const [y, m, d] = String(isoDate).split("-").map(Number);
  const addM = BILL_INTERVALS[interval]?.months || 1;
  const targetM0 = (m - 1) + addM;
  const ny = y + Math.floor(targetM0 / 12);
  const nm = (targetM0 % 12) + 1;
  const maxDay = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  const nd = Math.min(d, maxDay);
  return `${ny}-${String(nm).padStart(2, "0")}-${String(nd).padStart(2, "0")}`;
}

export function summarizeFixedCosts(bills, todayDay = todayEpochDay()) {
  const active = (bills || []).filter((b) => !b.isPaused);
  let monthlyTotalCents = 0, sinkingFundMonthlyCents = 0, overdueCount = 0, dueSoonCount = 0;
  for (const b of active) {
    const m = normalizeFixedCostMonthly(b.amountCents, b.interval);
    monthlyTotalCents += m;
    if (b.interval !== "MONTHLY") sinkingFundMonthlyCents += m;
    const due = epochDayFromIso(b.nextDueDateIso);
    if (due != null) {
      if (due < todayDay) overdueCount++;
      else if (due - todayDay <= 14) dueSoonCount++;
    }
  }
  return { monthlyTotalCents, yearlyTotalCents: monthlyTotalCents * 12, sinkingFundMonthlyCents, overdueCount, dueSoonCount };
}

export function compute503020(transactions, selectedYm) {
  const { start, end } = monthBounds(selectedYm);
  const inMonth = (transactions || []).filter((t) => !t.isDeleted && t.dateEpochDay >= start && t.dateEpochDay <= end);
  let incomeCents = 0, needsCents = 0, wantsCents = 0, savingsCents = 0;
  for (const tx of inMonth) {
    if (tx.type === "INCOME") incomeCents += tx.amountCents;
    else if (tx.type === "EXPENSE") {
      const bucket = CATEGORIES[tx.category]?.bucket || "WANTS";
      if (bucket === "NEEDS") needsCents += tx.amountCents;
      else if (bucket === "SAVINGS") savingsCents += tx.amountCents;
      else wantsCents += tx.amountCents;
    }
  }
  const base = incomeCents > 0 ? incomeCents : Math.max(1, needsCents + wantsCents + savingsCents);
  return {
    incomeCents, needsCents, wantsCents, savingsCents,
    needsPercent: Math.round((needsCents / base) * 100),
    wantsPercent: Math.round((wantsCents / base) * 100),
    savingsPercent: Math.round((savingsCents / base) * 100),
  };
}

export function evaluateSavingsGoal(goal) {
  const target = Math.max(1, goal.targetCents || 0);
  const current = Math.max(0, goal.currentCents || 0);
  const remainingCents = Math.max(0, target - current);
  const percent = Math.min(100, Math.round((current / target) * 100));
  const monthsRemaining = remainingCents === 0 ? 0 : (goal.monthlyPlanCents > 0 ? Math.ceil(remainingCents / goal.monthlyPlanCents) : null);
  return { ...goal, remainingCents, percent, isCompleted: remainingCents === 0, monthsRemaining };
}

export function computeHealthScore({ savingsRatePercent = 0, emergencyMonths = 0, exceededBudgets = 0 }) {
  let score = 45;
  score += Math.max(-15, Math.min(30, Math.round(savingsRatePercent * 1.2)));
  score += Math.max(0, Math.min(25, Math.round(emergencyMonths * 5)));
  score -= exceededBudgets * 8;
  return Math.max(0, Math.min(100, score));
}

export function computeSixMonthTrend(transactions, endYm) {
  const [ey, em] = String(endYm).split("-").map(Number);
  const res = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(ey, em - 1 - i, 1));
    const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const ov = calculateMonthOverview(transactions, [], ym);
    res.push({ ym, incomeCents: ov.incomeCents, expenseCents: ov.expenseCents, netCents: ov.netCents });
  }
  return res;
}

export function computeCategoryAndMerchants(transactions, selectedYm) {
  const { start, end } = monthBounds(selectedYm);
  const exps = (transactions || []).filter((t) => !t.isDeleted && t.type === "EXPENSE" && t.dateEpochDay >= start && t.dateEpochDay <= end);
  const catMap = new Map(), merchMap = new Map();
  for (const t of exps) {
    catMap.set(t.category, (catMap.get(t.category) || 0) + t.amountCents);
    if (t.merchant) merchMap.set(t.merchant, (merchMap.get(t.merchant) || 0) + t.amountCents);
  }
  return {
    categories: [...catMap.entries()].map(([category, amountCents]) => ({ category, label: CATEGORIES[category]?.label || category, amountCents })).sort((a, b) => b.amountCents - a.amountCents),
    topMerchants: [...merchMap.entries()].map(([merchant, amountCents]) => ({ merchant, amountCents })).sort((a, b) => b.amountCents - a.amountCents).slice(0, 8),
  };
}

// Simulators
export function simulateCompoundSavings({ initialCents = 0, monthlyCents = 0, annualInterestPercent = 4.0, years = 10, annualInflationPercent = 2.0 }) {
  const safeYears = Math.max(1, Math.min(50, Math.round(years)));
  const monthlyRate = (Math.max(0, Math.min(20, annualInterestPercent)) / 100) / 12;
  let balance = Math.max(0, initialCents);
  const monthlyAdd = Math.max(0, monthlyCents);
  const yearlyMilestones = [];
  for (let y = 1; y <= safeYears; y++) {
    for (let m = 0; m < 12; m++) balance = balance * (1 + monthlyRate) + monthlyAdd;
    yearlyMilestones.push([y, Math.round(balance)]);
  }
  const finalBalanceCents = Math.round(balance);
  const totalContributedCents = Math.max(0, initialCents) + monthlyAdd * 12 * safeYears;
  const totalInterestCents = Math.max(0, finalBalanceCents - totalContributedCents);
  const inflationFactor = Math.pow(1 + Math.max(0, Math.min(15, annualInflationPercent)) / 100, safeYears);
  const inflationAdjustedCents = Math.round(finalBalanceCents / inflationFactor);
  return { finalBalanceCents, totalContributedCents, totalInterestCents, inflationAdjustedCents, yearlyMilestones };
}

export function simulateSubscriptionCut(monthlySavedCents, reinvestAnnualPercent = 3.5) {
  const m = Math.max(0, monthlySavedCents);
  const ten = simulateCompoundSavings({ initialCents: 0, monthlyCents: m, annualInterestPercent: reinvestAnnualPercent, years: 10 });
  return {
    monthlySavedCents: m,
    saved1YearCents: m * 12,
    saved3YearsCents: m * 36,
    saved5YearsCents: m * 60,
    saved10YearsInvestedCents: ten.finalBalanceCents,
  };
}

export function simulateHouseholdSplit({ totalMonthlyCents, income1Cents, income2Cents }) {
  const tot = Math.max(0, totalMonthlyCents);
  const eq1 = Math.round(tot / 2), eq2 = tot - eq1;
  const sumInc = Math.max(0, income1Cents) + Math.max(0, income2Cents);
  const share1 = sumInc > 0 ? Math.round((Math.max(0, income1Cents) / sumInc) * 100) : 50;
  const share2 = 100 - share1;
  const prop1 = sumInc > 0 ? Math.round((tot * Math.max(0, income1Cents)) / sumInc) : eq1;
  const prop2 = tot - prop1;
  return { person1EqualCents: eq1, person2EqualCents: eq2, person1ProportionalCents: prop1, person2ProportionalCents: prop2, person1SharePercent: share1, person2SharePercent: share2 };
}

// German Receipt OCR Parser
const MERCHANTS = [
  { key: "REWE", name: "REWE", category: "GROCERIES" },
  { key: "EDEKA", name: "EDEKA", category: "GROCERIES" },
  { key: "ALDI", name: "ALDI", category: "GROCERIES" },
  { key: "LIDL", name: "LIDL", category: "GROCERIES" },
  { key: "KAUFLAND", name: "Kaufland", category: "GROCERIES" },
  { key: "PENNY", name: "PENNY", category: "GROCERIES" },
  { key: "DM-DROGERIE", name: "dm-drogerie markt", category: "HEALTH" },
  { key: "ROSSMANN", name: "ROSSMANN", category: "HEALTH" },
  { key: "ARAL", name: "ARAL", category: "MOBILITY" },
  { key: "SHELL", name: "SHELL", category: "MOBILITY" },
  { key: "JET", name: "JET", category: "MOBILITY" },
];

export function parseReceiptOcr(rawText) {
  const text = String(rawText || "");
  const upper = text.toUpperCase();
  const hit = MERCHANTS.find((m) => upper.includes(m.key));
  let amountCents = null;
  const sumM = /(?:SUMME|GESAMT|TOTAL|ZU ZAHLEN|EC-KARTE|BAR)[^\d]{0,16}(\d{1,5}[,.]\d{2})/i.exec(text);
  if (sumM) amountCents = parseEuroToCents(sumM[1]);
  else {
    const all = [...text.matchAll(/(\d{1,5}[,.]\d{2})\s*(?:€|EUR)/gi)].map((m) => parseEuroToCents(m[1])).filter((v) => v != null);
    if (all.length) amountCents = Math.max(...all);
  }
  let dateIso = null;
  const dM = /\b(\d{2})\.(\d{2})\.(20\d{2}|\d{2})\b/.exec(text);
  if (dM) dateIso = `${dM[3].length === 2 ? "20" + dM[3] : dM[3]}-${dM[2]}-${dM[1]}`;
  return { merchant: hit?.name || null, category: hit?.category || "OTHER", amountCents, dateIso };
}

export function buildTransactionsCsv(transactions, accounts) {
  const accById = new Map((accounts || []).map((a) => [a.id, a.name]));
  const header = "Datum;Typ;Konto;Kategorie;Händler;Betrag_EUR;Notiz";
  const rows = (transactions || []).filter((t) => !t.isDeleted).map((t) => [
    isoFromEpochDay(t.dateEpochDay),
    t.type,
    accById.get(t.accountId) || "",
    CATEGORIES[t.category]?.label || t.category || "",
    String(t.merchant || "").replace(/;/g, ","),
    (t.amountCents / 100).toFixed(2).replace(".", ","),
    String(t.note || "").replace(/;/g, ","),
  ].join(";"));
  return "\uFEFF" + [header, ...rows].join("\n") + "\n";
}

// AES-256-GCM Encrypted Backup
const SK_FMT = "SPARKOMPASS_VAULT_V1";
const SK_ITER = 120000;
function b2b64(b) { let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); }
function b642b(s) { const bin = atob(s); const o = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) o[i] = bin.charCodeAt(i); return o; }
async function dKey(pw, salt, it = SK_ITER) {
  const base = await globalThis.crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
  return globalThis.crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: it, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export function exportPlainBackup(st) {
  return JSON.stringify({ version: 1, app: "SparKompass", accounts: st.accounts || [], transactions: st.transactions || [], budgets: st.budgets || [], recurringBills: st.recurringBills || [], savingsGoals: st.savingsGoals || [] }, null, 2);
}
export function importPlainBackup(str) {
  const p = JSON.parse(str);
  if (!p || !Array.isArray(p.accounts)) throw new Error("Ungültiges SparKompass-Backup.");
  return p;
}
export async function encryptBackup(st, password) {
  if (!password || password.length < 6) throw new Error("Passwort mind. 6 Zeichen.");
  const salt = new Uint8Array(16), iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(salt); globalThis.crypto.getRandomValues(iv);
  const key = await dKey(password, salt);
  const ct = new Uint8Array(await globalThis.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(exportPlainBackup(st))));
  return JSON.stringify({ format: SK_FMT, iterations: SK_ITER, saltBase64: b2b64(salt), ivBase64: b2b64(iv), ciphertextBase64: b2b64(ct) }, null, 2);
}
export async function decryptBackup(str, password) {
  const e = JSON.parse(str);
  if (e?.format !== SK_FMT) throw new Error("Unbekanntes Format.");
  const key = await dKey(password, b642b(e.saltBase64), e.iterations || SK_ITER);
  const plain = await globalThis.crypto.subtle.decrypt({ name: "AES-GCM", iv: b642b(e.ivBase64) }, key, b642b(e.ciphertextBase64));
  return importPlainBackup(new TextDecoder().decode(plain));
}
export function isEncryptedBackup(s) { return String(s || "").includes(SK_FMT); }
export function hashPin(pin) { let h = 2166136261; const s = "SK-PIN:" + String(pin || ""); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, "0"); }
