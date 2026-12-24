import {
  ACCOUNT_TYPES, CATEGORIES, BILL_INTERVALS, ACCENT_THEMES,
  uid, epochDayFromIso, isoFromEpochDay, todayEpochDay, currentYearMonth,
  parseEuroToCents, formatCentsDe, calculateAccountSummaries, calculateMonthOverview,
  evaluateBudgetStatuses, normalizeFixedCostMonthly, summarizeFixedCosts, compute503020,
  evaluateSavingsGoal, computeHealthScore, computeSixMonthTrend, computeCategoryAndMerchants,
  simulateCompoundSavings, simulateSubscriptionCut, simulateHouseholdSplit,
  parseReceiptOcr, buildTransactionsCsv, exportPlainBackup, importPlainBackup,
  encryptBackup, decryptBackup, isEncryptedBackup, hashPin,
} from "./domain.js";
import { loadState, saveState, createDemoData, resetState } from "./store.js";

const Cap = window.Capacitor?.Plugins || {};
const SparNative = Cap.SparNative;

let state = loadState();
let tab = "cockpit";
let selectedYm = currentYearMonth();
let simSub = "compound"; // compound | subcut | split
let locked = Boolean(state.settings.pinHash);
let nativeFeatures = { documents: false, biometry: "" };

const persist = () => saveState(state);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function toast(msg) {
  const root = document.getElementById("toast-root");
  root.innerHTML = `<div class="toast">${esc(msg)}</div>`;
  clearTimeout(window.__skToast);
  window.__skToast = setTimeout(() => { root.innerHTML = ""; }, 2500);
}
function applyTheme() {
  const t = ACCENT_THEMES.find((a) => a.id === state.settings.accentTheme) || ACCENT_THEMES[0];
  document.documentElement.style.setProperty("--accent", t.primary);
  document.documentElement.style.setProperty("--accent-2", t.secondary);
}
function openModal(html, bind) {
  const root = document.getElementById("modal-root");
  root.innerHTML = `<div class="modal-backdrop" id="mbg"><div class="modal-sheet">${html}</div></div>`;
  document.getElementById("mbg").onclick = (e) => { if (e.target.id === "mbg") closeModal(); };
  if (bind) bind(root);
}
function closeModal() { document.getElementById("modal-root").innerHTML = ""; }
async function shareFile(filename, content, title) {
  try {
    if (Cap.Filesystem && Cap.Share) {
      const b64 = btoa(unescape(encodeURIComponent(content)));
      const res = await Cap.Filesystem.writeFile({ path: filename, data: b64, directory: "CACHE" });
      await Cap.Share.share({ title, url: res.uri });
      return;
    }
  } catch {}
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
  a.download = filename; a.click();
  toast(`${filename} exportiert`);
}

function renderLock() {
  document.getElementById("app").innerHTML = `<div class="lock-screen"><div style="font-size:48px">🧭</div><h1>SparKompass gesperrt</h1><div style="width:100%;max-width:260px;margin-top:14px"><div class="field"><input id="pin-in" type="password" inputmode="numeric" placeholder="PIN" style="text-align:center;font-size:20px" /></div><button class="btn btn-primary btn-block" id="pin-go">Entsperren</button>${state.settings.biometricsEnabled && nativeFeatures.biometry ? `<button class="btn btn-block" id="bio-go" style="margin-top:10px">Mit ${esc(nativeFeatures.biometry)}</button>` : ""}</div></div>`;
  document.getElementById("pin-go").onclick = () => { if (hashPin(document.getElementById("pin-in").value.trim()) === state.settings.pinHash) { locked = false; render(); } else toast("Falsche PIN"); };
  const b = document.getElementById("bio-go");
  if (b) b.onclick = async () => { try { const r = await SparNative.authenticate({ reason: "SparKompass entsperren" }); if (r?.ok) { locked = false; render(); } } catch {} };
}

