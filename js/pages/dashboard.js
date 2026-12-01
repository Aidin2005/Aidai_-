/**
 * Dashboard — главная: текущий/следующий урок, карточки показателей,
 * расписание на сегодня с заменами, графики, свежие объявления.
 */
(() => {
  const { esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);

  const stat = (label, value, ic, tone, hint = '') => `
    <div class="card stat">
      <div class="stat-icon tone-${tone}">${icon(ic)}</div>
      <div><div class="stat-label">${esc(label)}</div><div class="stat-value">${esc(value)}</div>${hint ? `<div class="stat-hint">${esc(hint)}</div>` : ''}</div>
    </div>`;

  /** Ближайший учебный день (сегодня или следующий). */
  const schoolDay = () => {
    let iso = Utils.todayISO();
    for (let i = 0; i < 7 && Utils.weekday(iso) > Store.days(); i++) iso = Utils.addDays(iso, 1);
    return iso;
  };

  const nowCard = (list, iso, filter) => {
    const today = Utils.todayISO();
    const nowM = Utils.nowMin();
    const active = list.filter((x) => !x.eff.cancelled);
    let cur = null, next = null;
    if (iso === today) {
      cur = active.find((x) => nowM >= x.time.s && nowM < x.time.e);
      next = active.find((x) => x.time.s > nowM);
    } else next = active[0];
    // Уроки на сегодня закончились — показываем первый урок следующего учебного дня
    if (!cur && !next && iso === today) {
      let d = Utils.addDays(iso, 1);
      for (let i = 0; i < 7 && Utils.weekday(d) > Store.days(); i++) d = Utils.addDays(d, 1);
      const first = Store.dayFor(d, filter).find((y) => !y.eff.cancelled);
      if (first) { next = first; iso = d; }
    }
    const x = cur || next;
    if (!x) {
      return `<div class="card now-card"><div class="ring">${icon('check')}</div><div><div class="label">${esc(t('dash.now'))}</div><div class="big">${esc(t(iso === today && active.length ? 'dash.dayOver' : 'dash.noLessons'))}</div></div></div>`;
    }
    const label = cur ? t('dash.now') : iso === today ? t('dash.next') : t('dash.nextDay', { date: Utils.formatDate(iso, I18n.lang(), { weekday: 'long', day: 'numeric', month: 'long' }) });
    const left = cur ? t('dash.minLeft', { n: x.time.e - nowM }) : iso === today ? t('dash.minTo', { n: x.time.s - nowM }) : '';
    return `<div class="card now-card">
      <div class="ring">${x.lesson.num}</div>
      <div style="min-width:0">
        <div class="label">${esc(label)}</div>
        <div class="big">${esc(Store.subjectName(x.eff.subjectId))}</div>
        <div class="meta">${esc(x.time.start)}–${esc(x.time.end)} · ${esc(t('field.room'))} ${esc(Store.roomName(x.eff.roomId))} · ${esc(Store.isTeacher() ? Store.className(x.lesson.classId) : Store.teacherName(x.eff.teacherId, true))}${left ? ` · ${esc(left)}` : ''}</div>
      </div>
    </div>`;
  };

  const announcementsCard = () => {
    const cls = Store.myClassId();
    const list = Store.get('announcements').filter((a) => !a.classId || Store.isAdmin() || Store.isTeacher() || a.classId === cls).slice(0, 4);
    return `<div class="card">
      <div class="card-header"><h3>${esc(t('menu.announcements'))}</h3><a href="#/announcements" class="btn btn-ghost btn-sm">${esc(t('action.all'))}</a></div>
      <div class="list">${list.length ? list.map((a) => `
        <div class="list-item"><div class="stat-icon tone-info" style="width:34px;height:34px">${icon('megaphone')}</div>
          <div class="grow"><div class="title">${esc(a.title)}</div><div class="text">${esc(a.text.length > 140 ? a.text.slice(0, 140) + '…' : a.text)}</div>
          <div class="meta">${esc(Utils.formatDate(a.date, I18n.lang()))} · ${esc(a.authorName || '')}${a.classId ? ` · ${esc(Store.className(a.classId))}` : ''}</div></div></div>`).join('') : UI.empty(t('empty.announcements'), 'megaphone')}
      </div></div>`;
  };

  const emptyDbBanner = () => {
    if (!Store.isAdmin() || Store.get('classes').length || Store.get('lessons').length) return '';
    return `<div class="card" style="margin-bottom:18px"><div class="card-body" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
      <div class="stat-icon tone-warning">${icon('info')}</div>
      <div style="flex:1;min-width:220px"><b>${esc(t('dash.emptyTitle'))}</b><div class="muted">${esc(t('dash.emptyText'))}</div></div>
      <button class="btn btn-primary" data-seed>${icon('wand')} ${esc(t('settings.loadDemo'))}</button>
    </div></div>`;
  };

  const render = (view) => {
    const role = Store.role();
    const iso = schoolDay();
    const isToday = iso === Utils.todayISO();
    const tid = Store.myTeacherId();
    const cid = Store.myClassId();
    const filter = tid ? { teacherId: tid } : cid ? { classId: cid } : null;
    const myDay = filter ? Store.dayFor(iso, filter) : [];
    const todayChanges = Store.changesOn(iso);
    const lessons = Store.get('lessons');

    let stats = '';
    if (role === 'admin') {
      const conf = Store.conflicts().length;
      stats = stat(t('stat.classes'), Store.get('classes').length, 'class', 'primary', t('stat.studentsN', { n: Utils.sum(Store.get('classes').map((c) => c.students || 0)) }))
        + stat(t('stat.teachers'), Store.get('teachers').length, 'teacher', 'info')
        + stat(t('stat.lessonsWeek'), lessons.length, 'calendar', 'success', t('stat.changesToday', { n: todayChanges.length }))
        + stat(t('stat.conflicts'), conf, 'alert', conf ? 'danger' : 'success', conf ? t('stat.needFix') : t('stat.allGood'));
    } else if (tid) {
      const tr = Store.byId('teachers', tid);
      stats = stat(isToday ? t('stat.lessonsToday') : t('stat.lessonsNext'), myDay.filter((x) => !x.eff.cancelled && x.eff.teacherId === tid).length, 'calendar', 'primary')
        + stat(t('stat.hoursWeek'), Store.teacherHours(tid), 'clock', 'info', tr?.maxHours ? t('stat.ofMax', { n: tr.maxHours }) : '')
        + stat(t('stat.myClasses'), new Set(Store.lessonsWhere({ teacherId: tid }).map((l) => l.classId)).size, 'class', 'success')
        + stat(t('stat.myChanges'), myDay.filter((x) => x.change).length, 'swap', 'warning');
    } else {
      const ch = myDay.filter((x) => x.change).length;
      stats = stat(isToday ? t('stat.lessonsToday') : t('stat.lessonsNext'), new Set(myDay.filter((x) => !x.eff.cancelled).map((x) => x.lesson.num)).size, 'calendar', 'primary')
        + stat(t('stat.hoursWeek'), cid ? Store.classHours(cid) : 0, 'clock', 'info')
        + stat(t('stat.myChanges'), ch, 'swap', ch ? 'warning' : 'success')
        + stat(t('stat.subjects'), new Set(Store.lessonsWhere({ classId: cid }).map((l) => l.subjectId)).size, 'book', 'success');
    }

    const dayTitle = isToday ? t('dash.today') : t('dash.nextSchoolDay');
    const dateLabel = Utils.formatDate(iso, I18n.lang(), { weekday: 'long', day: 'numeric', month: 'long' });

    let left;
    if (filter) {
      left = `<div class="card"><div class="card-header"><div><h3>${esc(dayTitle)}</h3><div class="sub">${esc(dateLabel)}</div></div>
        <a class="btn btn-ghost btn-sm" href="#/my">${esc(t('action.week'))}</a></div>
        <div class="card-body">${myDay.length ? Timetable.dayList(myDay, { type: tid ? 'teacher' : 'class', iso }) : UI.empty(t('tt.noLessons'))}</div></div>`;
    } else {
      // Администратор: замены дня
      left = `<div class="card"><div class="card-header"><div><h3>${esc(t('dash.changesDay'))}</h3><div class="sub">${esc(dateLabel)}</div></div>
        <a class="btn btn-ghost btn-sm" href="#/changes">${esc(t('action.all'))}</a></div>
        <div class="list">${todayChanges.length ? todayChanges.map((c) => {
          const l = Store.byId('lessons', c.lessonId);
          if (!l) return '';
          return `<div class="list-item"><div class="stat-icon tone-${c.type === 'cancel' ? 'danger' : 'warning'}" style="width:34px;height:34px">${icon(c.type === 'cancel' ? 'x' : 'swap')}</div>
            <div class="grow"><div class="title">${esc(Store.className(l.classId))} · ${l.num} ${esc(t('tt.lessonShort'))} · ${esc(Store.subjectName(l.subjectId))}</div>
            <div class="text">${esc(t('change.type.' + c.type))}${c.teacherId ? `: ${esc(Store.teacherName(c.teacherId, true))}` : ''}${c.roomId ? ` · ${esc(Store.roomName(c.roomId))}` : ''}</div>
            ${c.note ? `<div class="meta">${esc(c.note)}</div>` : ''}</div></div>`;
        }).join('') : UI.empty(t('empty.changes'), 'swap')}</div></div>`;
    }

    view.innerHTML = `
      ${emptyDbBanner()}
      ${role === 'pending' ? `<div class="card" style="margin-bottom:18px"><div class="card-body"><b>${esc(t('pending.title'))}</b><div class="muted">${esc(t('pending.text'))}</div></div></div>` : ''}
      <div class="stack">
        ${filter ? nowCard(myDay, iso, filter) : ''}
        <div class="grid grid-4">${stats}</div>
        <div class="grid grid-2">
          ${left}
          ${announcementsCard()}
        </div>
        <div class="grid grid-2">
          <div class="card"><div class="card-header"><h3>${esc(t('chart.perDay'))}</h3></div><div class="card-body"><div class="chart-box sm"><canvas id="ch-days"></canvas></div></div></div>
          <div class="card"><div class="card-header"><h3>${esc(t('chart.subjects'))}</h3></div><div class="card-body"><div class="chart-box sm"><canvas id="ch-subj"></canvas></div></div></div>
        </div>
      </div>`;

    const seedBtn = view.querySelector('[data-seed]');
    if (seedBtn) seedBtn.onclick = () => SettingsPage.loadDemo();

    // Графики
    const scope = tid ? Store.lessonsWhere({ teacherId: tid }) : cid ? Store.lessonsWhere({ classId: cid }) : lessons;
    const D = Store.days();
    const perDay = Array.from({ length: D }, (_, i) => scope.filter((l) => l.day === i + 1).length);
    UI.chart(view.querySelector('#ch-days'), {
      type: 'bar',
      data: { labels: Array.from({ length: D }, (_, i) => Timetable.dayName(i + 1, true)), datasets: [{ label: t('chart.lessons'), data: perDay, backgroundColor: Utils.cssVar('--primary'), borderRadius: 8, maxBarThickness: 46 }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { grid: { display: false } } } }
    });
    const bySubj = {};
    scope.forEach((l) => { bySubj[l.subjectId] = (bySubj[l.subjectId] || 0) + 1; });
    const entries = Object.entries(bySubj).sort((a, b) => b[1] - a[1]);
    const top = entries.slice(0, 9);
    const rest = Utils.sum(entries.slice(9).map((e) => e[1]));
    UI.chart(view.querySelector('#ch-subj'), {
      type: 'doughnut',
      data: {
        labels: [...top.map(([id]) => Store.subjectName(id, true)), ...(rest ? [t('chart.other')] : [])],
        datasets: [{ data: [...top.map((e) => e[1]), ...(rest ? [rest] : [])], backgroundColor: [...top.map(([id]) => Store.subjectColor(id)), ...(rest ? ['#94a3b8'] : [])], borderWidth: 0 }]
      },
      options: { cutout: '62%', plugins: { legend: { position: 'right' } } }
    });
  };

  Router.register('dashboard', { icon: 'home', render });
})();
