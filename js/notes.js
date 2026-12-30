// Notizbücher. Eine Seite hat feste Maße (520 Einheiten breit) und wird passend zum Gerät
// skaliert, damit Text, Fotos und Handschrift auf iPhone und iPad gleich liegen.
const PW = 520, PH = 750, LINE = 30;
const Note = { book: null, page: null, mode: 'type', tool: 'pen', color: '#26372F', width: 1, finger: true, q: '', undo: [], redo: [] };
const COVERS = [['acc', 'sprig'], ['white', 'wreath'], ['soft', 'swag'], ['acc', 'wreath'], ['white', 'swag'], ['soft', 'sprig']];
const PAPERS = [['blank', 'Blanko'], ['lined', 'Liniert'], ['grid', 'Kariert'], ['dots', 'Gepunktet']];
const cover = (b, extra = '') => { const [bg, p] = COVERS[b.cover] ?? COVERS[0]; return `<span class="cover ${bg} c-${p}" ${extra}>${plant(p, 'cp', bg === 'acc')}<span class="ct">${esc(b.title)}</span></span>`; };
const pagesOf = id => Store.all('pages').filter(p => p.book === id).sort((a, b) => a.made - b.made);
const bookCard = b => { const n = pagesOf(b.id).length; return `<button class="book" data-a="openBook" data-id="${b.id}">${cover(b)}<small>${n === 1 ? '1 Seite' : n + ' Seiten'}</small></button>`; };
const plain = html => { const d = new DOMParser().parseFromString((html || '').replace(/<\/?(div|p|li|h2)>|<br>/g, ' $&'), 'text/html'); return d.body.textContent.replace(/\s+/g, ' ').trim(); };

