/**
 * Аналитика — качество расписания: конфликты, «окна», перегрузка,
 * соответствие плану, нормы уроков в день, загрузка учителей и кабинетов,
 * тепловая карта, автоматические текстовые выводы.
 */
(() => {
  const { esc, icon } = Utils;
  const t = (k, p) => I18n.t(k, p);

  /** Рекомендуемый максимум уроков в день по параллели. */
  const dayNorm = (grade) => (grade <= 4 ? 5 : grade <= 6 ? 6 : grade <= 9 ? 7 : 8);

  const problems = () => {
    const out = [];
    const dn = (d) => Timetable.dayName(d, true);
    Store.conflicts().forEach((c) => {
      const who = c.type === 'teacher' ? Store.teacherName(c.ref, true) : c.type === 'room' ? Store.roomName(c.ref) : Store.className(c.ref);
      out.push({ level: 'danger', icon: 'alert', text: t(`problem.${c.type}`, { who, day: dn(c.day), a: `${Store.className(c.a.classId)} (${c.a.num})`, b: `${Store.className(c.b.classId)} (${c.b.num})` }),
        link: `#/schedule?type=${c.type}&id=${encodeURIComponent(c.ref)}` });
    });
    Store.get('teachers').forEach((tr) => {
      const h = Store.teacherHours(tr.id);
      if (tr.maxHours && h > tr.maxHours) out.push({ level: 'warning', icon: 'clock', text: t('problem.overload', { who: Utils.shortName(tr.fullName), h, max: tr.maxHours }), link: `#/schedule?type=teacher&id=${encodeURIComponent(tr.id)}` });
    });
    Store.get('classes').forEach((c) => {
      const g = Store.classGaps(c.id);
      if (g) out.push({ level: 'warning', icon: 'calendar', text: t('problem.classGaps', { cls: c.name, n: g }), link: `#/schedule?type=class&id=${encodeURIComponent(c.id)}` });
      const m = Store.maxPerDay(c.id), norm = dayNorm(Number(c.grade) || 5);
      if (m > norm) out.push({ level: 'warning', icon: 'alert', text: t('problem.dayNorm', { cls: c.name, n: m, norm }), link: `#/schedule?type=class&id=${encodeURIComponent(c.id)}` });
    });
    Store.planStatus().forEach(({ item, diff }) => {
      if (diff !== 0) out.push({ level: diff < 0 ? 'info' : 'warning', icon: 'layers', text: t(diff < 0 ? 'problem.planMissing' : 'problem.planExtra', { cls: Store.className(item.classId), subj: Store.subjectName(item.subjectId), n: Math.abs(diff) }), link: '#/plan' });
    });
    Store.get('lessons').forEach((l) => {
      if (!l.teacherId) out.push({ level: 'info', icon: 'user', text: t('problem.noTeacher', { cls: Store.className(l.classId), day: dn(l.day), num: l.num }), link: `#/schedule?type=class&id=${encodeURIComponent(l.classId)}` });
      else if (!l.roomId) out.push({ level: 'info', icon: 'door', text: t('problem.noRoom', { cls: Store.className(l.classId), day: dn(l.day), num: l.num }), link: `#/schedule?type=class&id=${encodeURIComponent(l.classId)}` });
    });
    return out;
  };

  const render = (view) => {
    const lessons = Store.get('lessons');
    const teachers = Store.get('teachers');
    const rooms = Store.get('rooms');
    const classes = Store.get('classes');
    const D = Store.days(), L = Store.lessonsPerDay();
    const probs = problems();
    const conflicts = Store.conflicts().length;
    const loadPct = Math.round(Utils.avg(teachers.filter((x) => x.maxHours).map((x) => Store.teacherHours(x.id) / x.maxHours * 100)));
    const roomPct = Math.round(Utils.avg(rooms.map((r) => Store.roomHours(r.id) / (D * L) * 100)));
    const tGaps = Utils.sum(teachers.map((x) => Store.teacherGaps(x.id)));
    const cGaps = Utils.sum(classes.map((c) => Store.classGaps(c.id)));
    const planOk = Store.planStatus().filter((x) => x.diff === 0).length;
    const planAll = Store.planStatus().length;
    // Индекс качества 0..100
    const quality = Math.max(0, Math.round(100 - conflicts * 10 - cGaps * 3 - tGaps * 0.5 - (planAll ? (planAll - planOk) / planAll * 30 : 0)));

    const st = Router.state('analytics', { showAll: false });
    const shown = st.showAll ? probs : probs.slice(0, 12);

    // Тепловая карта: сколько уроков идёт одновременно (день × номер урока)
    let heat = `<div class="heat" style="grid-template-columns: 48px repeat(${D}, 1fr)"><div></div>${Array.from({ length: D }, (_, i) => `<div class="h-head">${esc(Timetable.dayName(i + 1, true))}</div>`).join('')}`;
    const maxCell = Math.max(1, classes.length);
    for (let n = 1; n <= L; n++) {
      heat += `<div class="h-head">${n}</div>`;
      for (let d = 1; d <= D; d++) {
        const v = new Set(lessons.filter((l) => l.day === d && l.num === n).map((l) => l.classId)).size;
        const a = v / maxCell;
        heat += `<div class="h-cell" style="background: color-mix(in srgb, var(--primary) ${Math.round(a * 85)}%, var(--surface-2)); color:${a > .5 ? '#fff' : 'var(--text-2)'}" title="${v}">${v}</div>`;
      }
    }
    heat += '</div>';

    // Текстовые выводы
    const insights = [];
    insights.push(conflicts ? t('insight.conflicts', { n: conflicts }) : t('insight.noConflicts'));
    const busiest = [...teachers].sort((a, b) => Store.teacherHours(b.id) - Store.teacherHours(a.id))[0];
    if (busiest) insights.push(t('insight.busiest', { who: Utils.shortName(busiest.fullName), n: Store.teacherHours(busiest.id) }));
    const perDay = Array.from({ length: D }, (_, i) => lessons.filter((l) => l.day === i + 1).length);
    if (lessons.length) {
      const maxD = perDay.indexOf(Math.max(...perDay)) + 1, minD = perDay.indexOf(Math.min(...perDay)) + 1;
      insights.push(t('insight.days', { max: Timetable.dayName(maxD), min: Timetable.dayName(minD), a: Math.max(...perDay), b: Math.min(...perDay) }));
    }
    const freeRoom = [...rooms].sort((a, b) => Store.roomHours(a.id) - Store.roomHours(b.id))[0];
    if (freeRoom) insights.push(t('insight.freeRoom', { room: freeRoom.name, pct: Utils.pct(Store.roomHours(freeRoom.id), D * L) }));
    insights.push(cGaps ? t('insight.classGaps', { n: cGaps }) : t('insight.noClassGaps'));
    insights.push(t('insight.plan', { ok: planOk, all: planAll }));

    view.innerHTML = `
      <div class="stack">
        <div class="grid grid-4">
          <div class="card stat"><div class="stat-icon tone-${quality >= 85 ? 'success' : quality >= 60 ? 'warning' : 'danger'}">${icon('chart')}</div><div><div class="stat-label">${esc(t('an.quality'))}</div><div class="stat-value">${quality}/100</div><div class="stat-hint">${esc(t('an.qualityHint'))}</div></div></div>
          <div class="card stat"><div class="stat-icon tone-${conflicts ? 'danger' : 'success'}">${icon('alert')}</div><div><div class="stat-label">${esc(t('stat.conflicts'))}</div><div class="stat-value">${conflicts}</div><div class="stat-hint">${esc(t('an.gaps', { c: cGaps, t: tGaps }))}</div></div></div>
          <div class="card stat"><div class="stat-icon tone-info">${icon('teacher')}</div><div><div class="stat-label">${esc(t('an.teacherLoad'))}</div><div class="stat-value">${loadPct || 0}%</div><div class="stat-hint">${esc(t('an.avgOfMax'))}</div></div></div>
          <div class="card stat"><div class="stat-icon tone-primary">${icon('door')}</div><div><div class="stat-label">${esc(t('an.roomLoad'))}</div><div class="stat-value">${roomPct || 0}%</div><div class="stat-hint">${esc(t('an.avgRooms'))}</div></div></div>
        </div>

        <div class="grid grid-2">
          <div class="card"><div class="card-header"><h3>${esc(t('an.insights'))}</h3></div>
            <div class="card-body"><div class="insights">${insights.map((s) => `<div class="insight">${icon('info')}<span>${esc(s)}</span></div>`).join('')}</div></div></div>
          <div class="card"><div class="card-header"><h3>${esc(t('an.problems'))}</h3><span class="badge ${probs.length ? 'warning' : 'success'}">${probs.length}</span></div>
            <div class="list">${probs.length ? shown.map((p) => `<a class="list-item" href="${p.link}" style="color:inherit"><div class="stat-icon tone-${p.level}" style="width:32px;height:32px">${icon(p.icon)}</div><div class="grow"><div class="text" style="color:var(--text)">${esc(p.text)}</div></div></a>`).join('')
              + (probs.length > 12 ? `<div class="list-item"><button class="btn btn-ghost btn-sm" data-more>${esc(st.showAll ? t('action.less') : t('action.showAll', { n: probs.length }))}</button></div>` : '')
              : UI.empty(t('an.noProblems'), 'check')}</div></div>
        </div>

        <div class="card"><div class="card-header"><h3>${esc(t('an.teacherChart'))}</h3><button class="btn btn-ghost btn-sm" data-csv>${icon('download')} CSV</button></div>
          <div class="card-body"><div class="chart-box" style="height:${Math.max(280, teachers.length * 26)}px"><canvas id="ch-teachers"></canvas></div></div></div>

        <div class="grid grid-2">
          <div class="card"><div class="card-header"><h3>${esc(t('an.roomChart'))}</h3></div><div class="card-body"><div class="chart-box"><canvas id="ch-rooms"></canvas></div></div></div>
          <div class="card"><div class="card-header"><h3>${esc(t('an.heat'))}</h3><span class="sub">${esc(t('an.heatHint'))}</span></div><div class="card-body">${heat}</div></div>
        </div>

        <div class="card"><div class="card-header"><h3>${esc(t('an.classDays'))}</h3></div><div class="card-body"><div class="chart-box"><canvas id="ch-class-days"></canvas></div></div></div>
      </div>`;

    const more = view.querySelector('[data-more]');
    if (more) more.onclick = () => { st.showAll = !st.showAll; Router.refresh(); };
    view.querySelector('[data-csv]').onclick = () => Utils.downloadCSV('nagruzka_uchiteley.csv', [
      [t('field.fullName'), t('col.factHours'), t('col.planHours'), t('field.maxHours'), t('col.gaps')],
      ...teachers.map((x) => [x.fullName, Store.teacherHours(x.id), Store.planTeacherHours(x.id), x.maxHours || '', Store.teacherGaps(x.id)])
    ]);

    const primary = Utils.cssVar('--primary'), muted = Utils.cssVar('--surface-3'), danger = Utils.cssVar('--danger');
    UI.chart(view.querySelector('#ch-teachers'), {
      type: 'bar',
      data: {
        labels: teachers.map((x) => Utils.shortName(x.fullName)),
        datasets: [
          { label: t('col.factHours'), data: teachers.map((x) => Store.teacherHours(x.id)), backgroundColor: teachers.map((x) => x.maxHours && Store.teacherHours(x.id) > x.maxHours ? danger : primary), borderRadius: 6, barThickness: 12 },
          { label: t('field.maxHours'), data: teachers.map((x) => x.maxHours || 0), backgroundColor: muted, borderRadius: 6, barThickness: 12 }
        ]
      },
      options: { indexAxis: 'y', scales: { x: { beginAtZero: true }, y: { grid: { display: false } } } }
    });
    UI.chart(view.querySelector('#ch-rooms'), {
      type: 'bar',
      data: { labels: rooms.map((r) => r.name), datasets: [{ label: '%', data: rooms.map((r) => Utils.pct(Store.roomHours(r.id), D * L)), backgroundColor: Utils.cssVar('--success'), borderRadius: 6 }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, max: 100 }, x: { grid: { display: false } } } }
    });
    UI.chart(view.querySelector('#ch-class-days'), {
      type: 'line',
      data: {
        labels: Array.from({ length: D }, (_, i) => Timetable.dayName(i + 1, true)),
        datasets: classes.map((c, i) => ({
          label: c.name, tension: .3, borderWidth: 2, pointRadius: 3,
          borderColor: Utils.PALETTE[i % Utils.PALETTE.length], backgroundColor: Utils.PALETTE[i % Utils.PALETTE.length],
          data: Array.from({ length: D }, (_, d) => new Set(Store.lessonsWhere({ classId: c.id, day: d + 1 }).map((l) => l.num)).size)
        }))
      },
      options: { scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
    });
  };

  Router.register('analytics', { icon: 'chart', roles: ['admin', 'teacher'], render });
})();
