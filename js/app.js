/**
 * App — точка входа: инициализация данных и авторизации, оболочка интерфейса
 * (меню, профиль, тема, язык), перерисовка при изменении данных.
 */
const App = (() => {
  const { $, $$, esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);

  const setTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('ss_theme', theme); } catch (e) { /* noop */ }
    paintChrome();
  };

  /** Переключатели темы/языка и статические тексты (на всех экранах). */
  const paintChrome = () => {
    const theme = document.documentElement.getAttribute('data-theme');
    $$('[data-theme-toggle]').forEach((b) => {
      b.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
      b.title = t('settings.theme');
      b.onclick = () => { setTheme(theme === 'dark' ? 'light' : 'dark'); if (Store.currentUser()) Router.refresh(); };
    });
    $$('[data-lang-switch]').forEach((box) => {
      box.innerHTML = I18n.LANGS.map((l) => `<button class="${I18n.lang() === l.id ? 'active' : ''}" data-l="${l.id}">${esc(l.short)}</button>`).join('');
      box.querySelectorAll('button').forEach((b) => { b.onclick = () => I18n.setLang(b.dataset.l); });
    });
    I18n.apply();
    $('#menu-btn').innerHTML = icon('menu');
  };

  const paintShell = () => {
    const u = Store.currentUser();
    if (!u) return;
    const auth = Store.currentAuth() || {};
    const photo = u.photo || auth.photo;
    const sub = Store.role() === 'student' && u.classId ? `${t('role.student')} · ${Store.className(u.classId)}` : t('role.' + Store.role());
    $('#user-card').innerHTML = `<div class="avatar">${photo ? `<img src="${esc(photo)}" alt="" referrerpolicy="no-referrer">` : esc(Utils.initials(u.name))}</div>
      <div><div class="name" title="${esc(u.name)}">${esc(u.name)}</div><div class="role">${esc(sub)}</div></div>`;
    $('#school-name').textContent = Store.settings().schoolName || t('app.tagline');
    const banner = $('#demo-banner');
    if (DB.mode === 'demo') {
      banner.textContent = t('demo.banner');
      banner.classList.remove('hidden');
    } else if (Store.role() === 'pending') {
      banner.textContent = t('pending.text');
      banner.classList.remove('hidden');
    } else banner.classList.add('hidden');
  };

  const start = async () => {
    paintChrome();
    $('#logout-btn').onclick = () => Auth.logout();
    $('#menu-btn').onclick = () => { $('#sidebar').classList.add('open'); $('#sidebar-backdrop').classList.add('show'); };
    $('#sidebar-backdrop').onclick = () => { $('#sidebar').classList.remove('open'); $('#sidebar-backdrop').classList.remove('show'); };

    window.addEventListener('langchange', () => {
      paintChrome();
      if (Store.currentUser()) { paintShell(); Router.refresh(); } else Auth.renderLogin();
    });

    Store.subscribe(() => {
      if ($('#app').classList.contains('hidden')) return;
      paintShell();
      Router.refresh();
    });

    // Обновление индикатора «идёт сейчас» раз в минуту
    setInterval(() => {
      const cur = Router.current();
      if (Store.currentUser() && (cur === 'dashboard' || cur === 'my' || cur === 'schedule') && !document.querySelector('.modal-backdrop')) Router.refresh();
    }, 60000);

    Router.init();

    try {
      await DB.init();
    } catch (e) {
      console.error(e);
      $('#loader').classList.add('hidden');
      $('#login').classList.remove('hidden');
      $('#login-actions').innerHTML = `<div class="form-error">${esc(t('error.init'))}<br><small>${esc(e.message || String(e))}</small></div>`;
      return;
    }

    Auth.init(() => {
      paintShell();
      Router.render();
    });
  };

  document.addEventListener('DOMContentLoaded', start);
  return { setTheme };
})();
