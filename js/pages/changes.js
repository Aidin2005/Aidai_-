/**
 * Замены — изменения в расписании на конкретную дату:
 * замена учителя, смена кабинета, замена предмета, отмена урока.
 * Подбор свободных учителей и кабинетов на нужное время.
 */
(() => {
  const { esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);
  const TYPES = ['replace', 'room', 'subject', 'cancel'];

  const changeModal = (date, existing = null, preset = {}) => {
    const c = existing ? { ...existing } : { id: '', date, lessonId: '', type: 'replace', teacherId: '', roomId: '', subjectId: '', note: '', ...preset };
    const lesson0 = c.lessonId ? Store.byId('lessons', c.lessonId) : null;
    let classId = lesson0 ? lesson0.classId : (preset.classId || Store.get('classes')[0]?.id || '');

    const lessonOptions = (cid, d) => {
      const wd = Utils.weekday(d);
      return Store.lessonsWhere({ classId: cid, day: wd }).map((l) => ({
        id: l.id,
        name: `${l.num} ${t('tt.lessonShort')} · ${Store.subjectName(l.subjectId)} · ${Store.teacherName(l.teacherId, true)}${l.group ? ` · ${t('group.short', { n: l.group })}` : ''}`
      }));
    };

    const body = `
      <div class="form-grid">
        ${UI.field(t('field.date'), `<input type="date" class="input" name="date" value="${esc(c.date)}" required>`)}
        ${UI.field(t('field.class'), `<select class="select" name="classId">${UI.options(Store.get('classes'), classId)}</select>`)}
        ${UI.field(t('field.lesson'), `<select class="select" name="lessonId" required></select>`, { full: true })}
        ${UI.field(t('field.changeType'), `<select class="select" name="type">${UI.options(TYPES.map((x) => ({ id: x, name: t('change.type.' + x) })), c.type)}</select>`, { full: true })}
        <div class="full" data-f="subject">${UI.field(t('field.newSubject'), `<select class="select" name="subjectId">${UI.options(Store.get('subjects'), c.subjectId, { empty: '—' })}</select>`)}</div>
        <div class="full" data-f="teacher">${UI.field(t('field.newTeacher'), `<select class="select" name="teacherId"></select>`, { hint: esc(t('change.freeHint')) })}</div>
        <div class="full" data-f="room">${UI.field(t('field.newRoom'), `<select class="select" name="roomId"></select>`)}</div>
        ${UI.field(t('field.note'), `<input class="input" name="note" value="${esc(c.note || '')}" placeholder="${esc(t('change.notePh'))}">`, { full: true })}
      </div>`;

    UI.modal({
      title: existing ? t('change.edit') : t('change.add'),
      body,
      onOpen: (form) => {
        const fillLessons = () => {
          const opts = lessonOptions(form.classId.value, form.date.value || date);
          form.lessonId.innerHTML = opts.length ? UI.options(opts, c.lessonId) : `<option value="">${esc(t('tt.noLessons'))}</option>`;
          fillFree();
        };
        const fillFree = () => {
          const l = Store.byId('lessons', form.lessonId.value);
          const iso = form.date.value || date;
          const subj = form.subjectId.value || (l && l.subjectId);
          if (!l) { form.teacherId.innerHTML = ''; form.roomId.innerHTML = ''; return; }
          const freeT = new Set(Store.freeTeachers(l, iso).map((x) => x.id));
          if (c.teacherId) freeT.add(c.teacherId);
          const teachers = Store.get('teachers').filter((x) => x.id !== l.teacherId).map((x) => ({
            id: x.id, free: freeT.has(x.id), match: (x.subjectIds || []).includes(subj),
            name: `${x.fullName}${freeT.has(x.id) ? ` — ${t('change.free')}` : ` — ${t('change.busy')}`}${(x.subjectIds || []).includes(subj) ? ' ★' : ''}`
          })).sort((a, b) => (b.free - a.free) || (b.match - a.match) || Utils.cmp(a.name, b.name));
          form.teacherId.innerHTML = UI.options(teachers, c.teacherId, { empty: '—' });
          const freeR = new Set(Store.freeRooms(l, iso).map((x) => x.id));
          if (c.roomId) freeR.add(c.roomId);
          const rooms = Store.get('rooms').map((r) => ({ id: r.id, free: freeR.has(r.id), name: `${r.name}${freeR.has(r.id) ? '' : ` — ${t('change.busy')}`}` }))
            .sort((a, b) => (b.free - a.free) || Utils.cmp(a.name, b.name));
          form.roomId.innerHTML = UI.options(rooms, c.roomId, { empty: '—' });
        };
        const toggle = () => {
          const ty = form.type.value;
          form.querySelector('[data-f="teacher"]').classList.toggle('hidden', !(ty === 'replace' || ty === 'subject'));
          form.querySelector('[data-f="subject"]').classList.toggle('hidden', ty !== 'subject');
          form.querySelector('[data-f="room"]').classList.toggle('hidden', ty === 'cancel');
        };
        form.classId.onchange = fillLessons;
        form.date.onchange = fillLessons;
        form.lessonId.onchange = fillFree;
        form.subjectId.onchange = fillFree;
        form.type.onchange = toggle;
        fillLessons();
        toggle();
      },
      onSubmit: async (f, ctx) => {
        if (!f.date) { ctx.error(esc(t('valid.date'))); return false; }
        if (Utils.weekday(f.date) > Store.days()) { ctx.error(esc(t('valid.weekend'))); return false; }
        if (!f.lessonId) { ctx.error(esc(t('valid.lesson'))); return false; }
        if (f.type === 'replace' && !f.teacherId) { ctx.error(esc(t('valid.teacher'))); return false; }
        if (f.type === 'subject' && !f.subjectId) { ctx.error(esc(t('valid.subject'))); return false; }
        if (f.type === 'room' && !f.roomId) { ctx.error(esc(t('valid.room'))); return false; }
        const dup = Store.get('changes').find((x) => x.date === f.date && x.lessonId === f.lessonId && x.id !== c.id);
        if (dup) { ctx.error(esc(t('valid.dupChange'))); return false; }
        const out = {
          id: c.id || Utils.uid('ch'), date: f.date, lessonId: f.lessonId, type: f.type,
          teacherId: f.type === 'cancel' || f.type === 'room' ? '' : f.teacherId,
          subjectId: f.type === 'subject' ? f.subjectId : '',
          roomId: f.type === 'cancel' ? '' : f.roomId,
          note: f.note, createdAt: c.createdAt || new Date().toISOString()
        };
        await Store.save('changes', out);
        Utils.toast(existing ? t('toast.saved') : t('toast.added'));
      }
    });
  };

  const render = (view) => {
    const st = Router.state('changes', { date: Utils.todayISO(), onlyMine: true });
    const mineAvailable = !!(Store.myClassId() || Store.myTeacherId());
    const iso = st.date;
    let rows = Store.changesOn(iso).map((c) => ({ c, l: Store.byId('lessons', c.lessonId) })).filter((x) => x.l);
    if (mineAvailable && st.onlyMine) {
      const tid = Store.myTeacherId(), cid = Store.myClassId();
      rows = rows.filter(({ c, l }) => (cid && l.classId === cid) || (tid && (l.teacherId === tid || c.teacherId === tid)));
    }
    rows.sort((a, b) => Utils.cmp(Store.className(a.l.classId), Store.className(b.l.classId)) || a.l.num - b.l.num);
    const isWeekend = Utils.weekday(iso) > Store.days();

    // Ближайшие дни с заменами
    const upcoming = {};
    Store.get('changes').forEach((c) => { if (c.date >= Utils.todayISO()) upcoming[c.date] = (upcoming[c.date] || 0) + 1; });
    const upDates = Object.keys(upcoming).sort().slice(0, 8);

    view.innerHTML = `
      <div class="stack">
        <div class="card">
          <div class="toolbar">
            <button class="icon-btn" data-shift="-1">${icon('left')}</button>
            <input type="date" class="input" style="max-width:170px" value="${esc(iso)}" data-date>
            <button class="icon-btn" data-shift="1">${icon('right')}</button>
            <button class="btn btn-ghost btn-sm" data-today>${esc(t('action.today'))}</button>
            ${mineAvailable ? `<label class="checkbox"><input type="checkbox" data-mine ${st.onlyMine ? 'checked' : ''}> ${esc(t('change.onlyMine'))}</label>` : ''}
            <div class="spacer"></div>
            <button class="btn btn-ghost btn-sm" data-csv>${icon('download')} CSV</button>
          </div>
          <div class="card-header" style="border-bottom:0"><h3>${esc(Utils.formatDate(iso, I18n.lang(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</h3>
            <span class="badge ${rows.length ? 'warning' : 'success'}">${esc(t('change.count', { n: rows.length }))}</span></div>
          ${isWeekend ? UI.empty(t('change.weekend'), 'calendar') : rows.length ? `
          <div class="table-wrap"><table class="table">
            <thead><tr><th>${esc(t('field.class'))}</th><th>${esc(t('tt.lesson'))}</th><th>${esc(t('change.was'))}</th><th>${esc(t('field.changeType'))}</th><th>${esc(t('change.became'))}</th><th>${esc(t('field.note'))}</th>${Store.canEdit() ? '<th></th>' : ''}</tr></thead>
            <tbody>${rows.map(({ c, l }) => {
              const tm = Store.lessonTime(l);
              const became = c.type === 'cancel' ? '—' : [
                c.subjectId ? Store.subjectName(c.subjectId) : null,
                c.teacherId ? Store.teacherName(c.teacherId, true) : null,
                c.roomId ? `${t('field.room')} ${Store.roomName(c.roomId)}` : null
              ].filter(Boolean).join(' · ');
              return `<tr>
                <td class="strong">${esc(Store.className(l.classId))}${l.group ? ` <span class="badge muted">${esc(t('group.short', { n: l.group }))}</span>` : ''}</td>
                <td class="nowrap">${l.num} · <span class="muted">${tm.start}–${tm.end}</span></td>
                <td>${esc(Store.subjectName(l.subjectId))}<div class="muted" style="font-size:12px">${esc(Store.teacherName(l.teacherId, true))} · ${esc(Store.roomName(l.roomId))}</div></td>
                <td><span class="badge ${c.type === 'cancel' ? 'danger' : 'warning'}">${esc(t('change.type.' + c.type))}</span></td>
                <td>${esc(became)}</td>
                <td class="muted">${esc(c.note || '')}</td>
                ${Store.canEdit() ? `<td><div class="actions"><button class="icon-btn sm" data-edit="${esc(c.id)}">${icon('edit')}</button><button class="icon-btn sm danger" data-del="${esc(c.id)}">${icon('trash')}</button></div></td>` : ''}
              </tr>`;
            }).join('')}</tbody></table></div>` : UI.empty(t('empty.changes'), 'swap')}
        </div>
        ${upDates.length ? `<div class="card"><div class="card-header"><h3>${esc(t('change.upcoming'))}</h3></div>
          <div class="card-body" style="display:flex;gap:8px;flex-wrap:wrap">${upDates.map((d) => `<button class="btn ${d === iso ? 'btn-primary' : 'btn-ghost'} btn-sm" data-go="${d}">${esc(Utils.formatDate(d, I18n.lang(), { weekday: 'short', day: 'numeric', month: 'short' }))} · ${upcoming[d]}</button>`).join('')}</div></div>` : ''}
      </div>`;

    const setDate = (d) => { st.date = d; Router.refresh(); };
    view.querySelectorAll('[data-shift]').forEach((b) => { b.onclick = () => setDate(Utils.addDays(st.date, Number(b.dataset.shift))); });
    view.querySelector('[data-date]').onchange = (e) => { if (e.target.value) setDate(e.target.value); };
    view.querySelector('[data-today]').onclick = () => setDate(Utils.todayISO());
    view.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => setDate(b.dataset.go); });
    const mine = view.querySelector('[data-mine]');
    if (mine) mine.onchange = () => { st.onlyMine = mine.checked; Router.refresh(); };
    view.querySelectorAll('[data-edit]').forEach((b) => { b.onclick = () => changeModal(iso, Store.byId('changes', b.dataset.edit)); });
    view.querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = async () => { if (await UI.confirm(t('change.confirmDelete'))) { await Store.remove('changes', b.dataset.del); Utils.toast(t('toast.deleted')); } };
    });
    view.querySelector('[data-csv]').onclick = () => {
      Utils.downloadCSV(`zameny_${iso}.csv`, [
        [t('field.date'), t('field.class'), t('tt.lesson'), t('change.was'), t('field.changeType'), t('change.became'), t('field.note')],
        ...rows.map(({ c, l }) => [iso, Store.className(l.classId), l.num, `${Store.subjectName(l.subjectId)} / ${Store.teacherName(l.teacherId, true)}`, t('change.type.' + c.type),
          [c.subjectId && Store.subjectName(c.subjectId), c.teacherId && Store.teacherName(c.teacherId, true), c.roomId && Store.roomName(c.roomId)].filter(Boolean).join(' / '), c.note || ''])
      ]);
    };
  };

  Router.register('changes', {
    icon: 'swap',
    render,
    actions: () => Store.canEdit() ? `<button class="btn btn-primary" data-add>${icon('plus')}<span class="lbl">${esc(t('change.add'))}</span></button>` : '',
    bindActions: (root) => {
      const b = root.querySelector('[data-add]');
      if (b) b.onclick = () => changeModal(Router.state('changes', { date: Utils.todayISO() }).date);
    }
  });
})();
