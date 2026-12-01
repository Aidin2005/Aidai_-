/**
 * Настройки — тема и язык, профиль, параметры школы (дни, уроки в день),
 * резервное копирование (экспорт/импорт JSON), загрузка демо-данных, очистка.
 */
const SettingsPage = (() => {
  const { esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);

  /** Перезаписывает данные коллекций (используется импортом и демо-данными). */
  const replaceAll = async (data) => {
    const ops = [];
    DB.COLLECTIONS.forEach((c) => {
      if (!Array.isArray(data[c])) return;
      const keep = new Set(data[c].map((x) => x.id));
      (c === 'settings' ? [] : Store.get(c)).forEach((x) => { if (!keep.has(x.id)) ops.push({ op: 'delete', coll: c, id: x.id }); });
      data[c].forEach((x) => { if (x && x.id) ops.push({ op: 'set', coll: c, data: x }); });
    });
    await DB.batch(ops);
  };

  const loadDemo = async () => {
    if (!(await UI.confirm(t('settings.loadDemoConfirm'), { okText: t('settings.loadDemo'), danger: false }))) return;
    try {
      const data = Seed.build();
      await replaceAll(data);
      Utils.toast(t('settings.demoLoaded'));
    } catch (e) { Utils.toast(e.message, 'error', 6000); }
  };

  const render = (view) => {
    const u = Store.currentUser();
    const s = Store.settings();
    const admin = Store.isAdmin();
    const theme = document.documentElement.getAttribute('data-theme');

    view.innerHTML = `<div class="grid grid-2">
      <div class="stack">
        <div class="card"><div class="card-header"><h3>${esc(t('settings.appearance'))}</h3></div><div class="card-body">
          ${UI.field(t('settings.theme'), `<div class="segmented" data-theme-set>${['light', 'dark'].map((x) => `<button class="${theme === x ? 'active' : ''}" data-v="${x}">${icon(x === 'light' ? 'sun' : 'moon')} ${esc(t('settings.theme.' + x))}</button>`).join('')}</div>`)}
          ${UI.field(t('settings.language'), `<div class="segmented" data-lang-set>${I18n.LANGS.map((l) => `<button class="${I18n.lang() === l.id ? 'active' : ''}" data-v="${l.id}">${esc(l.name)}</button>`).join('')}</div>`)}
        </div></div>

        <div class="card"><div class="card-header"><h3>${esc(t('settings.profile'))}</h3></div><div class="card-body">
          <form data-profile>
            ${UI.field(t('field.name'), `<input class="input" name="name" value="${esc(u.name || '')}">`)}
            ${UI.field('Email', `<input class="input" value="${esc(u.email || '')}" disabled>`)}
            ${UI.field(t('field.role'), `<input class="input" value="${esc(t('role.' + Store.role()))}" disabled>`)}
            ${u.role === 'student' ? UI.field(t('field.class'), `<select class="select" name="classId">${UI.options(Store.get('classes'), u.classId, { empty: '—' })}</select>`) : ''}
            <button class="btn btn-primary" type="submit">${esc(t('action.save'))}</button>
          </form>
        </div></div>
      </div>

      <div class="stack">
        ${admin ? `<div class="card"><div class="card-header"><h3>${esc(t('settings.school'))}</h3></div><div class="card-body">
          <form data-school>
            ${UI.field(t('settings.schoolName'), `<input class="input" name="schoolName" value="${esc(s.schoolName || '')}">`)}
            <div class="form-grid">
              ${UI.field(t('settings.days'), `<select class="select" name="days">${UI.options([{ id: 5, name: t('settings.days5') }, { id: 6, name: t('settings.days6') }], s.days)}</select>`)}
              ${UI.field(t('settings.lessonsPerDay'), `<input class="input" type="number" min="4" max="10" name="lessonsPerDay" value="${esc(s.lessonsPerDay)}">`)}
            </div>
            <button class="btn btn-primary" type="submit">${esc(t('action.save'))}</button>
          </form>
        </div></div>

        <div class="card"><div class="card-header"><h3>${esc(t('settings.data'))}</h3></div><div class="card-body" style="display:grid;gap:10px">
          <button class="btn btn-ghost" data-export>${icon('download')} ${esc(t('settings.export'))}</button>
          <label class="btn btn-ghost" style="position:relative">${icon('upload')} ${esc(t('settings.import'))}<input type="file" accept="application/json,.json" data-import style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>
          <button class="btn btn-ghost" data-demo>${icon('wand')} ${esc(t('settings.loadDemo'))}</button>
          <button class="btn btn-danger" data-clear>${icon('trash')} ${esc(t('settings.clearSchedule'))}</button>
          ${DB.mode === 'demo' ? `<button class="btn btn-danger" data-reset>${icon('alert')} ${esc(t('settings.resetDemo'))}</button>` : ''}
        </div></div>` : ''}

        <div class="card"><div class="card-header"><h3>${esc(t('settings.about'))}</h3></div><div class="card-body">
          <div class="insights">
            <div class="insight">${icon('info')}<span>${esc(t('settings.mode'))}: <b>${DB.mode === 'firebase' ? 'Firebase (Firestore + Google Auth)' : t('settings.demoMode')}</b></span></div>
            <div class="insight">${icon('calendar')}<span>${esc(t('settings.stats', { l: Store.get('lessons').length, c: Store.get('classes').length, t: Store.get('teachers').length }))}</span></div>
            <div class="insight">${icon('book')}<span>HTML5 · CSS3 · JavaScript ES6+ · Firebase · Chart.js · Render</span></div>
          </div>
        </div></div>
      </div>
    </div>`;

    view.querySelectorAll('[data-theme-set] button').forEach((b) => { b.onclick = () => { App.setTheme(b.dataset.v); Router.refresh(); }; });
    view.querySelectorAll('[data-lang-set] button').forEach((b) => { b.onclick = () => I18n.setLang(b.dataset.v); });

    view.querySelector('[data-profile]').onsubmit = async (e) => {
      e.preventDefault();
      const f = UI.formData(e.target);
      if (!f.name) { Utils.toast(t('valid.name'), 'error'); return; }
      const next = { ...u, name: f.name };
      if (u.role === 'student' && f.classId !== undefined) next.classId = f.classId;
      await Store.save('users', next);
      Utils.toast(t('toast.saved'));
    };

    if (!admin) return;
    view.querySelector('[data-school]').onsubmit = async (e) => {
      e.preventDefault();
      const f = UI.formData(e.target);
      if (!(f.lessonsPerDay >= 4 && f.lessonsPerDay <= 10)) { Utils.toast(t('valid.lessonsPerDay'), 'error'); return; }
      const maxBell = Math.min((s.bells1 || []).length, (s.bells2 || []).length);
      if (f.lessonsPerDay > maxBell) { Utils.toast(t('valid.bellsShort', { n: maxBell }), 'warning', 5000); }
      await Store.save('settings', { ...s, id: 'main', schoolName: f.schoolName, days: Number(f.days), lessonsPerDay: f.lessonsPerDay });
      Utils.toast(t('toast.saved'));
    };
    view.querySelector('[data-export]').onclick = () => {
      Utils.downloadJSON(`school-schedule-backup-${Utils.todayISO()}.json`, { app: 'school-schedule', version: 1, exportedAt: new Date().toISOString(), data: Store.snapshot() });
    };
    view.querySelector('[data-import]').onchange = async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const json = JSON.parse(await file.text());
        const data = json.data || json;
        if (!Array.isArray(data.classes) || !Array.isArray(data.lessons)) throw new Error(t('settings.importBad'));
        if (!(await UI.confirm(t('settings.importConfirm'), { okText: t('settings.import'), danger: true }))) return;
        await replaceAll(data);
        Utils.toast(t('settings.imported'));
      } catch (err) { Utils.toast(err.message || String(err), 'error', 6000); }
    };
    view.querySelector('[data-demo]').onclick = loadDemo;
    view.querySelector('[data-clear]').onclick = async () => {
      if (!(await UI.confirm(t('settings.clearConfirm')))) return;
      await DB.batch([...Store.get('lessons').map((l) => ({ op: 'delete', coll: 'lessons', id: l.id })), ...Store.get('changes').map((c) => ({ op: 'delete', coll: 'changes', id: c.id }))]);
      Utils.toast(t('toast.deleted'));
    };
    const reset = view.querySelector('[data-reset]');
    if (reset) reset.onclick = async () => {
      if (!(await UI.confirm(t('settings.resetConfirm')))) return;
      DB.resetDemo();
      Utils.toast(t('settings.demoLoaded'));
    };
  };

  Router.register('settings', { icon: 'settings', render });
  return { loadDemo };
})();
