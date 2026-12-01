/**
 * DB — слой доступа к данным с двумя реализациями:
 *  • firebase — Firebase Authentication (Google) + Cloud Firestore, синхронизация onSnapshot в реальном времени;
 *  • demo     — localStorage браузера (если firebase-config.js не заполнен), синхронизация между вкладками.
 * Интерфейс одинаковый, поэтому остальное приложение не знает, где хранятся данные.
 */
const DB = (() => {
  const COLLECTIONS = ['settings', 'subjects', 'rooms', 'teachers', 'classes', 'plan', 'lessons', 'changes', 'announcements'];
  const cfg = window.FIREBASE_CONFIG || {};
  const mode = cfg.apiKey && cfg.projectId ? 'firebase' : 'demo';
  const FB_VERSION = '10.12.2';

  const dataListeners = [];
  const emit = (coll, docs) => dataListeners.forEach((fn) => fn(coll, docs));
  const onData = (fn) => dataListeners.push(fn);

  // =====================================================================
  // DEMO: localStorage
  // =====================================================================
  const LS_DB = 'ss_demo_db_v1';
  const LS_USER = 'ss_demo_uid';
  let mem = null;
  let authCb = null;

  const demoUsers = () => [
    { id: 'demo-admin', name: 'Завуч (демо)', email: 'admin@demo.school', role: 'admin', approved: true, classId: '', teacherId: '' },
    { id: 'demo-teacher', name: 'Абдыкадырова Гульнара Асановна', email: 'teacher@demo.school', role: 'teacher', approved: true, classId: '', teacherId: 't_01' },
    { id: 'demo-student', name: 'Ученик 9А (демо)', email: 'student@demo.school', role: 'student', approved: true, classId: 'c_9a', teacherId: '' }
  ];

  const local = {
    load() {
      try {
        const raw = localStorage.getItem(LS_DB);
        if (raw) return JSON.parse(raw);
      } catch (e) { console.warn('Demo DB read error', e); }
      const data = Seed.build();
      data.users = demoUsers();
      local.persist(data);
      return data;
    },
    persist(data) {
      try { localStorage.setItem(LS_DB, JSON.stringify(data)); } catch (e) { console.warn('Demo DB write error', e); }
    },
    emitAll() { [...COLLECTIONS, 'users'].forEach((c) => emit(c, mem[c] || [])); },
    write(coll, fn) {
      mem[coll] = mem[coll] || [];
      fn(mem[coll]);
      local.persist(mem);
      emit(coll, mem[coll]);
    }
  };

  // =====================================================================
  // FIREBASE
  // =====================================================================
  let fb = null; // { app, auth, db, mod }
  const unsubs = [];

  const loadFirebase = async () => {
    const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}`;
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-auth.js`),
      import(`${base}/firebase-firestore.js`)
    ]);
    const app = appMod.initializeApp(cfg);
    const auth = authMod.getAuth(app);
    const db = fsMod.getFirestore(app);
    fb = { app, auth, db, A: authMod, F: fsMod };
  };

  const toAuthUser = (u) => u && { uid: u.uid, email: (u.email || '').toLowerCase(), name: u.displayName || u.email, photo: u.photoURL || '' };

  // =====================================================================
  // Общий интерфейс
  // =====================================================================
  const init = async () => {
    if (mode === 'firebase') {
      await loadFirebase();
    } else {
      mem = local.load();
      window.addEventListener('storage', (e) => {
        if (e.key === LS_DB && e.newValue) { mem = JSON.parse(e.newValue); local.emitAll(); }
        if (e.key === LS_USER && authCb) authCb(currentDemoAuth());
      });
    }
  };

  const currentDemoAuth = () => {
    const id = localStorage.getItem(LS_USER);
    const u = id && (mem.users || []).find((x) => x.id === id);
    return u ? { uid: u.id, email: u.email, name: u.name, photo: '' } : null;
  };

  const onAuth = (cb) => {
    if (mode === 'firebase') return fb.A.onAuthStateChanged(fb.auth, (u) => cb(toAuthUser(u)));
    authCb = cb;
    cb(currentDemoAuth());
  };

  const signInGoogle = async () => {
    const provider = new fb.A.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await fb.A.signInWithPopup(fb.auth, provider);
  };

  const demoSignIn = (uid) => {
    localStorage.setItem(LS_USER, uid);
    if (authCb) authCb(currentDemoAuth());
  };

  const signOut = async () => {
    stopSync();
    if (mode === 'firebase') return fb.A.signOut(fb.auth);
    localStorage.removeItem(LS_USER);
    if (authCb) authCb(null);
  };

  /** Следит за документом пользователя users/{uid}. */
  const watchUser = (uid, cb) => {
    if (mode === 'firebase') {
      const un = fb.F.onSnapshot(fb.F.doc(fb.db, 'users', uid), (snap) => cb(snap.exists() ? { id: snap.id, ...snap.data() } : null),
        (err) => { console.error(err); cb(null, err); });
      unsubs.push(un);
      return un;
    }
    const find = () => (mem.users || []).find((u) => u.id === uid) || null;
    let active = true;
    const fn = (coll) => { if (active && coll === 'users') cb(find()); };
    onData(fn);
    cb(find());
    return () => {
      active = false;
      const i = dataListeners.indexOf(fn);
      if (i >= 0) dataListeners.splice(i, 1);
    };
  };

  /** Подписка на коллекции (после входа). users — только для администратора (syncUsers). */
  let usersSynced = false;
  const startSync = () => {
    if (mode === 'demo') { local.emitAll(); return; }
    subscribeColls(COLLECTIONS);
  };
  const syncUsers = () => {
    if (mode === 'demo' || usersSynced) return;
    usersSynced = true;
    subscribeColls(['users']);
  };
  const subscribeColls = (list) => {
    list.forEach((coll) => {
      const un = fb.F.onSnapshot(fb.F.collection(fb.db, coll),
        (snap) => emit(coll, snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => {
          console.error(coll, err);
          Utils.toast(`${coll}: ${err.code === 'permission-denied' ? I18n.t('error.permission') : err.message}`, 'error', 6000);
        });
      unsubs.push(un);
    });
  };

  const stopSync = () => {
    usersSynced = false;
    while (unsubs.length) { try { unsubs.pop()(); } catch (e) { /* noop */ } }
  };

  const set = async (coll, obj) => {
    const data = Utils.clean({ ...obj });
    if (!data.id) data.id = Utils.uid(coll.slice(0, 2));
    if (mode === 'firebase') {
      await fb.F.setDoc(fb.F.doc(fb.db, coll, data.id), data);
    } else {
      local.write(coll, (arr) => {
        const i = arr.findIndex((x) => x.id === data.id);
        if (i >= 0) arr[i] = data; else arr.push(data);
      });
    }
    return data;
  };

  const remove = async (coll, id) => {
    if (mode === 'firebase') return fb.F.deleteDoc(fb.F.doc(fb.db, coll, id));
    local.write(coll, (arr) => { const i = arr.findIndex((x) => x.id === id); if (i >= 0) arr.splice(i, 1); });
  };

  /** Пакетная запись: ops = [{ op: 'set'|'delete', coll, data|id }]. */
  const batch = async (ops) => {
    if (!ops.length) return;
    if (mode === 'firebase') {
      for (let i = 0; i < ops.length; i += 450) {
        const b = fb.F.writeBatch(fb.db);
        ops.slice(i, i + 450).forEach((o) => {
          if (o.op === 'delete') b.delete(fb.F.doc(fb.db, o.coll, o.id));
          else { const d = Utils.clean({ ...o.data }); b.set(fb.F.doc(fb.db, o.coll, d.id), d); }
        });
        await b.commit();
      }
      return;
    }
    const touched = new Set();
    ops.forEach((o) => {
      mem[o.coll] = mem[o.coll] || [];
      const arr = mem[o.coll];
      if (o.op === 'delete') {
        const i = arr.findIndex((x) => x.id === o.id); if (i >= 0) arr.splice(i, 1);
      } else {
        const d = Utils.clean({ ...o.data });
        const i = arr.findIndex((x) => x.id === d.id); if (i >= 0) arr[i] = d; else arr.push(d);
      }
      touched.add(o.coll);
    });
    local.persist(mem);
    touched.forEach((c) => emit(c, mem[c]));
  };

  /** Демо: сброс к исходным данным. */
  const resetDemo = () => {
    localStorage.removeItem(LS_DB);
    mem = local.load();
    local.emitAll();
  };

  return { mode, COLLECTIONS, init, onData, onAuth, signInGoogle, demoSignIn, signOut, watchUser, startSync, syncUsers, stopSync, set, remove, batch, resetDemo, demoUsers };
})();
