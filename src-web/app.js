// SparKompass iOS: Oberfläche und Ablauf (Vanilla JS).
import { ACCOUNTS, BILLS, BUCKETS, CATEGORIES, DEBTS, EXPENSE, GOALS, ICONS, INCOME, INTERVALS, PAYMENTS, TYPES } from "./data.js";
import { LISTS, balances, bookBill, breakdown, cents, clock, compound, course, csv, cushion, daily, date, dayLong, dayOf, dayShort, decodeText, decrypt, done, dues, encrypt, envelopes, eur, eur0, findSubscriptions, fixedSummary, fromIso, goalPlan, hashPin, iso, isFixed, label, learned, live, make, payload, perMonth, periodFrom, periodName, periodOf, periodShort, periodTo, plain, putAside, readBank, readPayload, readReceipt, repeats, shop, split, streak, suggestBudgets, toBase64, today, trend, verifyPin, weekday } from "./money.js";
import { clearState, emptyState, exampleState, loadState, savedRaw, saveState } from "./store.js";
import { icon, notify, num, readable, revealActive, theme } from "./kit.js";

const VERSION = "2.0.0";
const WEB = "https://andiisharp.github.io/SparKompass-iOS/";
const Cap = window.Capacitor?.Plugins || {};
const Native = Cap.SparNative;

let state = loadState();
let tab = 0, page = "";
const sub = { book: 0, env: 0 };
let locked = Boolean(state.settings.pinHash);
let biometry = "", setup = false, photo = null, per = null, query = "", filter = "ALL", bank = null, pad = null, needle = 0;
const calc = { start: 100000, monthly: 10000, percent: 2, years: 10, cost: 120000, a: 260000, b: 180000 }, calcDef = { ...calc };

// ---------- Helfer ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ico = (n) => (ICONS[n] ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + "</svg>" : icon(n));
const count = (n, one, many) => n + " " + (n === 1 ? one : many);
const val = (id) => (document.getElementById(id)?.value ?? "").trim();
const T = () => today();
const toast = (msg, undo) => notify(msg, undo);
function haptic(style = "LIGHT") { try { Cap.Haptics?.impact({ style }); } catch {} }
/** Beträge in der Oberfläche; auf Wunsch verdeckt. */
const m = (c, sign = false) => (state.settings.hide ? "••• €" : eur(c, sign));
const m0 = (c) => (state.settings.hide ? "••• €" : eur0(c));
/** Speichert, meldet und zeichnet neu. Mit undoable lässt sich der Schritt auf den zuletzt gespeicherten Stand zurücknehmen. */
function changed(msg, undoable = false) {
  const before = undoable ? savedRaw() : null;
  saveState(state); if (undoable) haptic();
  if (msg) toast(msg, before ? () => { state = JSON.parse(before); changed("Rückgängig gemacht."); } : undefined);
  render(); remind();
}
const THEMES = { messing: ["Messing", "#80560d", "#f5f1e6", "#12100b", "#201c14"], see: ["Seeblau", "#17566f", "#edf2f3", "#0a1216", "#142027"], flasche: ["Flaschengrün", "#2a5f43", "#eff3ec", "#0c130f", "#17211b"], bordeaux: ["Bordeaux", "#80293b", "#f6f0ee", "#150d0f", "#24181b"], schiefer: ["Schiefer", "#414a57", "#f0f1f2", "#101114", "#1c1e22"] };
function applyTheme() { const s = state.settings, w = THEMES[s.theme] || THEMES.messing; theme({ accent: w[1], accent2: "#b8322a", lightBg: w[2], darkBg: w[3], darkCard: w[4], dark: Boolean(s.darkMode), highContrast: s.highContrast, reducedMotion: s.reducedMotion }); }

const btn = (act, label, cls = "", extra = "") => '<button class="btn ' + cls + '" data-act="' + act + '" ' + extra + ">" + label + "</button>";
const add = (act, label) => btn(act, icon("plus") + label, "btn-primary btn-block add");
const badge = (label, kind = "info") => '<span class="badge badge-' + kind + '">' + esc(label) + "</span>";
const card = (title, body, cls = "") => '<section class="card ' + cls + '">' + (title ? "<h3>" + esc(title) + "</h3>" : "") + body + "</section>";
const empty = (text) => '<p class="empty">' + esc(text) + "</p>";
const lib = (title, note, body, open = false) => '<details class="lib"' + (open ? " open" : "") + "><summary><b>" + esc(title) + "</b>" + (note ? '<br><span class="small">' + esc(note) + "</span>" : "") + "</summary>" + body + "</details>";
const res = (label, v, cls = "") => '<div class="row res"><span>' + esc(label) + '</span><b class="num ' + cls + '">' + esc(v) + "</b></div>";
const bar = (pct, cls = "", color = "") => '<div class="bar-track"><div class="bar-fill ' + cls + '" style="width:' + Math.max(0, Math.min(100, pct)) + "%" + (color ? ";background:" + color : "") + '"></div></div>';
const subTabs = (key, names) => '<div class="seg wide" role="tablist">' + names.map((l, i) => '<button class="' + (sub[key] === i ? "on" : "") + '" role="tab" aria-selected="' + (sub[key] === i) + '" data-sub="' + key + ":" + i + '">' + l + "</button>").join("") + "</div>";
function field(id, label, value = "", type = "text", extra = "") {
  if (type === "textarea") return '<label class="fld">' + esc(label) + '<textarea id="' + id + '" rows="3" ' + extra + ">" + esc(value) + "</textarea></label>";
  if (type === "number") { type = "text"; extra = 'inputmode="decimal" ' + extra; }
  return '<label class="fld">' + esc(label) + '<input id="' + id + '" type="' + type + '" value="' + esc(value) + '" ' + extra + " /></label>";
}
const euro = (id, label, c, extra = "") => field(id, label + " (€)", c ? plain(c) : "", "number", 'placeholder="0,00" ' + extra);
const options = (list, current) => list.map(([v, l]) => '<option value="' + esc(v) + '"' + (String(v) === String(current) ? " selected" : "") + ">" + esc(l) + "</option>").join("");
const select = (id, label, map, current, extra = "") => '<label class="fld">' + esc(label) + '<select id="' + id + '" ' + extra + ">" + options(Array.isArray(map) ? map : Object.entries(map), current) + "</select></label>";
const sw = (id, label, on, note = "", set = true) => '<label class="switch-row"><span>' + esc(label) + (note ? '<br><span class="small">' + esc(note) + "</span>" : "") + '</span><input type="checkbox" ' + (set ? 'data-set="' : 'id="') + id + '"' + (on ? " checked" : "") + " /></label>";
const grid = (x) => '<div class="field-grid">' + x + "</div>";
const line = (act, title, note, right = "", left = "", cls = "") => '<button class="list-item ' + cls + '" data-act="' + act + '">' + left + '<div class="mid"><b>' + esc(title) + "</b>" + (note ? '<div class="small">' + note + "</div>" : "") + "</div>" + right + "</button>";
const fileBtn = (id, label, accept, cls = "") => '<label class="btn ' + cls + '">' + label + '<input id="' + id + '" type="file" accept="' + accept + '" hidden /></label>';

function openModal(html) { document.getElementById("toast-root").innerHTML = ""; const r = document.getElementById("modal-root"); r.innerHTML = '<div class="modal-backdrop"><div class="modal-sheet" role="dialog" aria-modal="true">' + html + "</div></div>"; r.firstChild.onclick = (e) => { if (e.target === r.firstChild) closeModal(); }; }
function closeModal() { document.getElementById("modal-root").innerHTML = ""; pad = null; }
const closeBtn = () => "<p>" + btn("close", "Schließen", "btn-block") + "</p>";
function form(title, html, save, extra = "", label = "Speichern") {
  openModal("<h3>" + esc(title) + "</h3>" + html + '<div class="row foot">' + btn("close", "Abbrechen") + extra + '<button class="btn btn-primary" id="fsave">' + label + "</button></div>");
  document.getElementById("fsave").onclick = () => { if (save() !== false) closeModal(); };
}
const need = (msg) => { toast(msg); return false; };
const drop = (k, id, what) => btn("del:" + k + ":" + id, icon("trash"), "btn-danger", 'aria-label="' + what + ' löschen"');

async function shareFile(filename, content, title) {
  const bytes = typeof content === "string" ? new TextEncoder().encode(content) : content;
  if (Cap.Filesystem && Cap.Share) {
    try { const r = await Cap.Filesystem.writeFile({ path: filename, data: toBase64(bytes), directory: "CACHE" }); await Cap.Share.share({ title, url: r.uri }); }
    catch (e) { if (!/cancel/i.test(String(e?.message))) toast("Teilen hat nicht geklappt. Bitte versuche es noch einmal."); }
    return;
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([bytes])); a.download = filename; a.click(); toast(filename + " gespeichert");
}

// ---------- Fotos (liegen als Dateien im App-Ordner, nicht in der Sicherung) ----------
const memory = {};
async function storePhoto(b64) { const path = "belege/" + Date.now() + ".jpg"; if (Cap.Filesystem) await Cap.Filesystem.writeFile({ path, data: b64, directory: "DATA", recursive: true }); else memory[path] = b64; return path; }
async function photoUrl(path) { try { const d = Cap.Filesystem ? (await Cap.Filesystem.readFile({ path, directory: "DATA" })).data : memory[path]; return d ? "data:image/jpeg;base64," + d : ""; } catch { return ""; } }
function shrink(file) { return new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { const k = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL("image/jpeg", 0.8).split(",")[1]); }; i.onerror = no; i.src = u; }); }
const photoField = (path) => { photo = path || null; return '<div class="photo-field"><div id="pshow" data-path="' + esc(photo || "") + '"></div>' + fileBtn("pfile", icon("camera") + (photo ? "Beleg ersetzen" : "Beleg hinzufügen"), "image/*") + "</div>"; };
async function showPhotos() { for (const e of document.querySelectorAll("[data-path]")) { const p = e.dataset.path; if (!p) continue; const u = await photoUrl(p); if (u && e.isConnected) e.innerHTML = '<img class="ocrimg" src="' + u + '" alt="Beleg" />'; } }

