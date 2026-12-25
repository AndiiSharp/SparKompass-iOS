// SparKompass: feste Listen (Schlüssel wie in der Android-App).
export const TYPES = { EXPENSE: "Ausgabe", INCOME: "Einnahme", TRANSFER: "Umbuchung" };
export const ACCOUNTS = { GIRO: "Girokonto", CASH: "Bargeld", SAVINGS: "Tagesgeld", SPARKONTO: "Sparkonto", CREDIT_CARD: "Kreditkarte", HOUSEHOLD: "Haushaltskasse", OTHER: "Sonstiges" };
export const PAYMENTS = { GIROCARD: "Girocard", CASH: "Bar", SEPA_DIRECT_DEBIT: "Lastschrift", BANK_TRANSFER: "Überweisung", CREDIT_CARD: "Kreditkarte", MOBILE_PAY: "Handy oder Uhr", OTHER: "Anders" };
export const BUCKETS = { NEED: ["Muss sein", 50], WANT: ["Gönnen", 30], SAVING: ["Sparen", 20] };
export const INTERVALS = { WEEKLY: ["jede Woche", 52], BIWEEKLY: ["alle 2 Wochen", 26], MONTHLY: ["jeden Monat", 12], QUARTERLY: ["alle 3 Monate", 4], SEMIANNUAL: ["jedes Halbjahr", 2], YEARLY: ["jedes Jahr", 1] };
export const DEBTS = { I_OWE: "Ich schulde", OWED_TO_ME: "Ich bekomme", HOUSEHOLD_SPLIT: "Gemeinsame Kosten" };
/** Name, Anteil, Farbe, Symbol */
export const CATEGORIES = {
  GROCERIES: ["Lebensmittel", "NEED", "#2f7d3b", "basket"], DRUGSTORE: ["Drogerie", "NEED", "#0d857b", "bottle"], DINING: ["Essen gehen", "WANT", "#c2570c", "food"], MOBILITY: ["Unterwegs", "NEED", "#2563c4", "car"], LEISURE: ["Freizeit", "WANT", "#6d42c8", "star"],
  SHOPPING: ["Kleidung", "WANT", "#8b3bb8", "shirt"], HEALTH: ["Gesundheit", "NEED", "#c23030", "heart"], HOUSING: ["Wohnen", "NEED", "#0e6f8a", "home"], PETS: ["Haustiere", "NEED", "#96590f", "paw"], GIFTS: ["Geschenke", "WANT", "#c0275a", "gift"],
  TRAVEL: ["Reisen", "WANT", "#0b74ad", "plane"], EDUCATION: ["Bildung", "NEED", "#4b45c6", "book"], SUBSCRIPTIONS: ["Abos", "WANT", "#b92a78", "play"], ENERGY_INTERNET: ["Strom & Internet", "NEED", "#9a6200", "bolt"], INSURANCE: ["Versicherung", "NEED", "#4a5768", "shield"],
  SAVINGS_TRANSFER: ["Sparen", "SAVING", "#12765a", "coins"], OTHER: ["Sonstiges", "WANT", "#5d6878", "more"],
  SALARY: ["Gehalt", "SAVING", "#1c7a40", "coins"], SIDE_INCOME: ["Nebenbei", "SAVING", "#0b78a6", "plus"], FAMILY_BENEFIT: ["Kindergeld", "SAVING", "#12805c", "home"],
};
export const INCOME = ["SALARY", "SIDE_INCOME", "FAMILY_BENEFIT", "OTHER"];
export const EXPENSE = Object.keys(CATEGORIES).filter((k) => k === "OTHER" || !INCOME.includes(k));
/** Vorlagen für feste Kosten: Name, Kategorie, Abstand, Kündigungsfrist in Tagen */
export const BILLS = [["Miete", "HOUSING", "MONTHLY", 90], ["Strom", "ENERGY_INTERNET", "MONTHLY", 14], ["Heizung", "ENERGY_INTERNET", "MONTHLY", 14], ["Internet", "ENERGY_INTERNET", "MONTHLY", 30], ["Handy", "ENERGY_INTERNET", "MONTHLY", 30], ["Rundfunkbeitrag", "HOUSING", "QUARTERLY", 0], ["Deutschlandticket", "MOBILITY", "MONTHLY", 20], ["Haftpflicht", "INSURANCE", "YEARLY", 90], ["Hausrat", "INSURANCE", "YEARLY", 90], ["Kfz-Versicherung", "INSURANCE", "YEARLY", 30], ["Kfz-Steuer", "MOBILITY", "YEARLY", 0], ["Fitnessstudio", "LEISURE", "MONTHLY", 30], ["Streaming", "SUBSCRIPTIONS", "MONTHLY", 1], ["Musik", "SUBSCRIPTIONS", "MONTHLY", 1], ["Kontogebühr", "OTHER", "MONTHLY", 30]];
export const GOALS = ["Notgroschen", "Urlaub", "Auto", "Umzug", "Technik", "Geschenke", "Weiterbildung"];
/** Händler auf Bons und in Kontoauszügen: Suchwörter, Anzeigename, Kategorie */
export const SHOPS = [
  ["rewe", "Rewe", "GROCERIES"], ["edeka|e-center|marktkauf", "Edeka", "GROCERIES"], ["lidl", "Lidl", "GROCERIES"], ["aldi", "Aldi", "GROCERIES"], ["netto marken-discount|netto marken|netto discount", "Netto", "GROCERIES"], ["penny", "Penny", "GROCERIES"], ["kaufland", "Kaufland", "GROCERIES"], ["norma", "Norma", "GROCERIES"], ["tegut", "Tegut", "GROCERIES"], ["globus", "Globus", "GROCERIES"], ["alnatura|denns", "Bioladen", "GROCERIES"],
  ["dm-drogerie|dm drogerie|dm-markt|dm fil", "dm", "DRUGSTORE"], ["rossmann", "Rossmann", "DRUGSTORE"], ["müller handels|mueller handels|drogerie müller", "Müller", "DRUGSTORE"], ["apotheke", "Apotheke", "HEALTH"],
  ["shell", "Shell", "MOBILITY"], ["aral", "Aral", "MOBILITY"], ["totalenergies", "TotalEnergies", "MOBILITY"], ["esso", "Esso", "MOBILITY"], ["jet tankstelle|jet-tankstelle", "Jet", "MOBILITY"], ["deutsche bahn|db vertrieb|db fernverkehr", "Deutsche Bahn", "MOBILITY"],
  ["ikea", "Ikea", "HOUSING"], ["obi", "Obi", "HOUSING"], ["bauhaus", "Bauhaus", "HOUSING"], ["hornbach", "Hornbach", "HOUSING"], ["mediamarkt|media markt", "MediaMarkt", "SHOPPING"], ["saturn", "Saturn", "SHOPPING"], ["zalando", "Zalando", "SHOPPING"], ["h&m|hennes", "H&M", "SHOPPING"], ["c&a", "C&A", "SHOPPING"], ["deichmann", "Deichmann", "SHOPPING"], ["amazon|amzn", "Amazon", "SHOPPING"],
  ["bäckerei|baeckerei|backwerk|kamps", "Bäckerei", "DINING"], ["mcdonald's|mcdonalds|mcdonald", "McDonald’s", "DINING"], ["burger king", "Burger King", "DINING"], ["lieferando", "Lieferando", "DINING"], ["restaurant|pizzeria|bistro|trattoria|gasthaus", "Restaurant", "DINING"], ["starbucks|café|cafe", "Café", "DINING"],
  ["fressnapf", "Fressnapf", "PETS"], ["futterhaus", "Futterhaus", "PETS"], ["tierarzt|tierarztpraxis", "Tierarzt", "PETS"], ["netflix", "Netflix", "SUBSCRIPTIONS"], ["spotify", "Spotify", "SUBSCRIPTIONS"], ["disney", "Disney+", "SUBSCRIPTIONS"],
  ["telekom", "Telekom", "ENERGY_INTERNET"], ["vodafone", "Vodafone", "ENERGY_INTERNET"], ["1&1", "1&1", "ENERGY_INTERNET"], ["congstar", "Congstar", "ENERGY_INTERNET"], ["stadtwerke", "Stadtwerke", "ENERGY_INTERNET"], ["vattenfall", "Vattenfall", "ENERGY_INTERNET"], ["huk|allianz|versicherung", "Versicherung", "INSURANCE"], ["rundfunk", "Rundfunkbeitrag", "HOUSING"], ["miete", "Miete", "HOUSING"], ["familienkasse|kindergeld", "Familienkasse", "FAMILY_BENEFIT"], ["gehalt|lohn|bezüge", "Gehalt", "SALARY"],
];
/** Zusätzliche Symbole zu kit.js */
export const ICONS = {
  basket: '<path d="M4 10h16l-1.600 9H5.600zM8 10l3-6M16 10l-3-6M10 13.500v2.500M14 13.500v2.500"/>', bottle: '<path d="M10 3.500h4v3l2 3V19a1.500 1.500 0 0 1-1.500 1.500h-5A1.500 1.500 0 0 1 8 19V9.500l2-3zM8 13h8"/>', shirt: '<path d="M9 4L4 7l1.500 4L8 10v10h8V10l2.500 1L20 7l-5-3a3 3 0 0 1-6 0z"/>', gift: '<path d="M4 9h16v3.500H4zM5.500 12.500V20h13v-7.500M12 9v11M12 9c-5 0-5-5-2.500-5S12 9 12 9zM12 9c5 0 5-5 2.500-5S12 9 12 9z"/>', shield: '<path d="M12 3.500l7.500 2.500v5.500c0 4.500-3 7.500-7.500 9-4.500-1.500-7.500-4.500-7.500-9V6z"/>',
  compass: '<circle cx="12" cy="12" r="8.500"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>', envelope: '<path d="M3.500 6.500h17v11h-17zM3.500 7l8.500 6.500L20.500 7"/>', eye: '<path d="M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.600"/>', hidden: '<path d="M4 4l16 16M9.500 6.400A9 9 0 0 1 12 6c6 0 9.500 6 9.500 6a16 16 0 0 1-3 3.500M6 8a16 16 0 0 0-3.500 4S6 18 12 18a9 9 0 0 0 3.500-.7"/>', swap: '<path d="M4 9h15l-4-4M20 15H5l4 4"/>', back: '<path d="M9 6h11v12H9l-6-6zM12 9.500l5 5M17 9.500l-5 5"/>',
};