Views.notizen = () => {
  if (Note.book && Store.get('books', Note.book)) return editor();
  Note.book = null; const bs = Store.all('books').sort((a, b) => a.made - b.made);
  if (!bs.length) return header('Notizen') + empty('sprig', 'Noch kein Notizbuch', 'Such dir ein Cover und ein Papier aus und schreib los.', `<button class="btn prim" data-a="newBook">${icon('plus', 20)}Neues Notizbuch</button>`);
  return header('Notizen') + `<label class="search">${icon('search', 20)}<input id="q" type="search" placeholder="In allen Notizen suchen" aria-label="In allen Notizen suchen" value="${esc(Note.q)}" autocomplete="off" enterkeyhint="search"></label><div id="nres">${noteList(bs)}</div>`;
};
function noteList(bs) {
  const q = Note.q.trim().toLowerCase();
  if (!q) return `<div class="books">${bs.map(bookCard).join('')}<button class="book new" data-a="newBook"><span class="cover">${icon('plus', 28)}Neues Notizbuch</span></button></div>`;
  const hits = [];
  for (const b of bs) {
    if (b.title.toLowerCase().includes(q)) hits.push(`<button class="row" data-a="openBook" data-id="${b.id}"><span class="rt"><b>${esc(b.title)}</b><small>Notizbuch</small></span></button>`);
    pagesOf(b.id).forEach((p, i) => {
      const t = plain(p.html), at = t.toLowerCase().indexOf(q); if (at < 0) return;
      const a = at > 30 ? t.indexOf(' ', at - 30) + 1 : 0;
      hits.push(`<button class="row" data-a="openBook" data-id="${b.id}" data-page="${p.id}"><span class="rt"><b>${a ? '… ' : ''}${esc(t.slice(a, at))}<mark>${esc(t.slice(at, at + q.length))}</mark>${esc(t.slice(at + q.length, at + 60))}</b><small>${esc(b.title)}, Seite ${i + 1}</small></span></button>`);
    });
  }
  return hits.length ? `<div class="card">${hits.join('')}</div>` : '<div class="card quiet">Nichts gefunden. Handschrift kann die Suche nicht lesen.</div>';
}
A.openBook = el => { const b = structuredClone(Store.get('books', el.dataset.id)); b.used = Date.now(); Store.put('books', b); Note.book = b.id; const ps = pagesOf(b.id); Note.page = el.dataset.page || (ps.some(p => p.id === b.last) ? b.last : ps[0]?.id); Note.undo = []; Note.redo = []; go('notizen', true); };
A.newBook = () => bookSheet({ title: '', cover: 0, paper: 'lined' });
A.editBook = () => bookSheet(structuredClone(Store.get('books', Note.book)));
function bookSheet(b) {
  const isNew = !b.id;
  Sheet.open({
    title: isNew ? 'Neues Notizbuch' : 'Notizbuch', body: `<input class="big" name="title" id="b-title" placeholder="Titel" aria-label="Titel" value="${esc(b.title)}" maxlength="40" autocomplete="off" enterkeyhint="done">
${field('Cover', `<div class="covers">${COVERS.map((_, i) => `<label><input type="radio" name="cover" value="${i}" ${i === b.cover ? 'checked' : ''} aria-label="Cover ${i + 1}">${cover({ title: '', cover: i })}</label>`).join('')}</div>`)}
${field(isNew ? 'Papier' : 'Papier für neue Seiten', `<div class="papers">${PAPERS.map(([v, l]) => `<label><input type="radio" name="paper" value="${v}" ${v === b.paper ? 'checked' : ''}><i class="paper ${v}"></i><span>${l}</span></label>`).join('')}</div>`)}
${isNew ? '' : `<button type="button" class="btn danger" id="b-del">${icon('trash', 19)}Notizbuch löschen</button>`}`,
    onOpen: (f, d) => {
      if (isNew) $('#b-title', d).focus();
      const x = $('#b-del', d); if (x) x.onclick = async () => {
        const ps = pagesOf(b.id); if (!await ask(`„${b.title}“ mit ${ps.length === 1 ? 'einer Seite' : ps.length + ' Seiten'} endgültig löschen?`, [['y', 'Endgültig löschen', 'danger']])) return;
        Pad.drop(); Sheet.close(); for (const p of ps) { (p.imgs || []).forEach(i => Store.delPhoto(i.photo)); Store.del('pages', p.id); } Store.del('books', b.id); Note.book = null; render(); toast('Notizbuch gelöscht');
      };
    },
    onSave: fd => {
      const title = fd.get('title').trim(); if (!title) return 'Gib dem Notizbuch noch einen Titel.';
      const o = Store.put('books', { made: Date.now(), ...b, title, cover: +fd.get('cover'), paper: fd.get('paper'), used: Date.now() });
      if (isNew) { Note.book = o.id; Note.page = newPage(o).id; Note.mode = 'type'; go('notizen', true); } else { Pad.flush(); render(); }
    }
  });
}
const newPage = b => Store.put('pages', { book: b.id, made: Date.now(), paper: b.paper, size: 'm', html: '', strokes: [], imgs: [] });