// ---------- Daten ----------
const byId = (k, id) => state[k].find((x) => x.id === Number(id));
const start = () => state.settings.monthStart;
const current = () => periodOf(T(), start());
const accounts = (all = false) => state.accounts.filter((a) => all || !a.isArchived).sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
const mainAccount = () => accounts().find((a) => a.id === state.settings.accountId) || accounts()[0] || state.accounts[0];
const cat = (k) => state.settings.names[k] || CATEGORIES[k][0];
const cats = (list) => list.map((k) => [k, cat(k)]);
const color = (k) => readable(CATEGORIES[k][2], state.settings.darkMode ? "#201c14" : "#ffffff", 4.6);
const mark = (k, type = "EXPENSE") => (type === "TRANSFER" ? '<span class="mark" style="color:var(--muted)">' + ico("swap") + "</span>" : '<span class="mark" style="color:' + color(k) + '">' + ico(CATEGORIES[k][3]) + "</span>");
const signed = (t) => (t.type === "TRANSFER" ? '<b class="num">' + m(t.amountCents) + "</b>" : '<b class="num ' + (t.type === "INCOME" ? "plus" : "") + '">' + m(t.type === "INCOME" ? t.amountCents : -t.amountCents, true) + "</b>");
const accName = (id) => byId("accounts", id)?.name || "";
const txNote = (t, day = false) => esc([day ? dayShort(t.dateEpochDay) : "", t.type === "TRANSFER" ? accName(t.accountId) + " → " + accName(t.toAccountId) : label(t) === CATEGORIES[t.category][0] ? "" : cat(t.category), t.type !== "TRANSFER" && accounts(true).length > 1 && t.accountId !== mainAccount().id ? accName(t.accountId) : "", t.notes].filter(Boolean).join(" · "));
const txLine = (t, day = false) => line("tx:" + t.id, t.type === "TRANSFER" ? t.title || "Umbuchung" : label(t) === CATEGORIES[t.category][0] ? cat(t.category) : label(t), txNote(t, day), signed(t), mark(t.category, t.type));
const newTx = (v) => make(state, "transactions", { budgetBucket: CATEGORIES[v.category || "OTHER"][1], accountId: mainAccount().id, dateEpochDay: T(), paymentMethod: byId("accounts", v.accountId || mainAccount().id)?.type === "CASH" ? "CASH" : "GIROCARD", ...v });
function autoBook() { if (!state.settings.autoBook) return 0; let n = 0; for (const b of state.recurringBills) while (b.isActive && b.nextDueEpochDay <= T() && n < 200) { bookBill(state, b); n++; } return n; }

// ---------- Erinnerungen ----------
const REMIND = ["remindBills", "remindDaily"];
async function remind(ask = false) {
  const LN = Cap.LocalNotifications;
  if (!LN) return !ask;
  try {
    const old = ((await LN.getPending()).notifications || []).map((n) => ({ id: n.id })), s = state.settings;
    if (old.length) await LN.cancel({ notifications: old });
    if (!s.onboardingDone || !REMIND.some((k) => s[k])) return true;
    const perm = ask ? await LN.requestPermissions() : await LN.checkPermissions();
    if (perm.display !== "granted") return false;
    const list = [], push = (d, min, title, body) => { const at = new Date(); at.setDate(at.getDate() + d - T()); at.setHours(0, min, 0, 0); if (at.getTime() > Date.now() + 20000) list.push([at, title, body]); };
    if (s.remindBills) for (const b of state.recurringBills) if (b.type === "EXPENSE") for (const d of dues(b, T() + 60)) push(d - b.autoRemindDaysBefore, 540, b.title + (b.autoRemindDaysBefore ? " am " + dayShort(d) : " heute"), s.hide ? "Diese Zahlung steht an." : eur(b.amountCents) + " werden fällig.");
    if (s.remindDaily) for (let d = T(); d < T() + 14; d++) push(d, s.dailyMinute, "Heute etwas ausgegeben?", "Kurz eintragen, dann stimmt dein Kurs.");
    list.sort((a, b) => a[0] - b[0]);
    if (list.length) await LN.schedule({ notifications: list.slice(0, 60).map(([at, title, body], i) => ({ id: 8100 + i, title, body, schedule: { at, allowWhileIdle: true } })) });
    return true;
  } catch { return false; }
}

// ---------- Kompass ----------
/** Norden heißt: genau im Plan. Links bleibt Reserve, rechts geht das Geld zu schnell weg. */
function compass(n, from = n) {
  const t = Array.from({ length: 72 }, (_, i) => '<path d="M120 ' + (i % 18 ? (i % 6 ? 25 : 22) : 19) + "V" + (i % 6 ? 30 : 34) + '" transform="rotate(' + i * 5 + ' 120 120)" class="' + (i % 6 ? "t" : "t big") + '"/>').join(""), arc = (a, b) => { const p = (d) => (120 + 80 * Math.sin((d * Math.PI) / 180)).toFixed(1) + " " + (120 - 80 * Math.cos((d * Math.PI) / 180)).toFixed(1); return "M" + p(a) + "A80 80 0 0 1 " + p(b); };
  return '<svg class="dial" viewBox="0 0 240 240" role="img" aria-label="' + word(n) + '"><circle cx="120" cy="120" r="114" class="ring"/><circle cx="120" cy="120" r="103" class="face"/>' + t + '<path d="' + arc(-84, -18) + '" class="arc good"/><path d="' + arc(-14, 14) + '" class="arc mid"/><path d="' + arc(18, 84) + '" class="arc bad"/><path d="M120 60l10 50 50 10-50 10-10 50-10-50-50-10 50-10z" class="rose"/><g class="needle" style="--a:' + (n * 75).toFixed(1) + "deg;--b:" + (from * 75).toFixed(1) + 'deg"><path d="M120 34l9 86h-18z" class="n1"/><path d="M120 206l9-86h-18z" class="n2"/><circle cx="120" cy="120" r="8" class="hub"/></g></svg>';
}
const word = (n) => (n > 0.75 ? "Weit vom Kurs ab" : n > 0.19 ? "Etwas zu schnell" : n < -0.19 ? "Mit Reserve unterwegs" : "Auf Kurs");

// ---------- Heute ----------
function renderToday() {
  const now = T(), c = course(state, current(), now), from = needle, n = streak(state, c, now), due = state.recurringBills.filter((b) => b.isActive && b.nextDueEpochDay <= now), soon = state.recurringBills.flatMap((b) => dues(b, now + 10).filter((d) => d > now).map((d) => [d, b])).sort((a, b) => a[0] - b[0]).slice(0, 4), again = repeats(state, now), last = live(state).filter((t) => t.dateEpochDay <= now && !isFixed(t)).sort((a, b) => b.dateEpochDay - a.dateEpochDay || b.id - a.id).slice(0, 4), a = Math.max(c.from, now - 13), d = daily(state, now - 13, now), goal = c.pool / (c.to - c.begin + 1), max = Math.max(1, goal * 1.6, ...d); void a; needle = c.known ? c.needle : 0;
  return '<section class="course wide">' + compass(needle, from) + '<div class="ctext"><p class="cword">' + (c.known ? word(needle) : "Noch kein Kurs") + "</p>" + (c.known ? '<div class="cbig num">' + m(Math.max(0, c.today)) + '</div><p class="muted">' + (c.today < 0 ? "Heute " + m(-c.today) + " über dem Tagesbudget." : "kannst du heute noch ausgeben") + '</p><p class="small">' + (c.left >= 0 ? m0(c.left) + " für " + count(c.daysLeft, "Tag", "Tage") + ", feste Kosten und Sparen sind schon abgezogen." : "Bis " + dayShort(c.to) + " fehlen " + m0(-c.left) + ".") + "</p>" : '<p class="muted">Trage dein Gehalt oder eine andere Einnahme ein. Dann rechnet der Kompass aus, was am Tag übrig ist.</p>' + btn("bill::INCOME", icon("plus") + "Einnahme anlegen", "btn-block")) + "</div></section>"
    + '<div class="quick wide">' + btn("pad", icon("plus") + "Ausgabe", "btn-primary big") + btn("scan", icon("camera") + "Bon", "big") + "</div>" + (again.length ? '<div class="chip-row again">' + again.map((t) => '<button class="chip" data-act="again:' + t.id + '"><i style="background:' + color(t.category) + '"></i>' + esc(label(t)) + "</button>").join("") + "</div>" : "")
    + (due.length ? card(count(due.length, "Zahlung ist", "Zahlungen sind") + " fällig", due.map((b) => '<div class="list-item">' + mark(b.category) + '<button class="hit" data-act="bill:' + b.id + '"><b>' + esc(b.title) + '</b><div class="small">' + dayShort(b.nextDueEpochDay) + " · " + m(b.amountCents) + "</div></button>" + btn("bookBill:" + b.id, "Buchen", "btn-sm") + "</div>").join("") + (due.length > 1 ? btn("bookDue", icon("check") + "Alle buchen", "btn-block") : "")) : "")
    + (last.length ? card("Letzte 14 Tage", '<div class="fort" role="img" aria-label="Ausgaben je Tag">' + (goal > 0 ? '<u style="bottom:' + Math.min(100, (100 * goal) / max) + '%"></u>' : "") + d.map((x, i) => '<i class="' + (goal > 0 && x > goal ? "over" : x ? "" : "none") + '" style="height:' + Math.max(3, (100 * x) / max) + '%" title="' + dayShort(now - 13 + i) + '"></i>').join("") + '</div><div class="row small"><span>' + dayShort(now - 13) + "</span><span>heute</span></div>" + (goal > 0 ? '<p class="small">Die Linie ist dein Schnitt von ' + m(Math.round(goal)) + " am Tag.</p>" : "") + (n >= 3 ? '<p class="ok"><b>' + n + " Tage in Folge im Budget</b></p>" : "")) + card("Zuletzt", last.map((t) => txLine(t, true)).join("")) : "")
    + (soon.length ? card("Kommt bald", soon.map(([d, b]) => line("bill:" + b.id, b.title, esc(d - now === 1 ? "morgen" : "in " + (d - now) + " Tagen, " + dayShort(d)), '<b class="num ' + (b.type === "INCOME" ? "plus" : "") + '">' + m(b.type === "INCOME" ? b.amountCents : -b.amountCents, true) + "</b>", mark(b.category))).join("")) : "");
}