function renderOnboarding() {
  document.getElementById("app").innerHTML = `<div class="onboarding"><div class="card hero-card" style="text-align:center;padding:24px 18px"><div style="font-size:52px">🧭💶</div><h1 style="margin:6px 0">Willkommen bei SparKompass</h1><p class="topbar-sub" style="line-height:1.5;margin-bottom:16px">Dein 100 % offline Haushaltsbuch, Budget- & Spar-Cockpit — ohne Bank-Login, ohne Cloud.</p><div style="text-align:left;font-size:13px;display:grid;gap:7px;margin-bottom:18px"><div>✔ Konten, Einnahmen, Ausgaben & Umbuchungen centgenau</div><div>✔ Fixkosten-Radar, Rücklagen (Sinking Fund) & 50/30/20-Regel</div><div>✔ Offline-Kassenbon-OCR (REWE, EDEKA, dm, ARAL u. v. m.)</div><div>✔ Zinseszins-, Abo-Spar- & Haushalts-Split-Rechner</div><div>✔ AES-256-GCM Tresor-Backup — 100 % offline</div></div><button class="btn btn-primary btn-block" id="ob-demo">Mit Demo-Finanzen starten</button><button class="btn btn-block" id="ob-empty" style="margin-top:10px">Leer starten</button></div></div>`;
  document.getElementById("ob-demo").onclick = () => { state = createDemoData(); persist(); render(); toast("Demo-Finanzen geladen"); };
  document.getElementById("ob-empty").onclick = () => { state.settings.onboardingDone = true; state.accounts = [{ id: "a1", name: "Girokonto", type: "GIRO", initialBalanceCents: 0, sortOrder: 1 }]; persist(); render(); };
}

function renderCockpit() {
  const accs = calculateAccountSummaries(state.accounts, state.transactions, selectedYm);
  const ov = calculateMonthOverview(state.transactions, accs, selectedYm);
  const buds = evaluateBudgetStatuses(state.budgets, state.transactions, selectedYm);
  const r5030 = compute503020(state.transactions, selectedYm);
  const score = computeHealthScore({ savingsRatePercent: ov.savingsRatePercent, emergencyMonths: ov.expenseCents > 0 ? Math.round(ov.totalBalanceCents / ov.expenseCents) : 3, exceededBudgets: buds.filter((b) => b.status === "EXCEEDED").length });

  return `
    <div class="card hero-card">
      <div class="row"><div><div class="topbar-sub">Gesamtvermögen (${selectedYm})</div><div class="hero-val">${formatCentsDe(ov.totalBalanceCents)}</div></div><span class="badge badge-good">Score ${score}/100</span></div>
      <div class="kpi-grid">
        <div class="kpi-box"><div class="kpi-label">Einnahmen</div><div class="kpi-val" style="color:var(--good)">${formatCentsDe(ov.incomeCents)}</div></div>
        <div class="kpi-box"><div class="kpi-label">Ausgaben</div><div class="kpi-val" style="color:var(--bad)">${formatCentsDe(ov.expenseCents)}</div></div>
        <div class="kpi-box"><div class="kpi-label">Monats-Saldo</div><div class="kpi-val">${formatCentsDe(ov.netCents)}</div></div>
        <div class="kpi-box"><div class="kpi-label">Sparquote</div><div class="kpi-val">${ov.savingsRatePercent} %</div></div>
      </div>
      <div class="row" style="margin-top:14px">
        <button class="btn btn-primary" style="flex:1" id="cta-tx">+ Buchung</button>
        <button class="btn" id="cta-ocr">📷 Bon-OCR</button>
      </div>
    </div>
    <div class="section-title">Konten (${accs.length})</div>
    <div class="card">
      ${accs.map((a) => `<div class="list-item"><div><strong>${esc(a.name)}</strong><div class="topbar-sub">${esc(ACCOUNT_TYPES[a.type]?.label || a.type)}</div></div><strong>${formatCentsDe(a.balanceCents)}</strong></div>`).join("") || '<div class="topbar-sub">Noch keine Konten.</div>'}
    </div>
    <div class="section-title">50 / 30 / 20 Aufteilung</div>
    <div class="card">
      <div class="kpi-grid" style="margin-top:0">
        <div class="kpi-box"><div class="kpi-label">Fix & Bedarf (50%)</div><div class="kpi-val">${r5030.needsPercent} %</div></div>
        <div class="kpi-box"><div class="kpi-label">Wünsche (30%)</div><div class="kpi-val">${r5030.wantsPercent} %</div></div>
        <div class="kpi-box"><div class="kpi-label">Sparen (20%)</div><div class="kpi-val" style="color:var(--good)">${r5030.savingsPercent} %</div></div>
      </div>
    </div>
  `;
}

