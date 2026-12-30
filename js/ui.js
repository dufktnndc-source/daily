// Gemeinsame Bausteine: Icons, Pflanzen, Dialoge, Meldungen.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICONS = {
  heute: '<path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/><circle cx="12" cy="12" r="4"/>',
  kalender: '<rect x="3.5" y="5" width="17" height="15.500" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  todos: '<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M12 7h9M12 17h9"/>',
  notizen: '<path d="M6 3.500h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6zM6 3.500v17M10 8h5M10 11.500h5"/>',
  leaf: '<path d="M20 4C10 4 5 9 5 15c0 2 1 4 1 4s8 1 11-4c2-3.500 3-7 3-11zM4 21C6 15 10 11 15 9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', left: '<path d="M14.500 5.500 8 12l6.500 6.500"/>', right: '<path d="M9.500 5.500 16 12l-6.500 6.500"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', repeat: '<path d="M4 11a7 7 0 0 1 12-4l3 3M19 5v5h-5M20 13a7 7 0 0 1-12 4l-3-3M5 19v-5h5"/>',
  check: '<path d="m6 12.500 4 4 8-9"/>', flag: '<path d="M6 21V4h11l-2 4 2 4H6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', more: '<circle cx="5.500" cy="12" r=".9"/><circle cx="12" cy="12" r=".9"/><circle cx="18.500" cy="12" r=".9"/>',
  trash: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10 11v5.500M14 11v5.500"/>', pin: '<path d="M12 21s6.500-6 6.500-11a6.500 6.500 0 0 0-13 0c0 5 6.500 11 6.500 11z"/><circle cx="12" cy="10" r="2.300"/>',
  text: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>', pen: '<path d="m4 20 1-4.500L16.500 4 20 7.500 8.500 19zM14 6.500 17.500 10"/>', ink: '<path d="M12 21v-7M12 21 6.500 11 9 3h6l2.500 8z"/><circle cx="12" cy="12.500" r="1.300"/>',
  marker: '<path d="m9 14.500-1.500 4.500 5-1M9 14.500l8-10 4 3.500-8.500 10zM3 21h8"/>', eraser: '<path d="m9 19-5-5L14 4l6 6-9 9zM8.500 9.500l6 6M9 19h11"/>',
  undo: '<path d="M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-4"/>', redo: '<path d="m16 5 4 4-4 4M20 9H10a5.500 5.500 0 0 0 0 11h4"/>', photo: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><circle cx="9" cy="10" r="1.700"/><path d="m4 17 5-4 3.500 2.500L16 12l4.500 4"/>',
  hand: '<path d="M8 12V6a1.500 1.500 0 0 1 3 0v5M11 11V4.500a1.500 1.500 0 0 1 3 0V11M14 11V6a1.500 1.500 0 0 1 3 0v8c0 4-2 7-5.500 7-3 0-4.500-1.500-6-4.500L4 13.500a1.500 1.500 0 0 1 2.600-1.400L8 14"/>', list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.500" cy="6" r=".8"/><circle cx="4.500" cy="12" r=".8"/><circle cx="4.500" cy="18" r=".8"/>'
};
const icon = (n, s = 22) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;
const art = (part, pale) => { const s = Store.settings(); return `img/${s.plants}-${pale ? 'pale' : s.green}-${s.metal}-${part}.webp`; };
const plant = (part, cls, pale) => `<img class="plant ${cls}" src="${art(part, pale)}" alt="" draggable="false">`;
const ibtn = (act, ic, label, attr = '', cls = '') => `<button class="ib ${cls}" data-a="${act}" aria-label="${esc(label)}" title="${esc(label)}" ${attr}>${icon(ic)}</button>`;
const isHero = () => Store.settings().amount === 'deutlich';
const header = (title, right = '', sub = '', cls = '') => `<header class="top ${cls}">${plant('corner', 'corner', isHero())}<div class="tt">${sub ? `<p>${sub}</p>` : ''}<h1>${title}</h1></div>${right ? `<div class="tr">${right}</div>` : ''}</header>`;
const inkOn = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b > .3 ? '#17281F' : '#fff'; };
const COLORS = [['#4F7263', 'Salbei'], ['#1F4637', 'Waldgrün'], ['#8FB3A0', 'Mint'], ['#B98F45', 'Gold'], ['#A9763F', 'Bronze'], ['#8E9A9F', 'Silber'], ['#B5838D', 'Altrosa'], ['#6C8EAD', 'Blau'], ['#8A7AA8', 'Lavendel']];
// Eigene Farbe: der Farbwähler des Geräts setzt den Wert des Knopfs daneben
const ownColor = (name, cur, list) => { const own = cur && !list.some(([c]) => c === cur) ? cur : ''; return `<label class="own" title="Eigene Farbe"><input type="radio" name="${name}" value="${own}" ${own ? 'checked' : ''} tabindex="-1" aria-label="Eigene Farbe"><i ${own ? `style="background:${own}"` : ''}></i><input type="color" value="${own || '#C98B6B'}" aria-label="Eigene Farbe wählen"></label>`; };
addEventListener('input', e => {
  if (e.target.type !== 'color') return;
  const l = e.target.closest('.own'), r = $('input[type=radio]', l); r.value = e.target.value.toUpperCase(); r.checked = true; $('i', l).style.background = r.value;
});
const swatches = (name, cur, list = COLORS) => `<div class="sw" role="radiogroup" aria-label="Farbe">${list.map(([c, n]) => `<label title="${n}"><input type="radio" name="${name}" value="${c}" ${c === cur ? 'checked' : ''} aria-label="${n}"><i style="background:${c}"></i></label>`).join('')}${ownColor(name, cur, list)}</div>`;
// Neue Kategorie mit der ersten Farbe, die noch keine andere hat
const newCat = (used = Store.settings().cats.map(c => c.color)) => ({ id: Store.id(), name: '', color: (COLORS.find(([c]) => !used.includes(c)) ?? COLORS[0])[0] });
const seg = (name, cur, opts) => `<div class="seg" role="radiogroup">${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${esc(v)}" ${v === cur ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
const field = (label, html, cls = '') => `<div class="f ${cls}"><span class="fl">${label}</span>${html}</div>`;

// Eingabeblatt. onSave gibt einen Fehlertext zurück oder nichts, dann schließt es.
const Sheet = {
  open({ title, body, save = 'Sichern', onSave, onOpen, wide }) {
    const d = $('#sheet'); if (d.open) d.close();
    d.className = wide ? 'wide' : '';
    d.innerHTML = `<form novalidate><div class="sh"><button type="button" class="tx" data-x>${onSave ? 'Abbrechen' : 'Schließen'}</button><h2>${title}</h2>${onSave ? `<button class="tx b">${save}</button>` : '<span></span>'}</div><p class="err" role="alert" hidden></p><div class="sb">${body}</div></form>`;
    const f = $('form', d);
    $('[data-x]', d).onclick = () => d.close();
    f.onsubmit = e => { e.preventDefault(); if (!onSave) return d.close(); const m = onSave(new FormData(f), f); if (typeof m === 'string') { const p = $('.err', d); p.textContent = m; p.hidden = false; p.scrollIntoView({ block: 'nearest' }); } else d.close(); };
    d.showModal(); onOpen?.(f, d); return d;
  },
  close() { $('#sheet').close(); }
};
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') e.target.close(); });
// Rückfrage mit Knöpfen; liefert den Wert des Knopfs oder null
const ask = (text, buttons) => new Promise(ok => {
  const d = $('#ask'); let val = null;
  d.innerHTML = `<p>${esc(text)}</p>${buttons.map(([v, l, c = '']) => `<button class="btn ${c}" value="${v}">${esc(l)}</button>`).join('')}<button class="btn" value="">Abbrechen</button>`;
  d.onclick = e => { const b = e.target.closest('button'); if (b) { val = b.value || null; d.close(); } else if (e.target === d) d.close(); };
  d.onclose = () => ok(val); d.showModal();
});
let toastT;
function toast(text, undo) {
  const t = $('#toast'); clearTimeout(toastT);
  t.innerHTML = `${icon('check', 20)}<span>${esc(text)}</span>${undo ? '<button>Rückgängig</button>' : ''}`; t.classList.add('on');
  if (undo) $('button', t).onclick = () => { t.classList.remove('on'); undo(); };
  toastT = setTimeout(() => t.classList.remove('on'), undo ? 6000 : 2600);
}
const empty = (part, head, text, btn = '') => `<div class="empty">${plant(part, 'ep')}<h2>${head}</h2><p>${text}</p>${btn}</div>`;
const A = {}, Views = {}; // Aktionen (data-a) und Bereiche