// ---------- Buchungen ----------
function periodNav() { const n = (per ??= current()); return '<div class="pick wide"><button class="btn btn-sm" data-act="per:-1" aria-label="Voriger Monat">‹</button><b>' + esc(periodName(n, start())) + '</b><button class="btn btn-sm" data-act="per:1" aria-label="Nächster Monat"' + (n >= current() ? " disabled" : "") + ">›</button></div>"; }
function txList() {
  const q = query.trim().toLowerCase(), qc = cents(q), l = live(state).filter((t) => (filter === "ALL" || t.type === filter || t.category === filter) && (q ? [label(t), t.title, t.notes, cat(t.category), t.tags].some((x) => x.toLowerCase().includes(q)) || (qc && t.amountCents === Math.abs(qc)) : t.dateEpochDay >= periodFrom(per, start()) && t.dateEpochDay <= periodTo(per, start()))).sort((a, b) => b.dateEpochDay - a.dateEpochDay || b.id - a.id), show = l.slice(0, 200), days = [...new Set(show.map((t) => t.dateEpochDay))];
  return (q ? '<p class="small">' + count(l.length, "Treffer", "Treffer") + " in allen Monaten, zusammen " + m(l.reduce((a, t) => a + (t.type === "INCOME" ? 1 : t.type === "EXPENSE" ? -1 : 0) * t.amountCents, 0), true) + "</p>" : "") + (days.map((d) => { const x = show.filter((t) => t.dateEpochDay === d), s = x.filter((t) => t.type === "EXPENSE").reduce((a, t) => a + t.amountCents, 0); return '<div class="dayhead"><span>' + (d === T() ? "Heute" : d === T() - 1 ? "Gestern" : esc(dayLong(d))) + '</span><span class="num">' + (s ? m(-s) : "") + "</span></div>" + x.map((t) => txLine(t)).join(""); }).join("") || empty(q ? "Nichts gefunden." : "Keine Buchungen in diesem Monat."));
}
function renderBook() {
  per ??= current();
  return subTabs("book", ["Buchungen", "Auswertung"]) + periodNav() + [() => { const have = [...new Set(live(state).filter((t) => t.type === "EXPENSE").map((t) => t.category))]; return '<div class="wide">' + field("q", "Suchen", query, "search", 'placeholder="Laden, Notiz oder Betrag" autocomplete="off"') + '</div><div class="chip-row filters">' + [["ALL", "Alle"], ["EXPENSE", "Ausgaben"], ["INCOME", "Einnahmen"], ["TRANSFER", "Umbuchungen"], ...cats(have)].map(([k, l]) => '<button class="chip' + (filter === k ? " active" : "") + '" data-act="filter:' + k + '">' + esc(l) + "</button>").join("") + "</div>" + add("txNew", "Buchung eintragen") + '<section class="card wide" id="txlist">' + txList() + "</section>"; }, () => {
    const b = breakdown(state, periodFrom(per, start()), Math.min(T(), periodTo(per, start()))), t = trend(state, per), max = Math.max(1, ...t.flatMap((x) => [x.income, x.expense])), base = Object.values(b.bucket).reduce((a, x) => a + x, 0); if (!b.count) return card("", empty("Für diesen Monat gibt es noch nichts auszuwerten."), "wide");
    return '<div class="trio wide"><div><small>Eingang</small><b class="num">' + m0(b.income) + '</b></div><div><small>Ausgaben</small><b class="num">' + m0(b.expense) + '</b></div><div><small>Übrig</small><b class="num ' + (b.rest < 0 ? "minus" : "plus") + '">' + m0(b.rest) + "</b></div></div>"
      + (b.cats.length ? card("Wofür", b.cats.map(([k, c]) => '<button class="share" data-act="toCat:' + k + '">' + mark(k) + "<span><span class=\"row\"><b>" + esc(cat(k)) + '</b><span class="num">' + m(c) + "</span></span>" + bar((100 * c) / b.cats[0][1], "", color(k)) + "</span></button>").join("")) : "")
      + card("Sechs Monate", '<div class="twin">' + t.map((x) => '<div><span><i class="in" style="height:' + (100 * x.income) / max + '%"></i><i class="out" style="height:' + (100 * x.expense) / max + '%"></i></span><small>' + periodShort(x.n, start()) + "</small></div>").join("") + '</div><div class="legend"><span><i class="in"></i>Eingang</span><span><i class="out"></i>Ausgaben</span></div>')
      + (b.income ? card("Muss sein, Gönnen, Sparen", Object.entries(BUCKETS).map(([k, [l, w]]) => { const p = base ? Math.round((100 * b.bucket[k]) / base) : 0; return '<div class="share3"><div class="row"><span>' + l + "</span><b>" + p + ' %</b></div><div class="goalbar">' + bar(p) + '<u style="left:' + w + '%"></u></div></div>'; }).join("") + '<p class="small">Die Striche zeigen die Faustregel 50, 30 und 20 Prozent.</p>') : "")
      + (b.shops.length ? card("Größte Empfänger", b.shops.slice(0, 6).map(([k, c, n]) => line("find:" + encodeURIComponent(k), k, count(n, "Buchung", "Buchungen"), '<b class="num">' + m(c) + "</b>")).join("")) : "");
  }][sub.book]();
}

// ---------- Umschläge und Sparziele ----------
function renderEnvelopes() {
  return subTabs("env", ["Umschläge", "Sparziele"]) + [() => {
    per ??= current(); const e = envelopes(state, per), left = e.reduce((a, x) => a + Math.max(0, x.left), 0), tips = per === current() ? suggestBudgets(state, T()) : [];
    return periodNav() + (e.length ? '<p class="sum wide"><b class="num">' + m0(left) + "</b> liegen noch in " + count(e.length, "Umschlag", "Umschlägen") + '</p><div class="envs wide">' + e.sort((a, b) => b.pct - a.pct).map((x) => '<button class="env is-' + x.level + '" data-act="budget:' + x.id + '" style="--c:' + color(x.category) + '"><span class="note" style="height:' + Math.round(26 * Math.max(0, Math.min(1, x.total ? x.left / x.total : 0))) + 'px"></span><span class="flap"></span><span class="body">' + ico(CATEGORIES[x.category][3]) + "<b>" + esc(cat(x.category)) + '</b><span class="num big">' + m0(x.left) + "</span><small>" + (x.level === "over" ? "über dem Limit von " : "von ") + m0(x.total) + (x.carry ? ", mit " + m0(x.carry) + " Übertrag" : "") + "</small></span></button>").join("") + "</div>" : "") + add("budget", "Umschlag anlegen") + (tips.length ? card(e.length ? "Noch ohne Umschlag" : "Vorschlag aus deinen Ausgaben", tips.map(([k, c]) => '<div class="list-item">' + mark(k) + '<div class="mid"><b>' + esc(cat(k)) + '</b><div class="small">' + m0(c) + " im Monat</div></div>" + btn("tip:" + k + ":" + c, "Anlegen", "btn-sm") + "</div>").join("") + (tips.length > 1 ? btn("tips", "Alle anlegen", "btn-block") : "")) : e.length ? "" : card("", empty("Ein Umschlag hält fest, wie viel du für etwas ausgeben willst, zum Beispiel 400 € für Lebensmittel.")));
  }, () => {
    const now = T(), l = [...state.savingsGoals].sort((a, b) => done(a) - done(b) || a.id - b.id), k = cushion(state, now);
    return l.map((g) => { const p = goalPlan(g, now), hist = state.savingsContributions.filter((c) => c.goalId === g.id).sort((a, b) => b.dateEpochDay - a.dateEpochDay || b.id - a.id); return card("", '<button class="goalhead" data-act="goal:' + g.id + '"><b>' + esc(g.title) + "</b>" + icon("edit") + '</button><div class="row"><span class="result num">' + m0(g.currentAmountCents) + '</span><span class="muted">von ' + m0(g.targetAmountCents) + "</span></div>" + bar(p.pct) + '<p class="small">' + (done(g) ? "Geschafft!" : p.months ? "Mit " + m0(g.monthlyContributionCents) + " im Monat bist du in " + count(p.months, "Monat", "Monaten") + " am Ziel." : "Lege eine Monatsrate fest, dann siehst du, wann du am Ziel bist.") + (p.need ? (p.need > g.monthlyContributionCents ? " Bis " + date(g.targetEpochDay) + " bräuchtest du " + m0(p.need) + " im Monat." : " Bis " + date(g.targetEpochDay) + " klappt das.") : "") + '</p><div class="row-wrap">' + btn("aside:" + g.id + ":1", icon("plus") + "Zurücklegen", done(g) ? "" : "btn-primary") + btn("aside:" + g.id + ":-1", "Entnehmen") + "</div>" + (hist.length ? lib("Verlauf", count(hist.length, "Eintrag", "Einträge"), hist.slice(0, 24).map((c) => res(date(c.dateEpochDay) + (c.note ? ", " + c.note : ""), m(c.amountCents, true), c.amountCents < 0 ? "minus" : "plus")).join("")) : "")); }).join("") + add("goal", "Sparziel anlegen")
      + (k.months != null ? card("Wie lange reicht dein Erspartes?", '<div class="result num">' + (Math.round(k.months * 10) / 10).toLocaleString("de-DE") + " Monate</div>" + bar((100 * k.months) / 3) + '<p class="small">' + m0(k.saved) + " auf Sparkonten, bei " + m0(k.month) + " Ausgaben im Monat. Als Polster gelten drei Monate.</p>") : l.length ? "" : card("", empty("Urlaub, Umzug oder Notgroschen: Leg ein Ziel an und sieh zu, wie es wächst.")));
  }][sub.env]();
}