function renderTransactions() {
  const list = [...state.transactions].filter((t) => !t.isDeleted).sort((a, b) => b.dateEpochDay - a.dateEpochDay);
  const { categories, topMerchants } = computeCategoryAndMerchants(state.transactions, selectedYm);
  return `
    <div class="row" style="margin-bottom:10px">
      <button class="btn btn-primary" style="flex:1" id="tx-add">+ Neue Buchung</button>
      <button class="btn" id="tx-ocr">📷 Kassenbon</button>
    </div>
    <div class="card">
      ${list.length ? list.map((t) => `
        <div class="list-item">
          <div style="flex:1">
            <div class="row"><strong>${esc(t.merchant || CATEGORIES[t.category]?.label || "Buchung")}</strong><strong style="color:${t.type === "INCOME" ? "var(--good)" : t.type === "EXPENSE" ? "var(--bad)" : "var(--muted)"}">${t.type === "EXPENSE" ? "−" : t.type === "INCOME" ? "+" : "⇄"} ${formatCentsDe(t.amountCents)}</strong></div>
            <div class="topbar-sub">${isoFromEpochDay(t.dateEpochDay)} · ${esc(CATEGORIES[t.category]?.label || t.category)} ${t.note ? "· " + esc(t.note) : ""}</div>
            <div style="margin-top:6px"><button class="btn btn-sm btn-danger" data-del-tx="${esc(t.id)}">Löschen</button></div>
          </div>
        </div>
      `).join("") : '<div class="topbar-sub">Noch keine Buchungen vorhanden.</div>'}
    </div>
    ${categories.length ? `<div class="card"><strong>Top-Kategorien (${selectedYm})</strong>${categories.slice(0, 5).map((c) => `<div class="list-item"><span>${esc(c.label)}</span><strong>${formatCentsDe(c.amountCents)}</strong></div>`).join("")}</div>` : ""}
  `;
}

function renderFixedAndBudgets() {
  const sum = summarizeFixedCosts(state.recurringBills);
  const buds = evaluateBudgetStatuses(state.budgets, state.transactions, selectedYm);
  return `
    <div class="card hero-card">
      <div class="row"><div><div class="topbar-sub">Fixkosten / Monat (normalisiert)</div><div class="hero-val">${formatCentsDe(sum.monthlyTotalCents)}</div></div><span class="badge badge-warn">Rücklage: ${formatCentsDe(sum.sinkingFundMonthlyCents)}/M</span></div>
      <div class="topbar-sub" style="margin-top:8px">Jahreslast: ${formatCentsDe(sum.yearlyTotalCents)} · Überfällig: ${sum.overdueCount}</div>
    </div>
    <div class="card">
      <div class="row" style="margin-bottom:8px"><strong>Fixkosten & Abos</strong><button class="btn btn-primary btn-sm" id="add-bill">+ Fixkosten</button></div>
      ${state.recurringBills.map((b) => `<div class="list-item"><div><strong>${esc(b.title)}</strong><div class="topbar-sub">${esc(BILL_INTERVALS[b.interval]?.label || b.interval)} · Fällig ${esc(b.nextDueDateIso || "–")}</div></div><div style="text-align:right"><strong>${formatCentsDe(b.amountCents)}</strong><div class="topbar-sub">${formatCentsDe(normalizeFixedCostMonthly(b.amountCents, b.interval))}/M</div></div></div>`).join("")}
    </div>
    <div class="card">
      <div class="row" style="margin-bottom:8px"><strong>Monats-Budgets (${selectedYm})</strong></div>
      ${buds.map((b) => `
        <div style="margin-bottom:10px">
          <div class="row" style="font-size:13px"><strong>${esc(CATEGORIES[b.category]?.label || b.category)}</strong><span class="badge ${b.status === "EXCEEDED" ? "badge-bad" : b.status === "WARNING" ? "badge-warn" : "badge-good"}">${formatCentsDe(b.spentCents)} / ${formatCentsDe(b.limitCents)} (${b.percent}%)</span></div>
          <div class="bar-bg"><div class="bar-fill" style="width:${Math.min(100, b.percent)}%"></div></div>
        </div>
      `).join("")}
    </div>
  `;
}

