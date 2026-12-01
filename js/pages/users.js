/**
 * Пользователи — управление учётными записями (только администратор):
 * подтверждение учителей, смена роли, привязка к классу/учителю, удаление.
 */
(() => {
  const { esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);
  const ROLES = ['admin', 'teacher', 'student'];

  const modal = (u) => {
    UI.modal({
      title: t('users.edit'),
      body: `<div class="form-grid">
        ${UI.field(t('field.name'), `<input class="input" name="name" value="${esc(u.name || '')}">`, { full: true })}
        ${UI.field(t('field.role'), `<select class="select" name="role">${UI.options(ROLES.map((r) => ({ id: r, name: t('role.' + r) })), u.role)}</select>`)}
        ${UI.field(t('field.status'), `<label class="checkbox" style="margin-top:8px"><input type="checkbox" name="approved" ${u.approved ? 'checked' : ''}> ${esc(t('users.approved'))}</label>`)}
        <div class="full" data-f="class">${UI.field(t('field.class'), `<select class="select" name="classId">${UI.options(Store.get('classes'), u.classId, { empty: '—' })}</select>`)}</div>
        <div class="full" data-f="teacher">${UI.field(t('users.teacherCard'), `<select class="select" name="teacherId">${UI.options(Store.get('teachers'), u.teacherId, { label: (x) => x.fullName, empty: '—' })}</select>`)}</div>
      </div>`,
      onOpen: (form) => {
        const toggle = () => {
          form.querySelector('[data-f="class"]').classList.toggle('hidden', form.role.value !== 'student');
          form.querySelector('[data-f="teacher"]').classList.toggle('hidden', form.role.value !== 'teacher');
        };
        form.role.onchange = toggle;
        toggle();
      },
      onSubmit: async (f, ctx) => {
        if (u.id === Store.currentUser().id && f.role !== 'admin') { ctx.error(esc(t('users.selfDemote'))); return false; }
        if (f.role === 'teacher' && !f.teacherId) { ctx.error(esc(t('reg.chooseTeacher'))); return false; }
        await Store.save('users', { ...u, name: f.name || u.name, role: f.role, approved: f.role === 'admin' ? true : f.approved, classId: f.role === 'student' ? f.classId : '', teacherId: f.role === 'teacher' ? f.teacherId : '' });
        Utils.toast(t('toast.saved'));
      }
    });
  };

  const render = (view) => {
    const st = Router.state('users', { q: '', role: '' });
    let list = Store.get('users');
    const pending = list.filter((u) => u.role === 'teacher' && !u.approved);
    if (st.role) list = list.filter((u) => (st.role === 'pending' ? u.role === 'teacher' && !u.approved : u.role === st.role));
    if (st.q) list = list.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(st.q.toLowerCase()));

    view.innerHTML = `<div class="stack">
      ${pending.length ? `<div class="card"><div class="card-header"><h3>${esc(t('users.pending'))}</h3><span class="badge danger">${pending.length}</span></div>
        <div class="list">${pending.map((u) => `<div class="list-item"><div class="avatar">${u.photo ? `<img src="${esc(u.photo)}" alt="">` : esc(Utils.initials(u.name))}</div>
          <div class="grow"><div class="title">${esc(u.name)}</div><div class="meta">${esc(u.email)} · ${esc(t('users.claims'))}: ${esc(Store.teacherName(u.teacherId))}</div></div>
          <button class="btn btn-primary btn-sm" data-approve="${esc(u.id)}">${icon('check')} ${esc(t('users.approve'))}</button>
          <button class="btn btn-danger btn-sm" data-reject="${esc(u.id)}">${icon('x')}</button></div>`).join('')}</div></div>` : ''}
      <div class="card">
        <div class="toolbar">
          <input class="input search" placeholder="${esc(t('action.search'))}" value="${esc(st.q)}" data-q>
          <select class="select" data-role>${UI.options([...ROLES, 'pending'].map((r) => ({ id: r, name: t(r === 'pending' ? 'users.pendingShort' : 'role.' + r) })), st.role, { empty: t('users.allRoles') })}</select>
        </div>
        ${list.length ? `<div class="table-wrap"><table class="table">
          <thead><tr><th>${esc(t('field.name'))}</th><th>Email</th><th>${esc(t('field.role'))}</th><th>${esc(t('users.link'))}</th><th>${esc(t('field.status'))}</th><th></th></tr></thead>
          <tbody>${list.map((u) => `<tr>
            <td><div style="display:flex;gap:10px;align-items:center"><div class="avatar" style="width:30px;height:30px;font-size:11px">${u.photo ? `<img src="${esc(u.photo)}" alt="">` : esc(Utils.initials(u.name))}</div><span class="strong">${esc(u.name)}</span></div></td>
            <td class="muted">${esc(u.email)}</td>
            <td><span class="badge ${u.role === 'admin' ? 'danger' : u.role === 'teacher' ? 'info' : 'muted'}">${esc(t('role.' + u.role))}</span></td>
            <td>${esc(u.role === 'student' ? Store.className(u.classId) : u.role === 'teacher' ? Store.teacherName(u.teacherId, true) : '—')}</td>
            <td>${u.approved ? `<span class="badge success">${esc(t('users.active'))}</span>` : `<span class="badge warning">${esc(t('users.pendingShort'))}</span>`}</td>
            <td><div class="actions"><button class="icon-btn sm" data-edit="${esc(u.id)}">${icon('edit')}</button>${u.id !== Store.currentUser().id ? `<button class="icon-btn sm danger" data-del="${esc(u.id)}">${icon('trash')}</button>` : ''}</div></td>
          </tr>`).join('')}</tbody></table></div>` : UI.empty(t('empty.noData'), 'users')}
      </div>
      ${DB.mode === 'demo' ? `<div class="insight">${icon('info')} ${esc(t('users.demoNote'))}</div>` : ''}
    </div>`;

    const q = view.querySelector('[data-q]');
    q.oninput = Utils.debounce(() => { st.q = q.value; Router.refresh(); setTimeout(() => { const n = document.querySelector('[data-q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 0); }, 250);
    view.querySelector('[data-role]').onchange = (e) => { st.role = e.target.value; Router.refresh(); };
    view.querySelectorAll('[data-edit]').forEach((b) => { b.onclick = () => modal(Store.byId('users', b.dataset.edit)); });
    view.querySelectorAll('[data-approve]').forEach((b) => {
      b.onclick = async () => { const u = Store.byId('users', b.dataset.approve); await Store.save('users', { ...u, approved: true }); Utils.toast(t('users.approvedToast')); };
    });
    const del = async (id) => {
      const u = Store.byId('users', id);
      if (u && await UI.confirm(t('users.confirmDelete', { name: u.name }))) { await Store.remove('users', id); Utils.toast(t('toast.deleted')); }
    };
    view.querySelectorAll('[data-reject]').forEach((b) => { b.onclick = () => del(b.dataset.reject); });
    view.querySelectorAll('[data-del]').forEach((b) => { b.onclick = () => del(b.dataset.del); });
  };

  Router.register('users', { icon: 'users', roles: ['admin'], render });
})();