// ---------- Feste Kosten ----------
function renderFixed() {
  const f = fixedSummary(state), now = T(), l = [...state.recurringBills], on = l.filter((b) => b.isActive), out = on.filter((b) => b.type === "EXPENSE").sort((a, b) => a.nextDueEpochDay - b.nextDueEpochDay), inc = on.filter((b) => b.type === "INCOME"), off = l.filter((b) => !b.isActive), found = findSubscriptions(state, now), income = inc.reduce((a, b) => a + perMonth(b), 0);
  const row = (b) => { const quit = INTERVALS[b.interval][1] <= 4 && b.noticeDays ? b.nextDueEpochDay - b.noticeDays : null; return line("bill:" + b.id, b.title, esc((b.isActive ? (b.nextDueEpochDay <= now ? "fällig seit " : "") + dayShort(b.nextDueEpochDay) + ", " : "") + INTERVALS[b.interval][0]) + (b.isActive && quit != null && quit >= now && quit - now < 60 ? '<br><span class="warn">Kündigen bis ' + date(quit) + "</span>" : ""), '<b class="num">' + m(b.amountCents) + "</b>", mark(b.category)); };
  return (f.count ? '<section class="card wide fixed"><div class="result num">' + m0(f.month) + '</div><p class="muted">gehen jeden Monat fest weg, ' + m0(f.year) + " im Jahr.</p>" + (income ? bar((100 * f.month) / income) + '<p class="small">' + Math.round((100 * f.month) / income) + " Prozent deiner festen Einnahmen</p>" : "") + (f.reserve ? '<p class="small">Lege davon ' + m0(f.reserve) + " im Monat für seltene Rechnungen zurück.</p>" : "") + "</section>" : "") + add("bill", "Feste Kosten anlegen")
    + (found.length ? card("Vielleicht ein Abo?", found.map((t) => '<div class="list-item">' + mark(t.category) + '<div class="mid"><b>' + esc(label(t)) + '</b><div class="small">dreimal ' + m(t.amountCents) + "</div></div>" + btn("adopt:" + t.id, "Übernehmen", "btn-sm") + "</div>").join("")) : "")
    + card("Ausgaben", out.map(row).join("") || empty("Miete, Strom, Handy: Was regelmäßig abgeht, muss man nur einmal eintragen.")) + card("Einnahmen", inc.map(row).join("") + btn("bill::INCOME", icon("plus") + "Einnahme anlegen", "btn-block")) + (off.length ? card("Pausiert", off.map(row).join("")) : "");
}

// ---------- Mehr ----------
const PAGES = [["accounts", "coins", "Konten", "Kontostände und Bargeld"], ["bank", "list", "Kontoauszug einlesen", "CSV-Datei deiner Bank"], ["debts", "swap", "Geliehen und geteilt", "Wer wem noch etwas schuldet"], ["calc", "chart", "Rechner", "Sparplan, Miete fair teilen"], ["names", "edit", "Kategorien umbenennen", ""], ["data", "share", "Daten sichern", "Sicherung, Tabelle, Umzug"], ["trash", "trash", "Papierkorb", ""], ["settings", "gear", "Einstellungen", "Farben, Zahltag, Erinnerungen, Sperre, Datenschutz"]];
function renderMore() {
  if (!page) return '<div class="menu wide">' + PAGES.map(([id, ic, t, n]) => '<button data-act="page:' + id + '">' + ico(ic) + "<span><b>" + t + "</b>" + (n ? "<small>" + n + "</small>" : "") + "</span></button>").join("") + "</div>";
  return MORE[page]();
}
const MORE = {
  accounts: () => { const by = balances(state, T()), l = accounts(), hid = state.accounts.filter((a) => a.isArchived), total = l.reduce((a, x) => a + by.get(x.id), 0), row = (a) => line("account:" + a.id, a.name, esc(ACCOUNTS[a.type] + (a.ibanLast4 ? " · … " + a.ibanLast4 : "") + (a.id === mainAccount().id && l.length > 1 ? " · Standard" : "")), '<b class="num ' + (by.get(a.id) < 0 ? "minus" : "") + '">' + m(by.get(a.id)) + "</b>"); return '<section class="card wide"><p class="muted">Zusammen</p><div class="result num ' + (total < 0 ? "minus" : "") + '">' + m(total) + "</div></section>" + card("", l.map(row).join("")) + (l.length > 1 ? btn("transfer", ico("swap") + "Geld umbuchen", "btn-block add") : "") + add("account", "Konto anlegen") + (hid.length ? card("Ausgeblendet", hid.map(row).join("")) : ""); },
  bank: () => (bank ? card(bank.length ? count(bank.length, "Buchung", "Buchungen") + " gefunden" : "Nichts gefunden", bank.map((x, i) => '<div class="bankrow"><label class="check"><input type="checkbox" data-bank="' + i + '"' + (x.use ? " checked" : "") + ' /><span class="mid"><b>' + esc(x.name) + '</b><span class="small">' + esc(dayShort(x.day) + (x.dup ? ", schon eingetragen" : x.billId ? ", feste Kosten" : "")) + '</span></span><b class="num ' + (x.type === "INCOME" ? "plus" : "") + '">' + m(x.type === "INCOME" ? x.amount : -x.amount, true) + "</b></label>" + (x.dup || x.billId ? "" : '<select data-bcat="' + i + '" aria-label="Kategorie für ' + esc(x.name) + '">' + options(cats(x.type === "INCOME" ? INCOME : EXPENSE), x.category) + "</select>") + "</div>").join("") + (bank.length ? select("bacc", "Auf welches Konto?", accounts().map((a) => [a.id, a.name]), mainAccount().id) + btn("takeBank", "Übernehmen", "btn-primary btn-block") : "") + btn("noBank", "Neu beginnen", "btn-block"), "wide") : card("Umsätze übernehmen, ohne Zugangsdaten", '<p class="muted">Lade im Online-Banking deine Umsätze als CSV-Datei herunter und öffne sie hier. Die App ordnet Kategorien zu, erkennt feste Kosten und überspringt, was schon eingetragen ist.</p>' + fileBtn("bankfile", icon("folder") + "CSV-Datei öffnen", ".csv,.txt,text/csv,text/plain,text/comma-separated-values", "btn-primary btn-block")) + card("Welche Banken?", '<p class="muted">Sparkassen, Volksbanken, DKB, ING, comdirect, N26 und andere, deren Datei Spalten für Datum und Betrag hat. Die Datei verlässt dein Gerät nicht.</p>')),
  debts: () => { const open = state.debtsSplits.filter((d) => !d.isSettled), old = state.debtsSplits.filter((d) => d.isSettled), rest = (d) => d.amountCents - d.paidCents, s = (k) => open.filter((d) => (d.direction === "I_OWE") === k).reduce((a, d) => a + rest(d), 0), row = (d) => line("debt:" + d.id, d.personName || d.title, esc([d.personName ? d.title : "", DEBTS[d.direction], d.dueEpochDay != null ? "bis " + dayShort(d.dueEpochDay) : ""].filter(Boolean).join(" · ")), '<b class="num ' + (d.isSettled ? "" : d.direction === "I_OWE" ? "minus" : "plus") + '">' + m(d.isSettled ? d.amountCents : rest(d)) + "</b>", "", d.isSettled ? "gone" : ""); return (open.length ? '<div class="trio two wide"><div><small>Du bekommst</small><b class="num plus">' + m(s(false)) + '</b></div><div><small>Du schuldest</small><b class="num minus">' + m(s(true)) + "</b></div></div>" : "") + add("debt", "Eintrag anlegen") + card("", open.map(row).join("") || empty("Niemand schuldet etwas.")) + (old.length ? card("Erledigt", old.map(row).join("")) : ""); },
  calc: () => { const c = compound(calc.start, calc.monthly, calc.percent, calc.years), max = Math.max(1, c.end), s = split(calc.cost, calc.a, calc.b); return card("Was wird aus dem Ersparten?", grid(euro("k1", "Schon da", calc.start, 'data-calc="start"') + euro("k2", "Jeden Monat dazu", calc.monthly, 'data-calc="monthly"')) + grid(field("k3", "Zinsen im Jahr (%)", String(calc.percent).replace(".", ","), "number", 'data-calc="percent"') + field("k4", "Jahre", calc.years, "number", 'data-calc="years"')) + '<div class="result num">' + eur0(c.end) + '</div><div class="grow-bars" aria-hidden="true">' + c.rows.map((v) => '<i style="height:' + (100 * v) / max + '%"></i>').join("") + "</div>" + res("Selbst eingezahlt", eur0(c.paid)) + res("Zinsen", eur0(c.interest)) + '<p class="small">Gerechnet mit gleichbleibendem Zins, ohne Steuern und Gebühren.</p>') + card("Gemeinsame Kosten fair teilen", euro("k5", "Kosten im Monat", calc.cost, 'data-calc="cost"') + grid(euro("k6", "Dein Einkommen", calc.a, 'data-calc="a"') + euro("k7", "Zweites Einkommen", calc.b, 'data-calc="b"')) + res("Dein Anteil", eur(s[0])) + res("Der andere Anteil", eur(s[1])) + '<p class="small">Wer mehr verdient, zahlt entsprechend mehr.</p>'); },
  names: () => card("Ausgaben", EXPENSE.map((k) => nameRow(k)).join("")) + card("Einnahmen", INCOME.filter((k) => k !== "OTHER").map((k) => nameRow(k)).join("")),
  data: () => card("Verschlüsselte Sicherung", '<p class="muted">Ohne Passwort lässt sich die Datei nicht öffnen. Fotos von Belegen sind nicht enthalten.</p>' + field("bkpw", "Passwort (mindestens 6 Zeichen)", "", "password", 'autocomplete="off"') + '<div class="row-wrap">' + btn("backup", "Sichern", "btn-primary") + fileBtn("bkimp", "Wiederherstellen", ".skbak,application/octet-stream") + "</div>") + card("Offene Sicherung (JSON)", '<p class="muted">Alle Einträge in lesbarer Form. Passt auch zur Android-App.</p><div class="row-wrap">' + btn("json", "Exportieren") + fileBtn("jsonimp", "Einlesen", ".json,application/json") + "</div>") + card("Tabelle (CSV)", '<p class="muted">Alle Buchungen für Excel oder Numbers.</p>' + btn("csv", "Exportieren")),
  trash: () => { const l = state.transactions.filter((t) => t.isDeleted).sort((a, b) => (b.deletedAtMillis || 0) - (a.deletedAtMillis || 0)); return card("", l.map((t) => '<div class="list-item"><div class="mid"><b>' + esc(label(t)) + '</b><div class="small">' + dayShort(t.dateEpochDay) + " · " + m(t.amountCents) + '</div></div><div class="row-wrap">' + btn("restore:" + t.id, "Zurückholen", "btn-sm") + btn("purge:" + t.id, icon("trash"), "btn-sm btn-danger", 'aria-label="Endgültig löschen"') + "</div></div>").join("") || empty("Der Papierkorb ist leer.")); },
  settings: () => { const s = state.settings; return card("Aussehen", '<div class="swatches">' + Object.entries(THEMES).map(([k, w]) => '<button class="swatch' + (s.theme === k ? " on" : "") + '" data-act="theme:' + k + '" style="background:' + w[1] + '" aria-label="' + w[0] + '" aria-pressed="' + (s.theme === k) + '"></button>').join("") + "</div>" + sw("darkMode", "Dunkel", s.darkMode) + sw("highContrast", "Hoher Kontrast", s.highContrast) + sw("reducedMotion", "Weniger Bewegung", s.reducedMotion) + sw("hide", "Beträge verdecken", s.hide, "Auch über das Auge oben auf der Startseite"))
    + card("Dein Monat", select("mstart", "Beginnt am", Array.from({ length: 28 }, (_, i) => [i + 1, i + 1 + "."]), s.monthStart) + '<p class="small">Am besten der Tag, an dem dein Gehalt kommt.</p>' + sw("autoBook", "Feste Kosten von selbst buchen", s.autoBook, "Sonst bestätigst du sie auf der Startseite"))
    + card("Erinnerungen", sw("remindBills", "Vor festen Kosten", s.remindBills) + sw("remindDaily", "Abends ans Eintragen denken", s.remindDaily) + (s.remindDaily ? field("dailyat", "Uhrzeit", clock(s.dailyMinute), "time") : ""))
    + card("App-Sperre", s.pinHash ? (biometry ? sw("biometricsEnabled", biometry + " verwenden", s.biometricsEnabled) : "") + btn("lockOff", "Sperre ausschalten", "btn-block") : field("newpin", "PIN mit 4 bis 8 Ziffern", "", "password", 'inputmode="numeric" maxlength="8" autocomplete="off"') + btn("lockOn", "Sperre einschalten", "btn-block"))
    + card("Datenschutz und Hilfe", '<p class="muted">SparKompass erhebt keine Daten und fragt nie nach Bankzugängen. Alles bleibt auf diesem Gerät.</p><div class="row-wrap"><a class="btn" href="' + WEB + 'privacy.html" target="_blank">Datenschutzerklärung</a><a class="btn" href="' + WEB + 'support.html" target="_blank">Hilfe und Kontakt</a></div><p class="small">SparKompass ' + VERSION + ". Alle Berechnungen dienen der Übersicht und sind keine Finanzberatung.</p>")
    + card("Alles löschen", '<p class="muted">Setzt die App auf den Anfang zurück.</p>' + btn("reset", "Alle Daten zurücksetzen", "btn-danger btn-block")); },
};
const nameRow = (k) => '<label class="namerow">' + mark(k) + '<input data-name="' + k + '" value="' + esc(cat(k)) + '" maxlength="24" aria-label="Name für ' + esc(CATEGORIES[k][0]) + '" /></label>';