/* ---------- Seite ---------- */
const TOOLS = [['pen', 'pen', 'Stift'], ['ink', 'ink', 'Füller'], ['marker', 'marker', 'Textmarker'], ['eraser', 'eraser', 'Radierer']];
const INKS = [['#26372F', 'Schwarz'], ['#4F7263', 'Grün'], ['#B98F45', 'Gold'], ['#B5838D', 'Altrosa'], ['#3F6C94', 'Blau'], ['#A2402F', 'Rot']];
function editor() {
  const b = Store.get('books', Note.book), ps = pagesOf(b.id); if (!ps.length) ps.push(newPage(b));
  let i = ps.findIndex(p => p.id === Note.page); if (i < 0) i = 0; const p = ps[i]; Note.page = p.id;
  const draw = Note.mode === 'draw';
  return `<div class="ed ${draw ? 'drawing' : ''}"><div class="eh">${ibtn('closeBook', 'left', 'Zurück zu den Notizbüchern')}<h1>${esc(b.title)}</h1>${ibtn('pageMenu', 'more', 'Seite und Notizbuch')}</div>
<div class="tools"><div class="seg md"><button data-a="mode" data-v="type" aria-pressed="${!draw}">${icon('text', 19)}Tippen</button><button data-a="mode" data-v="draw" aria-pressed="${draw}">${icon('pen', 19)}Zeichnen</button></div>
${draw ? `<div class="tg">${TOOLS.map(([v, ic, l]) => `<button class="ib" data-a="tool" data-v="${v}" aria-label="${l}" title="${l}" aria-pressed="${Note.tool === v}">${icon(ic)}</button>`).join('')}</div>
<div class="tg">${ibtn('undoInk', 'undo', 'Rückgängig')}${ibtn('redoInk', 'redo', 'Wiederholen')}<button class="ib" data-a="finger" aria-label="Mit dem Finger zeichnen" title="Mit dem Finger zeichnen" aria-pressed="${Note.finger}">${icon('hand')}</button></div>
${Note.tool === 'eraser' ? '' : `<div class="tg inks">${INKS.map(([c, l]) => `<button data-a="ink" data-v="${c}" aria-label="${l}" aria-pressed="${Note.color === c}"><i style="background:${c}"></i></button>`).join('')}</div><div class="tg wds">${['Dünn', 'Mittel', 'Dick'].map((l, w) => `<button data-a="wd" data-v="${w}" aria-label="${l}" aria-pressed="${Note.width === w}"><i style="width:${5 + w * 5}px;height:${5 + w * 5}px"></i></button>`).join('')}</div>`}`
    : `<div class="tg"><button class="ib tb" data-a="fmt" data-v="h2" aria-label="Überschrift" title="Überschrift">H</button><button class="ib tb" data-a="fmt" data-v="bold" aria-label="Fett" title="Fett"><b>F</b></button>${ibtn('fmt', 'list', 'Liste', 'data-v="list"')}</div><div class="tg"><label class="ib" title="Foto einfügen">${icon('photo')}<input type="file" id="photo" accept="image/*" aria-label="Foto einfügen"></label></div>`}</div>
<div class="desk" id="desk"><div class="pgbox" id="pgbox"><div class="page paper ${p.paper} s-${p.size || 'm'}" id="page"><div id="txt" contenteditable="${!draw}" role="textbox" aria-multiline="true" aria-label="Text der Seite" data-ph="${p.strokes?.length || p.imgs?.length ? '' : 'Schreib los …'}">${clean(p.html)}</div><div id="imgs"></div></div><canvas id="ink"></canvas><canvas id="live"></canvas></div></div>
<div class="pn">${ibtn('turn', 'left', 'Vorige Seite', `data-n="-1" ${i ? '' : 'disabled'}`)}<span>Seite ${i + 1} von ${ps.length}</span>${i < ps.length - 1 ? ibtn('turn', 'right', 'Nächste Seite', 'data-n="1"') : ''}<button class="btn" data-a="addPage">${icon('plus', 18)}Neue Seite</button></div></div>`;
}
Views.notizen.after = () => {
  const q = $('#q'); if (q) q.oninput = () => { Note.q = q.value; $('#nres').innerHTML = noteList(Store.all('books').sort((a, b) => a.made - b.made)); };
  if ($('#page')) Pad.mount(); else Pad.drop();
};
// Erlaubt nur einfache Textformate; alles andere fällt weg.
function clean(html) {
  const OK = { DIV: 1, P: 1, BR: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, H2: 1, UL: 1, OL: 1, LI: 1 };
  const walk = n => [...n.childNodes].map(c => c.nodeType === 3 ? esc(c.data) : c.nodeType !== 1 || /^(SCRIPT|STYLE|TEMPLATE)$/.test(c.tagName) ? '' : c.tagName === 'BR' ? '<br>' : OK[c.tagName] ? `<${c.tagName.toLowerCase()}>${walk(c)}</${c.tagName.toLowerCase()}>` : walk(c)).join('');
  return walk(new DOMParser().parseFromString(html || '', 'text/html').body);
}

