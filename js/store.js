// Keeps the library on this phone, and nowhere else. Test mode lives only in memory, so real books are never touched.
import { VERSION, upgrade, valid, empty, parts } from './saved.js';
import { validDaily } from './daily.js';

const BOOKS = 'library-app.books', DRAFT = 'library-app.draft', BACKUP = 'library-app.backup', ZONE = 'library-app.zone', NOTE = 'library-app.draft-note', DAILY = 'library-app.daily', DAY = 86400000;

export function openStore(phone = localStorage) {
  const read = (key) => { try { return JSON.parse(phone.getItem(key)) ?? null; } catch { return null; } };
  const nicety = (fn) => { try { fn(); } catch { /* the phone is full: never stop for something this small */ } };
  let real = empty(), damaged = false, test = null, testDaily = null, daily = read(DAILY); if (!validDaily(daily)) daily = null;
  // Puts damaged data aside, once, so it could still be rescued. False if the phone is full.
  const rescue = (raw) => {
    const name = `${BOOKS}.damaged-`; for (let i = 0; i < phone.length; i++) { const k = phone.key(i); if (k.startsWith(name) && phone.getItem(k) === raw) return true; }
    try { phone.setItem(`${name}${Date.now()}`, raw); return true; } catch { return false; }
  };
  let only = null; // damaged data that exists nowhere else yet
  const write = (next) => { // refuses what the next start could not read, and never writes over the only copy of something damaged
    if (!valid(next)) throw new Error('This could not be read again later'); if (only !== null) { if (!rescue(only)) throw new Error('There is no room to keep the damaged data'); only = null; }
    phone.setItem(BOOKS, JSON.stringify({ version: VERSION, ...next })); real = next;
  };
  const raw = phone.getItem(BOOKS);
  if (raw !== null) {
    let data = null; try { const d = JSON.parse(raw); data = { ...upgrade(d, d.version), version: d.version }; } catch { /* handled below */ }
    if (data && data.version <= VERSION && valid(data)) {
      if (data.version < VERSION) nicety(() => phone.setItem(`${BOOKS}.v${data.version}`, raw)); // keep the original, untouched
      real = parts(data);
    } else { damaged = true; if (!rescue(raw)) only = raw; }
  }
  return {
    damaged,
    get testing() { return Boolean(test); },
    get books() { return (test ?? real).books; },
    get most() { return (test ?? real).most; },
    get real() { return real; },

    get periods() { return (test ?? real).periods; },
    get phases() { return (test ?? real).phases; },
    get things() { return (test ?? real).things; },
    get drawers() { return (test ?? real).drawers; },

    // Throws if the phone refuses to save, so the caller can say so. The screen changes only after this worked.
    keep(changes) {
      const next = { ...(test ?? real), ...changes }; next.most = Math.max(next.most, next.books.length); if (test) { test = next; return; }
      write(next);
    },
    save(books, most = 0) { this.keep({ books, most: Math.max(this.most, most) }); },
    // A restored backup replaces everything. What was there before is kept once under its own name.
    replace(data) { const old = phone.getItem(BOOKS), next = parts(data); if (old !== null) nicety(() => phone.setItem(`${BOOKS}.before-restore`, old)); write(next); },

    startTest(books, more = {}) { testDaily = null; test = { ...empty(), ...test, ...more, books, most: books.length }; },
    stopTest() { test = null; },

    // The time zone for the light in the window. It stays on this phone, and is not part of a backup.
    get zone() { return read(ZONE); },
    setZone(zone) { nicety(() => (zone ? phone.setItem(ZONE, JSON.stringify(zone)) : phone.removeItem(ZONE))); },

    // Which old book the librarian handed over, and when. Like the time zone, it stays on this phone.
    get daily() { return test ? testDaily : daily; },
    keepDaily(next) { if (test) { testDaily = next; return; } daily = next; nicety(() => phone.setItem(DAILY, JSON.stringify(next))); },

    // What is being written right now, so a closed app never loses it.
    get draft() { return test ? null : read(DRAFT); },
    keepDraft(draft) { if (!test) nicety(() => (draft ? phone.setItem(DRAFT, JSON.stringify(draft)) : phone.removeItem(DRAFT))); },

    get noteDraft() { return test ? null : read(NOTE); }, // the same, for the other rooms
    keepNoteDraft(draft) { if (!test) nicety(() => (draft ? phone.setItem(NOTE, JSON.stringify(draft)) : phone.removeItem(NOTE))); },

    // Backups: a gentle reminder after 10 new entries, or 30 days. "Later" gives a week of quiet.
    get lastBackup() { return read(BACKUP)?.at ?? null; },
    noteBackup(now = Date.now()) { nicety(() => phone.setItem(BACKUP, JSON.stringify({ at: now }))); },
    backupLater(now = Date.now()) { nicety(() => phone.setItem(BACKUP, JSON.stringify({ at: this.lastBackup, later: now }))); },
    backupDue(now = Date.now()) {
      const all = [...real.books, ...real.periods, ...real.things]; if (test || !all.length) return false;
      const { at = null, later = null } = read(BACKUP) ?? {}, fresh = all.filter((b) => b.at > (at ?? 0));
      if (later && now - later < 7 * DAY) return false;
      return fresh.length >= 10 || (fresh.length > 0 && now - (at ?? Math.min(...fresh.map((b) => b.at))) >= 30 * DAY);
    },
  };
}