// ---------- Schnelleingabe ----------
/** Betrag tippen, Kategorie antippen, gespeichert. */
function padSheet(pre = {}) {
  const recent = [...new Set(live(state).filter((t) => t.type === "EXPENSE" && !isFixed(t)).sort((a, b) => b.id - a.id).slice(0, 60).map((t) => t.category))], order = [...recent, ...EXPENSE.filter((k) => !recent.includes(k) && k !== "SAVINGS_TRANSFER")];
  const next = { text: "", day: T(), merchant: "", ...pre };
  openModal('<div class="row"><h3>' + (next.merchant ? esc(next.merchant) : "Ausgabe") + "</h3>" + btn("padMore", "Genauer", "btn-sm") + '</div><div class="padtop"><div class="padsum num" id="padsum" aria-live="polite"></div><div class="row-wrap" id="paddays"></div></div><div class="keys">' + ["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "back"].map((k) => '<button data-act="key:' + k + '"' + (k === "back" ? ' aria-label="Löschen"' : "") + ">" + (k === "back" ? ico("back") : k) + "</button>").join("") + '</div><p class="small">' + (next.category ? "Stimmt der Betrag? Dann speichern." : "Tippe eine Kategorie an, dann ist es gespeichert.") + "</p>" + (next.category ? btn("padSave:" + next.category, "Speichern", "btn-primary btn-block") : '<div class="catgrid">' + order.map((k) => '<button data-act="padSave:' + k + '">' + mark(k) + "<span>" + esc(cat(k)) + "</span></button>").join("") + "</div>")); pad = next; showPad();
}
function showPad() { const e = document.getElementById("padsum"); if (!e || !pad) return; e.textContent = (pad.text || "0") + " €"; e.classList.toggle("ghost", !pad.text); document.getElementById("paddays").innerHTML = [[T(), "Heute"], [T() - 1, "Gestern"], [T() - 2, dayShort(T() - 2)]].map(([d, l]) => '<button class="chip' + (pad.day === d ? " on" : "") + '" data-act="padDay:' + d + '">' + l + "</button>").join(""); }

// ---------- Formulare ----------
function txForm(t, pre = {}) {
  const x = t || { type: "EXPENSE", amountCents: 0, title: "", merchant: "", category: "GROCERIES", accountId: mainAccount().id, toAccountId: null, dateEpochDay: T(), notes: "", receiptPath: null, ...pre }, acc = accounts(true).filter((a) => !a.isArchived || a.id === x.accountId || a.id === x.toAccountId).map((a) => [a.id, a.name]), names = [...new Set(live(state).filter((y) => y.type !== "TRANSFER").map(label))].slice(-60);
  form(t ? "Buchung ändern" : "Buchung eintragen", (acc.length > 1 ? select("tt", "Art", TYPES, x.type) : select("tt", "Art", [["EXPENSE", "Ausgabe"], ["INCOME", "Einnahme"]], x.type)) + grid(euro("ta", "Betrag", x.amountCents) + field("td", "Datum", iso(x.dateEpochDay), "date")) + '<div class="only-tx">' + field("tm", "Wo oder von wem?", x.merchant || x.title, "text", 'list="names" autocomplete="off"') + '<datalist id="names">' + names.map((n) => '<option value="' + esc(n) + '">').join("") + "</datalist>" + select("tc", "Kategorie", cats(x.type === "INCOME" ? INCOME : EXPENSE), x.category) + "</div>" + '<div class="' + (acc.length > 1 ? "" : "gone0") + '">' + select("tk", "Konto", acc, x.accountId) + '<div class="only-tr">' + select("tz", "Nach", acc, x.toAccountId ?? acc.find((a) => a[0] !== x.accountId)?.[0]) + "</div></div>" + field("tn", "Notiz", x.notes) + '<div class="only-tx">' + photoField(x.receiptPath) + "</div>", () => {
    const type = val("tt"), c = cents(val("ta")), d = fromIso(val("td")), k = Number(val("tk")), z = Number(val("tz")); if (!c || c < 0) return need("Trage einen Betrag ein."); if (d == null) return need("Wähle ein Datum."); if (type === "TRANSFER" && k === z) return need("Wähle zwei verschiedene Konten.");
    const category = type === "TRANSFER" ? "SAVINGS_TRANSFER" : val("tc"), name = val("tm"), v = type === "TRANSFER" ? { type, amountCents: c, title: x.type === "TRANSFER" && x.title ? x.title : "Umbuchung", merchant: "", toAccountId: z, receiptPath: null } : { type, amountCents: c, title: name, merchant: name, toAccountId: null, receiptPath: photo }; Object.assign(v, { category, budgetBucket: CATEGORIES[category][1], accountId: k, dateEpochDay: d, notes: val("tn") });
    if (t) Object.assign(t, v); else newTx({ ...v, ocrRawText: pre.ocrRawText || "" }); per = null; if (tab === 1) per = Math.min(current(), periodOf(d, start())); changed((TYPES[type]) + " gespeichert: " + m(c) + ".", true);
  }, t ? drop("transactions", t.id, "Buchung") : ""); showType(); showPhotos();
}
function showType() { const tr = val("tt") === "TRANSFER"; for (const e of document.querySelectorAll(".only-tx")) e.hidden = tr; for (const e of document.querySelectorAll(".only-tr")) e.hidden = !tr; }
function billForm(b, type = "EXPENSE", pre = {}) {
  const x = b || { title: "", provider: "", amountCents: 0, type, category: type === "INCOME" ? "SALARY" : "HOUSING", interval: "MONTHLY", nextDueEpochDay: type === "INCOME" ? periodTo(current(), start()) + 1 : T() + 1, accountId: mainAccount().id, autoRemindDaysBefore: 3, noticeDays: 30, isActive: true, notes: "", ...pre }, inc = x.type === "INCOME", acc = accounts(true).filter((a) => !a.isArchived || a.id === x.accountId).map((a) => [a.id, a.name]);
  form(b ? x.title : inc ? "Regelmäßige Einnahme" : "Feste Kosten", (b || inc ? "" : '<div class="row-wrap temps">' + BILLS.filter(([n]) => !state.recurringBills.some((y) => y.title === n)).slice(0, 9).map(([n]) => btn("temp:" + n, n, "btn-sm")).join("") + "</div>") + field("bt", "Name", x.title, "text", 'placeholder="' + (inc ? "z. B. Gehalt" : "z. B. Miete") + '"') + grid(euro("ba", "Betrag", x.amountCents) + select("bi", "Wie oft?", Object.fromEntries(Object.entries(INTERVALS).map(([k, v]) => [k, v[0]])), x.interval)) + grid(field("bd", inc ? "Nächster Eingang" : "Nächste Zahlung", iso(x.nextDueEpochDay), "date") + select("bc", "Kategorie", cats(inc ? INCOME : EXPENSE), x.category)) + (acc.length > 1 ? select("bk", "Konto", acc, x.accountId) : "") + (inc ? "" : lib("Mehr angeben", "Anbieter, Kündigungsfrist, Erinnerung", field("bp", "Anbieter", x.provider) + grid(field("bf", "Kündigungsfrist (Tage)", x.noticeDays, "number") + field("br", "Erinnern, Tage vorher", x.autoRemindDaysBefore, "number")) + field("bn", "Notiz", x.notes))) + (b ? sw("bx", "Aktiv", x.isActive, "Pausierte Posten zählen nicht mit", false) : "") + (b && b.isActive ? btn("bookBill:" + b.id, icon("check") + "Jetzt als bezahlt buchen", "btn-block") : ""), () => {
    const c = cents(val("ba")), d = fromIso(val("bd")); if (!val("bt")) return need("Gib einen Namen ein."); if (!c || c < 0) return need("Trage einen Betrag ein."); if (d == null) return need("Wähle ein Datum.");
    const v = { title: val("bt"), amountCents: c, interval: val("bi"), nextDueEpochDay: d, category: val("bc"), type: x.type, accountId: Number(val("bk")) || x.accountId, isActive: b ? document.getElementById("bx").checked : true }; if (!inc) Object.assign(v, { provider: val("bp"), noticeDays: Math.max(0, Math.round(num(val("bf")))), autoRemindDaysBefore: Math.max(0, Math.min(60, Math.round(num(val("br"))))), notes: val("bn") });
    if (b) { if (d !== b.nextDueEpochDay) v.lastBookedEpochDay = b.lastBookedEpochDay != null && b.lastBookedEpochDay < d ? b.lastBookedEpochDay : null; Object.assign(b, v); } else make(state, "recurringBills", v); changed(v.title + " gespeichert.", true);
  }, b ? drop("recurringBills", b.id, "Posten") : "");
}
function budgetForm(b) {
  const have = new Set(state.budgets.filter((x) => x !== b).map((x) => x.category)), list = EXPENSE.filter((k) => !have.has(k)); if (!list.length) return toast("Jede Kategorie hat schon einen Umschlag."); const x = b || { category: list[0], monthlyLimitCents: 0, rolloverEnabled: false, alertThresholdPercent: 80 };
  form(b ? cat(b.category) : "Neuer Umschlag", select("uc", "Wofür?", cats(list), x.category) + euro("ul", "Wie viel im Monat?", x.monthlyLimitCents) + sw("ur", "Rest in den nächsten Monat mitnehmen", x.rolloverEnabled, "", false) + select("uw", "Warnen, wenn verbraucht sind", [[70, "70 Prozent"], [80, "80 Prozent"], [90, "90 Prozent"], [100, "100 Prozent"]], x.alertThresholdPercent) + (b ? btn("toCat:" + b.category, "Buchungen ansehen", "btn-block") : ""), () => { const c = cents(val("ul")); if (!c || c < 0) return need("Trage einen Betrag ein."); const v = { category: val("uc"), monthlyLimitCents: c, rolloverEnabled: document.getElementById("ur").checked, alertThresholdPercent: Number(val("uw")) }; if (b) Object.assign(b, v); else make(state, "budgets", v); changed("Umschlag gespeichert.", true); }, b ? drop("budgets", b.id, "Umschlag") : "");
}
function goalForm(g) {
  const x = g || { title: "", targetAmountCents: 0, currentAmountCents: 0, monthlyContributionCents: 0, targetEpochDay: null };
  form(g ? "Sparziel ändern" : "Neues Sparziel", (g ? "" : '<div class="row-wrap temps">' + GOALS.map((n) => btn("gname:" + n, n, "btn-sm")).join("") + "</div>") + field("gt", "Wofür?", x.title, "text", 'placeholder="z. B. Urlaub"') + grid(euro("ga", "Ziel", x.targetAmountCents) + (g ? "" : euro("gc", "Schon gespart", 0))) + grid(euro("gm", "Jeden Monat", x.monthlyContributionCents) + field("gd", "Bis wann?", x.targetEpochDay == null ? "" : iso(x.targetEpochDay), "date")) + '<p class="small">Die Monatsrate zieht der Kompass vorher ab.</p>', () => { const c = cents(val("ga")); if (!val("gt")) return need("Gib dem Ziel einen Namen."); if (!c || c < 0) return need("Trage ein, wie viel du brauchst."); const v = { title: val("gt"), targetAmountCents: c, monthlyContributionCents: Math.max(0, cents(val("gm")) || 0), targetEpochDay: fromIso(val("gd")) }; if (!g) v.currentAmountCents = Math.max(0, cents(val("gc")) || 0); const o = g ? Object.assign(g, v) : make(state, "savingsGoals", v); o.isCompleted = done(o); changed("Sparziel gespeichert.", true); }, g ? drop("savingsGoals", g.id, "Sparziel") : "");
}
function accountForm(a) {
  const x = a || { name: "", type: "GIRO", initialBalanceCents: 0, ibanLast4: "" }, by = a ? balances(state, T()).get(a.id) : 0;
  form(a ? a.name : "Neues Konto", grid(field("an", "Name", x.name, "text", 'placeholder="z. B. Tagesgeld"') + select("at", "Art", ACCOUNTS, x.type)) + field("ab", "Kontostand heute (€)", a || by ? plain(by) : "", "text", 'inputmode="text" placeholder="0,00"') + field("ai", "Letzte 4 Ziffern der IBAN (freiwillig)", x.ibanLast4, "text", 'inputmode="numeric" maxlength="4"') + (a && a.id !== mainAccount().id && !a.isArchived ? btn("mainAcc:" + a.id, "Als Standardkonto verwenden", "btn-block") : "") + (a && accounts().length > 1 ? btn("hideAcc:" + a.id, a.isArchived ? "Wieder einblenden" : "Ausblenden", "btn-block") : ""), () => { const c = val("ab") ? cents(val("ab")) : 0; if (!val("an")) return need("Gib dem Konto einen Namen."); if (c == null) return need("Prüfe den Kontostand."); const v = { name: val("an"), type: val("at"), ibanLast4: val("ai").replace(/\D/g, "") }; if (a) Object.assign(a, v, { initialBalanceCents: a.initialBalanceCents + c - by }); else make(state, "accounts", { ...v, initialBalanceCents: c, sortOrder: state.accounts.length }); changed("Konto gespeichert.", true); }, a && state.accounts.length > 1 && !live(state).some((t) => t.accountId === a.id || t.toAccountId === a.id) && !state.recurringBills.some((b) => b.accountId === a.id) ? drop("accounts", a.id, "Konto") : "");
}
function debtForm(d) {
  const x = d || { title: "", personName: "", amountCents: 0, paidCents: 0, direction: "OWED_TO_ME", dueEpochDay: null, notes: "" };
  form(d ? d.title || d.personName : "Geliehen oder geteilt", select("dr", "Was ist es?", DEBTS, x.direction) + grid(field("dp", "Mit wem?", x.personName) + euro("da", "Betrag", x.amountCents)) + field("dt", "Wofür?", x.title, "text", 'placeholder="z. B. Konzertkarten"') + grid(euro("dz", "Schon bezahlt", x.paidCents) + field("dd", "Bis wann?", x.dueEpochDay == null ? "" : iso(x.dueEpochDay), "date")) + (d && !d.isSettled ? btn("settle:" + d.id, icon("check") + "Erledigt", "btn-block") : ""), () => { const c = cents(val("da")), z = Math.max(0, cents(val("dz")) || 0); if (!val("dp") && !val("dt")) return need("Trage ein, mit wem oder wofür."); if (!c || c < 0) return need("Trage einen Betrag ein."); const v = { direction: val("dr"), personName: val("dp"), title: val("dt"), amountCents: c, paidCents: Math.min(c, z), dueEpochDay: fromIso(val("dd")), isSettled: z >= c }; if (d) Object.assign(d, v); else make(state, "debtsSplits", v); changed("Gespeichert.", true); }, d ? drop("debtsSplits", d.id, "Eintrag") : "");
}

async function importText(read) {
  try {
    const p = readPayload(await read());
    openModal("<h3>Sicherung einlesen?</h3><p>Sie enthält " + count(p.transactions.filter((x) => !x.isDeleted).length, "Buchung", "Buchungen") + ", " + count(p.recurringBills.length, "festen Posten", "feste Posten") + " und " + count(p.savingsGoals.length, "Sparziel", "Sparziele") + '. Alles auf diesem Gerät wird ersetzt.</p><div class="row">' + btn("close", "Abbrechen") + '<button class="btn btn-primary" id="impok">Ersetzen</button></div>');
    document.getElementById("impok").onclick = () => { for (const k of LISTS) state[k] = p[k]; Object.assign(state.settings, { accountId: p.accounts[0].id, onboardingDone: true, startedDay: 0 }); per = null; setup = false; closeModal(); changed("Sicherung eingelesen.", true); };
  } catch (e) { toast(/SparKompass/.test(e?.message || "") ? e.message : "Die Datei lässt sich nicht lesen. Stimmt das Passwort?"); }
}
async function resetAll() {
  try { const p = await Cap.LocalNotifications?.getPending(); if (p?.notifications?.length) await Cap.LocalNotifications.cancel({ notifications: p.notifications.map((n) => ({ id: n.id })) }); } catch {}
  try { await Native?.setPrivacy?.({ on: false }); } catch {}
  try { await Cap.Filesystem?.rmdir({ path: "belege", directory: "DATA", recursive: true }); } catch {}
  clearState(); location.reload();
}

// ---------- Aktionen ----------
const opt = (k, id) => (id ? byId(k, id) : null);
const NAMES = { transactions: "Gelöscht. Liegt im Papierkorb.", recurringBills: "Posten gelöscht. Buchungen bleiben.", budgets: "Umschlag gelöscht.", savingsGoals: "Sparziel gelöscht.", debtsSplits: "Eintrag gelöscht.", accounts: "Konto gelöscht." };
function savePad(k) { const c = cents(pad?.text || ""); if (!c || c < 0) return toast("Tippe zuerst den Betrag ein."); newTx({ amountCents: c, category: k, title: pad.merchant || CATEGORIES[k][0], merchant: pad.merchant, dateEpochDay: pad.day, accountId: pad.accountId || mainAccount().id }); closeModal(); changed(m(c) + " für " + cat(k) + " eingetragen.", true); }
const A = {
  close: closeModal, page: (p) => { page = p; render(); }, back: () => { page = ""; bank = null; render(); }, eye: () => { state.settings.hide = !state.settings.hide; haptic(); changed(); },
  pad: () => padSheet(), key: (k) => { if (!pad) return; let t = pad.text; if (k === "back") t = t.slice(0, -1); else if (k === ",") t = t.includes(",") ? t : (t || "0") + ","; else if (/,\d\d$/.test(t) || t.replace(/,.*/, "").length >= 6 && !t.includes(",")) return; else t = t === "0" ? k : t + k; pad.text = t; haptic(); showPad(); }, padDay: (d) => { pad.day = Number(d); showPad(); }, padSave: savePad, padMore: () => { const p = pad; txForm(null, { amountCents: cents(p.text) || 0, merchant: p.merchant, category: p.category || "GROCERIES", dateEpochDay: p.day, accountId: p.accountId || mainAccount().id }); },
  again: (id) => { const t = byId("transactions", id); padSheet({ text: plain(t.amountCents), merchant: label(t), category: t.category, accountId: byId("accounts", t.accountId)?.isArchived ? 0 : t.accountId }); },
  tx: (id) => txForm(byId("transactions", id)), txNew: () => txForm(null), transfer: () => txForm(null, { type: "TRANSFER", category: "SAVINGS_TRANSFER", title: "" }),
  per: (n) => { per = Math.min(current(), (per ?? current()) + Number(n)); render(); }, filter: (k) => { filter = k; render(); }, toCat: (k) => { closeModal(); tab = 1; page = ""; sub.book = 0; filter = k; query = ""; render(); }, find: (k) => { query = decodeURIComponent(k); filter = "ALL"; sub.book = 0; render(); },
  bill: (id, type) => billForm(opt("recurringBills", id), type || "EXPENSE"), temp: (n) => { const [t, c, i, f] = BILLS.find((x) => x[0] === n); document.getElementById("bt").value = t; document.getElementById("bc").value = c; document.getElementById("bi").value = i; document.getElementById("bf").value = f; document.getElementById("ba").focus(); },
  bookBill: (id) => { const b = byId("recurringBills", id); bookBill(state, b, b.amountCents, Math.min(T(), b.nextDueEpochDay)); closeModal(); changed(b.title + " gebucht. Nächstes Mal am " + dayShort(b.nextDueEpochDay), true); }, bookDue: () => { let n = 0; for (const b of state.recurringBills) while (b.isActive && b.nextDueEpochDay <= T() && n < 200) { bookBill(state, b); n++; } changed(count(n, "Zahlung", "Zahlungen") + " gebucht.", true); },
  adopt: (id) => { const t = byId("transactions", id); billForm(null, "EXPENSE", { title: label(t), amountCents: t.amountCents, category: t.category, accountId: t.accountId, nextDueEpochDay: Math.max(T() + 1, t.dateEpochDay + 30) }); },
  budget: (id) => budgetForm(opt("budgets", id)), tip: (k, c) => { make(state, "budgets", { category: k, monthlyLimitCents: Number(c) }); changed("Umschlag für " + cat(k) + " angelegt.", true); }, tips: () => { const l = suggestBudgets(state, T()); for (const [category, monthlyLimitCents] of l) make(state, "budgets", { category, monthlyLimitCents }); changed(count(l.length, "Umschlag", "Umschläge") + " angelegt.", true); },
  goal: (id) => goalForm(opt("savingsGoals", id)), gname: (n) => { document.getElementById("gt").value = n; }, aside: (id, s) => { const g = byId("savingsGoals", id), out = s === "-1"; form(out ? "Aus „" + g.title + "“ entnehmen" : "Für „" + g.title + "“ zurücklegen", euro("sa", "Betrag", out ? 0 : g.monthlyContributionCents) + field("sn", "Notiz", ""), () => { const c = cents(val("sa")); if (!c || c < 0) return need("Trage einen Betrag ein."); if (out && c > g.currentAmountCents) return need("So viel ist nicht gespart."); const was = done(g); putAside(state, g, out ? -c : c, T(), val("sn")); changed(!was && done(g) ? "Ziel erreicht: " + g.title + "!" : m(c) + (out ? " entnommen." : " zurückgelegt."), true); }); },
  account: (id) => accountForm(opt("accounts", id)), mainAcc: (id) => { state.settings.accountId = Number(id); closeModal(); changed("Neue Buchungen gehen auf " + accName(Number(id)) + ".", true); }, hideAcc: (id) => { const a = byId("accounts", id); a.isArchived = !a.isArchived; state.settings.accountId = mainAccount().id; closeModal(); changed(a.isArchived ? "Konto ausgeblendet." : "Konto wieder da.", true); },
  debt: (id) => debtForm(opt("debtsSplits", id)), settle: (id) => { const d = byId("debtsSplits", id); Object.assign(d, { isSettled: true, paidCents: d.amountCents }); closeModal(); changed("Erledigt.", true); },
  del: (k, id) => { const x = byId(k, id); if (k === "transactions") Object.assign(x, { isDeleted: true, deletedAtMillis: Date.now() }); else { state[k] = state[k].filter((y) => y !== x); if (k === "savingsGoals") state.savingsContributions = state.savingsContributions.filter((c) => c.goalId !== x.id); } closeModal(); changed(NAMES[k], true); }, restore: (id) => { Object.assign(byId("transactions", id), { isDeleted: false, deletedAtMillis: null }); changed("Zurückgeholt.", true); }, purge: (id) => { state.transactions = state.transactions.filter((t) => t.id !== Number(id)); changed("Endgültig gelöscht.", true); },
  scan: async () => {
    try { const shot = await Native?.scanDocument?.(); if (!shot) return A.paste(); if (!shot.pages?.length) return; toast("Bon wird gelesen …"); const texts = []; for (const p of shot.pages) texts.push((await Native.recognize({ data: p }))?.text || ""); let path = null; try { path = await storePhoto(shot.pages[0]); } catch {} takeReceipt(joinRows(texts.join("\n")), path); }
    catch (e) { if (/cancel/i.test(String(e?.message))) return; if (/unavailable/.test(String(e?.message))) return A.paste(); toast("Der Scan hat nicht geklappt. Erlaube die Kamera in den iOS-Einstellungen."); }
  },
  paste: () => form("Bon als Text", field("rt", "Text vom Bon", "", "textarea", 'style="min-height:150px"'), () => { const t = val("rt"); if (!t) return need("Füge zuerst Text ein."); setTimeout(() => takeReceipt(t, null)); }, "", "Auslesen"),
  noBank: () => { bank = null; render(); }, takeBank: () => { const l = bank.filter((x) => x.use), acc = Number(val("bacc")) || mainAccount().id; if (!l.length) return toast("Wähle mindestens eine Buchung."); for (const x of l) { const b = x.billId ? byId("recurringBills", x.billId) : null; if (b) bookBill(state, b, x.amount, x.day).accountId = acc; else newTx({ type: x.type, amountCents: x.amount, title: x.name, merchant: x.name, category: x.category, budgetBucket: CATEGORIES[x.category][1], accountId: acc, dateEpochDay: x.day, paymentMethod: "BANK_TRANSFER" }); } bank = null; tab = 1; page = ""; sub.book = 0; filter = "ALL"; query = ""; per = Math.min(current(), periodOf(Math.max(...l.map((x) => x.day)), start())); changed(count(l.length, "Buchung", "Buchungen") + " übernommen.", true); },
  csv: () => { const l = live(state).sort((a, b) => a.dateEpochDay - b.dateEpochDay); if (!l.length) return toast("Es gibt noch keine Buchungen."); shareFile("SparKompass-Buchungen.csv", "\uFEFF" + csv(state, l), "Buchungen"); }, json: () => shareFile("SparKompass-Daten.json", JSON.stringify(payload(state), null, 2), "SparKompass-Daten"),
  backup: async () => { const pw = val("bkpw"); if (pw.length < 6) return toast("Das Passwort braucht mindestens 6 Zeichen."); let b; try { b = await encrypt(payload(state), pw); } catch { return toast("Die Sicherung hat nicht geklappt."); } await shareFile("SparKompass.skbak", b, "SparKompass-Sicherung"); },
  setup: () => { setup = true; haptic(); render(); }, unsetup: () => { setup = false; render(); },
  begin: () => {
    const inc = cents(val("s-i")), bal = val("s-b") ? cents(val("s-b")) : 0, day = Number(val("s-d")) || 1, now = T(); if (!inc || inc < 0) return toast("Trage ein, was im Monat reinkommt."); if (bal == null) return toast("Prüfe den Kontostand."); const rows = SETUP.map(([id, n, c]) => [n, c, cents(val("s-" + id))]); if (rows.some((r) => r[2] != null && r[2] < 0)) return toast("Prüfe die festen Kosten.");
    const s = emptyState(); s.settings = { ...state.settings, onboardingDone: true, monthStart: day, startedDay: now }; s.settings.accountId = make(s, "accounts", { name: "Girokonto", initialBalanceCents: bal }).id; const next = periodTo(periodOf(now, day), day) + 1, first = periodFrom(periodOf(now) + 1), base = { accountId: s.settings.accountId };
    make(s, "recurringBills", { ...base, title: "Gehalt", type: "INCOME", category: "SALARY", amountCents: inc, nextDueEpochDay: next }); for (const [title, category, c] of rows) if (c) make(s, "recurringBills", { ...base, title, category, amountCents: c, nextDueEpochDay: first, noticeDays: BILLS.find((b) => b[0] === title)?.[3] ?? 30 }); const sv = cents(val("s-s")); if (sv > 0) make(s, "savingsGoals", { title: "Notgroschen", targetAmountCents: Math.max(sv * 10, 100000), monthlyContributionCents: sv });
    state = s; setup = false; tab = 0; needle = -1; haptic("MEDIUM"); changed();
  },
  example: () => { state = exampleState(state.settings); tab = 0; needle = -1; changed("Beispiel angelegt. Unter „Einstellungen“ kannst du alles zurücksetzen."); },
  theme: (k) => { state.settings.theme = k; changed(); },
  lockOn: () => { const pin = val("newpin"); if (!/^\d{4,8}$/.test(pin)) return toast("Die PIN braucht 4 bis 8 Ziffern."); state.settings.pinHash = hashPin(pin); try { Native?.setPrivacy?.({ on: true }); } catch {} changed("App-Sperre ist an."); },
  lockOff: () => { Object.assign(state.settings, { pinHash: null, biometricsEnabled: false }); try { Native?.setPrivacy?.({ on: false }); } catch {} changed("App-Sperre ist aus."); },
  reset: () => openModal('<h3>Alle Daten zurücksetzen?</h3><p>Alle Buchungen, Belege und Einstellungen auf diesem Gerät werden gelöscht. Das lässt sich nicht rückgängig machen. Sichere deine Daten vorher unter „Daten sichern“.</p><div class="row">' + btn("close", "Abbrechen") + btn("resetNow", "Alles löschen", "btn-danger") + "</div>"), resetNow: resetAll,
};
function takeReceipt(text, path) { const r = readReceipt(text, T()); txForm(null, { amountCents: r.amount || 0, merchant: r.merchant, category: learned(state, r.merchant) || r.category, dateEpochDay: r.day ?? T(), receiptPath: path, ocrRawText: text.slice(0, 4000) }); if (!r.amount) toast("Den Betrag konnte ich nicht lesen. Bitte trage ihn ein."); }
/** Texterkennung liefert Spalten oft einzeln: Ein Betrag ohne Text gehört zur Zeile davor. */
function joinRows(t) { const out = []; for (const l of t.split("\n")) if (out.length && /^\s*(EUR|€)?\s*\d+[.,]\d{2}\s*(€|EUR|[AB])?\s*$/i.test(l) && !/\d[.,]\d{2}/.test(out[out.length - 1])) out[out.length - 1] += " " + l.trim(); else out.push(l); return out.join("\n"); }

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-tab],[data-sub],[data-act]");
  if (!t) return;
  if (t.dataset.tab) { tab = Number(t.dataset.tab); page = ""; bank = null; per = null; query = ""; filter = "ALL"; haptic(); return render(); }
  if (t.dataset.sub) { const [k, i] = t.dataset.sub.split(":"); sub[k] = Number(i); return render(); }
  const [n, ...a] = t.dataset.act.split(":"); A[n]?.(...a);
});
document.addEventListener("change", async (e) => {
  const t = e.target, d = t.dataset;
  if (d.calc) { const k = d.calc, v = k === "percent" || k === "years" ? num(t.value, NaN) : t.value.trim() ? cents(t.value) : null; calc[k] = Number.isFinite(v) && v !== null && v >= 0 ? (k === "years" ? Math.max(1, Math.min(50, Math.round(v))) : k === "percent" ? Math.min(20, v) : v) : calcDef[k]; render(); }
  else if (d.set) { state.settings[d.set] = t.checked; if (REMIND.includes(d.set) && t.checked) { saveState(state); if (!(await remind(true))) { state.settings[d.set] = false; toast("Erlaube Mitteilungen in den iOS-Einstellungen."); } } if (d.set === "autoBook") autoBook(); changed(); }
  else if (d.name) { const v = t.value.trim(); if (!v || v === CATEGORIES[d.name][0]) delete state.settings.names[d.name]; else state.settings.names[d.name] = v; changed("Kategorie heißt jetzt „" + cat(d.name) + "“."); }
  else if (d.bank) bank[Number(d.bank)].use = t.checked;
  else if (d.bcat) { const x = bank[Number(d.bcat)]; for (const y of bank) if (y.name === x.name && y.type === x.type && !y.billId) y.category = t.value; render(); }
  else if (t.id === "mstart") { state.settings.monthStart = Number(t.value); per = null; changed("Dein Monat beginnt jetzt am " + t.value + ".", true); }
  else if (t.id === "dailyat") { const [h, mi] = t.value.split(":").map(Number); state.settings.dailyMinute = Number.isFinite(h * 60 + mi) ? h * 60 + mi : 1200; changed(); }
  else if (t.id === "tt") { const inc = t.value === "INCOME", list = inc ? INCOME : EXPENSE, old = val("tc"); document.getElementById("tc").innerHTML = options(cats(list), list.includes(old) ? old : list[0]); showType(); }
  else if (t.id === "tm") { const k = learned(state, t.value) || shop(t.value)?.cat, s = document.getElementById("tc"); if (k && [...s.options].some((o) => o.value === k)) s.value = k; }
  else if (t.id === "pfile" && t.files[0]) { const f = t.files[0]; t.value = ""; try { photo = await storePhoto(await shrink(f)); document.getElementById("pshow").dataset.path = photo; showPhotos(); } catch { toast("Das Bild lässt sich nicht öffnen."); } }
  else if (t.id === "bankfile" && t.files[0]) { const f = t.files[0]; t.value = ""; let l = null; try { l = readBank(decodeText(new Uint8Array(await f.arrayBuffer())), state); } catch {} if (!l) return toast("In dieser Datei finde ich keine Spalten für Datum und Betrag."); bank = l; render(); }
  else if (t.id === "jsonimp" && t.files[0]) { const f = t.files[0]; t.value = ""; importText(async () => JSON.parse(await f.text())); }
  else if (t.id === "bkimp" && t.files[0]) { const f = t.files[0], pw = val("bkpw"); t.value = ""; if (!pw) return toast("Gib zuerst das Passwort der Sicherung ein."); importText(async () => decrypt(new Uint8Array(await f.arrayBuffer()), pw)); }
});
document.addEventListener("input", (e) => { if (e.target.id === "q") { query = e.target.value; document.getElementById("txlist").innerHTML = txList(); } });

