/**
 * Timetable — отрисовка сетки расписания (неделя × уроки), список уроков на день,
 * модальное окно урока с проверкой конфликтов.
 * Страницы «Расписание» и «Моё расписание».
 */
const Timetable = (() => {
  const { esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);

  const dayName = (d, short = false) => t(`day.${short ? 's' : ''}${d}`);

  /** Собирает элементы ячеек: Map "day_num" -> [{lesson, change, eff, time, iso}] */
  const collect = ({ type, id, weekOf }) => {
    const filter = type === 'class' ? { classId: id } : type === 'teacher' ? { teacherId: id } : { roomId: id };
    const map = new Map();
    const push = (k, v) => { if (!map.has(k)) map.set(k, []); map.get(k).push(v); };
    if (weekOf) {
      const start = Utils.weekStart(weekOf);
      for (let d = 1; d <= Store.days(); d++) {
        const iso = Utils.addDays(start, d - 1);
        Store.dayFor(iso, filter).forEach((x) => push(`${d}_${x.lesson.num}`, { ...x, iso }));
      }
    } else {
      Store.lessonsWhere(filter).forEach((l) => push(`${l.day}_${l.num}`, {
        lesson: l, change: null, eff: { subjectId: l.subjectId, teacherId: l.teacherId, roomId: l.roomId, cancelled: false }, time: Store.lessonTime(l)
      }));
    }
    return map;
  };

  const cellHtml = (x, type, { editable, conflicts, now }) => {
    const { lesson: l, eff, change } = x;
    const color = Store.subjectColor(eff.subjectId);
    const metaParts = [];
    if (type !== 'class') metaParts.push(`<span>${icon('class')}${esc(Store.className(l.classId))}</span>`);
    if (type !== 'teacher') metaParts.push(`<span title="${esc(Store.teacherName(eff.teacherId))}">${icon('user')}${esc(Store.teacherName(eff.teacherId, true))}</span>`);
    if (type !== 'room') metaParts.push(`<span>${icon('door')}${esc(Store.roomName(eff.roomId))}</span>`);
    if (type === 'teacher' && change && eff.teacherId !== l.teacherId && l.teacherId === x.viewId) {
      metaParts.push(`<span>${esc(t('change.replacedBy', { name: Store.teacherName(eff.teacherId, true) }))}</span>`);
    }
    const cls = ['cell', 'filled'];
    if (editable) cls.push('editable');
    if (conflicts.has(l.id)) cls.push('conflict');
    if (change) cls.push('changed');
    if (eff.cancelled) cls.push('cancelled');
    if (now) cls.push('now');
    const title = [Store.subjectName(eff.subjectId), Store.teacherName(eff.teacherId), Store.roomName(eff.roomId), change?.note].filter(Boolean).join(' · ');
    return `<div class="${cls.join(' ')}" style="--c:${esc(color)}" data-lesson="${esc(l.id)}" title="${esc(title)}">
      ${l.group ? `<span class="sub-tag">${esc(t('group.short', { n: l.group }))}</span>` : ''}
      <div class="subj">${esc(Store.subjectName(eff.subjectId, true))}${eff.cancelled ? ` · ${esc(t('change.cancelledShort'))}` : ''}</div>
      <div class="meta">${metaParts.join('')}</div>
    </div>`;
  };

  /** HTML сетки расписания. */
  const grid = ({ type, id, weekOf = null, editable = false }) => {
    const D = Store.days();
    const items = collect({ type, id, weekOf });
    let maxNum = Store.lessonsPerDay();
    items.forEach((_, k) => { maxNum = Math.max(maxNum, Number(k.split('_')[1])); });
    const shift = type === 'class' ? Store.shiftOf(id) : 1;
    const conflicts = Store.conflictIds();
    const today = Utils.todayISO();
    const nowM = Utils.nowMin();
    const start = weekOf ? Utils.weekStart(weekOf) : null;

    let head = `<th class="num-col">${esc(t('tt.lesson'))}</th>`;
    for (let d = 1; d <= D; d++) {
      const iso = start ? Utils.addDays(start, d - 1) : null;
      const isToday = iso ? iso === today : Utils.weekday(today) === d;
      head += `<th class="${isToday ? 'today' : ''}">${esc(dayName(d))}${iso ? `<br><span class="muted">${esc(Utils.formatDate(iso, I18n.lang(), { day: 'numeric', month: 'short' }))}</span>` : ''}</th>`;
    }

    let body = '';
    for (let n = 1; n <= maxNum; n++) {
      const tm = Store.slot(shift, n);
      body += `<tr><td class="num"><b>${n}</b><span>${tm.start}–${tm.end}</span></td>`;
      for (let d = 1; d <= D; d++) {
        const list = (items.get(`${d}_${n}`) || []).map((x) => ({ ...x, viewId: id }));
        const iso = start ? Utils.addDays(start, d - 1) : null;
        const dataAttrs = `data-day="${d}" data-num="${n}"`;
        if (!list.length) {
          body += `<td class="slot"><div class="cell empty-slot ${editable ? 'editable' : ''}" ${dataAttrs}>${editable ? '+' : ''}</div></td>`;
          continue;
        }
        const now = (x) => iso === today && nowM >= x.time.s && nowM < x.time.e && !x.eff.cancelled;
        const cells = list.map((x) => cellHtml(x, type, { editable, conflicts, now: now(x) })).join('');
        body += `<td class="slot">${list.length > 1 ? `<div class="cell-split">${cells}</div>` : cells}</td>`;
      }
      body += '</tr>';
    }

    // Компактный вид по дням (для телефонов)
    let mobile = '';
    for (let d = 1; d <= D; d++) {
      const iso = start ? Utils.addDays(start, d - 1) : null;
      const list = [];
      for (let n = 1; n <= maxNum; n++) (items.get(`${d}_${n}`) || []).forEach((x) => list.push(x));
      mobile += `<div><h4 style="margin:0 0 8px">${esc(dayName(d))}${iso ? ` <span class="muted" style="font-weight:500">${esc(Utils.formatDate(iso, I18n.lang()))}</span>` : ''}</h4>
        ${list.length ? dayList(list, { type, iso, editable }) : `<div class="muted" style="font-size:13px">${esc(t('tt.noLessons'))}</div>`}</div>`;
    }

    return `<div class="tt-wrap has-mobile"><table class="tt"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
      <div class="mobile-days">${mobile}</div>
      <div class="tt-legend">
        <span><i style="box-shadow: inset 0 0 0 2px var(--warning)"></i>${esc(t('legend.changed'))}</span>
        <span><i style="box-shadow: inset 0 0 0 2px var(--danger)"></i>${esc(t('legend.conflict'))}</span>
        <span><i style="box-shadow: inset 0 0 0 2px var(--success)"></i>${esc(t('legend.now'))}</span>
      </div>`;
  };

  /** Список уроков на день (дашборд, мобильный вид). */
  const dayList = (list, { type = 'class', iso = null, editable = false } = {}) => {
    const today = Utils.todayISO();
    const nowM = Utils.nowMin();
    return `<div class="day-list">${list.map((x) => {
      const { lesson: l, eff, change, time } = x;
      const isNow = iso === today && nowM >= time.s && nowM < time.e && !eff.cancelled;
      const past = iso === today && nowM >= time.e;
      const second = [
        type !== 'class' ? Store.className(l.classId) : null,
        type !== 'teacher' ? Store.teacherName(eff.teacherId, true) : null,
        type !== 'room' ? `${t('field.room')} ${Store.roomName(eff.roomId)}` : null,
        l.group ? t('group.short', { n: l.group }) : null
      ].filter(Boolean).join(' · ');
      let badge = '';
      if (eff.cancelled) badge = `<span class="badge danger">${esc(t('change.type.cancel'))}</span>`;
      else if (change) badge = `<span class="badge warning" title="${esc(change.note || '')}">${esc(t('change.type.' + change.type))}</span>`;
      else if (isNow) badge = `<span class="badge success">${esc(t('legend.now'))}</span>`;
      return `<div class="lesson-row ${isNow ? 'now' : ''} ${past ? 'past' : ''} ${eff.cancelled ? 'cancelled' : ''}" style="--c:${esc(Store.subjectColor(eff.subjectId))}; ${editable ? 'cursor:pointer' : ''}" data-lesson="${esc(l.id)}">
        <div class="time"><b>${l.num} ${esc(t('tt.lessonShort'))}</b><span>${time.start}–${time.end}</span></div>
        <div><div class="title">${esc(Store.subjectName(eff.subjectId))}</div><div class="sub">${esc(second)}${change?.note ? ` · ${esc(change.note)}` : ''}</div></div>
        <div>${badge}</div>
      </div>`;
    }).join('')}</div>`;
  };

  /** Обработчики кликов по сетке (редактирование для администратора). */
  const bind = (root, { type, id, editable }) => {
    if (!editable) return;
    root.querySelectorAll('[data-lesson]').forEach((el) => {
      el.addEventListener('click', () => {
        const l = Store.byId('lessons', el.dataset.lesson);
        if (l) lessonModal(l);
      });
    });
    root.querySelectorAll('.empty-slot[data-day]').forEach((el) => {
      el.addEventListener('click', () => {
        const base = { day: Number(el.dataset.day), num: Number(el.dataset.num), group: 0 };
        if (type === 'class') base.classId = id;
        if (type === 'teacher') base.teacherId = id;
        if (type === 'room') base.roomId = id;
        lessonModal(base);
      });
    });
  };

  /** Модальное окно добавления/редактирования урока. */
  const lessonModal = (lesson) => {
    const isNew = !lesson.id;
    const l = { classId: '', subjectId: '', teacherId: '', roomId: '', group: 0, day: 1, num: 1, ...lesson };
    const days = Array.from({ length: Store.days() }, (_, i) => ({ id: i + 1, name: dayName(i + 1) }));
    const nums = Array.from({ length: Math.max(Store.lessonsPerDay(), 8) }, (_, i) => ({ id: i + 1, name: `${i + 1}` }));
    const groups = [{ id: 0, name: t('group.all') }, { id: 1, name: t('group.n', { n: 1 }) }, { id: 2, name: t('group.n', { n: 2 }) }];
    const body = `
      <div class="form-warn hidden" data-warn></div>
      <div class="form-grid">
        ${UI.field(t('field.class'), `<select class="select" name="classId" required>${UI.options(Store.get('classes'), l.classId, { empty: '—' })}</select>`)}
        ${UI.field(t('field.group'), `<select class="select" name="group">${UI.options(groups, l.group)}</select>`)}
        ${UI.field(t('field.day'), `<select class="select" name="day">${UI.options(days, l.day)}</select>`)}
        ${UI.field(t('field.num'), `<select class="select" name="num">${UI.options(nums, l.num)}</select>`, { hint: '<span data-time></span>' })}
        ${UI.field(t('field.subject'), `<select class="select" name="subjectId" required>${UI.options(Store.get('subjects'), l.subjectId, { empty: '—' })}</select>`, { full: true })}
        ${UI.field(t('field.teacher'), `<select class="select" name="teacherId">${UI.options(Store.get('teachers'), l.teacherId, { label: (x) => x.fullName, empty: '—' })}</select>`)}
        ${UI.field(t('tt.by.room'), `<select class="select" name="roomId">${UI.options(Store.get('rooms'), l.roomId, { empty: '—' })}</select>`)}
      </div>
      <label class="checkbox"><input type="checkbox" name="force"> ${esc(t('lesson.force'))}</label>`;

    UI.modal({
      title: isNew ? t('lesson.add') : t('lesson.edit'),
      body,
      footerLeft: isNew ? '' : `<button type="button" class="btn btn-danger" data-del>${icon('trash')} ${esc(t('action.delete'))}</button>`,
      onOpen: (form, ctx) => {
        const warn = form.querySelector('[data-warn]');
        const timeEl = form.querySelector('[data-time]');
        const read = () => {
          const f = UI.formData(form);
          return { ...l, ...f, day: Number(f.day), num: Number(f.num), group: Number(f.group) };
        };
        const update = () => {
          const c = read();
          const tm = Store.slot(Store.shiftOf(c.classId), c.num);
          timeEl.textContent = `${tm.start}–${tm.end}`;
          const errs = c.classId ? Store.checkLesson(c) : [];
          warn.innerHTML = errs.map(esc).join('<br>');
          warn.classList.toggle('hidden', !errs.length);
        };
        // Автоподстановка учителя из нагрузки и его кабинета
        form.subjectId.addEventListener('change', () => {
          const c = read();
          const p = Store.get('plan').find((x) => x.classId === c.classId && x.subjectId === c.subjectId);
          if (p) {
            const tid = c.group === 2 && p.teacherId2 ? p.teacherId2 : p.teacherId;
            if (tid) form.teacherId.value = tid;
          }
          update();
          form.teacherId.dispatchEvent(new Event('change'));
        });
        form.teacherId.addEventListener('change', () => {
          const tr = Store.byId('teachers', form.teacherId.value);
          if (tr && tr.roomId && !form.roomId.value) form.roomId.value = tr.roomId;
          update();
        });
        ['classId', 'day', 'num', 'group', 'roomId'].forEach((n) => form[n].addEventListener('change', update));
        update();
        const del = ctx.root.querySelector('[data-del]');
        if (del) del.onclick = async () => {
          ctx.close();
          if (await UI.confirm(t('lesson.confirmDelete'))) {
            await Store.remove('lessons', l.id);
            Utils.toast(t('toast.deleted'));
          }
        };
      },
      onSubmit: async (f, ctx) => {
        const c = { ...l, classId: f.classId, subjectId: f.subjectId, teacherId: f.teacherId, roomId: f.roomId, day: Number(f.day), num: Number(f.num), group: Number(f.group) };
        if (!c.classId || !c.subjectId) { ctx.error(esc(t('valid.classSubject'))); return false; }
        const errs = Store.checkLesson(c);
        if (errs.length && !f.force) { ctx.error(`<b>${esc(t('conflict.title'))}</b><br>${errs.map(esc).join('<br>')}`); return false; }
        if (isNew) c.id = `l_${Utils.uid('m').slice(2)}`;
        await Store.save('lessons', c);
        Utils.toast(isNew ? t('toast.added') : t('toast.saved'));
      }
    });
  };

  /** Экспорт сетки в CSV. */
  const exportCSV = ({ type, id, weekOf }) => {
    const D = Store.days();
    const items = collect({ type, id, weekOf });
    const shift = type === 'class' ? Store.shiftOf(id) : 1;
    const rows = [[t('tt.lesson'), t('tt.time'), ...Array.from({ length: D }, (_, i) => dayName(i + 1))]];
    for (let n = 1; n <= Store.lessonsPerDay(); n++) {
      const tm = Store.slot(shift, n);
      const row = [n, `${tm.start}-${tm.end}`];
      for (let d = 1; d <= D; d++) {
        row.push((items.get(`${d}_${n}`) || []).map((x) => [
          Store.subjectName(x.eff.subjectId) + (x.eff.cancelled ? ` (${t('change.type.cancel')})` : ''),
          type !== 'class' ? Store.className(x.lesson.classId) : null,
          type !== 'teacher' ? Store.teacherName(x.eff.teacherId, true) : null,
          type !== 'room' ? Store.roomName(x.eff.roomId) : null,
          x.lesson.group ? t('group.short', { n: x.lesson.group }) : null
        ].filter(Boolean).join(' / ')).join(' | '));
      }
      rows.push(row);
    }
    const name = type === 'class' ? Store.className(id) : type === 'teacher' ? Store.teacherName(id, true) : Store.roomName(id);
    Utils.downloadCSV(`raspisanie_${name}.csv`.replace(/\s+/g, '_'), rows);
  };

  return { grid, dayList, bind, lessonModal, exportCSV, dayName, collect };
})();