function renderGoalsAndSims() {
  const goals = state.savingsGoals.map(evaluateSavingsGoal);
  let simBody = "";
  if (simSub === "compound") {
    const r = simulateCompoundSavings({ initialCents: 500000, monthlyCents: 25000, annualInterestPercent: 5, years: 10, annualInflationPercent: 2 });
    simBody = `<div class="field-grid"><div class="field"><label>Startkapital (€)</label><input id="sc-init" type="number" value="5000" /></div><div class="field"><label>Monatlich (€)</label><input id="sc-m" type="number" value="250" /></div><div class="field"><label>Zins (% p.a.)</label><input id="sc-r" type="number" step="0.5" value="5" /></div><div class="field"><label>Jahre</label><input id="sc-y" type="number" value="10" /></div></div>
    <div id="sk-sim-out" class="kpi-grid"><div class="kpi-box"><div class="kpi-label">Endkapital</div><div class="kpi-val" style="color:var(--good)">${formatCentsDe(r.finalBalanceCents)}</div></div><div class="kpi-box"><div class="kpi-label">Zinsen</div><div class="kpi-val">${formatCentsDe(r.totalInterestCents)}</div></div><div class="kpi-box"><div class="kpi-label">Real (2% Infl.)</div><div class="kpi-val">${formatCentsDe(r.inflationAdjustedCents)}</div></div></div>`;
  } else if (simSub === "subcut") {
    const r = simulateSubscriptionCut(3500);
    simBody = `<div class="field"><label>Eingesparte Abos / Monat (€)</label><input id="sb-m" type="number" value="35" /></div>
    <div id="sk-sim-out" class="kpi-grid"><div class="kpi-box"><div class="kpi-label">1 Jahr</div><div class="kpi-val">${formatCentsDe(r.saved1YearCents)}</div></div><div class="kpi-box"><div class="kpi-label">5 Jahre</div><div class="kpi-val">${formatCentsDe(r.saved5YearsCents)}</div></div><div class="kpi-box"><div class="kpi-label">10 J. angelegt (3,5%)</div><div class="kpi-val" style="color:var(--good)">${formatCentsDe(r.saved10YearsInvestedCents)}</div></div></div>`;
  } else {
    const r = simulateHouseholdSplit({ totalMonthlyCents: 220000, income1Cents: 320000, income2Cents: 220000 });
    simBody = `<div class="field-grid"><div class="field"><label>Haushaltskosten (€)</label><input id="hs-t" type="number" value="2200" /></div><div class="field"><label>Netto Person 1 (€)</label><input id="hs-1" type="number" value="3200" /></div><div class="field"><label>Netto Person 2 (€)</label><input id="hs-2" type="number" value="2200" /></div></div>
    <div id="sk-sim-out" class="kpi-grid"><div class="kpi-box"><div class="kpi-label">Proportional P1 (${r.person1SharePercent}%)</div><div class="kpi-val">${formatCentsDe(r.person1ProportionalCents)}</div></div><div class="kpi-box"><div class="kpi-label">Proportional P2 (${r.person2SharePercent}%)</div><div class="kpi-val">${formatCentsDe(r.person2ProportionalCents)}</div></div></div>`;
  }
  return `
    <div class="card">
      <strong>Sparziele (${goals.length})</strong>
      ${goals.map((g) => `<div style="margin-top:10px"><div class="row"><strong>${esc(g.title)}</strong><span>${formatCentsDe(g.currentCents)} / ${formatCentsDe(g.targetCents)} (${g.percent}%)</span></div><div class="bar-bg"><div class="bar-fill" style="width:${g.percent}%"></div></div><div class="topbar-sub" style="margin-top:4px">${g.isCompleted ? "Ziel erreicht! 🎉" : g.monthsRemaining != null ? `Noch ca. ${g.monthsRemaining} Monate bei ${formatCentsDe(g.monthlyPlanCents)}/M` : ""}</div></div>`).join("")}
    </div>
    <div class="chip-row">
      <button class="chip ${simSub === "compound" ? "active" : ""}" data-sim="compound">Zinseszins</button>
      <button class="chip ${simSub === "subcut" ? "active" : ""}" data-sim="subcut">Abo-Sparrechner</button>
      <button class="chip ${simSub === "split" ? "active" : ""}" data-sim="split">Haushalts-Split</button>
    </div>
    <div class="card" id="sk-sim">${simBody}</div>
  `;
}