// ---------- Rahmen ----------
const SETUP = [["m", "Miete", "HOUSING"], ["e", "Strom", "ENERGY_INTERNET"], ["n", "Internet", "ENERGY_INTERNET"], ["h", "Handy", "ENERGY_INTERNET"], ["v", "Versicherungen", "INSURANCE"], ["a", "Abos", "SUBSCRIPTIONS"]];
function renderOnboarding(app) {
  if (!setup) app.innerHTML = '<div class="onboarding"><div class="intro"><div aria-hidden="true" class="demo">' + compass(-0.12, -0.9) + '</div><h1>Reicht das Geld bis Monatsende?</h1><p class="muted">Der Kompass zeigt dir jeden Tag, was du noch ausgeben kannst. Ohne Bankzugang, ohne Konto, ohne Werbung, auch ohne Internet.</p></div>' + btn("setup", "Los geht’s", "btn-primary btn-block big") + btn("example", "Mit Beispieldaten ansehen", "btn-block plain") + "</div>";
  else app.innerHTML = '<div class="onboarding"><h1>Dein Monat</h1><p class="muted">Ungefähre Beträge reichen. Alles lässt sich später ändern.</p>' + card("Was kommt rein?", grid(euro("s-i", "Netto im Monat", 0) + select("s-d", "Kommt am", Array.from({ length: 28 }, (_, i) => [i + 1, i + 1 + "."]), 1)) + field("s-b", "Kontostand heute (€)", "", "text", 'inputmode="decimal" placeholder="freiwillig"')) + card("Was geht jeden Monat fest weg?", '<div class="field-grid">' + SETUP.map(([id, n]) => euro("s-" + id, n, 0)).join("") + "</div>") + card("Was willst du sparen?", euro("s-s", "Jeden Monat", 0)) + '<div class="row">' + btn("unsetup", "Zurück") + btn("begin", "Fertig", "btn-primary grow") + "</div></div>";
}
function renderLock(app) {
  app.innerHTML = '<div class="lock-screen">' + icon("lock") + '<h2>SparKompass ist gesperrt</h2><input id="pin" type="password" inputmode="numeric" maxlength="8" placeholder="PIN" aria-label="PIN" style="max-width:220px;text-align:center;font-size:22px;letter-spacing:6px" /><p class="danger" id="pinerr"></p><div class="row-wrap" style="justify-content:center"><button class="btn btn-primary" id="unlock">Entsperren</button>' + (biometry && state.settings.biometricsEnabled ? '<button class="btn" id="bio">' + esc(biometry) + "</button>" : "") + "</div></div>";
  const open = () => { if (verifyPin(val("pin"), state.settings.pinHash)) { locked = false; render(); } else document.getElementById("pinerr").textContent = "Die PIN stimmt nicht."; };
  document.getElementById("unlock").onclick = open; document.getElementById("pin").onkeydown = (e) => { if (e.key === "Enter") open(); };
  const b = document.getElementById("bio"); if (b) b.onclick = biometric;
}
async function biometric() { try { if ((await Native?.authenticate?.({ reason: "SparKompass entsperren" }))?.ok) { locked = false; render(); } } catch {} }

