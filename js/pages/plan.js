/**
 * Учебная нагрузка (план): какой предмет, какой учитель и сколько часов в неделю у класса.
 * Сравнение плана с сеткой, копирование нагрузки, автоматическая генерация расписания.
 */
const PlanPage = (() => {
  const { esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);

  const itemModal = (item, classId) => {
    const x = item ? { ...item } : { classId, subjectId: '', teacherId: '', teacherId2: '', hours: 1 };
    const teacherOpts = (subjectId) => {
      const all = Store.get('teachers');
      return [...all].sort((a, b) => ((b.subjectIds || []).includes(subjectId) - (a.subjectIds || []).includes(subjectId)) || Utils.cmp(a.fullName, b.fullName))
        .map((tr) => ({ id: tr.id, name: `${tr.fullName}${(tr.subjectIds || []).includes(subjectId) ? ' ★' : ''} (${Store.planTeacherHours(tr.id)}/${tr.maxHours || '—'})` }));
    };
    UI.modal({
      title: item ? t('plan.edit') : t('plan.add'),
      body: `<div class="form-grid">
        ${UI.field(t('field.class'), `<select class="select" name="classId">${UI.options(Store.get('classes'), x.classId)}</select>`)}
        ${UI.field(t('field.hours'), `<input class="input" type="number" min="1" max="10" name="hours" value="${esc(x.hours)}">`)}
        ${UI.field(t('field.subject'), `<select class="select" name="subjectId">${UI.options(Store.get('subjects'), x.subjectId, { empty: '—' })}</select>`, { full: true })}
        ${UI.field(t('field.teacher'), `<select class="select" name="teacherId"></select>`, { full: true, hint: esc(t('plan.teacherHint')) })}
        ${UI.field(t('field.teacher2'), `<select class="select" name="teacherId2"></select>`, { full: true, hint: esc(t('plan.splitHint')) })}
      </div>`,
      onOpen: (form) => {
        const fill = () => {
          const opts = teacherOpts(form.subjectId.value);
          form.teacherId.innerHTML = UI.options(opts, form.teacherId.value || x.teacherId, { empty: '—' });
          form.teacherId2.innerHTML = UI.options(opts, form.teacherId2.value || x.teacherId2, { empty: t('plan.noSplit') });
          if (!form.teacherId.value) {
            const first = Store.get('teachers').find((tr) => (tr.subjectIds || []).includes(form.subjectId.value));
            if (first) form.teacherId.value = first.id;
          }
        };
        form.subjectId.onchange = fill;
        fill();
      },
      onSubmit: async (f, ctx) => {
        if (!f.subjectId) { ctx.error(esc(t('valid.subject'))); return false; }
        if (!f.teacherId) { ctx.error(esc(t('valid.teacher'))); return false; }
        if (!(f.hours >= 1 && f.hours <= 10)) { ctx.error(esc(t('valid.hours'))); return false; }
        if (f.teacherId2 && f.teacherId2 === f.teacherId) { ctx.error(esc(t('valid.sameTeacher'))); return false; }
        if (Store.get('plan').some((p) => p.id !== x.id && p.classId === f.classId && p.subjectId === f.subjectId)) { ctx.error(esc(t('valid.planDup'))); return false; }
        await Store.save('plan', { ...x, id: x.id || `p_${f.classId}_${f.subjectId}`, classId: f.classId, subjectId: f.subjectId, teacherId: f.teacherId, teacherId2: f.teacherId2, hours: f.hours });
        Utils.toast(item ? t('toast.saved') : t('toast.added'));
      }
    });
  };

  const copyModal = (toClassId) => {
    UI.modal({
      title: t('plan.copy'),
      body: `${UI.field(t('plan.copyFrom'), `<select class="select" name="from">${UI.options(Store.get('classes').filter((c) => c.id !== toClassId), '')}</select>`, { hint: esc(t('plan.copyHint', { cls: Store.className(toClassId) })) })}`,
      submitText: t('action.copy'),
      onSubmit: async (f) => {
        const ops = Store.get('plan').filter((p) => p.classId === toClassId).map((p) => ({ op: 'delete', coll: 'plan', id: p.id }));
        Store.get('plan').filter((p) => p.classId === f.from).forEach((p) => ops.push({ op: 'set', coll: 'plan', data: { ...p, id: `p_${toClassId}_${p.subjectId}`, classId: toClassId } }));
        await DB.batch(ops);
        Utils.toast(t('toast.saved'));
      }
    });
  };

  /** Генератор расписания: параметры → запуск → предпросмотр результата → применение. */
  const generatorModal = (preselect = null) => {
    const classes = Store.get('classes');
    UI.modal({
      title: t('gen.title'),
      wide: true,
      submitText: t('gen.run'),
      body: `<p class="mt-0 muted">${esc(t('gen.text'))}</p>
        ${UI.field(t('gen.classes'), `<div class="chips-select">${classes.map((c) => `<label><input type="checkbox" name="classIds" data-multi value="${esc(c.id)}" ${!preselect || preselect.includes(c.id) ? 'checked' : ''}>${esc(c.name)} <span class="muted">${Store.planClassHours(c.id)}${esc(t('unit.h'))}</span></label>`).join('')}</div>`)}
        <div style="display:flex;gap:8px;margin:-4px 0 14px"><button type="button" class="btn btn-ghost btn-sm" data-all>${esc(t('action.selectAll'))}</button><button type="button" class="btn btn-ghost btn-sm" data-none>${esc(t('action.selectNone'))}</button></div>
        ${UI.field(t('gen.attempts'), `<input class="input" type="number" name="attempts" min="1" max="300" value="60">`, { hint: esc(t('gen.attemptsHint')) })}
        <div class="form-warn">${esc(t('gen.warn'))}</div>`,
      onOpen: (form) => {
        form.querySelector('[data-all]').onclick = () => form.querySelectorAll('[name=classIds]').forEach((c) => { c.checked = true; });
        form.querySelector('[data-none]').onclick = () => form.querySelectorAll('[name=classIds]').forEach((c) => { c.checked = false; });
      },
      onSubmit: async (f, ctx) => {
        if (!f.classIds.length) { ctx.error(esc(t('gen.noClasses'))); return false; }
        const items = Store.get('plan').filter((p) => f.classIds.includes(p.classId));
        if (!items.length) { ctx.error(esc(t('gen.noPlan'))); return false; }
        const started = performance.now();
        const res = Generator.run({
          settings: Store.settings(), classes: Store.get('classes'), teachers: Store.get('teachers'), subjects: Store.get('subjects'),
          rooms: Store.get('rooms'), plan: Store.get('plan'), lessons: Store.get('lessons')
        }, { classIds: f.classIds, attempts: Math.min(300, Math.max(1, Number(f.attempts) || 60)) });
        const ms = Math.round(performance.now() - started);
        setTimeout(() => resultModal(res, f.classIds, ms), 0);
      }
    });
  };

  const resultModal = (res, classIds, ms) => {
    const planned = Utils.sum(Store.get('plan').filter((p) => classIds.includes(p.classId)).map((p) => p.hours));
    const unplacedRows = Object.entries(res.unplaced).map(([pid, n]) => {
      const p = Store.byId('plan', pid);
      return p ? `<tr><td>${esc(Store.className(p.classId))}</td><td>${esc(Store.subjectName(p.subjectId))}</td><td>${esc(Store.teacherName(p.teacherId, true))}</td><td><span class="badge danger">${n}</span></td></tr>` : '';
    }).join('');
    UI.modal({
      title: t('gen.result'),
      wide: true,
      submitText: t('gen.apply'),
      body: `<div class="grid grid-4" style="gap:10px;margin-bottom:16px">
          <div class="card stat"><div><div class="stat-label">${esc(t('gen.placed'))}</div><div class="stat-value">${planned - res.unplacedCount}/${planned}</div></div></div>
          <div class="card stat"><div><div class="stat-label">${esc(t('gen.unplaced'))}</div><div class="stat-value" style="color:${res.unplacedCount ? 'var(--danger)' : 'var(--success)'}">${res.unplacedCount}</div></div></div>
          <div class="card stat"><div><div class="stat-label">${esc(t('gen.tGaps'))}</div><div class="stat-value">${res.teacherGaps}</div></div></div>
          <div class="card stat"><div><div class="stat-label">${esc(t('gen.repeats'))}</div><div class="stat-value">${res.repeats}</div></div></div>
        </div>
        <p class="muted mt-0">${esc(t('gen.time', { ms }))}${res.noRoom ? ` · ${esc(t('gen.noRoom', { n: res.noRoom }))}` : ''}</p>
        ${unplacedRows ? `<div class="form-warn">${esc(t('gen.unplacedHint'))}</div><div class="table-wrap"><table class="table"><thead><tr><th>${esc(t('field.class'))}</th><th>${esc(t('field.subject'))}</th><th>${esc(t('field.teacher'))}</th><th>${esc(t('unit.h'))}</th></tr></thead><tbody>${unplacedRows}</tbody></table></div>` : `<div class="insight">${icon('check')} ${esc(t('gen.perfect'))}</div>`}`,
      onSubmit: async () => {
        await Store.applyLessons(res.lessons, classIds);
        Utils.toast(t('gen.applied'));
        Router.go('schedule');
      }
    });
  };

  const render = (view) => {
    const classes = Store.get('classes');
    const st = Router.state('plan', { classId: classes[0]?.id || '' });
    if (!classes.find((c) => c.id === st.classId)) st.classId = classes[0]?.id || '';
    const status = Store.planStatus().filter((x) => x.item.classId === st.classId);
    const total = Utils.sum(status.map((x) => Number(x.item.hours) || 0));
    const fact = Store.classHours(st.classId);
    const cap = Store.days() * Store.lessonsPerDay();

    // Сводка по всем классам
    const summary = classes.map((c) => {
      const p = Store.planClassHours(c.id), f = Store.classHours(c.id);
      return `<button class="btn ${c.id === st.classId ? 'btn-primary' : 'btn-ghost'} btn-sm" data-cls="${esc(c.id)}">${esc(c.name)} · ${f}/${p}${f !== p ? ' ⚠' : ''}</button>`;
    }).join('');

    view.innerHTML = `
      <div class="stack">
        <div class="card"><div class="card-body" style="display:flex;gap:8px;flex-wrap:wrap">${summary || UI.empty(t('empty.noData'))}</div></div>
        <div class="card">
          <div class="card-header">
            <div><h3>${esc(t('plan.ofClass', { name: Store.className(st.classId) }))}</h3>
              <div class="sub">${esc(t('plan.summary', { plan: total, fact, cap }))}</div></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn btn-ghost btn-sm" data-copy>${icon('copy')} ${esc(t('plan.copy'))}</button>
              <button class="btn btn-ghost btn-sm" data-gen-one>${icon('wand')} ${esc(t('gen.forClass'))}</button>
              <button class="btn btn-ghost btn-sm" data-add-item>${icon('plus')} ${esc(t('plan.add'))}</button>
            </div>
          </div>
          ${total > cap ? `<div class="form-error" style="margin:14px 20px 0">${esc(t('plan.overCap', { cap }))}</div>` : ''}
          ${status.length ? `<div class="table-wrap"><table class="table">
            <thead><tr><th>${esc(t('field.subject'))}</th><th>${esc(t('field.teacher'))}</th><th>${esc(t('field.teacher2'))}</th><th>${esc(t('col.planHours'))}</th><th>${esc(t('col.factHours'))}</th><th>${esc(t('col.status'))}</th><th></th></tr></thead>
            <tbody>${status.map(({ item: p, fact: f, diff }) => `<tr>
              <td><div style="display:flex;gap:10px;align-items:center"><span class="dot" style="background:${esc(Store.subjectColor(p.subjectId))}"></span><span class="strong">${esc(Store.subjectName(p.subjectId))}</span></div></td>
              <td>${esc(Store.teacherName(p.teacherId, true))}</td>
              <td class="muted">${p.teacherId2 ? esc(Store.teacherName(p.teacherId2, true)) : '—'}</td>
              <td><b>${p.hours}</b></td><td>${f}</td>
              <td>${diff === 0 ? `<span class="badge success">${esc(t('plan.ok'))}</span>` : diff < 0 ? `<span class="badge warning">${esc(t('plan.missing', { n: -diff }))}</span>` : `<span class="badge danger">${esc(t('plan.extra', { n: diff }))}</span>`}</td>
              <td><div class="actions"><button class="icon-btn sm" data-edit="${esc(p.id)}">${icon('edit')}</button><button class="icon-btn sm danger" data-del="${esc(p.id)}">${icon('trash')}</button></div></td>
            </tr>`).join('')}</tbody></table></div>` : UI.empty(t('plan.empty'), 'layers')}
        </div>
      </div>`;

    view.querySelectorAll('[data-cls]').forEach((b) => { b.onclick = () => { st.classId = b.dataset.cls; Router.refresh(); }; });
    view.querySelector('[data-add-item]').onclick = () => itemModal(null, st.classId);
    view.querySelector('[data-copy]').onclick = () => copyModal(st.classId);
    view.querySelector('[data-gen-one]').onclick = () => generatorModal([st.classId]);
    view.querySelectorAll('[data-edit]').forEach((b) => { b.onclick = () => itemModal(Store.byId('plan', b.dataset.edit)); });
    view.querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = async () => { if (await UI.confirm(t('plan.confirmDelete'))) { await Store.remove('plan', b.dataset.del); Utils.toast(t('toast.deleted')); } };
    });
  };

  Router.register('plan', {
    icon: 'layers',
    roles: ['admin'],
    render,
    actions: () => `<button class="btn btn-primary" data-gen>${icon('wand')}<span class="lbl">${esc(t('gen.title'))}</span></button>`,
    bindActions: (root) => { root.querySelector('[data-gen]').onclick = () => generatorModal(); }
  });

  return { generatorModal };
})();
