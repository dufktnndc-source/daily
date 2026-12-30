// Datenspeicher. Alles liegt in Sammlungen aus kleinen Einträgen { id, u: Zeitstempel, del?: 1 }.
// Zurzeit nur auf dem Gerät (IndexedDB). Für den Abgleich zwischen Geräten hängt sich
// später Firebase an Store.onWrite und Store.merge: der neuere Zeitstempel gewinnt.
const Store = (() => {
  const COLS = ['events', 'lists', 'tasks', 'books', 'pages', 'settings'];
  const mem = Object.fromEntries(COLS.map(c => [c, new Map()]));
  const photoMem = new Map();
  let db = null, broken = false;
  const api = { onWrite: null, onError: null };

  const open = () => new Promise((ok, no) => {
    const r = indexedDB.open('daily', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('docs');
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
  });
  const done = tx => new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); });
  async function write(key, val) {
    if (!db) { fail(); return; }
    try { const tx = db.transaction('docs', 'readwrite'); tx.objectStore('docs').put(val, key); await done(tx); }
    catch (e) { console.error(e); fail(); }
  }
  function fail() { broken = true; api.onError?.(); }

  api.init = async () => {
    try {
      db = await open();
      await new Promise((ok, no) => {
        const r = db.transaction('docs').objectStore('docs').openCursor();
        r.onerror = () => no(r.error);
        r.onsuccess = () => {
          const c = r.result; if (!c) return ok();
          const [col, id] = [c.key.slice(0, c.key.indexOf('/')), c.key.slice(c.key.indexOf('/') + 1)];
          if (mem[col]) mem[col].set(id, c.value);
          c.continue();
        };
      });
      navigator.storage?.persist?.().catch(() => {});
    } catch (e) { console.error(e); fail(); }
  };
  api.id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  api.all = col => [...mem[col].values()].filter(x => !x.del);
  api.get = (col, id) => { const x = mem[col].get(id); return x && !x.del ? x : null; };
  api.put = (col, o) => {
    o.id ??= api.id(); o.u = Date.now(); delete o.del;
    mem[col].set(o.id, o); write(col + '/' + o.id, structuredClone(o)); api.onWrite?.(col, o);
    return o;
  };
  api.del = (col, id) => {
    const o = { id, u: Date.now(), del: 1 };
    mem[col].set(id, o); write(col + '/' + id, o); api.onWrite?.(col, o);
  };
  api.merge = (col, o) => {
    const mine = mem[col].get(o.id); if (mine && mine.u >= o.u) return false;
    mem[col].set(o.id, o); write(col + '/' + o.id, o); return true;
  };
  // Fotos bleiben getrennt, damit Seiten klein bleiben und schnell laden.
  api.putPhoto = async data => { const id = api.id(); photoMem.set(id, data); await write('photos/' + id, { id, u: Date.now(), data }); api.onWrite?.('photos', { id, data }); return id; };
  api.photo = async id => {
    if (photoMem.has(id)) return photoMem.get(id);
    if (!db) return null;
    const v = await new Promise(ok => { const r = db.transaction('docs').objectStore('docs').get('photos/' + id); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
    if (v?.data) photoMem.set(id, v.data);
    return v?.data ?? null;
  };
  api.delPhoto = id => { photoMem.delete(id); write('photos/' + id, { id, u: Date.now(), del: 1 }); api.onWrite?.('photos', { id, del: 1 }); };

  const DEFAULTS = {
    name: '', green: 'sage', metal: 'gold', font: 'elegant', plants: 'wc', amount: 'dezent', tasksInCal: true,
    cats: [{ id: 'c1', name: 'Allgemein', color: '#4F7263' }, { id: 'c2', name: 'Freunde', color: '#B98F45' }, { id: 'c3', name: 'Familie', color: '#B5838D' }, { id: 'c4', name: 'Sport', color: '#6C8EAD' }]
  };
  api.settings = () => ({ ...DEFAULTS, ...(mem.settings.get('main') ?? {}) });
  api.set = patch => api.put('settings', { ...api.settings(), ...patch, id: 'main' });
  Object.defineProperty(api, 'broken', { get: () => broken });
  return api;
})();
