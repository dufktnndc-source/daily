// Start, Navigation und Design
let view = 'heute';
const NAV = [['heute', 'Heute'], ['kalender', 'Kalender'], ['todos', 'To-dos'], ['notizen', 'Notizen']];
function applyDesign() {
  const s = Store.settings(), r = document.documentElement;
  Object.assign(r.dataset, { green: s.green, metal: s.metal, font: s.font, plants: s.plants, amount: s.amount });
  $('meta[name=theme-color]').content = getComputedStyle(r).getPropertyValue(s.amount === 'deutlich' ? '--acc' : '--bg').trim();
}
// Abgleich: Anzeige und Geheimcode
const SYNC = { off: 'Verbindung wird aufgebaut …', busy: 'Wird abgeglichen …', ok: 'Verbunden. Alles ist gesichert.', offline: 'Keine Verbindung. Deine Einträge bleiben auf diesem Gerät und werden später abgeglichen.', denied: 'Der Zugriff ist noch gesperrt. In Firebase fehlen die Zugriffsregeln.' };
const syncInfo = () => field('Abgleich zwischen Geräten', Sync.state === 'out' ? `<button type="button" class="btn" data-a="code">${icon('repeat', 19)}Geheimcode eingeben</button>` : `<p class="hint">${SYNC[Sync.state]}</p>${Sync.state === 'off' ? '' : '<button type="button" class="btn" data-a="unlink">Dieses Gerät trennen</button>'}`);
const syncCard = () => Sync.state === 'out' ? `<button class="add synccard" data-a="code">${icon('repeat', 20)}iPhone und iPad verbinden</button>` : Sync.state === 'denied' ? `<div class="card quiet synccard">${SYNC.denied}</div>` : '';
A.code = () => Sheet.open({
  title: 'Verbinden', save: 'Verbinden', body: `<p class="hint">Gib den Geheimcode einmal auf jedem Gerät ein. Danach gleichen sich Kalender, To-dos und Notizen von selbst ab.</p><input class="big" name="code" id="s-code" placeholder="Geheimcode" aria-label="Geheimcode" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go">`,
  onOpen: (f, d) => {
    $('#s-code', d).focus(); const b = $('.sh .b', d), er = $('.err', d);
    f.onsubmit = async e => { e.preventDefault(); if (b.disabled) return; b.disabled = true; er.hidden = true; const m = await Sync.login(f.code.value); b.disabled = false; if (m) { er.textContent = m; er.hidden = false; } else { Sheet.close(); toast('Verbunden'); } };
  }, onSave: () => { }
});
A.unlink = async () => { if (await ask('Dieses Gerät trennen? Die Einträge bleiben hier, werden aber nicht mehr abgeglichen.', [['y', 'Trennen', 'danger']])) { Sheet.close(); await Sync.logout(); toast('Gerät getrennt'); } };
Sync.onState = () => { const d = $('#d-sync'); if (d) d.innerHTML = syncInfo(); if (view === 'heute') render(); };
// Änderungen vom anderen Gerät anzeigen, ohne beim Tippen oder Zeichnen zu stören
let news = new Set(), newsT = 0;
Sync.onRemote = keys => { keys.forEach(k => news.add(k)); clearTimeout(newsT); newsT = setTimeout(showNews, 120); };
function showNews() {
  if (!news.size) return;
  const inBook = view === 'notizen' && Note.book, el = document.activeElement;
  if (inBook ? Pad.busy() : el?.closest?.('#view') && /^(INPUT|TEXTAREA)$/.test(el.tagName) && el.value) { newsT = setTimeout(showNews, 700); return; }
  const k = news; news = new Set();
  if (k.has('settings/main')) { applyDesign(); drawNav(); }
  if (inBook && Store.get('books', Note.book) && ![...k].some(x => x.startsWith('pages/'))) return;
  const y = $('#desk')?.scrollTop ?? 0; if (inBook) { Note.undo = []; Note.redo = []; }
  Note.remote = true; try { render(); } finally { Note.remote = false; } const d = $('#desk'); if (d) d.scrollTop = y;
}
function drawNav() {
  $('#nav').innerHTML = `<div class="brand">daily</div>${NAV.map(([v, l]) => `<a href="#${v}" ${v === view ? 'aria-current="page"' : ''}>${icon(v, 24)}<span>${l}</span></a>`).join('')}${plant('sprig', 'np')}<button class="dz" data-a="design" aria-label="Design ändern">${icon('leaf', 20)}<span>Design ändern</span></button>`;
}
function render() {
  const v = $('#view'), key = view + (view === 'notizen' ? Note.book || '' : ''), y = v.dataset.k === key ? v.scrollTop : 0;
  document.body.classList.toggle('editing', view === 'notizen' && !!Note.book && !!Store.get('books', Note.book));
  v.className = 'v-' + view; v.innerHTML = Views[view](); v.dataset.k = key; Views[view].after?.(); v.scrollTop = y;
}
function go(v, force) {
  if (v === view && !force) { if (v === 'notizen' && Note.book) return A.closeBook(); $('#view').scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (view === 'notizen') Pad.flush();
  if (v !== 'notizen') { Pad.drop(); }
  view = v; if (location.hash !== '#' + v) try { history.replaceState(null, '', '#' + v); } catch { }
  drawNav(); render();
}
document.addEventListener('click', e => {
  const n = e.target.closest('#nav a'); if (n) { e.preventDefault(); if (n.hash === '#notizen' && view !== 'notizen') Note.book = null; return go(n.hash.slice(1)); }
  const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b, e);
});
// Knöpfe der Schreibleiste dürfen dem Text nicht den Cursor nehmen
document.addEventListener('mousedown', e => { if (e.target.closest('[data-a=fmt]')) e.preventDefault(); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (Views[h] && h !== view) go(h); });

