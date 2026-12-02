// Giorni lavorativi in Italia: lunedì–venerdì meno le festività nazionali. Le date sono giorni
// "YYYY-MM-DD" senza fuso (chi chiama li ricava con romeDay). Niente I/O: lo usa anche il browser.

const DAY = 86_400_000;
const toDate = (iso: string) => new Date(`${iso}T12:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);

export const addDays = (iso: string, days: number) => toIso(new Date(toDate(iso).getTime() + days * DAY));

// Festività nazionali a data fissa (mese-giorno); il 4 ottobre lo è dal 2026.
const FIXED = ["01-01", "01-06", "04-25", "05-01", "06-02", "08-15", "11-01", "12-08", "12-25", "12-26"];

// Lunedì dell'Angelo: il giorno dopo la Pasqua (algoritmo gregoriano anonimo).
function easterMonday(year: number) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return addDays(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`, 1);
}

const holidays = new Map<number, Set<string>>();
function holidaysOf(year: number) {
  let set = holidays.get(year);
  if (!set) {
    set = new Set([...FIXED, ...(year >= 2026 ? ["10-04"] : [])].map((md) => `${year}-${md}`));
    set.add(easterMonday(year));
    holidays.set(year, set);
  }
  return set;
}

export function isWorkday(iso: string) {
  const weekday = toDate(iso).getUTCDay();
  return weekday !== 0 && weekday !== 6 && !holidaysOf(Number(iso.slice(0, 4))).has(iso);
}

// Primo giorno lavorativo da iso in poi.
export function nextWorkday(iso: string) {
  let day = iso;
  while (!isWorkday(day)) day = addDays(day, 1);
  return day;
}

// Il giorno lavorativo n giorni lavorativi dopo iso (0 = iso stesso, o il primo lavorativo dopo).
export function addWorkdays(iso: string, n: number) {
  let day = nextWorkday(iso);
  for (let left = n; left > 0; left--) day = nextWorkday(addDays(day, 1));
  return day;
}

// Giorni lavorativi in [from, to): 0 se to non è dopo from.
export function workdaysBetween(from: string, to: string) {
  let count = 0;
  for (let day = from; day < to; day = addDays(day, 1)) if (isWorkday(day)) count++;
  return count;
}

// Lunedì della settimana di iso.
export const mondayOf = (iso: string) => addDays(iso, -((toDate(iso).getUTCDay() + 6) % 7));