const Pad = (() => {
  let p = null, scale = 1, dpr = 1, H = PH, timer = 0, cur = null, sel = null, ro = null;
  const save = () => { clearTimeout(timer); timer = setTimeout(flush, 500); };
  function flush() { if (!timer || !p) return; clearTimeout(timer); timer = 0; const t = $('#txt'); if (t && $('#page')) p.html = clean(t.innerHTML); if (Store.get('pages', p.id)) Store.put('pages', p); }
  function drop() { clearTimeout(timer); timer = 0; p = null; ro?.disconnect(); ro = null; }
  const maxY = () => Math.max(0, ...(p.strokes || []).map(s => { let m = 0; for (let i = 1; i < s.p.length; i += 3) m = Math.max(m, s.p[i]); return m / 10 + 30; }), ...(p.imgs || []).map(i => i.y + i.h + 20));
  function layout() {
    const box = $('#pgbox'), desk = $('#desk'); if (!box || !p) return;
    const w = Math.min(desk.clientWidth - (desk.clientWidth > 600 ? 48 : 20), 740);
    const h = Math.max(PH, Math.ceil(Math.max($('#txt').offsetHeight, maxY()) / LINE) * LINE);
    const s = w / PW, r = Math.min(devicePixelRatio || 1, Math.sqrt(12e6 / (w * h * s)));
    if (s === scale && h === H && box.dataset.ok) return;
    scale = s; H = h; dpr = r; box.dataset.ok = 1; box.style.cssText = `width:${w}px;height:${h * s}px`;
    $('#page').style.cssText = `height:${h}px;transform:scale(${s})`;
    for (const c of [$('#ink'), $('#live')]) { c.width = Math.round(w * dpr); c.height = Math.round(h * s * dpr); }
    redraw();
  }
  const ctxOf = id => { const c = $(id).getContext('2d'), k = scale * dpr; c.setTransform(k, 0, 0, k, 0, 0); c.lineCap = c.lineJoin = 'round'; return c; };
  const W = { pen: [1.4, 2.4, 4], ink: [2, 3.4, 5.5], marker: [10, 15, 22] };
  function stroke(c, s) {
    const a = s.p, n = a.length / 3, w = W[s.t][s.w]; if (!n) return; c.strokeStyle = c.fillStyle = s.c;
    const X = i => a[i * 3] / 10, Y = i => a[i * 3 + 1] / 10, P = i => a[i * 3 + 2] / 100;
    if (s.t === 'marker') { c.save(); c.globalAlpha = .3; c.lineWidth = w; c.beginPath(); c.moveTo(X(0), Y(0)); for (let i = 1; i < n; i++) c.quadraticCurveTo(X(i - 1), Y(i - 1), (X(i - 1) + X(i)) / 2, (Y(i - 1) + Y(i)) / 2); c.lineTo(X(n - 1) + .01, Y(n - 1)); c.stroke(); c.restore(); return; }
    const lw = i => s.t === 'ink' ? w * (.25 + 1.3 * P(i)) : w * (.75 + .5 * P(i));
    if (n === 1) { c.beginPath(); c.arc(X(0), Y(0), lw(0) / 2, 0, 7); c.fill(); return; }
    let px = X(0), py = Y(0);
    for (let i = 1; i < n; i++) { const mx = (X(i - 1) + X(i)) / 2, my = (Y(i - 1) + Y(i)) / 2; c.lineWidth = lw(i); c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(X(i - 1), Y(i - 1), mx, my); c.stroke(); px = mx; py = my; }
    c.beginPath(); c.moveTo(px, py); c.lineTo(X(n - 1), Y(n - 1)); c.stroke();
  }
  function wipe(id) { const c = $(id); c.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); c.getContext('2d').clearRect(0, 0, c.width, c.height); }
  function redraw() { if (!$('#ink') || !p) return; wipe('#ink'); wipe('#live'); const c = ctxOf('#ink'); for (const s of p.strokes) stroke(c, s); }
  const at = e => { const r = $('#live').getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; };
  const can = e => e.pointerType !== 'touch' || Note.finger;
  function erase(x, y) {
    const R = 9, hit = s => { const a = s.p, r = R + W[s.t][s.w] / 2; for (let i = 0; i < a.length; i += 3) { const x1 = a[i] / 10, y1 = a[i + 1] / 10, x2 = (a[i + 3] ?? a[i]) / 10, y2 = (a[i + 4] ?? a[i + 1]) / 10, dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - x1 - t * dx, y - y1 - t * dy) < r) return true; } return false; };
    const out = p.strokes.filter(hit); if (!out.length) return; cur.rem.push(...out); p.strokes = p.strokes.filter(s => !out.includes(s)); redraw();
  }
  function down(e) {
    if (Note.mode !== 'draw' || cur || (e.pointerType === 'mouse' && e.button)) return;
    if (e.pointerType === 'pen' && !Note.pen) { Note.pen = true; Note.finger = false; $('[data-a=finger]')?.setAttribute('aria-pressed', 'false'); } // Stift erkannt: Finger scrollt ab jetzt
    if (!can(e)) return; e.preventDefault(); try { $('#live').setPointerCapture(e.pointerId); } catch { }
    const [x, y] = at(e);
    if (Note.tool === 'eraser') { cur = { id: e.pointerId, rem: [], at: [x, y] }; erase(x, y); return; }
    cur = { id: e.pointerId, s: { t: Note.tool, c: Note.color, w: Note.width, p: [] } }; push(e); live();
  }
  function push(e) {
    const [x, y] = at(e), a = cur.s.p, n = a.length; const pr = e.pointerType === 'pen' ? e.pressure || .3 : .5;
    if (n && Math.hypot(a[n - 3] / 10 - x, a[n - 2] / 10 - y) < .7) return;
    a.push(Math.round(Math.max(0, Math.min(PW, x)) * 10), Math.round(Math.max(0, Math.min(H, y)) * 10), Math.round((n ? pr * .5 + a[n - 1] / 200 : pr) * 100));
  }
  const live = () => { wipe('#live'); stroke(ctxOf('#live'), cur.s); };
  function move(e) {
    if (!cur || e.pointerId !== cur.id) return; e.preventDefault(); const list = e.getCoalescedEvents?.() ?? []; const ev = list.length ? list : [e];
    if (cur.rem) for (const q of ev) { const [x, y] = at(q), [a, b] = cur.at, n = Math.ceil(Math.hypot(x - a, y - b) / 6) || 1; for (let i = 1; i <= n; i++) erase(a + (x - a) * i / n, b + (y - b) * i / n); cur.at = [x, y]; } else { ev.forEach(push); live(); }
  }
  function up(e) {
    if (!cur || e.pointerId !== cur.id) return; const c = cur; cur = null;
    if (e.type === 'pointercancel' && c.s) { wipe('#live'); return; }
    if (c.s) { p.strokes.push(c.s); stroke(ctxOf('#ink'), c.s); wipe('#live'); hist({ add: [c.s], rem: [] }); layout(); } else if (c.rem.length) hist({ add: [], rem: c.rem });
    save();
  }
  function hist(h) { Note.undo.push(h); if (Note.undo.length > 100) Note.undo.shift(); Note.redo = []; }
  function step(from, to, add, rem) { const h = Note[from].pop(); if (!h) return; p.strokes = p.strokes.filter(s => !h[rem].includes(s)).concat(h[add]); Note[to].push(h); redraw(); save(); }

  async function drawImgs() {
    const me = p, box = $('#imgs'); if (!box) return;
    box.innerHTML = (p.imgs || []).map(i => `<div class="im" data-i="${i.id}" style="left:${i.x}px;top:${i.y}px;width:${i.w}px;height:${i.h}px"><img alt="Foto" draggable="false"><button class="ix" aria-label="Foto entfernen">${icon('x', 16)}</button><span class="ir"></span></div>`).join('');
    for (const i of p.imgs || []) { const d = await Store.photo(i.photo); if (p !== me) return; const im = $(`[data-i="${i.id}"] img`); if (im && d) im.src = d; }
  }
  const pick = el => { $$('.im.on').forEach(x => x.classList.remove('on')); sel = el; el?.classList.add('on'); };
  function imgDown(e) {
    const el = e.target.closest('.im'); if (!el || Note.mode === 'draw') return; const i = p.imgs.find(x => x.id === el.dataset.i);
    if (e.target.closest('.ix')) return;
    if (sel !== el) { if (e.pointerType === 'mouse') pick(el); else { el.onclick = () => { pick(el); el.onclick = null; }; return; } }
    e.preventDefault(); $('#txt').blur(); const rs = !!e.target.closest('.ir'), x0 = e.clientX, y0 = e.clientY, o = { ...i }; el.setPointerCapture(e.pointerId);
    el.onpointermove = m => {
      const dx = (m.clientX - x0) / scale, dy = (m.clientY - y0) / scale;
      if (rs) { i.w = Math.round(Math.max(60, Math.min(PW - i.x, o.w + dx))); i.h = Math.round(i.w * o.h / o.w); } else { i.x = Math.round(Math.max(0, Math.min(PW - i.w, o.x + dx))); i.y = Math.round(Math.max(0, o.y + dy)); }
      el.style.cssText = `left:${i.x}px;top:${i.y}px;width:${i.w}px;height:${i.h}px`;
    };
    el.onpointerup = el.onpointercancel = () => { el.onpointermove = el.onpointerup = el.onpointercancel = null; layout(); save(); };
  }
  function removeImg(el) {
    const i = p.imgs.find(x => x.id === el.dataset.i), pg = p; p.imgs = p.imgs.filter(x => x !== i); sel = null; drawImgs(); save(); let back = false;
    toast('Foto entfernt', () => { back = true; pg.imgs.push(i); Store.put('pages', pg); if (p === pg) { drawImgs(); layout(); } });
    setTimeout(() => { if (!back) Store.delPhoto(i.photo); }, 7000);
  }
  const textEnd = () => { const t = $('#txt'); if (!t.textContent.trim()) return 0; const r = document.createRange(); r.selectNodeContents(t); return Math.round((r.getBoundingClientRect().bottom - t.getBoundingClientRect().top) / scale); };
  async function addPhoto(file) {
    if (!file) return;
    try {
      const url = URL.createObjectURL(file), im = new Image(); im.src = url; await im.decode();
      let k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), data, q = .82; const c = document.createElement('canvas');
      do { c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); data = c.toDataURL('image/jpeg', q); k *= .8; q = .75; } while (data.length > 7e5);
      URL.revokeObjectURL(url); const photo = await Store.putPhoto(data), w = Math.min(300, c.width), h = Math.round(w * c.height / c.width), d = $('#desk');
      const i = { id: Store.id(), photo, x: Math.round((PW - w) / 2), y: Math.max(20, textEnd() + 12, Math.round((d.scrollTop - 10) / scale)), w, h };
      (p.imgs ??= []).push(i); await drawImgs(); pick($(`[data-i="${i.id}"]`)); layout(); save();
    } catch (e) { console.error(e); toast('Dieses Bild lässt sich nicht öffnen'); }
  }
  function mount() {
    if (!p || p.id !== Note.page) sel = null;
    p = structuredClone(Store.get('pages', Note.page)); p.strokes ??= []; p.imgs ??= []; cur = null; H = 0;
    const b = Store.get('books', Note.book); if (b.last !== p.id && !Note.remote) Store.put('books', { ...b, last: p.id });
    const t = $('#txt'), l = $('#live');
    t.oninput = () => { if (t.innerHTML === '<br>') t.innerHTML = ''; layout(); save(); };
    t.onpaste = e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); };
    t.onfocus = () => pick(null);
    l.onpointerdown = down; l.onpointermove = move; l.onpointerup = l.onpointercancel = up;
    // Safari scrollt sonst auch mit dem Pencil
    const stop = e => { if (Note.mode === 'draw' && (Note.finger || [...e.changedTouches].some(q => q.touchType === 'stylus'))) e.preventDefault(); };
    l.addEventListener('touchstart', stop, { passive: false }); l.addEventListener('touchmove', stop, { passive: false });
    $('#imgs').onpointerdown = imgDown; $('#imgs').addEventListener('click', e => { const x = e.target.closest('.ix'); if (x) removeImg(x.closest('.im')); });
    const ph = $('#photo'); if (ph) ph.onchange = () => { addPhoto(ph.files[0]); ph.value = ''; };
    ro?.disconnect(); ro = new ResizeObserver(layout); ro.observe($('#desk')); layout(); drawImgs(); document.fonts?.ready.then(layout);
  }
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  return { mount, drop, flush, busy: () => !!(timer || cur), redraw, undo: () => step('undo', 'redo', 'rem', 'add'), redo: () => step('redo', 'undo', 'add', 'rem') };
})();

