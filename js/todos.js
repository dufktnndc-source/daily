// Listen und Aufgaben. Abgehakt heißt gelöscht; "Rückgängig" holt die Aufgabe zurück.
const Todo = { list: null };
const byDate = (a, b) => (a.date || '9').localeCompare(b.date || '9') || (a.time || '99').localeCompare(b.time || '99') || (b.prio || 0) - (a.prio || 0) || a.made - b.made;
const PRIO = ['Keine', 'Niedrig', 'Mittel', 'Hoch'];
const checkBtn = (act, title, attr) => `<button class="ck" data-a="${act}" ${attr} aria-label="${esc(title)} abhaken"><i>${icon('check', 16)}</i></button>`;
function taskRow(x, showList) {
  const l = showList && Store.get('lists', x.list), late = x.date && x.date < D.today(), subs = (x.subs || []).filter(s => !s.done);
  const meta = [x.prio ? `<span class="pr">${icon('flag', 14)}${PRIO[x.prio]}</span>` : '', x.date ? `<span class="${late ? 'late' : ''}">${icon('kalender', 14)}${D.rel(x.date)}${x.time ? ', ' + x.time : ''}</span>` : '', x.repeat ? `<span>${icon('repeat', 14)}${D.rep(x.repeat)}</span>` : '', l ? `<span>${esc(l.name)}</span>` : ''].join('');
  return `<div class="task" data-t="${x.id}"><div class="row">${checkBtn('done', x.title, `data-id="${x.id}"`)}<button class="rt" data-a="editTask" data-id="${x.id}"><b>${esc(x.title)}</b>${meta ? `<small class="meta">${meta}</small>` : ''}${x.note && !showList ? `<small class="nt">${esc(x.note)}</small>` : ''}</button></div>${showList ? '' : subs.map(s => `<div class="row sub" data-s="${s.id}">${checkBtn('doneSub', s.t, `data-id="${x.id}" data-s="${s.id}"`)}<span class="rt">${esc(s.t)}</span></div>`).join('')}</div>`;
}
const lists = () => Store.all('lists').sort((a, b) => a.made - b.made);
const tasksOf = l => { const t = Store.all('tasks').filter(x => x.list === l.id); return l.sort === 'date' ? t.sort(byDate) : l.sort === 'prio' ? t.sort((a, b) => (b.prio || 0) - (a.prio || 0) || byDate(a, b)) : t.sort((a, b) => a.made - b.made); };
Views.todos = () => {
  const ls = lists();
  if (!ls.length) return header('To-dos') + empty('wreath', 'Noch keine Liste', 'Leg eine Liste an, zum Beispiel für den Einkauf oder die nächste Reise.', `<button class="btn prim" data-a="newList">${icon('plus', 20)}Neue Liste</button>`);
  const cur = ls.find(l => l.id === Todo.list) ?? ls[0]; Todo.list = cur.id;
  const n = l => Store.all('tasks').filter(x => x.list === l.id).length;
  return header('To-dos') + `<div class="split"><div class="lists" role="tablist" aria-label="Listen">${ls.map(l => `<button role="tab" aria-selected="${l === cur}" class="${l === cur ? 'on' : ''}" data-a="pickList" data-id="${l.id}"><i class="dot" style="background:${l.color}"></i><span>${esc(l.name)}</span><small>${n(l)}</small></button>`).join('')}<button class="nl" data-a="newList" aria-label="Neue Liste">${icon('plus', 20)}<span>Neue Liste</span></button></div>
<section class="listbody"><div class="lh"><h2>${esc(cur.name)}</h2><small id="tcount"></small>${ibtn('editList', 'more', 'Liste bearbeiten', `data-id="${cur.id}"`)}</div>
<div id="tasks"></div>
<form id="addtask" class="add in">${icon('plus', 20)}<input id="newtask" placeholder="Neue Aufgabe" aria-label="Neue Aufgabe" autocomplete="off" enterkeyhint="done"><button class="tx b" hidden>Hinzufügen</button></form></section></div>`;
};
Views.todos.after = () => {
  const f = $('#addtask'); if (!f) return; drawTasks(); $('.lists .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const i = $('#newtask'), b = $('button', f); i.oninput = () => { b.hidden = !i.value.trim(); };
  f.onsubmit = e => { e.preventDefault(); const t = i.value.trim(); if (!t) return i.blur(); Store.put('tasks', { title: t, list: Todo.list, made: Date.now() }); i.value = ''; b.hidden = true; drawTasks(); i.focus(); f.scrollIntoView({ block: 'nearest' }); };
};
function drawTasks() {
  const l = Store.get('lists', Todo.list), t = tasksOf(l), box = $('#tasks'); if (!box) return;
  box.innerHTML = t.length ? `<div class="card">${t.map(x => taskRow(x)).join('')}</div>` : '<div class="card quiet">Alles erledigt.</div>';
  $('#tcount').textContent = t.length ? `${t.length} offen` : ''; const c = $('.lists .on small'); if (c) c.textContent = t.length;
}
A.pickList = el => { Todo.list = el.dataset.id; render(); };
const busy = new Set();
const fade = (el, then) => { el?.classList.add('gone'); setTimeout(then, matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : 520); };
A.done = el => {
  const id = el.dataset.id, x = Store.get('tasks', id); if (!x || busy.has(id)) return; busy.add(id);
  const old = structuredClone(x); el.classList.add('on');
  let msg = 'Erledigt';
  if (x.repeat && x.date) {
    const t = D.today(), n = structuredClone(x); n.anchor = x.anchor || x.date;
    n.date = D.nextAfter(n.anchor, x.repeat, x.date > t ? x.date : t); n.subs = (n.subs || []).map(s => ({ ...s, done: 0 }));
    Store.put('tasks', n); msg = `Erledigt, nächstes Mal ${D.rel(n.date)}`;
  } else Store.del('tasks', id);
  fade(el.closest('.task'), () => { busy.delete(id); refreshTasks(); });
  toast(msg, () => { Store.put('tasks', old); refreshTasks(); });
};
A.doneSub = el => {
  const x = structuredClone(Store.get('tasks', el.dataset.id)), old = structuredClone(x), s = x.subs.find(s => s.id === el.dataset.s); if (!s || el.classList.contains('on')) return;
  el.classList.add('on'); if (x.repeat) s.done = 1; else x.subs = x.subs.filter(q => q !== s);
  Store.put('tasks', x); fade(el.closest('.sub'), refreshTasks);
  toast('Unterpunkt erledigt', () => { Store.put('tasks', old); refreshTasks(); });
};
const refreshTasks = () => { if (view === 'todos' && $('#tasks')) drawTasks(); else render(); };

A.newList = () => listSheet({ name: '', color: COLORS[0][0], sort: 'made' });
A.editList = el => listSheet(structuredClone(Store.get('lists', el.dataset.id)));
function listSheet(l) {
  const isNew = !l.id;
  Sheet.open({
    title: isNew ? 'Neue Liste' : 'Liste', body: `<input class="big" name="name" id="l-name" placeholder="Name der Liste" aria-label="Name der Liste" value="${esc(l.name)}" autocomplete="off" enterkeyhint="done">
${field('Farbe', swatches('color', l.color))}${field('Reihenfolge', seg('sort', l.sort || 'made', [['made', 'Hinzugefügt'], ['date', 'Datum'], ['prio', 'Priorität']]))}
${isNew ? '' : `<button type="button" class="btn danger" id="l-del">${icon('trash', 19)}Liste löschen</button>`}`,
    onOpen: (f, d) => {
      if (isNew) $('#l-name', d).focus();
      const b = $('#l-del', d); if (b) b.onclick = async () => {
        const t = Store.all('tasks').filter(x => x.list === l.id);
        if (!await ask(t.length ? `„${l.name}“ mit ${t.length === 1 ? 'einer Aufgabe' : t.length + ' Aufgaben'} löschen?` : `„${l.name}“ löschen?`, [['y', 'Löschen', 'danger']])) return;
        Sheet.close(); const keep = structuredClone([l, t]); t.forEach(x => Store.del('tasks', x.id)); Store.del('lists', l.id); render();
        toast('Liste gelöscht', () => { Store.put('lists', keep[0]); keep[1].forEach(x => Store.put('tasks', x)); render(); });
      };
    },
    onSave: fd => { const name = fd.get('name').trim(); if (!name) return 'Gib der Liste noch einen Namen.'; const o = Store.put('lists', { made: Date.now(), ...l, name, color: fd.get('color'), sort: fd.get('sort') }); Todo.list = o.id; render(); }
  });
}
A.editTask = el => {
  const x = structuredClone(Store.get('tasks', el.dataset.id)); if (!x) return;
  const subRow = s => `<div class="se" data-s="${s.id}"><input value="${esc(s.t)}" aria-label="Unterpunkt" enterkeyhint="next" autocomplete="off"><button type="button" class="ib" data-rm aria-label="Unterpunkt entfernen">${icon('x', 18)}</button></div>`;
  Sheet.open({
    title: 'Aufgabe', body: `<input class="big" name="title" id="t-title" aria-label="Aufgabe" value="${esc(x.title)}" autocomplete="off" enterkeyhint="done">
<div class="two">${field('Datum', `<input type="date" name="date" aria-label="Datum" value="${x.date || ''}"><button type="button" class="ib clr" aria-label="Datum entfernen">${icon('x', 18)}</button>`)}${field('Uhrzeit', `<input type="time" name="time" aria-label="Uhrzeit" value="${x.time || ''}">`)}</div>
${field('Wiederholen', `<select name="repeat" aria-label="Wiederholen">${Object.entries(D.REPEAT).map(([v, l]) => `<option value="${v}" ${v === (x.repeat || '') ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
${field('Priorität', seg('prio', String(x.prio || 0), PRIO.map((p, i) => [String(i), p])))}
${field('Unterpunkte', `<div id="subs">${(x.subs || []).map(subRow).join('')}</div><button type="button" class="add" id="addsub">${icon('plus', 18)}Unterpunkt</button>`)}
${field('Liste', `<select name="list" aria-label="Liste">${lists().map(l => `<option value="${l.id}" ${l.id === x.list ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select>`)}
${field('Notiz', `<textarea name="note" aria-label="Notiz" rows="3">${esc(x.note)}</textarea>`)}
<button type="button" class="btn danger" id="t-del">${icon('trash', 19)}Aufgabe löschen</button>`,
    onOpen: (f, d) => {
      f.elements['title'].blur();
      $('.clr', d).onclick = () => { f.date.value = f.time.value = ''; f.repeat.value = ''; };
      const addSub = () => { $('#subs', d).insertAdjacentHTML('beforeend', subRow({ id: Store.id(), t: '' })); $('#subs', d).lastElementChild.firstElementChild.focus(); };
      $('#addsub', d).onclick = addSub;
      $('#subs', d).onclick = e => e.target.closest('[data-rm]')?.parentElement.remove();
      $('#subs', d).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (e.target.value?.trim()) addSub(); } };
      $('#t-del', d).onclick = () => { const old = structuredClone(Store.get('tasks', x.id)); Sheet.close(); Store.del('tasks', x.id); render(); toast('Aufgabe gelöscht', () => { Store.put('tasks', old); render(); }); };
    },
    onSave: (fd, f) => {
      const v = Object.fromEntries(fd); if (!v.title.trim()) return 'Die Aufgabe braucht noch einen Text.';
      const date = v.date || (v.repeat || v.time ? D.today() : '');
      const same = date === (x.date || '') && v.repeat === (x.repeat || '');
      const subs = $$('.se', f).map(r => ({ id: r.dataset.s, t: $('input', r).value.trim(), done: x.subs?.find(s => s.id === r.dataset.s)?.done || 0 })).filter(s => s.t);
      Store.put('tasks', { ...x, title: v.title.trim(), date, time: v.time, repeat: v.repeat, anchor: same ? x.anchor ?? null : null, prio: +v.prio, list: v.list, note: v.note.trim(), subs }); render();
    }
  });
};
