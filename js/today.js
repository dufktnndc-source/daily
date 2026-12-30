// Startseite: Begrüßung, Termine, Aufgaben, Notizbücher
const eventRow = (o, day) => {
  const e = o.ev, c = Store.settings().cats.find(c => c.id === e.cat), multi = o.from !== o.to;
  const time = e.allDay ? 'ganztags' : multi ? (day === o.from ? e.start : day === o.to ? 'bis ' + e.end : 'ganztags') : e.start;
  const sub = [!e.allDay && !multi && e.end ? `bis ${e.end}` : '', multi ? `${D.short(o.from)} bis ${D.short(o.to)}` : '', e.place, e.repeat ? D.rep(e.repeat) : ''].filter(Boolean).map(esc).join(', ');
  return `<button class="row" data-a="editEvent" data-id="${e.id}" data-day="${o.from}"><span class="time">${esc(time)}</span><i class="dot" style="background:${c?.color ?? '#8E9A9F'}"></i><span class="rt"><b>${esc(e.title)}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`;
};
Views.heute = () => {
  const s = Store.settings(), t = D.today(), h = new Date().getHours();
  const hi = h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend';
  const ev = D.between(t, t), tasks = Store.all('tasks');
  const due = tasks.filter(x => x.date && x.date <= t).sort(byDate), rest = tasks.filter(x => !x.date).sort((a, b) => (b.prio || 0) - (a.prio || 0) || a.made - b.made);
  const show = [...due, ...rest.slice(0, Math.max(0, 6 - due.length))];
  const books = Store.all('books').sort((a, b) => (b.used || 0) - (a.used || 0)).slice(0, 3);
  const next = D.between(D.add(t, 1), D.add(t, 21)).filter(o => o.from > t).sort((a, b) => a.from.localeCompare(b.from)).slice(0, 3);
  return header(`${hi}${s.name ? `,<br class="ph"> ${esc(s.name)}` : ''}`, ibtn('design', 'leaf', 'Design ändern', '', 'ring onlyph'), D.long(t), 'home')
    + syncCard() + `<div class="cols">
<section class="c1"><div class="o1"><h2>Termine heute</h2>${ev.length ? `<div class="card">${ev.map(o => eventRow(o, t)).join('')}</div>` : `<div class="card quiet">Heute ist nichts eingetragen.</div>`}
<button class="add" data-a="newEvent" data-day="${t}">${icon('plus', 20)}Neuer Termin</button></div>
${next.length ? `<div class="o3"><h2>Demnächst</h2><div class="card">${next.map(o => { const n = D.diff(t, o.from); return `<button class="row" data-a="goDay" data-day="${o.from}"><i class="dot" style="background:${s.cats.find(c => c.id === o.ev.cat)?.color ?? '#8E9A9F'}"></i><span class="rt"><b>${esc(o.ev.title)}</b><small>${D.short(o.from)}, ${n === 1 ? 'morgen' : `in ${n} Tagen`}</small></span></button>`; }).join('')}</div></div>` : ''}</section>
<section class="o2"><h2>Zu erledigen${tasks.length ? `<small>${tasks.length} offen</small>` : ''}</h2>${show.length ? `<div class="card" id="todaytasks">${show.map(x => taskRow(x, true)).join('')}</div>` : `<div class="card quiet">${tasks.length ? 'Für heute ist nichts fällig.' : 'Alles erledigt.'}</div>`}
<button class="add" data-a="go" data-v="todos">${icon('todos', 20)}Zu den Listen</button></section>
<section class="o4"><h2>${books.length ? 'Weiterschreiben' : 'Notizen'}</h2>${books.length ? `<div class="books mini">${books.map(b => bookCard(b)).join('')}</div>` : `<button class="add" data-a="newBook">${icon('plus', 20)}Erstes Notizbuch anlegen</button>`}</section></div>`;
};
A.go = el => go(el.dataset.v);
A.goDay = el => { Cal.sel = el.dataset.day; Cal.month = Cal.sel.slice(0, 7) + '-01'; go('kalender'); };
