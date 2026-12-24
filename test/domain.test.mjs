import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  epochDayFromIso, parseEuroToCents, formatCentsDe,
  calculateAccountSummaries, calculateMonthOverview, evaluateBudgetStatuses,
  normalizeFixedCostMonthly, advanceDueDate, summarizeFixedCosts,
  compute503020, evaluateSavingsGoal, computeHealthScore, computeSixMonthTrend,
  simulateCompoundSavings, simulateSubscriptionCut, simulateHouseholdSplit,
  parseReceiptOcr, exportPlainBackup, importPlainBackup, encryptBackup, decryptBackup,
  GERMAN_TEMPLATES, computeCategoryAndMerchants,
} from "../src-web/domain.js";

describe("SparKompassDomainTests (21 Android unit tests ported 1:1)", () => {
  it("01. euroFormatterParsesGermanAndInternationalFormats", () => {
    assert.equal(parseEuroToCents("1.234,56 €"), 123456);
    assert.equal(parseEuroToCents("49.95"), 4995);
    assert.equal(parseEuroToCents("-12,50"), -1250);
  });
  it("02. euroFormatterFormatsGermanCentsCleanly", () => {
    assert.equal(formatCentsDe(123456), "1.234,56 €");
    assert.equal(formatCentsDe(-500), "-5,00 €");
  });
  it("03. accountBalancesHandleIncomeExpenseTransferAndSoftDelete", () => {
    const accs = [{ id: "a1", name: "Giro", initialBalanceCents: 100000 }, { id: "a2", name: "Spar", initialBalanceCents: 50000 }];
    const d = epochDayFromIso("2026-12-10");
    const txs = [
      { id: "1", type: "INCOME", accountId: "a1", amountCents: 300000, dateEpochDay: d },
      { id: "2", type: "EXPENSE", accountId: "a1", amountCents: 80000, dateEpochDay: d },
      { id: "3", type: "TRANSFER", accountId: "a1", toAccountId: "a2", amountCents: 50000, dateEpochDay: d },
      { id: "4", type: "EXPENSE", accountId: "a1", amountCents: 99900, dateEpochDay: d, isDeleted: true },
    ];
    const sum = calculateAccountSummaries(accs, txs, "2026-12");
    assert.equal(sum[0].balanceCents, 270000);
    assert.equal(sum[1].balanceCents, 100000);
  });
  it("04. transferDoesNotInflateIncomeOrExpensesInOverview", () => {
    const d = epochDayFromIso("2026-12-10");
    const ov = calculateMonthOverview([
      { type: "INCOME", accountId: "a1", amountCents: 200000, dateEpochDay: d },
      { type: "TRANSFER", accountId: "a1", toAccountId: "a2", amountCents: 100000, dateEpochDay: d },
    ], [], "2026-12");
    assert.equal(ov.incomeCents, 200000);
    assert.equal(ov.expenseCents, 0);
  });
  it("05. budgetStatusesTrafficLightThresholdsWork", () => {
    const d = epochDayFromIso("2026-12-10");
    const b = [{ category: "GROCERIES", limitCents: 40000 }, { category: "DINING", limitCents: 10000 }, { category: "LEISURE", limitCents: 10000 }];
    const txs = [
      { type: "EXPENSE", category: "GROCERIES", amountCents: 20000, dateEpochDay: d },
      { type: "EXPENSE", category: "DINING", amountCents: 8500, dateEpochDay: d },
      { type: "EXPENSE", category: "LEISURE", amountCents: 12000, dateEpochDay: d },
    ];
    const st = evaluateBudgetStatuses(b, txs, "2026-12");
    assert.equal(st[0].status, "OK");
    assert.equal(st[1].status, "WARNING");
    assert.equal(st[2].status, "EXCEEDED");
  });
  it("06. fixedCostIntervalNormalizationIsAccurate", () => {
    assert.equal(normalizeFixedCostMonthly(12000, "YEARLY"), 1000);
    assert.equal(normalizeFixedCostMonthly(6000, "QUARTERLY"), 2000);
  });
  it("07. advanceDueDateClampsMonthEndSafely", () => {
    assert.equal(advanceDueDate("2026-01-31", "MONTHLY"), "2026-02-28");
  });
  it("08. fixedCostSummaryCountsOverdueAndSinkingFund", () => {
    const today = epochDayFromIso("2026-12-24");
    const s = summarizeFixedCosts([
      { amountCents: 120000, interval: "YEARLY", nextDueDateIso: "2026-12-20" },
      { amountCents: 50000, interval: "MONTHLY", nextDueDateIso: "2027-01-01" },
    ], today);
    assert.equal(s.overdueCount, 1);
    assert.equal(s.sinkingFundMonthlyCents, 10000);
    assert.equal(s.monthlyTotalCents, 60000);
  });
  it("09. fiftyThirtyTwentyBreakdownComputesBuckets", () => {
    const d = epochDayFromIso("2026-12-10");
    const r = compute503020([
      { type: "INCOME", amountCents: 300000, dateEpochDay: d },
      { type: "EXPENSE", category: "HOUSING", amountCents: 150000, dateEpochDay: d },
      { type: "EXPENSE", category: "DINING", amountCents: 60000, dateEpochDay: d },
      { type: "EXPENSE", category: "SAVINGS", amountCents: 60000, dateEpochDay: d },
    ], "2026-12");
    assert.equal(r.needsPercent, 50);
    assert.equal(r.wantsPercent, 20);
    assert.equal(r.savingsPercent, 20);
  });
  it("10. savingsGoalProgressCalculatesMonthsAndCompletion", () => {
    const g = evaluateSavingsGoal({ targetCents: 100000, currentCents: 40000, monthlyPlanCents: 15000 });
    assert.equal(g.percent, 40);
    assert.equal(g.monthsRemaining, 4);
    assert.equal(evaluateSavingsGoal({ targetCents: 50000, currentCents: 60000, monthlyPlanCents: 5000 }).isCompleted, true);
  });
  it("11. healthScoreRewardsHighSavingsAndEmergencyFund", () => {
    const high = computeHealthScore({ savingsRatePercent: 25, emergencyMonths: 5, exceededBudgets: 0 });
    const low = computeHealthScore({ savingsRatePercent: 0, emergencyMonths: 0, exceededBudgets: 3 });
    assert.ok(high >= 90);
    assert.ok(high > low + 50);
  });
  it("12. sixMonthTrendAlwaysReturnsSixOrderedPoints", () => {
    const tr = computeSixMonthTrend([], "2026-12");
    assert.equal(tr.length, 6);
    assert.equal(tr[0].ym, "2026-07");
    assert.equal(tr[5].ym, "2026-12");
  });
  it("13. compoundSavingsSimulatorComputesInterestAndRealValue", () => {
    const r = simulateCompoundSavings({ initialCents: 100000, monthlyCents: 20000, annualInterestPercent: 5.0, years: 10, annualInflationPercent: 2.0 });
    assert.ok(r.totalInterestCents > 0);
    assert.ok(r.finalBalanceCents > r.totalContributedCents);
    assert.ok(r.inflationAdjustedCents < r.finalBalanceCents);
  });
  it("14. subscriptionCutSimulatorScalesAcrossHorizons", () => {
    const r = simulateSubscriptionCut(2500);
    assert.equal(r.saved1YearCents, 30000);
    assert.equal(r.saved5YearsCents, 150000);
    assert.ok(r.saved10YearsInvestedCents > r.saved5YearsCents * 2);
  });
  it("15. householdSplitCalculatorHandlesEqualAndProportional", () => {
    const r = simulateHouseholdSplit({ totalMonthlyCents: 200000, income1Cents: 300000, income2Cents: 200000 });
    assert.equal(r.person1EqualCents, 100000);
    assert.equal(r.person1ProportionalCents, 120000);
    assert.equal(r.person2ProportionalCents, 80000);
  });
  it("16. ocrParserDetectsGermanSupermarketReceipt", () => {
    const r = parseReceiptOcr("REWE Markt GmbH\n12.12.2026\nSUMME EUR 48,75");
    assert.equal(r.merchant, "REWE");
    assert.equal(r.category, "GROCERIES");
    assert.equal(r.amountCents, 4875);
    assert.equal(r.dateIso, "2026-12-12");
  });
  it("17. ocrParserDetectsDrugstoreAndGasStationReceipts", () => {
    assert.equal(parseReceiptOcr("dm-drogerie markt\nGESAMT 19,90 €").category, "HEALTH");
    assert.equal(parseReceiptOcr("ARAL Tankstelle\nSumme 68,40 EUR").category, "MOBILITY");
  });
  it("18. backupManagerRoundTripsJsonAndAes256Gcm", async () => {
    const st = { accounts: [{ id: "a1", name: "Giro" }], transactions: [], budgets: [], recurringBills: [], savingsGoals: [] };
    assert.equal(importPlainBackup(exportPlainBackup(st)).accounts[0].name, "Giro");
    const enc = await encryptBackup(st, "SparSicher2026!");
    assert.equal(enc.includes("Giro"), false);
    const dec = await decryptBackup(enc, "SparSicher2026!");
    assert.equal(dec.accounts[0].name, "Giro");
  });
  it("19. backupManagerRejectsWrongPassword", async () => {
    const enc = await encryptBackup({ accounts: [{ id: "a1", name: "Giro" }] }, "Richtig123!");
    await assert.rejects(() => decryptBackup(enc, "Falsch123!"));
  });
  it("20. germanTemplatesContainRichDefaults", () => {
    assert.ok(GERMAN_TEMPLATES.accounts.length >= 3);
    assert.ok(GERMAN_TEMPLATES.recurringBills.length >= 5);
  });
  it("21. categoryBreakdownAndTopMerchantsRankCorrectly", () => {
    const d = epochDayFromIso("2026-12-10");
    const r = computeCategoryAndMerchants([
      { type: "EXPENSE", category: "GROCERIES", merchant: "REWE", amountCents: 6000, dateEpochDay: d },
      { type: "EXPENSE", category: "GROCERIES", merchant: "REWE", amountCents: 4000, dateEpochDay: d },
      { type: "EXPENSE", category: "DINING", merchant: "Pizzeria", amountCents: 3500, dateEpochDay: d },
    ], "2026-12");
    assert.equal(r.categories[0].category, "GROCERIES");
    assert.equal(r.categories[0].amountCents, 10000);
    assert.equal(r.topMerchants[0].merchant, "REWE");
  });
});
