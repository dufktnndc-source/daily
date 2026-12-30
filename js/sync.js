// Abgleich zwischen den Geräten über Firebase (Firestore).
// Jeder Eintrag liegt als JSON-Text in users/{uid}/docs/{sammlung_id}, Fotos einzeln in users/{uid}/photos.
// Die Werte in CONFIG sind nicht geheim: Zugriff gibt es nur mit dem Geheimcode, siehe firestore.rules.
const Sync = (() => {
  const CONFIG = { apiKey: 'AIzaSyBgKk70uyE3uRf4PKAyrIjwgTjSfXb1zxM', authDomain: 'daily-39b72.firebaseapp.com', projectId: 'daily-39b72', appId: '1:845064235342:web:c9f7e59f071f13bab5d61f' };
  const LOGIN = 'daily@example.com', ORDER = ['pages', 'books', 'lists', 'events', 'tasks', 'settings'], PART = 7e5;
  let auth = null, fs = null, user = null, root = null, stop = null, timer = 0, retry = 0, pushing = false, saveT = 0, left = 0;
  let st = null; // { uid, cursor, acked: { 'sammlung/id': Zeitstempel } }: was der Server schon kennt
  const api = { state: 'off', onState: null, onRemote: null }; // off, out, busy, ok, offline, denied
  const set = s => { if (s !== api.state) { api.state = s; api.onState?.(s); } };
  const keep = () => { clearTimeout(saveT); saveT = setTimeout(() => st && Store.kv('state', st), 300); };
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.append(s); });

  api.init = async () => {
    try {
      await script('js/vendor/firebase-app-compat.js');
      await Promise.all(['auth', 'firestore'].map(n => script(`js/vendor/firebase-${n}-compat.js`)));
      firebase.initializeApp(CONFIG); auth = firebase.auth(); fs = firebase.firestore();
      auth.onAuthStateChanged(u => u ? start(u) : halt());
    } catch (e) { console.error(e); set('offline'); }
  };
  api.login = async code => {
    if (!auth) return 'Keine Verbindung. Prüfe das Internet und lade die App neu.';
    try { await auth.signInWithEmailAndPassword(LOGIN, code.trim()); }
    catch (e) {
      return { 'auth/invalid-credential': 'Der Code stimmt nicht.', 'auth/wrong-password': 'Der Code stimmt nicht.', 'auth/user-not-found': 'Der Code stimmt nicht.', 'auth/missing-password': 'Gib den Geheimcode ein.', 'auth/too-many-requests': 'Zu viele Versuche. Warte ein paar Minuten.', 'auth/network-request-failed': 'Keine Verbindung zum Internet.' }[e.code] ?? `Das hat nicht geklappt (${e.code || e.message}).`;
    }
  };
  api.logout = async () => { await auth?.signOut(); };
  api.left = () => left;

  async function start(u) {
    user = u; root = fs.collection('users').doc(u.uid);
    const old = await Store.kv('state'); if (user !== u) return;
    st = old?.uid === u.uid ? old : { uid: u.uid, cursor: 0, acked: {} };
    set('busy'); listen(); push();
  }
  function halt() { stop?.(); stop = null; clearTimeout(timer); clearTimeout(retry); clearTimeout(saveT); if (user) Store.kv('state', null); user = root = st = null; set('out'); }
  function failed(e) {
    console.error(e); if (!user) return;
    set(e.code === 'permission-denied' ? 'denied' : 'offline');
    clearTimeout(retry); retry = setTimeout(() => { if (user) { listen(); push(); } }, 20000);
  }

  /* ---------- Empfangen ---------- */
  function listen() {
    stop?.(); const me = user;
    // Eine Minute Überlappung, falls zwei Geräte gleichzeitig geschrieben haben
    const from = firebase.firestore.Timestamp.fromMillis(Math.max(0, st.cursor - 60000));
    let queue = Promise.resolve();
    stop = root.collection('docs').where('s', '>', from).orderBy('s').onSnapshot(snap => {
      const docs = snap.docChanges().filter(c => c.type !== 'removed').map(c => c.doc.data());
      queue = queue.then(() => receive(docs, me)).catch(failed);
    }, failed);
  }
  async function receive(docs, me) {
    const changed = [];
    for (const d of docs) {
      if (user !== me) return;
      const k = d.c + '/' + d.id;
      if (d.c in { events: 1, lists: 1, tasks: 1, books: 1, pages: 1, settings: 1 } && st.acked[k] !== d.u) {
        let text = d.d;
        if (d.n > 1) { // große Seiten sind geteilt
          const ps = await Promise.all(Array.from({ length: d.n - 1 }, (_, i) => root.collection('parts').doc(`${d.c}_${d.id}_${i + 1}`).get()));
          if (ps.some(p => !p.exists || p.data().u !== d.u)) continue; // gerade überholt, die neue Fassung kommt gleich
          text += ps.map(p => p.data().d).join('');
        }
        if (user !== me) return;
        const o = JSON.parse(text);
        if (Store.merge(d.c, o)) changed.push(k);
        if (Store.stamp(d.c, d.id) === d.u) st.acked[k] = d.u;
      }
      if (d.s) st.cursor = Math.max(st.cursor, d.s.toMillis());
    }
    keep(); if (changed.length) api.onRemote?.(changed); settle();
  }

  /* ---------- Senden ---------- */
  api.touch = (col, o) => { if (!user) return; if (col === 'photos') delete st.acked['photos/' + o.id]; clearTimeout(timer); timer = setTimeout(push, col === 'pages' ? 2500 : 600); settle(); };
  const open = () => ORDER.flatMap(c => Store.stamps(c).filter(([id, u]) => st.acked[c + '/' + id] !== u).map(([id]) => [c, id]));
  function settle() { if (!user) return; left = open().length; if (!left && !pushing && navigator.onLine) set('ok'); else if (left && api.state === 'ok') set('busy'); }
  async function push() {
    clearTimeout(timer); if (!user || pushing) return; pushing = true; const me = user;
    try {
      for (const id of await Store.photoKeys()) { // Fotos zuerst, damit keine Seite auf ein fehlendes Foto zeigt
        if (user !== me) return; if (st.acked['photos/' + id]) continue;
        const v = await Store.photoRaw(id), ref = root.collection('photos').doc(id);
        if (v?.data) await ref.set({ u: v.u, d: v.data }); else if (v?.del) await ref.delete();
        if (user !== me) return; st.acked['photos/' + id] = 1; keep();
      }
      for (let round = 0; round < 50; round++) {
        const list = open(); if (!list.length) break; const c = list[0][0], some = list.filter(x => x[0] === c).slice(0, 6);
        await Promise.all(some.map(([c, id]) => send(c, id, me))); if (user !== me) return; keep(); left = open().length;
      }
      if (open().length) timer = setTimeout(push, 500);
    } catch (e) { failed(e); return; } finally { pushing = false; }
    settle();
  }
  async function send(c, id, me) {
    const o = Store.raw(c, id), u = o.u, text = JSON.stringify(o), n = Math.ceil(text.length / PART);
    const ref = root.collection('docs').doc(c + '_' + id), part = i => root.collection('parts').doc(`${c}_${id}_${i}`);
    const wrote = await fs.runTransaction(async t => {
      const cur = await t.get(ref); if (cur.exists && cur.data().u >= u) return cur.data().u === u;
      t.set(ref, { c, id, u, n, d: text.slice(0, PART), s: firebase.firestore.FieldValue.serverTimestamp() });
      for (let i = 1; i < n; i++) t.set(part(i), { u, d: text.slice(i * PART, (i + 1) * PART) });
      return true;
    });
    if (user !== me) return;
    if (wrote) st.acked[c + '/' + id] = u;
    else { const d = (await ref.get()).data(); await receive([{ ...d, s: null }], me); } // der Server hat etwas Neueres
  }
  api.photo = async id => { if (!user) return null; try { const d = await root.collection('photos').doc(id).get(); if (!d.exists || !st) return null; st.acked['photos/' + id] = 1; keep(); return { id, u: d.data().u, data: d.data().d }; } catch (e) { console.error(e); return null; } };

  // iOS trennt die Verbindung im Hintergrund: beim Zurückkommen neu verbinden
  let away = 0;
  document.addEventListener('visibilitychange', () => { if (!user) return; if (document.hidden) { away = Date.now(); push(); } else if (Date.now() - away > 15000) { listen(); push(); } });
  addEventListener('online', () => { if (user) { listen(); push(); } else if (!auth) api.init(); });
  addEventListener('offline', () => { if (user) set('offline'); });
  return api;
})();
