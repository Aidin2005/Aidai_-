/**
 * Auth — вход (Google через Firebase или выбор роли в демо-режиме),
 * регистрация при первом входе (ученик выбирает класс, учитель — свою карточку),
 * выдача прав администратора по списку ADMIN_EMAILS.
 */
const Auth = (() => {
  const { $, esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);
  let onReady = null;
  let unwatch = null;
  let regRole = 'student';

  const show = (id) => {
    ['loader', 'login', 'register', 'app'].forEach((x) => $(`#${x}`).classList.toggle('hidden', x !== id));
  };

  const adminEmails = () => (window.ADMIN_EMAILS || []).map((e) => String(e).toLowerCase().trim());

  // ---------- Экран входа ----------
  const renderLogin = () => {
    const box = $('#login-actions');
    if (DB.mode === 'firebase') {
      box.innerHTML = `
        <button class="google-btn" id="google-btn">${icon('google')} ${esc(t('login.google'))}</button>
        <div class="note">${esc(t('login.googleNote'))}</div>`;
      $('#google-btn').onclick = async () => {
        try { await DB.signInGoogle(); } catch (e) {
          if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') {
            Utils.toast(e.code === 'auth/unauthorized-domain' ? t('error.domain') : (e.message || String(e)), 'error', 7000);
          }
        }
      };
    } else {
      const roles = [
        { id: 'demo-admin', ic: 'shield', title: t('role.admin'), text: t('login.demoAdmin') },
        { id: 'demo-teacher', ic: 'teacher', title: t('role.teacher'), text: t('login.demoTeacher') },
        { id: 'demo-student', ic: 'user', title: t('role.student'), text: t('login.demoStudent') }
      ];
      box.innerHTML = `
        <div class="demo-roles">
          ${roles.map((r) => `<button class="demo-role" data-uid="${r.id}"><div class="avatar">${icon(r.ic)}</div><div><b>${esc(r.title)}</b><span>${esc(r.text)}</span></div></button>`).join('')}
        </div>
        <div class="note">${esc(t('login.demoNote'))}</div>`;
      box.querySelectorAll('[data-uid]').forEach((b) => { b.onclick = () => DB.demoSignIn(b.dataset.uid); });
    }
  };

  // ---------- Регистрация ----------
  const renderRegister = (auth) => {
    const card = $('#register-card');
    const classes = Store.get('classes');
    const teachers = Store.get('teachers');
    card.innerHTML = `
      <div class="brand brand-lg"><div class="brand-logo">РШ</div><div><div class="brand-title">${esc(t('app.name'))}</div><div class="brand-sub">${esc(auth.email)}</div></div></div>
      <h1 class="login-title">${esc(t('reg.title'))}</h1>
      <p class="login-text">${esc(t('reg.text'))}</p>
      <form id="reg-form" novalidate>
        <div class="role-tabs">
          <button type="button" class="role-tab ${regRole === 'student' ? 'active' : ''}" data-role="student"><b>${esc(t('reg.student'))}</b><span>${esc(t('reg.studentText'))}</span></button>
          <button type="button" class="role-tab ${regRole === 'teacher' ? 'active' : ''}" data-role="teacher"><b>${esc(t('role.teacher'))}</b><span>${esc(t('reg.teacherText'))}</span></button>
        </div>
        ${UI.field(t('field.name'), `<input class="input" name="name" value="${esc(auth.name || '')}" required>`)}
        <div data-for="student" class="${regRole === 'student' ? '' : 'hidden'}">
          ${UI.field(t('field.class'), `<select class="select" name="classId">${UI.options(classes, '', { empty: t('reg.chooseClass') })}</select>`)}
        </div>
        <div data-for="teacher" class="${regRole === 'teacher' ? '' : 'hidden'}">
          ${UI.field(t('reg.yourCard'), `<select class="select" name="teacherId">${UI.options(teachers, '', { label: (x) => x.fullName, empty: t('reg.chooseTeacher') })}</select>`, { hint: esc(t('reg.teacherHint')) })}
        </div>
        <div class="form-error hidden" id="reg-error"></div>
        <button class="btn btn-primary btn-block" type="submit">${esc(t('reg.submit'))}</button>
        <button class="btn btn-ghost btn-block" type="button" id="reg-cancel" style="margin-top:10px">${esc(t('action.logout'))}</button>
      </form>`;
    card.querySelectorAll('[data-role]').forEach((b) => {
      b.onclick = () => { regRole = b.dataset.role; renderRegister(auth); };
    });
    $('#reg-cancel').onclick = () => DB.signOut();
    $('#reg-form').onsubmit = async (e) => {
      e.preventDefault();
      const f = UI.formData(e.target);
      const err = $('#reg-error');
      const fail = (m) => { err.textContent = m; err.classList.remove('hidden'); };
      if (!f.name) return fail(t('valid.name'));
      if (regRole === 'student' && !f.classId) return fail(t('reg.chooseClass'));
      if (regRole === 'teacher' && !f.teacherId) return fail(t('reg.chooseTeacher'));
      const doc = {
        id: auth.uid, name: f.name, email: auth.email, photo: auth.photo || '',
        role: regRole, approved: regRole === 'student',
        classId: regRole === 'student' ? f.classId : '',
        teacherId: regRole === 'teacher' ? f.teacherId : '',
        createdAt: new Date().toISOString()
      };
      try {
        await DB.set('users', doc);
        Utils.toast(regRole === 'teacher' ? t('reg.pendingToast') : t('reg.doneToast'));
      } catch (ex) { fail(ex.message || String(ex)); }
    };
  };

  // ---------- Обработка входа ----------
  const handleAuth = (auth) => {
    if (unwatch) { try { unwatch(); } catch (e) { /* noop */ } unwatch = null; }
    if (!auth) {
      Store.setUser(null, null);
      renderLogin();
      show('login');
      return;
    }
    show('loader');
    DB.startSync();
    let creatingAdmin = false;
    unwatch = DB.watchUser(auth.uid, async (doc, err) => {
      if (err) {
        Utils.toast(t('error.permission'), 'error', 7000);
        show('login');
        return;
      }
      if (!doc) {
        if (DB.mode === 'firebase' && adminEmails().includes(auth.email) && !creatingAdmin) {
          creatingAdmin = true;
          await DB.set('users', { id: auth.uid, name: auth.name, email: auth.email, photo: auth.photo || '', role: 'admin', approved: true, classId: '', teacherId: '', createdAt: new Date().toISOString() });
          return;
        }
        // Ждём загрузки справочников для формы регистрации
        const wait = () => {
          if (Store.isLoaded('classes') && Store.isLoaded('teachers')) renderRegister(auth);
          else setTimeout(wait, 150);
        };
        wait();
        show('register');
        return;
      }
      Store.setUser(doc, auth);
      if (doc.role === 'admin') DB.syncUsers();
      show('app');
      if (onReady) onReady(doc);
    });
  };

  const init = (cb) => {
    onReady = cb;
    DB.onAuth(handleAuth);
  };

  const logout = async () => {
    if (unwatch) { try { unwatch(); } catch (e) { /* noop */ } unwatch = null; }
    await DB.signOut();
    location.hash = '';
  };

  return { init, logout, renderLogin, show };
})();