const OPT = {
  green: ['Grün', [['sage', 'Salbei'], ['forest', 'Waldgrün']]], metal: ['Details', [['gold', 'Gold'], ['silver', 'Silber']]],
  font: ['Schrift', [['elegant', '<b class="fe">Elegant</b>'], ['script', '<b class="fs">Geschwungen</b>'], ['modern', '<b class="fm">Modern</b>']]],
  plants: ['Pflanzen', [['wc', 'Aquarell'], ['li', 'Feine Linien']]], amount: ['Menge', [['dezent', 'Dezent'], ['deutlich', 'Deutlich']]]
};
A.design = () => {
  const s = Store.settings();
  Sheet.open({
    title: 'Design', body: `${Object.entries(OPT).map(([k, [l, o]]) => field(l, k === 'green' || k === 'metal'
      ? `<div class="chipsel">${o.map(([v, n]) => `<label><input type="radio" name="${k}" value="${v}" ${s[k] === v ? 'checked' : ''}><span><i class="d-${v}"></i>${n}</span></label>`).join('')}</div>` : seg(k, s[k], o))).join('')}
<hr>${field('Dein Name', `<input name="name" aria-label="Dein Name" value="${esc(s.name)}" autocomplete="off" maxlength="30" enterkeyhint="done">`)}
<label class="sws"><span>Aufgaben im Kalender zeigen</span><input type="checkbox" name="tasksInCal" ${s.tasksInCal ? 'checked' : ''}><i></i></label>
<button type="button" class="btn" id="d-cats">${icon('kalender', 19)}Kategorien bearbeiten</button>
<hr><div id="d-sync">${syncInfo()}</div>`,
    onOpen: (f, d) => {
      const upd = () => { Store.set({ ...Object.fromEntries(Object.keys(OPT).map(k => [k, f.elements[k].value])), name: f.elements['name'].value.trim(), tasksInCal: f.elements.tasksInCal.checked }); applyDesign(); drawNav(); Pad.flush(); render(); };
      f.onchange = upd; $('#d-cats', d).onclick = () => { upd(); catSheet(); };
    }
  });
};
A.cats = () => catSheet();
function catSheet() {
  const row = c => `<div class="cat" data-c="${c.id}"><div class="se"><input name="n" value="${esc(c.name)}" aria-label="Name der Kategorie" placeholder="Name" maxlength="30" autocomplete="off"><button type="button" class="ib" data-rm aria-label="Kategorie entfernen">${icon('x', 18)}</button></div>${swatches('c-' + c.id, c.color)}</div>`;
  Sheet.open({
    title: 'Kategorien', body: `<div id="cats">${Store.settings().cats.map(row).join('')}</div><button type="button" class="add" id="c-add">${icon('plus', 18)}Neue Kategorie</button>`,
    onOpen: (f, d) => {
      $('#c-add', d).onclick = () => { $('#cats', d).insertAdjacentHTML('beforeend', row(newCat($$('.cat input[type=radio]:checked', d).map(i => i.value)))); $('#cats', d).lastElementChild.querySelector('input').focus(); };
      $('#cats', d).onclick = e => e.target.closest('[data-rm]')?.closest('.cat').remove();
    },
    onSave: (_, f) => {
      const cats = $$('.cat', f).map(r => ({ id: r.dataset.c, name: $('input[name=n]', r).value.trim(), color: $('input[type=radio]:checked', r)?.value ?? COLORS[0][0] })).filter(c => c.name);
      if (!cats.length) return 'Behalte mindestens eine Kategorie.'; Store.set({ cats }); render();
    }
  });
}
(async () => {
  let warned = 0; Store.onError = () => warned++ || toast('Achtung: Hier kann gerade nichts gespeichert werden');
  await Store.init(); applyDesign();
  Store.onWrite = Sync.touch; Store.onPhoto = Sync.photo;
  const h = location.hash.slice(1); if (Views[h]) view = h;
  drawNav(); render();
  Sync.init();
  let day = D.today(); // neuer Tag, während die App offen ist
  const tick = () => { if (D.today() !== day) { day = D.today(); Cal.sel = day; Cal.month = day.slice(0, 7) + '-01'; if (view !== 'notizen' && !$('dialog[open]')) render(); } };
  setInterval(tick, 60000); document.addEventListener('visibilitychange', tick);
})();