const rerender = () => { const y = $('#desk')?.scrollTop ?? 0; Pad.flush(); render(); const d = $('#desk'); if (d) d.scrollTop = y; };
A.closeBook = () => { Pad.flush(); Pad.drop(); Note.book = null; render(); };
A.mode = el => { if (Note.mode === el.dataset.v) return; Note.mode = el.dataset.v; rerender(); };
A.tool = el => { Note.tool = el.dataset.v; rerender(); };
A.ink = el => { Note.color = el.dataset.v; $$('.inks button').forEach(b => b.setAttribute('aria-pressed', b === el)); };
A.wd = el => { Note.width = +el.dataset.v; $$('.wds button').forEach(b => b.setAttribute('aria-pressed', b === el)); };
A.finger = el => { Note.finger = !Note.finger; el.setAttribute('aria-pressed', Note.finger); toast(Note.finger ? 'Finger zeichnet' : 'Finger scrollt, Pencil zeichnet'); };
A.undoInk = () => Pad.undo(); A.redoInk = () => Pad.redo();
A.fmt = el => {
  const t = $('#txt'); if (!t.contains(getSelection().anchorNode)) t.focus(); const v = el.dataset.v;
  if (v === 'bold') document.execCommand('bold'); else if (v === 'list') document.execCommand('insertUnorderedList');
  else document.execCommand('formatBlock', false, getSelection().anchorNode?.parentElement?.closest('#txt h2') ? 'div' : 'h2');
  t.dispatchEvent(new Event('input'));
};
const toPage = id => { Pad.flush(); Note.page = id; Note.undo = []; Note.redo = []; render(); };
A.turn = el => { const ps = pagesOf(Note.book), i = ps.findIndex(p => p.id === Note.page) + +el.dataset.n; if (ps[i]) toPage(ps[i].id); };
A.addPage = () => toPage(newPage(Store.get('books', Note.book)).id);
A.pageMenu = () => {
  Pad.flush(); const p = structuredClone(Store.get('pages', Note.page)), ps = pagesOf(Note.book);
  Sheet.open({
    title: 'Seite', body: `${field('Papier', `<div class="papers">${PAPERS.map(([v, l]) => `<label><input type="radio" name="paper" value="${v}" ${v === p.paper ? 'checked' : ''}><i class="paper ${v}"></i><span>${l}</span></label>`).join('')}</div>`)}
${field('Textgröße', seg('size', p.size || 'm', [['s', 'Klein'], ['m', 'Mittel'], ['l', 'Groß']]))}
<button type="button" class="btn" id="p-book">${icon('notizen', 19)}Titel und Cover ändern</button>
<button type="button" class="btn danger" id="p-del">${icon('trash', 19)}Diese Seite löschen</button>`,
    onOpen: (f, d) => {
      f.onchange = () => { p.paper = f.paper.value; p.size = f.size.value; Store.put('pages', { ...Store.get('pages', p.id), paper: p.paper, size: p.size }); render(); };
      $('#p-book', d).onclick = () => { Sheet.close(); A.editBook(); };
      $('#p-del', d).onclick = async () => {
        if (!await ask('Diese Seite endgültig löschen?', [['y', 'Löschen', 'danger']])) return; const i = ps.findIndex(q => q.id === p.id);
        Pad.drop(); Sheet.close(); (p.imgs || []).forEach(q => Store.delPhoto(q.photo)); Store.del('pages', p.id); Note.page = (ps[i + 1] ?? ps[i - 1])?.id; Note.undo = []; Note.redo = []; render();
      };
    }
  });
};
