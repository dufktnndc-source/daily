// Monatskalender und Termine
const Cal = { sel: D.today(), month: D.today().slice(0, 7) + '-01' };
Views.kalender = () => {
  const d = D.parse(Cal.month);
  return header(`${D.MONTHS[d.getMonth()]} <span class="yr">${d.getFullYear()}</span>`)
    + `<div class="calbar"><div>${ibtn('month', 'left', 'Voriger Monat', 'data-n="-1"')}${ibtn('month', 'right', 'Nächster Monat', 'data-n="1"')}</div><div><button class="btn" data-a="cats"><i class="tri"></i>Farben</button><button class="btn ring" data-a="calToday">Heute</button></div></div>
<div class="calwrap"><div class="card cal" id="cal">${monthGrid()}</div><section class="agenda">${agenda()}</section></div>
<button class="fab" data-a="newEvent" data-day="${Cal.sel}" aria-label="Neuer Termin">${icon('plus', 26)}</button>`;
};
function monthGrid() {
  const s = Store.settings(), cat = id => s.cats.find(c => c.id === id)?.color ?? '#8E9A9F', t = D.today();
  const first = D.parse(Cal.month), lead = (first.getDay() + 6) % 7, start = D.add(Cal.month, -lead);
  const last = D.add(D.addMonths(Cal.month, 1), -1), weeks = Math.ceil((lead + D.diff(Cal.month, last) + 1) / 7);
  const occ = D.between(start, D.add(start, weeks * 7 - 1));
  const tasks = s.tasksInCal ? Store.all('tasks').filter(x => x.date) : [];
  let h = `<div class="wd">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(x => `<span>${x}</span>`).join('')}</div>`;
  for (let w = 0; w < weeks; w++) {
    const ws = D.add(start, w * 7), we = D.add(ws, 6), lanes = []; let bars = '';
    const spill = {};
    for (const o of occ.filter(o => o.from !== o.to && o.from <= we && o.to >= ws).sort((a, b) => a.from.localeCompare(b.from))) {
      const a = Math.max(0, D.diff(ws, o.from)), b = Math.min(6, D.diff(ws, o.to));
      let l = lanes.findIndex(x => x < a); if (l < 0) l = lanes.length;
      if (l > 1) { for (let i = a; i <= b; i++) (spill[i] ??= []).push(o); continue; }
      lanes[l] = b; const c = cat(o.ev.cat);
      bars += `<span class="${o.from < ws ? 'cl' : ''} ${o.to > we ? 'cr' : ''}" style="grid-column:${a + 1}/${b + 2};grid-row:${l + 1};background:${c};color:${inkOn(c)}">${esc(o.ev.title)}</span>`;
    }
    let days = '';
    for (let i = 0; i < 7; i++) {
      const k = D.add(ws, i), items = [...occ.filter(o => o.from === o.to && o.from === k), ...(spill[i] ?? [])], tk = tasks.filter(x => x.date === k), n = items.length + tk.length;
      const dots = [...items.map(o => `<i style="background:${cat(o.ev.cat)}"></i>`), ...tk.map(() => '<i class="tk"></i>')].slice(0, 4).join('');
      const chips = [...items.map(o => `<em><i style="background:${cat(o.ev.cat)}"></i>${esc(o.ev.title)}</em>`), ...tk.map(x => `<em><i class="tk"></i>${esc(x.title)}</em>`)];
      days += `<button class="day ${k.slice(0, 7) !== Cal.month.slice(0, 7) ? 'out' : ''} ${k === t ? 'now' : ''} ${k === Cal.sel ? 'sel' : ''}" data-a="pickDay" data-day="${k}" aria-label="${D.long(k)}${n ? `, ${n} Einträge` : ''}" ${k === Cal.sel ? 'aria-pressed="true"' : ''}><b>${+k.slice(8)}</b><span class="lane" style="--l:${lanes.length}"></span><span class="dots">${dots}</span><span class="chips">${chips.slice(0, chips.length > 3 ? 2 : 3).join('')}${chips.length > 3 ? `<em class="mr">+${chips.length - 2} weitere</em>` : ''}</span></button>`;
    }
    h += `<div class="wk">${days}<div class="bars">${bars}</div></div>`;
  }
  return h;
}
function agenda() {
  const ev = D.between(Cal.sel, Cal.sel), tk = Store.settings().tasksInCal ? Store.all('tasks').filter(x => x.date === Cal.sel).sort(byDate) : [];
  return `<h2>${D.long(Cal.sel)}</h2>${ev.length || tk.length ? `<div class="card">${ev.map(o => eventRow(o, Cal.sel)).join('')}${tk.map(x => taskRow(x, true)).join('')}</div>` : '<div class="card quiet">Nichts eingetragen.</div>'}`;
}
A.month = el => shiftMonth(+el.dataset.n);
function shiftMonth(n) { Cal.month = D.addMonths(Cal.month, n); const t = D.today(); Cal.sel = t.slice(0, 7) === Cal.month.slice(0, 7) ? t : Cal.month; render(); }
A.calToday = () => { Cal.sel = D.today(); Cal.month = Cal.sel.slice(0, 7) + '-01'; render(); };
A.pickDay = el => { const k = el.dataset.day; Cal.sel = k; if (k.slice(0, 7) !== Cal.month.slice(0, 7)) Cal.month = k.slice(0, 7) + '-01'; render(); };
{ // Wischen wechselt den Monat
  let x = null, y;
  addEventListener('touchstart', e => { x = e.touches.length === 1 && e.target.closest?.('#cal') ? e.touches[0].clientX : null; y = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', e => { if (x === null) return; const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; x = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) shiftMonth(dx < 0 ? 1 : -1); }, { passive: true });
}

A.newEvent = el => {
  const h = Math.min(22, new Date().getHours() + 1), p = n => String(n).padStart(2, '0') + ':00';
  eventSheet({ title: '', date: el.dataset.day || D.today(), endDate: el.dataset.day || D.today(), start: p(h), end: p(h + 1), cat: Store.settings().cats[0]?.id, repeat: '' });
};
A.editEvent = el => { const e = Store.get('events', el.dataset.id); if (e) eventSheet(structuredClone(e), el.dataset.day); };
// Kategorien im Termin-Blatt: auswählen, neu anlegen, Name und Farbe ändern
function catPicker(d, sel) {
  const box = $('#e-cats', d), ed = $('#e-cated', d); let cur = null;
  const chosen = () => $('input[name=cat]:checked', box)?.value;
  const draw = id => {
    box.innerHTML = Store.settings().cats.map(c => `<label><input type="radio" name="cat" value="${c.id}" ${c.id === id ? 'checked' : ''}><span><i style="background:${c.color}"></i>${esc(c.name)}</span></label>`).join('')
      + `<button type="button" class="chipb" id="e-catnew">${icon('plus', 18)}Neu</button><button type="button" class="chipb" id="e-catedit">${icon('pen', 18)}Ändern</button>`;
    $('#e-catnew', d).onclick = () => edit(newCat());
    $('#e-catedit', d).onclick = () => { const c = Store.settings().cats.find(c => c.id === chosen()); if (c) edit(c); };
  };
  const close = () => { cur = null; ed.hidden = true; ed.innerHTML = ''; };
  const edit = c => {
    cur = c; ed.hidden = false;
    ed.innerHTML = `<input name="cn" id="e-catname" value="${esc(c.name)}" aria-label="Name der Kategorie" placeholder="Name der Kategorie" maxlength="30" autocomplete="off" enterkeyhint="done">${swatches('cc', c.color)}<div class="cb"><button type="button" class="tx" data-no>Abbrechen</button><button type="button" class="tx b" data-ok>Übernehmen</button></div>`;
    const n = $('#e-catname', d); n.focus();
    n.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); apply(); } };
    $('[data-no]', ed).onclick = close; $('[data-ok]', ed).onclick = apply;
  };
  const apply = () => {
    if (!cur) return true;
    const n = $('#e-catname', d), name = n.value.trim(); if (!name) { n.focus(); return false; }
    const c = { id: cur.id, name, color: $('input[name=cc]:checked', ed).value }, all = Store.settings().cats, isNew = !all.some(x => x.id === c.id);
    Store.set({ cats: isNew ? [...all, c] : all.map(x => x.id === c.id ? c : x) });
    const keep = chosen(); close(); draw(isNew ? c.id : keep); render(); return true;
  };
  box.onchange = close; draw(sel); return { apply };
}
function eventSheet(e, day) {
  const isNew = !e.id; let cats;
  // Bei Serien zeigt das Blatt den ersten Termin der Serie
  Sheet.open({
    title: isNew ? 'Neuer Termin' : 'Termin', body: `
<input class="big" id="e-title" name="title" placeholder="Titel" aria-label="Titel" value="${esc(e.title)}" autocomplete="off" enterkeyhint="done">
<label class="sws"><span>Ganztägig</span><input type="checkbox" id="e-all" name="allDay" ${e.allDay ? 'checked' : ''}><i></i></label>
<div class="two">${field('Beginn', `<input type="date" id="e-date" name="date" aria-label="Datum Beginn" value="${e.date}" required><input type="time" class="tm" id="e-start" name="start" aria-label="Uhrzeit Beginn" value="${e.start || '09:00'}">`)}
${field('Ende', `<input type="date" id="e-end" name="endDate" aria-label="Datum Ende" value="${e.endDate || e.date}" required><input type="time" class="tm" id="e-stop" name="end" aria-label="Uhrzeit Ende" value="${e.end || '10:00'}">`)}</div>
${field('Kategorie', `<div class="chipsel" id="e-cats"></div><div id="e-cated" hidden></div>`)}
<div class="two">${field('Wiederholen', `<select name="repeat" id="e-rep" aria-label="Wiederholen">${Object.entries(D.REPEAT).map(([v, l]) => `<option value="${v}" ${v === (e.repeat || '') ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
${field('Wiederholen bis (optional)', `<input type="date" name="until" aria-label="Wiederholen bis" value="${e.until || ''}">`, 'until')}</div>
${field('Ort', `<input name="place" aria-label="Ort" value="${esc(e.place)}" autocomplete="off">`)}
${field('Notiz', `<textarea name="note" aria-label="Notiz" rows="3">${esc(e.note)}</textarea>`)}
${day && e.repeat && day !== e.date ? `<p class="hint">Gehört zu einer Serie. Änderungen gelten für alle Termine der Serie.</p>` : ''}
${isNew ? '' : `<button type="button" class="btn danger" id="e-del">${icon('trash', 19)}Termin löschen</button>`}`,
    onOpen: (f, d) => {
      cats = catPicker(d, e.cat);
      const upd = () => { d.classList.toggle('allday', f.allDay.checked); d.classList.toggle('norep', !f.repeat.value); }; upd(); f.allDay.onchange = f.repeat.onchange = upd;
      let sd = e.date, st = f.start.value; // Ende wandert mit
      f.date.onchange = () => { if (!f.date.value) return; const n = D.diff(sd, f.date.value); if (f.endDate.value) f.endDate.value = D.add(f.endDate.value, n); sd = f.date.value; };
      f.start.onchange = () => { if (!f.start.value || !f.end.value) return; const m = t => t.split(':').reduce((a, b) => a * 60 + +b, 0); let n = m(f.end.value) + m(f.start.value) - m(st); st = f.start.value; n = Math.min(1439, Math.max(0, n)); f.end.value = String(n / 60 | 0).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
      if (isNew) f.title.focus(); else f.elements['title'].blur();
      const del = $('#e-del', d); if (del) del.onclick = async () => {
        const old = structuredClone(Store.get('events', e.id));
        const r = await ask(`„${e.title}“ löschen?`, e.repeat ? [['one', 'Nur diesen Termin'], ['all', 'Ganze Serie', 'danger']] : [['all', 'Löschen', 'danger']]);
        if (!r) return; Sheet.close();
        if (r === 'one') { const x = Store.get('events', e.id); (x.ex ??= []).push(day || e.date); Store.put('events', x); } else Store.del('events', e.id);
        render(); toast('Termin gelöscht', () => { Store.put('events', old); render(); });
      };
    },
    onSave: (_, f) => {
      if (!cats.apply()) return 'Gib der Kategorie noch einen Namen.';
      const v = Object.fromEntries(new FormData(f)), all = !!v.allDay;
      if (!v.title.trim()) return 'Gib dem Termin noch einen Titel.';
      if (!v.date || !v.endDate) return 'Wähle ein Datum für Beginn und Ende.';
      if (!all && (!v.start || !v.end)) return 'Wähle eine Uhrzeit für Beginn und Ende.';
      if (v.endDate < v.date || (!all && v.endDate === v.date && v.end < v.start)) return 'Das Ende liegt vor dem Beginn.';
      if (v.repeat && v.until && v.until < v.date) return 'Die Wiederholung endet vor dem ersten Termin.';
      Store.put('events', { ...e, title: v.title.trim(), date: v.date, endDate: v.endDate, allDay: all, start: all ? '' : v.start, end: all ? '' : v.end, cat: v.cat ?? e.cat, repeat: v.repeat, until: v.repeat ? v.until : '', place: v.place.trim(), note: v.note.trim() });
      if (isNew) { Cal.sel = v.date; Cal.month = v.date.slice(0, 7) + '-01'; }
      render(); toast(isNew ? 'Termin eingetragen' : 'Termin gesichert');
    }
  });
}