function renderMore() {
  return `
    <div class="section-title">Export & Verschlüsselter Tresor</div>
    <div class="card"><div style="display:grid;gap:8px">
      <button class="btn" id="exp-csv">📄 Buchungen als CSV exportieren</button>
      <button class="btn" id="exp-json">💾 Backup als Klartext-JSON speichern</button>
      <button class="btn btn-primary" id="exp-vault">🔐 Verschlüsseltes AES-256-GCM Tresor-Backup</button>
      <button class="btn" id="imp-vault">📥 Backup / Tresor wiederherstellen</button>
    </div></div>
    <div class="section-title">Sicherheit & Design</div>
    <div class="card">
      <div class="switch-row"><div><strong>App-PIN Schutz</strong><div class="topbar-sub">${state.settings.pinHash ? "Aktiv" : "Aus"}</div></div><button class="btn btn-sm" id="set-pin">${state.settings.pinHash ? "Ändern/Aus" : "Einrichten"}</button></div>
      <div class="switch-row"><div><strong>Sichtschutz</strong><div class="topbar-sub">App-Umschalter verdecken</div></div><input type="checkbox" id="tog-priv" ${state.settings.privacyScreen ? "checked" : ""} /></div>
      <div class="chip-row" style="margin-top:10px">${ACCENT_THEMES.map((a) => `<button class="chip ${state.settings.accentTheme === a.id ? "active" : ""}" data-acc="${a.id}">${esc(a.name)}</button>`).join("")}</div>
    </div>
    <div class="card">
      <strong>100 % Offline & Datenschutz</strong>
      <p class="topbar-sub" style="line-height:1.5">Keine Bank-Zugangsdaten, keine Cloud, kein Tracking. Alle Finanzdaten bleiben lokal auf deinem iPhone.</p>
      <div class="row"><button class="btn btn-sm" id="load-demo">Demo laden</button><button class="btn btn-sm btn-danger" id="wipe-all">Alles löschen</button></div>
      <div class="topbar-sub" style="margin-top:10px">SparKompass iOS v1.0 · © 2026 Andrej Uvalic. Alle Rechte vorbehalten.</div>
    </div>
  `;
}

async function runOcr() {
  let text = "";
  try {
    if (SparNative && nativeFeatures.documents) {
      const s = await SparNative.scanDocument();
      if (s?.pages?.[0]) { const o = await SparNative.recognize({ data: s.pages[0] }); text = o?.text || ""; }
    }
  } catch {}
  if (!text) {
    openModal(`<h3 style="margin:0 0 8px">Kassenbon OCR</h3><div class="field"><textarea id="ocr-t" rows="5" placeholder="z. B. REWE Markt\n12.12.2026\nSUMME EUR 48,75"></textarea></div><div class="row"><button class="btn" id="mc">Abbrechen</button><button class="btn btn-primary" id="mp">Auslesen</button></div>`, (r) => {
      r.querySelector("#mc").onclick = closeModal;
      r.querySelector("#mp").onclick = () => { const p = parseReceiptOcr(r.querySelector("#ocr-t").value); closeModal(); openTxModal(p); };
    });
    return;
  }
  openTxModal(parseReceiptOcr(text));
}

