// Tage sind Texte "JJJJ-MM-TT" in Ortszeit. Gerechnet wird mittags, damit die Zeitumstellung nichts verschiebt.
const D = (() => {
  const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const p2 = n => String(n).padStart(2, '0');
  const key = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const add = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
  const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const addMonths = (k, n) => { // 31. bleibt am Monatsende
    const [y, m, d] = k.split('-').map(Number), t = new Date(y, m - 1 + n, 1, 12);
    const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
    t.setDate(Math.min(d, last)); return key(t);
  };
  const today = () => key(new Date());
  const REPEAT = { '': 'Nie', daily: 'Jeden Tag', weekly: 'Jede Woche', biweekly: 'Alle 2 Wochen', monthly: 'Jeden Monat', yearly: 'Jedes Jahr' };
  const rep = r => REPEAT[r][0].toLowerCase() + REPEAT[r].slice(1);
  const nth = (start, rep, n) => rep === 'daily' ? add(start, n) : rep === 'weekly' ? add(start, 7 * n) : rep === 'biweekly' ? add(start, 14 * n)
    : rep === 'monthly' ? addMonths(start, n) : addMonths(start, 12 * n);
  const stepDays = { daily: 1, weekly: 7, biweekly: 14, monthly: 31, yearly: 366 };

  // Alle Vorkommen eines Termins, die [from, to] berühren: [{ ev, from, to }]
  function occurrences(ev, from, to) {
    const len = Math.max(0, diff(ev.date, ev.endDate || ev.date)), out = [];
    if (!ev.repeat) return ev.date <= to && add(ev.date, len) >= from ? [{ ev, from: ev.date, to: add(ev.date, len) }] : out;
    let n = Math.max(0, Math.floor((diff(ev.date, from) - len) / stepDays[ev.repeat]) - 1);
    for (let i = 0; i < 500; i++, n++) {
      const s = nth(ev.date, ev.repeat, n);
      if (s > to || (ev.until && s > ev.until)) break;
      if (add(s, len) >= from && !ev.ex?.includes(s)) out.push({ ev, from: s, to: add(s, len) });
    }
    return out;
  }
  function nextAfter(start, rep, after) { for (let n = 1; n < 5000; n++) { const s = nth(start, rep, n); if (s > after) return s; } return start; }
  const between = (from, to) => Store.all('events').flatMap(e => occurrences(e, from, to))
    .sort((a, b) => (a.ev.allDay ? 0 : 1) - (b.ev.allDay ? 0 : 1) || (a.ev.start || '').localeCompare(b.ev.start || '') || a.ev.title.localeCompare(b.ev.title, 'de'));

  const short = k => { const d = parse(k); return `${DAYS[d.getDay()].slice(0, 2)}, ${d.getDate()}. ${MONTHS[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`; };
  const rel = k => { const n = diff(today(), k); return n === 0 ? 'heute' : n === 1 ? 'morgen' : n === -1 ? 'gestern' : short(k); };
  const long = k => { const d = parse(k); return `${DAYS[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}`; };
  return { MONTHS, DAYS, REPEAT, rep, key, parse, add, addMonths, diff, today, occurrences, nextAfter, between, short, rel, long };
})();
