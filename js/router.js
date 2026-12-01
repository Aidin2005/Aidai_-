/**
 * Router — SPA-маршрутизация на хеше URL (#/schedule?type=class&id=...).
 * Ролевое меню, защита разделов от прямого перехода по URL,
 * сохранение состояния фильтров страниц (sessionStorage).
 */
const Router = (() => {
  const { $, esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);
  const pages = {};
  let current = null;

  const ALL = ['admin', 'teacher', 'student', 'pending'];
  const NAV = [
    { section: 'nav.main', items: ['dashboard', 'my', 'schedule', 'changes', 'bells', 'announcements'] },
    { section: 'nav.manage', items: ['classes', 'teachers', 'subjects', 'rooms', 'plan'] },
    { section: 'nav.reports', items: ['analytics'] },
    { section: 'nav.system', items: ['users', 'settings'] }
  ];

  const register = (name, def) => { pages[name] = { roles: ALL, ...def }; };
  const allowed = (name) => !!pages[name] && pages[name].roles.includes(Store.role());

  const parse = () => {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, query] = raw.split('?');
    return { name: path || 'dashboard', params: new URLSearchParams(query || '') };
  };

  const href = (name, params) => {
    const q = params ? new URLSearchParams(params).toString() : '';
    return `#/${name}${q ? `?${q}` : ''}`;
  };
  const go = (name, params) => { location.hash = href(name, params); };

  // ---------- Сохранение состояния страниц ----------
  const state = (name, defaults = {}) => {
    const key = `ss_state_${name}`;
    let s = defaults;
    try { s = { ...defaults, ...JSON.parse(sessionStorage.getItem(key) || '{}') }; } catch (e) { /* noop */ }
    return new Proxy(s, {
      set(target, prop, value) {
        target[prop] = value;
        try { sessionStorage.setItem(key, JSON.stringify(target)); } catch (e) { /* noop */ }
        return true;
      }
    });
  };

  const badgeFor = (name) => {
    if (name === 'changes') {
      const n = Store.changesOn(Utils.todayISO()).length;
      return n ? `<span class="badge warning">${n}</span>` : '';
    }
    if (name === 'users' && Store.isAdmin()) {
      const n = Store.get('users').filter((u) => u.role === 'teacher' && !u.approved).length;
      return n ? `<span class="badge danger">${n}</span>` : '';
    }
    if (name === 'analytics' && Store.isAdmin()) {
      const n = Store.conflicts().length;
      return n ? `<span class="badge danger">${n}</span>` : '';
    }
    return '';
  };

  const renderNav = () => {
    const nav = $('#nav');
    nav.innerHTML = NAV.map((sec) => {
      const items = sec.items.filter((n) => allowed(n) && !pages[n].hidden?.());
      if (!items.length) return '';
      return `<div class="nav-section">${esc(t(sec.section))}</div>` + items.map((n) => {
        const p = pages[n];
        return `<a href="#/${n}" data-route="${n}" class="${current === n ? 'active' : ''}">${icon(p.icon)}<span>${esc(t(`menu.${n}`))}</span>${badgeFor(n)}</a>`;
      }).join('');
    }).join('');
  };

  const setHeader = (title, subtitle) => {
    $('#page-title').textContent = title;
    $('#page-subtitle').textContent = subtitle || '';
    document.title = `${title} · ${t('app.name')}`;
  };

  const render = () => {
    if (!Store.currentUser()) return;
    let { name, params } = parse();
    if (!pages[name]) name = 'dashboard';
    if (!allowed(name)) {
      if (current !== null) Utils.toast(t('error.noAccess'), 'warning');
      name = 'dashboard';
      history.replaceState(null, '', '#/dashboard');
    }
    const page = pages[name];
    const changed = current !== name;
    current = name;
    UI.destroyCharts();
    setHeader(t(`page.${name}.title`), t(`page.${name}.subtitle`));
    const view = $('#view');
    $('#page-actions').innerHTML = page.actions ? page.actions(params) : '';
    try {
      page.render(view, params);
    } catch (e) {
      console.error(e);
      view.innerHTML = `<div class="card"><div class="card-body">${UI.empty(e.message || String(e), 'alert')}</div></div>`;
    }
    if (page.bindActions) page.bindActions($('#page-actions'), params);
    renderNav();
    if (changed) window.scrollTo(0, 0);
    $('#sidebar').classList.remove('open');
    $('#sidebar-backdrop').classList.remove('show');
  };

  /** Перерисовка без потери прокрутки (при изменении данных). */
  const refresh = () => {
    if (document.querySelector('.modal-backdrop')) { pendingRefresh = true; return; }
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
  };
  let pendingRefresh = false;
  setInterval(() => {
    if (pendingRefresh && !document.querySelector('.modal-backdrop')) { pendingRefresh = false; refresh(); }
  }, 400);

  const init = () => {
    window.addEventListener('hashchange', render);
  };

  return { init, register, render, refresh, go, href, state, allowed, renderNav, current: () => current, setHeader };
})();