function openTxModal(prefill = null) {
  openModal(`
    <h3 style="margin:0 0 10px">Neue Buchung</h3>
    <div class="field-grid">
      <div class="field"><label>Typ</label><select id="tf-type"><option value="EXPENSE">Ausgabe</option><option value="INCOME">Einnahme</option><option value="TRANSFER">Umbuchung</option></select></div>
      <div class="field"><label>Betrag (€)</label><input id="tf-amt" value="${prefill?.amountCents ? (prefill.amountCents / 100).toFixed(2).replace(".", ",") : ""}" placeholder="z. B. 48,75" /></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Kategorie</label><select id="tf-cat">${Object.values(CATEGORIES).map((c) => `<option value="${c.id}" ${prefill?.category === c.id ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select></div>
      <div class="field"><label>Datum</label><input id="tf-date" type="date" value="${prefill?.dateIso || isoFromEpochDay(todayEpochDay())}" /></div>
    </div>
    <div class="field"><label>Händler / Titel</label><input id="tf-merch" value="${esc(prefill?.merchant || "")}" /></div>
    <div class="field"><label>Konto</label><select id="tf-acc">${state.accounts.map((a) => `<option value="${a.id}">${esc(a.name)}</option>`).join("")}</select></div>
    <div class="row" style="margin-top:12px"><button class="btn" id="mc">Abbrechen</button><button class="btn btn-primary" id="ms">Speichern</button></div>
  `, (r) => {
    r.querySelector("#mc").onclick = closeModal;
    r.querySelector("#ms").onclick = () => {
      const cents = parseEuroToCents(r.querySelector("#tf-amt").value);
      if (!(cents > 0)) return toast("Bitte gültigen Betrag eingeben");
      state.transactions.push({
        id: uid(), type: r.querySelector("#tf-type").value, accountId: r.querySelector("#tf-acc").value || state.accounts[0]?.id,
        toAccountId: state.accounts[1]?.id || null, category: r.querySelector("#tf-cat").value,
        merchant: r.querySelector("#tf-merch").value.trim(), amountCents: cents,
        dateEpochDay: epochDayFromIso(r.querySelector("#tf-date").value) || todayEpochDay(), note: "",
      });
      persist(); closeModal(); render(); toast("Buchung gespeichert");
    };
  });
}

function bindEvents() {
  document.querySelectorAll("[data-tab]").forEach((b) => { b.onclick = () => { tab = b.dataset.tab; render(); }; });
  document.querySelectorAll("[data-sim]").forEach((b) => { b.onclick = () => { simSub = b.dataset.sim; render(); }; });
  const ct = document.getElementById("cta-tx") || document.getElementById("tx-add"); if (ct) ct.onclick = () => openTxModal();
  const co = document.getElementById("cta-ocr") || document.getElementById("tx-ocr"); if (co) co.onclick = () => runOcr();
  document.querySelectorAll("[data-del-tx]").forEach((b) => { b.onclick = () => { const t = state.transactions.find((x) => x.id === b.dataset.delTx); if (t) t.isDeleted = true; persist(); render(); }; });

  const ab = document.getElementById("add-bill");
  if (ab) ab.onclick = () => openModal(`<h3 style="margin:0 0 10px">Fixkosten hinzufügen</h3><div class="field"><label>Titel</label><input id="bf-t" /></div><div class="field-grid"><div class="field"><label>Betrag (€)</label><input id="bf-a" /></div><div class="field"><label>Intervall</label><select id="bf-i">${Object.values(BILL_INTERVALS).map((x) => `<option value="${x.id}">${esc(x.label)}</option>`).join("")}</select></div></div><div class="row"><button class="btn" id="mc">Abbrechen</button><button class="btn btn-primary" id="ms">Speichern</button></div>`, (r) => {
    r.querySelector("#mc").onclick = closeModal;
    r.querySelector("#ms").onclick = () => { const c = parseEuroToCents(r.querySelector("#bf-a").value); if (!(c > 0)) return; state.recurringBills.push({ id: uid(), title: r.querySelector("#bf-t").value.trim() || "Fixkosten", amountCents: c, interval: r.querySelector("#bf-i").value, nextDueDateIso: "2027-01-01" }); persist(); closeModal(); render(); };
  });

  const simCard = document.getElementById("sk-sim");
  if (simCard) simCard.oninput = () => {
    const out = document.getElementById("sk-sim-out"); if (!out) return;
    if (simSub === "compound") {
      const r = simulateCompoundSavings({ initialCents: Number(document.getElementById("sc-init").value) * 100, monthlyCents: Number(document.getElementById("sc-m").value) * 100, annualInterestPercent: Number(document.getElementById("sc-r").value), years: Number(document.getElementById("sc-y").value) });
      out.innerHTML = `<div class="kpi-box"><div class="kpi-label">Endkapital</div><div class="kpi-val" style="color:var(--good)">${formatCentsDe(r.finalBalanceCents)}</div></div><div class="kpi-box"><div class="kpi-label">Zinsen</div><div class="kpi-val">${formatCentsDe(r.totalInterestCents)}</div></div><div class="kpi-box"><div class="kpi-label">Real (2% Infl.)</div><div class="kpi-val">${formatCentsDe(r.inflationAdjustedCents)}</div></div>`;
    } else if (simSub === "subcut") {
      const r = simulateSubscriptionCut(Number(document.getElementById("sb-m").value) * 100);
      out.innerHTML = `<div class="kpi-box"><div class="kpi-label">1 Jahr</div><div class="kpi-val">${formatCentsDe(r.saved1YearCents)}</div></div><div class="kpi-box"><div class="kpi-label">5 Jahre</div><div class="kpi-val">${formatCentsDe(r.saved5YearsCents)}</div></div><div class="kpi-box"><div class="kpi-label">10 J. angelegt (3,5%)</div><div class="kpi-val" style="color:var(--good)">${formatCentsDe(r.saved10YearsInvestedCents)}</div></div>`;
    } else {
      const r = simulateHouseholdSplit({ totalMonthlyCents: Number(document.getElementById("hs-t").value) * 100, income1Cents: Number(document.getElementById("hs-1").value) * 100, income2Cents: Number(document.getElementById("hs-2").value) * 100 });
      out.innerHTML = `<div class="kpi-box"><div class="kpi-label">Proportional P1 (${r.person1SharePercent}%)</div><div class="kpi-val">${formatCentsDe(r.person1ProportionalCents)}</div></div><div class="kpi-box"><div class="kpi-label">Proportional P2 (${r.person2SharePercent}%)</div><div class="kpi-val">${formatCentsDe(r.person2ProportionalCents)}</div></div>`;
    }
  };

  const ec = document.getElementById("exp-csv"); if (ec) ec.onclick = () => shareFile(`SparKompass-${selectedYm}.csv`, buildTransactionsCsv(state.transactions, state.accounts), "SparKompass CSV");
  const ej = document.getElementById("exp-json"); if (ej) ej.onclick = () => shareFile("SparKompass-Backup.json", exportPlainBackup(state), "SparKompass Backup");
  const ev = document.getElementById("exp-vault"); if (ev) ev.onclick = () => openModal(`<h3 style="margin:0 0 8px">AES-256-GCM Tresor</h3><div class="field"><label>Passwort (mind. 6 Zeichen)</label><input id="pw" type="password" /></div><div class="row"><button class="btn" id="mc">Abbrechen</button><button class="btn btn-primary" id="mg">Verschlüsseln</button></div>`, (r) => { r.querySelector("#mc").onclick = closeModal; r.querySelector("#mg").onclick = async () => { try { const e = await encryptBackup(state, r.querySelector("#pw").value); closeModal(); shareFile("SparKompass-Tresor.skvault", e, "SparKompass Tresor"); } catch (err) { toast(err.message); } }; });
  const iv = document.getElementById("imp-vault"); if (iv) iv.onclick = () => openModal(`<h3 style="margin:0 0 8px">Backup wiederherstellen</h3><div class="field"><input id="if" type="file" /></div><div class="field"><label>Passwort (nur Tresor)</label><input id="ip" type="password" /></div><div class="row"><button class="btn" id="mc">Abbrechen</button><button class="btn btn-primary" id="mg">Import</button></div>`, (r) => { r.querySelector("#mc").onclick = closeModal; r.querySelector("#mg").onclick = async () => { const f = r.querySelector("#if").files?.[0]; if (!f) return; const t = await f.text(); try { const d = isEncryptedBackup(t) ? await decryptBackup(t, r.querySelector("#ip").value) : importPlainBackup(t); state.accounts = d.accounts || []; state.transactions = d.transactions || []; state.budgets = d.budgets || []; state.recurringBills = d.recurringBills || []; state.savingsGoals = d.savingsGoals || []; persist(); closeModal(); render(); toast("Importiert"); } catch { toast("Import fehlgeschlagen"); } }; });
  const sp = document.getElementById("set-pin"); if (sp) sp.onclick = () => openModal(`<h3 style="margin:0 0 8px">App-PIN</h3><div class="field"><input id="pn" type="password" inputmode="numeric" placeholder="Leer = Aus" /></div><div class="row"><button class="btn" id="mc">Abbrechen</button><button class="btn btn-primary" id="ms">Speichern</button></div>`, (r) => { r.querySelector("#mc").onclick = closeModal; r.querySelector("#ms").onclick = () => { const v = r.querySelector("#pn").value.trim(); state.settings.pinHash = v ? hashPin(v) : null; persist(); closeModal(); render(); }; });
  const tp = document.getElementById("tog-priv"); if (tp) tp.onchange = () => { state.settings.privacyScreen = tp.checked; persist(); SparNative?.setPrivacy?.({ on: tp.checked }).catch(() => {}); };
  document.querySelectorAll("[data-acc]").forEach((b) => { b.onclick = () => { state.settings.accentTheme = b.dataset.acc; persist(); applyTheme(); render(); }; });
  const ld = document.getElementById("load-demo"); if (ld) ld.onclick = () => { state = createDemoData(); persist(); render(); toast("Demo geladen"); };
  const wa = document.getElementById("wipe-all"); if (wa) wa.onclick = () => { resetState(); state = loadState(); render(); toast("Gelöscht"); };
}

function render() {
  applyTheme();
  if (locked && state.settings.pinHash) return renderLock();
  if (!state.settings.onboardingDone && !state.accounts.length) return renderOnboarding();
  const titles = { cockpit: "SparKompass Cockpit", tx: "Buchungen", fixed: "Fixkosten & Budgets", goals: "Ziele & Rechner", more: "Mehr & Tresor" };
  let body = "";
  if (tab === "cockpit") body = renderCockpit();
  else if (tab === "tx") body = renderTransactions();
  else if (tab === "fixed") body = renderFixedAndBudgets();
  else if (tab === "goals") body = renderGoalsAndSims();
  else body = renderMore();
  document.getElementById("app").innerHTML = `
    <div class="topbar"><div><h1>${titles[tab]}</h1><div class="topbar-sub">100 % offline · Haushaltsbuch</div></div><button class="btn btn-primary btn-sm" id="top-tx">+ Buchung</button></div>
    <div class="content">${body}</div>
    <nav class="tabbar">
      <button class="tab-btn ${tab === "cockpit" ? "active" : ""}" data-tab="cockpit"><span class="tab-icon">🧭</span>Cockpit</button>
      <button class="tab-btn ${tab === "tx" ? "active" : ""}" data-tab="tx"><span class="tab-icon">💶</span>Buchungen</button>
      <button class="tab-btn ${tab === "fixed" ? "active" : ""}" data-tab="fixed"><span class="tab-icon">📅</span>Fixkosten</button>
      <button class="tab-btn ${tab === "goals" ? "active" : ""}" data-tab="goals"><span class="tab-icon">🎯</span>Ziele</button>
      <button class="tab-btn ${tab === "more" ? "active" : ""}" data-tab="more"><span class="tab-icon">⚙️</span>Mehr</button>
    </nav>
  `;
  document.getElementById("top-tx").onclick = () => openTxModal();
  bindEvents();
}
(async () => { try { if (SparNative?.features) nativeFeatures = await SparNative.features(); } catch {} render(); })();