// =====================================================================
// Страница «Расписание»
// =====================================================================
(() => {
  const { esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);

  const defaults = () => {
    const role = Store.role();
    if (role === 'teacher' && Store.myTeacherId()) return { type: 'teacher', id: Store.myTeacherId() };
    if (Store.myClassId()) return { type: 'class', id: Store.myClassId() };
    return { type: 'class', id: Store.get('classes')[0]?.id || '' };
  };

  const listFor = (type) => type === 'teacher' ? Store.get('teachers').map((x) => ({ id: x.id, name: x.fullName }))
    : type === 'room' ? Store.get('rooms') : Store.get('classes');

  const renderSchedule = (view, params, { mine = false } = {}) => {
    const st = Router.state(mine ? 'my' : 'schedule', { ...defaults(), mode: 'week', date: Utils.todayISO() });
    if (params.get('type')) st.type = params.get('type');
    if (params.get('id')) st.id = params.get('id');
    if (mine) Object.assign(st, defaults());
    const list = listFor(st.type);
    if (!list.find((x) => x.id === st.id)) st.id = list[0]?.id || '';
    const weekOf = st.mode === 'date' ? st.date : null;
    const editable = Store.canEdit() && !weekOf;

    const title = st.type === 'class' ? t('tt.ofClass', { name: Store.className(st.id) })
      : st.type === 'teacher' ? t('tt.ofTeacher', { name: Store.teacherName(st.id, true) })
        : t('tt.ofRoom', { name: Store.roomName(st.id) });
    if (mine) Router.setHeader(t('page.my.title'), title);

    let extra = '';
    if (st.type === 'class') {
      const c = Store.byId('classes', st.id);
      if (c) extra = `${t('field.homeroom')}: ${Store.teacherName(c.homeroomId, true)} · ${t('field.shift')}: ${c.shift || 1} · ${t('stat.hoursWeek')}: ${Store.classHours(c.id)}`;
    } else if (st.type === 'teacher') {
      const tr = Store.byId('teachers', st.id);
      if (tr) extra = `${t('stat.hoursWeek')}: ${Store.teacherHours(tr.id)} / ${tr.maxHours || '—'} · ${t('field.room')}: ${Store.roomName(tr.roomId)}`;
    } else {
      const r = Store.byId('rooms', st.id);
      if (r) extra = `${t('stat.hoursWeek')}: ${Store.roomHours(r.id)} · ${t('room.type.' + (r.type || 'regular'))}`;
    }

    const weekLabel = weekOf ? `${Utils.formatDate(Utils.weekStart(weekOf), I18n.lang(), { day: 'numeric', month: 'short' })} – ${Utils.formatDate(Utils.addDays(Utils.weekStart(weekOf), Store.days() - 1), I18n.lang(), { day: 'numeric', month: 'short' })}` : '';

    view.innerHTML = `
      <div class="card">
        <div class="toolbar">
          ${mine ? '' : `<div class="segmented" data-type>
            ${['class', 'teacher', 'room'].map((x) => `<button class="${st.type === x ? 'active' : ''}" data-v="${x}">${esc(t('tt.by.' + x))}</button>`).join('')}
          </div>
          <select class="select" data-entity>${UI.options(list, st.id)}</select>`}
          <div class="segmented" data-mode>
            <button class="${st.mode === 'week' ? 'active' : ''}" data-v="week">${esc(t('tt.mode.base'))}</button>
            <button class="${st.mode === 'date' ? 'active' : ''}" data-v="date">${esc(t('tt.mode.week'))}</button>
          </div>
          ${weekOf ? `<div style="display:flex;gap:6px;align-items:center">
              <button class="icon-btn" data-shift="-7">${icon('left')}</button>
              <input type="date" class="input" style="min-width:150px" value="${esc(st.date)}" data-date>
              <button class="icon-btn" data-shift="7">${icon('right')}</button>
            </div>` : ''}
          <div class="spacer"></div>
          <button class="btn btn-ghost btn-sm" data-print>${icon('printer')} ${esc(t('action.print'))}</button>
          <button class="btn btn-ghost btn-sm" data-csv>${icon('download')} CSV</button>
        </div>
        <div class="card-header" style="border-bottom:0;padding-bottom:4px">
          <div><h3>${esc(title)}${weekOf ? ` <span class="sub">· ${esc(weekLabel)}</span>` : ''}</h3><div class="sub">${esc(extra)}</div></div>
          ${editable ? `<span class="badge primary no-print">${icon('edit')} ${esc(t('tt.editHint'))}</span>` : ''}
          ${Store.canEdit() && weekOf ? `<span class="badge muted no-print">${esc(t('tt.weekHint'))}</span>` : ''}
        </div>
        <div style="padding: 0 10px 6px" id="tt-root">
          ${st.id ? Timetable.grid({ type: st.type, id: st.id, weekOf, editable }) : UI.empty(t('empty.noData'))}
        </div>
      </div>`;

    const root = view.querySelector('#tt-root');
    Timetable.bind(root, { type: st.type, id: st.id, editable });
    view.querySelectorAll('[data-type] button').forEach((b) => { b.onclick = () => { st.type = b.dataset.v; st.id = listFor(st.type)[0]?.id || ''; Router.go('schedule'); Router.refresh(); }; });
    const ent = view.querySelector('[data-entity]');
    if (ent) ent.onchange = () => { st.id = ent.value; Router.go('schedule'); Router.refresh(); };
    view.querySelectorAll('[data-mode] button').forEach((b) => { b.onclick = () => { st.mode = b.dataset.v; Router.refresh(); }; });
    view.querySelectorAll('[data-shift]').forEach((b) => { b.onclick = () => { st.date = Utils.addDays(st.date, Number(b.dataset.shift)); Router.refresh(); }; });
    const dt = view.querySelector('[data-date]');
    if (dt) dt.onchange = () => { if (dt.value) { st.date = dt.value; Router.refresh(); } };
    view.querySelector('[data-print]').onclick = () => window.print();
    view.querySelector('[data-csv]').onclick = () => Timetable.exportCSV({ type: st.type, id: st.id, weekOf });
  };

  Router.register('schedule', {
    icon: 'calendar',
    render: (view, params) => renderSchedule(view, params),
    actions: () => Store.canEdit() ? `<button class="btn btn-primary" data-add>${icon('plus')}<span class="lbl">${esc(t('lesson.add'))}</span></button>` : '',
    bindActions: (root) => {
      const b = root.querySelector('[data-add]');
      if (b) b.onclick = () => {
        const st = Router.state('schedule', {});
        const base = { day: 1, num: 1, group: 0 };
        if (st.type === 'class') base.classId = st.id;
        if (st.type === 'teacher') base.teacherId = st.id;
        if (st.type === 'room') base.roomId = st.id;
        Timetable.lessonModal(base);
      };
    }
  });

  Router.register('my', {
    icon: 'user',
    roles: ['teacher', 'student'],
    hidden: () => !(Store.myClassId() || Store.myTeacherId()),
    render: (view, params) => {
      if (!Store.myClassId() && !Store.myTeacherId()) { view.innerHTML = `<div class="card">${UI.empty(t('my.noLink'), 'user')}</div>`; return; }
      renderSchedule(view, params, { mine: true });
    }
  });
})();
