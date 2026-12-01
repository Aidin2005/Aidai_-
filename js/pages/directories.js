/**
 * Справочники: классы, учителя, предметы, кабинеты.
 * Общая фабрика CRUD-таблицы: живой поиск, фильтры, сортировка, пагинация,
 * модальные формы с валидацией, экспорт CSV, каскадное удаление.
 */
const Directory = (() => {
  const { esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);

  const make = (cfg) => {
    const render = (view) => {
      const st = Router.state(cfg.name, { q: '', sort: cfg.defaultSort || 'name', dir: 1, page: 1, ...Object.fromEntries((cfg.filters || []).map((f) => [f.key, ''])) });
      let items = Store.get(cfg.coll);
      const q = st.q.toLowerCase();
      if (q) items = items.filter((x) => cfg.search(x).toLowerCase().includes(q));
      (cfg.filters || []).forEach((f) => { if (st[f.key]) items = items.filter((x) => f.test(x, st[f.key])); });
      const col = cfg.columns.find((c) => c.key === st.sort) || cfg.columns[0];
      if (col.sort) {
        items = [...items].sort((a, b) => {
          const va = col.sort(a), vb = col.sort(b);
          return st.dir * (typeof va === 'number' && typeof vb === 'number' ? va - vb : Utils.cmp(va, vb));
        });
      }
      const pg = UI.paginate(items, st.page, cfg.pageSize || 12);
      const editable = Store.canEdit();

      view.innerHTML = `
        <div class="card">
          <div class="toolbar">
            <input class="input search" placeholder="${esc(t('action.search'))}" value="${esc(st.q)}" data-q>
            ${(cfg.filters || []).map((f) => `<select class="select" data-filter="${f.key}">${UI.options(f.options(), st[f.key], { empty: f.label() })}</select>`).join('')}
            <div class="spacer"></div>
            <button class="btn btn-ghost btn-sm" data-csv>${icon('download')} CSV</button>
          </div>
          ${items.length ? `<div class="table-wrap"><table class="table">
            <thead><tr><th>№</th>${cfg.columns.map((c) => `<th class="${c.sort ? 'sortable' : ''}" data-sort="${c.key}">${esc(c.label())}${st.sort === c.key ? (st.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}<th class="text-right">${esc(t('table.actions'))}</th></tr></thead>
            <tbody>${pg.slice.map((x, i) => `<tr>
              <td class="muted">${pg.offset + i + 1}</td>
              ${cfg.columns.map((c) => `<td class="${c.cls || ''}">${c.html(x)}</td>`).join('')}
              <td><div class="actions">
                ${cfg.viewLink ? `<a class="icon-btn sm" href="${cfg.viewLink(x)}" title="${esc(t('action.schedule'))}">${icon('calendar')}</a>` : ''}
                ${editable ? `<button class="icon-btn sm" data-edit="${esc(x.id)}" title="${esc(t('action.edit'))}">${icon('edit')}</button>
                <button class="icon-btn sm danger" data-del="${esc(x.id)}" title="${esc(t('action.delete'))}">${icon('trash')}</button>` : ''}
              </div></td></tr>`).join('')}
            </tbody></table></div>${pg.footer}` : UI.empty(t('empty.noData'), cfg.icon)}
        </div>`;

      const qEl = view.querySelector('[data-q]');
      qEl.oninput = Utils.debounce(() => { st.q = qEl.value; st.page = 1; Router.refresh(); setTimeout(() => { const n = document.querySelector('[data-q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 0); }, 250);
      view.querySelectorAll('[data-filter]').forEach((s) => { s.onchange = () => { st[s.dataset.filter] = s.value; st.page = 1; Router.refresh(); }; });
      view.querySelectorAll('th[data-sort]').forEach((th) => {
        const c = cfg.columns.find((x) => x.key === th.dataset.sort);
        if (!c || !c.sort) return;
        th.onclick = () => { if (st.sort === c.key) st.dir = -st.dir; else { st.sort = c.key; st.dir = 1; } Router.refresh(); };
      });
      view.querySelectorAll('[data-page]').forEach((b) => { b.onclick = () => { st.page = Number(b.dataset.page); Router.refresh(); }; });
      view.querySelectorAll('[data-edit]').forEach((b) => { b.onclick = () => openForm(Store.byId(cfg.coll, b.dataset.edit)); });
      view.querySelectorAll('[data-del]').forEach((b) => {
        b.onclick = async () => {
          const x = Store.byId(cfg.coll, b.dataset.del);
          if (!x) return;
          if (await UI.confirm(t(`${cfg.name}.confirmDelete`, { name: cfg.title(x) }))) {
            await Store.remove(cfg.coll, x.id);
            Utils.toast(t('toast.deleted'));
          }
        };
      });
      view.querySelector('[data-csv]').onclick = () => Utils.downloadCSV(`${cfg.name}.csv`, [cfg.columns.map((c) => c.label()), ...items.map((x) => cfg.columns.map((c) => c.text ? c.text(x) : (c.sort ? c.sort(x) : '')))]);
    };

    const openForm = (item = null) => {
      const x = item ? { ...item } : { ...(cfg.defaults ? cfg.defaults() : {}) };
      UI.modal({
        title: item ? t(`${cfg.name}.edit`) : t(`${cfg.name}.add`),
        body: cfg.form(x),
        wide: !!cfg.wideForm,
        onSubmit: async (f, ctx) => {
          let obj;
          try { obj = cfg.read(f, x); } catch (e) { ctx.error(esc(e.message)); return false; }
          obj.id = x.id || cfg.newId(obj);
          await Store.save(cfg.coll, obj);
          Utils.toast(item ? t('toast.saved') : t('toast.added'));
        }
      });
    };

    Router.register(cfg.name, {
      icon: cfg.icon,
      roles: ['admin', 'teacher'],
      render,
      actions: () => Store.canEdit() ? `<button class="btn btn-primary" data-add>${icon('plus')}<span class="lbl">${esc(t(`${cfg.name}.add`))}</span></button>` : '',
      bindActions: (root) => { const b = root.querySelector('[data-add]'); if (b) b.onclick = () => openForm(); }
    });
    return { openForm };
  };

  const req = (v, msg) => { if (v === '' || v === undefined || v === null) throw new Error(msg); return v; };
  const unique = (coll, field, value, id, msg) => {
    if (Store.get(coll).some((x) => x.id !== id && String(x[field]).trim().toLowerCase() === String(value).trim().toLowerCase())) throw new Error(msg);
  };
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9а-яёөүң]+/gi, '').slice(0, 12);

  // ---------------- Классы ----------------
  make({
    name: 'classes', coll: 'classes', icon: 'class', defaultSort: 'name',
    title: (x) => x.name,
    search: (x) => `${x.name} ${Store.teacherName(x.homeroomId)}`,
    viewLink: (x) => `#/schedule?type=class&id=${encodeURIComponent(x.id)}`,
    filters: [
      { key: 'grade', label: () => t('filter.allGrades'), options: () => [...new Set(Store.get('classes').map((c) => c.grade))].sort((a, b) => a - b).map((g) => ({ id: g, name: t('filter.grade', { n: g }) })), test: (x, v) => String(x.grade) === String(v) },
      { key: 'shift', label: () => t('filter.allShifts'), options: () => [{ id: 1, name: t('filter.shift', { n: 1 }) }, { id: 2, name: t('filter.shift', { n: 2 }) }], test: (x, v) => String(x.shift || 1) === String(v) }
    ],
    columns: [
      { key: 'name', label: () => t('field.class'), sort: (x) => `${String(x.grade).padStart(2, '0')}${x.name}`, text: (x) => x.name, html: (x) => `<span class="strong">${esc(x.name)}</span>` },
      { key: 'shift', label: () => t('field.shift'), sort: (x) => Number(x.shift) || 1, html: (x) => `<span class="badge ${Number(x.shift) === 2 ? 'info' : 'muted'}">${esc(t('filter.shift', { n: x.shift || 1 }))}</span>` },
      { key: 'homeroom', label: () => t('field.homeroom'), sort: (x) => Store.teacherName(x.homeroomId), html: (x) => esc(Store.teacherName(x.homeroomId, true)) },
      { key: 'students', label: () => t('field.students'), sort: (x) => Number(x.students) || 0, html: (x) => esc(x.students || '—') },
      { key: 'hours', label: () => t('col.hoursPlan'), sort: (x) => Store.classHours(x.id), text: (x) => `${Store.classHours(x.id)}/${Store.planClassHours(x.id)}`,
        html: (x) => { const f = Store.classHours(x.id), p = Store.planClassHours(x.id); return `<div style="display:flex;gap:10px;align-items:center"><b>${f}</b><span class="muted">/ ${p}</span>${UI.progress(f, p || f || 1, { invert: true })}</div>`; } },
      { key: 'gaps', label: () => t('col.gaps'), sort: (x) => Store.classGaps(x.id), html: (x) => { const g = Store.classGaps(x.id); return `<span class="badge ${g ? 'warning' : 'success'}">${g}</span>`; } }
    ],
    defaults: () => ({ grade: 5, shift: 1, students: 25 }),
    form: (x) => `<div class="form-grid">
      ${UI.field(t('field.className'), `<input class="input" name="name" value="${esc(x.name || '')}" placeholder="9А" required>`)}
      ${UI.field(t('field.grade'), `<select class="select" name="grade">${UI.options(Array.from({ length: 11 }, (_, i) => ({ id: i + 1, name: i + 1 })), x.grade)}</select>`)}
      ${UI.field(t('field.shift'), `<select class="select" name="shift">${UI.options([{ id: 1, name: t('filter.shift', { n: 1 }) }, { id: 2, name: t('filter.shift', { n: 2 }) }], x.shift || 1)}</select>`)}
      ${UI.field(t('field.students'), `<input class="input" type="number" min="0" max="60" name="students" value="${esc(x.students ?? '')}">`)}
      ${UI.field(t('field.homeroom'), `<select class="select" name="homeroomId">${UI.options(Store.get('teachers'), x.homeroomId, { label: (y) => y.fullName, empty: '—' })}</select>`, { full: true })}
    </div>`,
    read: (f, x) => {
      req(f.name, t('valid.name'));
      unique('classes', 'name', f.name, x.id, t('valid.unique'));
      if (f.students !== '' && (f.students < 0 || f.students > 60)) throw new Error(t('valid.students'));
      return { ...x, name: f.name.toUpperCase(), grade: Number(f.grade), shift: Number(f.shift), students: f.students === '' ? 0 : f.students, homeroomId: f.homeroomId };
    },
    newId: (o) => `c_${slug(o.name)}_${Date.now().toString(36).slice(-4)}`
  });

  // ---------------- Учителя ----------------
  make({
    name: 'teachers', coll: 'teachers', icon: 'teacher', defaultSort: 'name', wideForm: true,
    title: (x) => x.fullName,
    search: (x) => `${x.fullName} ${(x.subjectIds || []).map((s) => Store.subjectName(s)).join(' ')} ${x.phone || ''} ${x.email || ''}`,
    viewLink: (x) => `#/schedule?type=teacher&id=${encodeURIComponent(x.id)}`,
    filters: [
      { key: 'subject', label: () => t('filter.allSubjects'), options: () => Store.get('subjects'), test: (x, v) => (x.subjectIds || []).includes(v) }
    ],
    columns: [
      { key: 'name', label: () => t('field.fullName'), sort: (x) => x.fullName, text: (x) => x.fullName, html: (x) => `<div class="strong">${esc(x.fullName)}</div>${x.phone ? `<div class="muted" style="font-size:12px">${esc(x.phone)}</div>` : ''}` },
      { key: 'subjects', label: () => t('field.subjects'), text: (x) => (x.subjectIds || []).map((s) => Store.subjectName(s)).join(', '),
        html: (x) => (x.subjectIds || []).map((s) => `<span class="badge muted" style="margin:1px"><span class="dot" style="background:${esc(Store.subjectColor(s))};width:8px;height:8px"></span>${esc(Store.subjectName(s, true))}</span>`).join(' ') || '—' },
      { key: 'room', label: () => t('field.room'), sort: (x) => Store.roomName(x.roomId), html: (x) => esc(Store.roomName(x.roomId)) },
      { key: 'hours', label: () => t('col.load'), sort: (x) => Store.teacherHours(x.id), text: (x) => `${Store.teacherHours(x.id)}/${x.maxHours || ''}`,
        html: (x) => { const h = Store.teacherHours(x.id), m = Number(x.maxHours) || 0; return `<div style="display:flex;gap:10px;align-items:center"><b>${h}</b><span class="muted">/ ${m || '—'}</span>${m ? UI.progress(h, m) : ''}</div>`; } },
      { key: 'gaps', label: () => t('col.gaps'), sort: (x) => Store.teacherGaps(x.id), html: (x) => { const g = Store.teacherGaps(x.id); return `<span class="badge ${g > 3 ? 'warning' : 'muted'}">${g}</span>`; } }
    ],
    defaults: () => ({ subjectIds: [], maxHours: 24 }),
    form: (x) => `<div class="form-grid">
      ${UI.field(t('field.fullName'), `<input class="input" name="fullName" value="${esc(x.fullName || '')}" placeholder="${esc(t('ph.fullName'))}" required>`, { full: true })}
      ${UI.field(t('field.phone'), `<input class="input" name="phone" value="${esc(x.phone || '')}" placeholder="+996 ...">`)}
      ${UI.field('Email', `<input class="input" type="email" name="email" value="${esc(x.email || '')}">`)}
      ${UI.field(t('field.homeRoom'), `<select class="select" name="roomId">${UI.options(Store.get('rooms'), x.roomId, { empty: '—' })}</select>`)}
      ${UI.field(t('field.maxHours'), `<input class="input" type="number" min="1" max="40" name="maxHours" value="${esc(x.maxHours ?? '')}">`)}
      ${UI.field(t('field.subjects'), `<div class="chips-select">${Store.get('subjects').map((s) => `<label><input type="checkbox" name="subjectIds" data-multi value="${esc(s.id)}" ${(x.subjectIds || []).includes(s.id) ? 'checked' : ''}>${esc(s.name)}</label>`).join('')}</div>`, { full: true })}
    </div>`,
    read: (f, x) => {
      req(f.fullName, t('valid.name'));
      if (f.fullName.split(/\s+/).length < 2) throw new Error(t('valid.fullName'));
      if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) throw new Error(t('valid.email'));
      if (f.maxHours !== '' && (f.maxHours < 1 || f.maxHours > 40)) throw new Error(t('valid.maxHours'));
      return { ...x, fullName: f.fullName, phone: f.phone, email: f.email.toLowerCase(), roomId: f.roomId, maxHours: f.maxHours === '' ? 0 : f.maxHours, subjectIds: f.subjectIds || [] };
    },
    newId: () => Utils.uid('t')
  });

  // ---------------- Предметы ----------------
  const ROOM_TYPES = ['regular', 'lab', 'computer', 'gym', 'art'];
  make({
    name: 'subjects', coll: 'subjects', icon: 'book', defaultSort: 'name',
    title: (x) => x.name,
    search: (x) => `${x.name} ${x.short || ''}`,
    columns: [
      { key: 'name', label: () => t('field.subject'), sort: (x) => x.name, text: (x) => x.name, html: (x) => `<div style="display:flex;gap:10px;align-items:center"><span class="dot" style="background:${esc(x.color || '#5b6cff')}"></span><span class="strong">${esc(x.name)}</span></div>` },
      { key: 'short', label: () => t('field.short'), sort: (x) => x.short || '', html: (x) => esc(x.short || '—') },
      { key: 'roomType', label: () => t('field.roomType'), sort: (x) => x.roomType || '', text: (x) => t('room.type.' + (x.roomType || 'regular')), html: (x) => x.roomType ? `<span class="badge info">${esc(t('room.type.' + x.roomType))}</span>` : `<span class="muted">${esc(t('room.any'))}</span>` },
      { key: 'hours', label: () => t('col.hoursWeek'), sort: (x) => Store.get('lessons').filter((l) => l.subjectId === x.id).length, html: (x) => `<b>${Store.get('lessons').filter((l) => l.subjectId === x.id).length}</b>` },
      { key: 'teachers', label: () => t('stat.teachers'), sort: (x) => Store.get('teachers').filter((tr) => (tr.subjectIds || []).includes(x.id)).length,
        html: (x) => esc(Store.get('teachers').filter((tr) => (tr.subjectIds || []).includes(x.id)).map((tr) => Utils.shortName(tr.fullName)).join(', ') || '—') }
    ],
    defaults: () => ({ color: Utils.PALETTE[Store.get('subjects').length % Utils.PALETTE.length], roomType: '' }),
    form: (x) => `<div class="form-grid">
      ${UI.field(t('field.subjectName'), `<input class="input" name="name" value="${esc(x.name || '')}" required>`, { full: true })}
      ${UI.field(t('field.short'), `<input class="input" name="short" maxlength="12" value="${esc(x.short || '')}">`)}
      ${UI.field(t('field.color'), `<input type="color" class="color-input" name="color" value="${esc(x.color || '#5b6cff')}">`)}
      ${UI.field(t('field.roomType'), `<select class="select" name="roomType">${UI.options(ROOM_TYPES.map((r) => ({ id: r === 'regular' ? '' : r, name: r === 'regular' ? t('room.any') : t('room.type.' + r) })), x.roomType || '')}</select>`, { full: true, hint: esc(t('hint.roomType')) })}
    </div>`,
    read: (f, x) => {
      req(f.name, t('valid.name'));
      unique('subjects', 'name', f.name, x.id, t('valid.unique'));
      return { ...x, name: f.name, short: f.short || f.name.slice(0, 10), color: f.color, roomType: f.roomType };
    },
    newId: () => Utils.uid('sub')
  });

  // ---------------- Кабинеты ----------------
  make({
    name: 'rooms', coll: 'rooms', icon: 'door', defaultSort: 'name',
    title: (x) => x.name,
    search: (x) => `${x.name} ${t('room.type.' + (x.type || 'regular'))}`,
    viewLink: (x) => `#/schedule?type=room&id=${encodeURIComponent(x.id)}`,
    filters: [
      { key: 'type', label: () => t('filter.allTypes'), options: () => ROOM_TYPES.map((r) => ({ id: r, name: t('room.type.' + r) })), test: (x, v) => (x.type || 'regular') === v }
    ],
    columns: [
      { key: 'name', label: () => t('field.room'), sort: (x) => x.name, text: (x) => x.name, html: (x) => `<span class="strong">${esc(x.name)}</span>` },
      { key: 'type', label: () => t('field.roomType'), sort: (x) => x.type || 'regular', text: (x) => t('room.type.' + (x.type || 'regular')), html: (x) => `<span class="badge ${x.type && x.type !== 'regular' ? 'info' : 'muted'}">${esc(t('room.type.' + (x.type || 'regular')))}</span>` },
      { key: 'capacity', label: () => t('field.capacity'), sort: (x) => Number(x.capacity) || 0, html: (x) => esc(x.capacity || '—') },
      { key: 'floor', label: () => t('field.floor'), sort: (x) => Number(x.floor) || 0, html: (x) => esc(x.floor || '—') },
      { key: 'load', label: () => t('col.occupancy'), sort: (x) => Store.roomHours(x.id), text: (x) => `${Utils.pct(Store.roomHours(x.id), Store.days() * Store.lessonsPerDay())}%`,
        html: (x) => { const h = Store.roomHours(x.id), cap = Store.days() * Store.lessonsPerDay(); return `<div style="display:flex;gap:10px;align-items:center"><b>${Utils.pct(h, cap)}%</b>${UI.progress(h, cap, { invert: true })}</div>`; } }
    ],
    defaults: () => ({ type: 'regular', capacity: 30, floor: 1 }),
    form: (x) => `<div class="form-grid">
      ${UI.field(t('field.roomName'), `<input class="input" name="name" value="${esc(x.name || '')}" placeholder="204" required>`)}
      ${UI.field(t('field.roomType'), `<select class="select" name="type">${UI.options(ROOM_TYPES.map((r) => ({ id: r, name: t('room.type.' + r) })), x.type || 'regular')}</select>`)}
      ${UI.field(t('field.capacity'), `<input class="input" type="number" min="1" max="200" name="capacity" value="${esc(x.capacity ?? '')}">`)}
      ${UI.field(t('field.floor'), `<input class="input" type="number" min="0" max="20" name="floor" value="${esc(x.floor ?? '')}">`)}
    </div>`,
    read: (f, x) => {
      req(f.name, t('valid.name'));
      unique('rooms', 'name', f.name, x.id, t('valid.unique'));
      return { ...x, name: f.name, type: f.type, capacity: f.capacity === '' ? 0 : f.capacity, floor: f.floor === '' ? 0 : f.floor };
    },
    newId: () => Utils.uid('r')
  });

  return { make };
})();
