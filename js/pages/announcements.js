/**
 * Объявления — новости для всей школы или отдельного класса.
 * Публикуют администратор и подтверждённые учителя (учитель — только свои).
 */
(() => {
  const { esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);

  const canWrite = () => Store.isAdmin() || Store.isTeacher();
  const canModify = (a) => Store.isAdmin() || (Store.isTeacher() && a.authorId === Store.currentUser()?.id);

  const modal = (a = null) => {
    const x = a ? { ...a } : { title: '', text: '', classId: '' };
    UI.modal({
      title: a ? t('ann.edit') : t('ann.add'),
      body: `${UI.field(t('field.title'), `<input class="input" name="title" maxlength="120" value="${esc(x.title)}" required>`)}
        ${UI.field(t('field.text'), `<textarea class="input" name="text" maxlength="2000" rows="5">${esc(x.text)}</textarea>`)}
        ${UI.field(t('field.audience'), `<select class="select" name="classId">${UI.options(Store.get('classes'), x.classId, { empty: t('ann.everyone') })}</select>`)}`,
      onSubmit: async (f, ctx) => {
        if (f.title.length < 3) { ctx.error(esc(t('valid.title'))); return false; }
        if (!f.text) { ctx.error(esc(t('valid.text'))); return false; }
        const u = Store.currentUser();
        await Store.save('announcements', {
          ...x, id: x.id || Utils.uid('a'), title: f.title, text: f.text, classId: f.classId,
          authorId: x.authorId || u.id, authorName: x.authorName || (Store.myTeacherId() ? Store.teacherName(Store.myTeacherId(), true) : u.name),
          date: x.date || Utils.todayISO()
        });
        Utils.toast(a ? t('toast.saved') : t('ann.published'));
      }
    });
  };

  const render = (view) => {
    const st = Router.state('announcements', { scope: 'all' });
    const cid = Store.myClassId();
    let list = Store.get('announcements');
    if (Store.role() === 'student' || Store.role() === 'pending') list = list.filter((a) => !a.classId || a.classId === cid);
    if (st.scope === 'school') list = list.filter((a) => !a.classId);
    if (st.scope === 'class') list = list.filter((a) => a.classId);

    view.innerHTML = `<div class="card">
      <div class="toolbar"><div class="segmented" data-scope>
        ${['all', 'school', 'class'].map((s) => `<button class="${st.scope === s ? 'active' : ''}" data-v="${s}">${esc(t('ann.scope.' + s))}</button>`).join('')}
      </div></div>
      <div class="list">${list.length ? list.map((a) => `
        <div class="list-item">
          <div class="stat-icon tone-${a.classId ? 'primary' : 'info'}" style="width:38px;height:38px">${icon('megaphone')}</div>
          <div class="grow">
            <div class="title">${esc(a.title)} ${a.classId ? `<span class="badge primary">${esc(Store.className(a.classId))}</span>` : `<span class="badge muted">${esc(t('ann.everyone'))}</span>`}</div>
            <div class="text">${esc(a.text)}</div>
            <div class="meta">${esc(Utils.formatDate(a.date, I18n.lang(), { day: 'numeric', month: 'long', year: 'numeric' }))} · ${esc(a.authorName || '')}</div>
          </div>
          ${canModify(a) ? `<div class="actions" style="display:flex;gap:6px"><button class="icon-btn sm" data-edit="${esc(a.id)}">${icon('edit')}</button><button class="icon-btn sm danger" data-del="${esc(a.id)}">${icon('trash')}</button></div>` : ''}
        </div>`).join('') : UI.empty(t('empty.announcements'), 'megaphone')}
      </div></div>`;

    view.querySelectorAll('[data-scope] button').forEach((b) => { b.onclick = () => { st.scope = b.dataset.v; Router.refresh(); }; });
    view.querySelectorAll('[data-edit]').forEach((b) => { b.onclick = () => modal(Store.byId('announcements', b.dataset.edit)); });
    view.querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = async () => { if (await UI.confirm(t('ann.confirmDelete'))) { await Store.remove('announcements', b.dataset.del); Utils.toast(t('toast.deleted')); } };
    });
  };

  Router.register('announcements', {
    icon: 'megaphone',
    render,
    actions: () => canWrite() ? `<button class="btn btn-primary" data-add>${icon('plus')}<span class="lbl">${esc(t('ann.add'))}</span></button>` : '',
    bindActions: (root) => { const b = root.querySelector('[data-add]'); if (b) b.onclick = () => modal(); }
  });
})();