const TABS = [["compass", "Heute"], ["list", "Buchungen"], ["envelope", "Umschläge"], ["calendar", "Fest"], ["more", "Mehr"]];
const TITLES = ["", "Buchungen", "Umschläge", "Feste Kosten", "Mehr"];
const view = { at: "", top: 0 };
let shown = -1;
function render() {
  const app = document.getElementById("app"); view.top = document.getElementById("content")?.scrollTop ?? 0; const chips = document.querySelector(".filters")?.scrollLeft; applyTheme();
  if (locked) { closeModal(); return renderLock(app); }
  if (!state.settings.onboardingDone || !state.accounts.length) return renderOnboarding(app);
  const title = tab === 4 && page ? PAGES.find((x) => x[0] === page)[2] : tab ? TITLES[tab] : weekday(T()) >= 0 ? dayLong(T()) : "";
  app.innerHTML = '<header class="topbar">' + (tab === 4 && page ? '<button class="back" data-act="back" aria-label="Zurück">‹</button>' : "") + "<h1>" + esc(title) + "</h1>" + (tab ? "" : '<button class="eye" data-act="eye" aria-label="' + (state.settings.hide ? "Beträge zeigen" : "Beträge verdecken") + '">' + ico(state.settings.hide ? "hidden" : "eye") + "</button>") + '</header><main class="content scroll" id="content">' + [renderToday, renderBook, renderEnvelopes, renderFixed, renderMore][tab]() + '</main><nav class="tabbar" aria-label="Bereiche">' + TABS.map((x, i) => '<button class="tab' + (i === tab ? " active" : "") + '" data-tab="' + i + '"' + (i === tab ? ' aria-current="page"' : "") + ">" + ico(x[0]) + x[1] + "</button>").join("") + "</nav>";
  const c = document.getElementById("content"), at = tab + page + Object.values(sub).join(); if (at === view.at) c.scrollTop = view.top; view.at = at; if (chips != null && document.querySelector(".filters")) document.querySelector(".filters").scrollLeft = chips; else revealActive(c); shown = T();
}
if (state.settings.onboardingDone && autoBook()) saveState(state);
needle = -1; render(); remind();
(async () => { try { biometry = (await Native?.features?.())?.biometry || ""; } catch {} try { await Native?.setPrivacy?.({ on: Boolean(state.settings.pinHash) }); } catch {} if (biometry && !document.querySelector(".modal-sheet") && !setup && (locked || page === "settings")) render(); if (locked && biometry && state.settings.biometricsEnabled) biometric(); })();
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { if (state.settings.pinHash) { locked = true; render(); } } else if (shown !== T() && !document.querySelector(".modal-sheet") && !locked && !setup) { if (state.settings.onboardingDone && autoBook()) saveState(state); render(); remind(); } });
// Zugriff für die automatischen Aufnahmen (ci/demo.js); im Store-Build ist __demo nie gesetzt.
if (window.__demo) window.__gp = { exampleState, payload, readPayload, encrypt, decrypt, readBank, readReceipt, takeReceipt, today: T, dayOf, A, get state() { return state; }, set state(v) { state = v; saveState(state); render(); }, set bank(v) { bank = v; tab = 4; page = "bank"; render(); }, go(t, k, i) { tab = t; page = typeof k === "string" && t === 4 ? k : ""; if (k && t !== 4) sub[k] = i; per = null; query = ""; filter = "ALL"; bank = null; closeModal(); render(); } };
