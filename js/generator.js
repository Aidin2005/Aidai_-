/**
 * Generator — автоматическое составление расписания по учебной нагрузке.
 *
 * Жадный алгоритм с рандомизацией и несколькими попытками:
 *  - уроки класса идут подряд с 1-го (без «окон» у учеников; «окно» — только как запасной вариант);
 *  - учитель и кабинет не могут быть заняты одновременно (проверка по времени звонков,
 *    поэтому учитываются и разные смены);
 *  - один предмет по возможности не повторяется в один день;
 *  - нагрузка равномерно распределяется по дням недели;
 *  - кабинет: свой кабинет учителя → кабинет нужного типа → любой свободный.
 * Из всех попыток выбирается лучшая (меньше нераспределённых часов и «окон» у учителей).
 */
const Generator = (() => {
  /** Детерминированный генератор случайных чисел (для воспроизводимости). */
  const mulberry32 = (a) => () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const slotTime = (settings, shift, num) => {
    const bells = (shift === 2 ? settings.bells2 : settings.bells1) || [];
    const b = bells[num - 1];
    if (!b) return { s: (shift === 2 ? 780 : 480) + (num - 1) * 55, e: (shift === 2 ? 780 : 480) + (num - 1) * 55 + 45 };
    return { s: Utils.toMin(b.start), e: Utils.toMin(b.end) };
  };

  const attempt = (data, ctx, rng) => {
    const { settings, classesById, teachersById, subjectsById, rooms, items, fixed } = ctx;
    const D = Number(settings.days) || 5;
    const L = Number(settings.lessonsPerDay) || 7;

    const busyT = new Map(); // teacherId -> [{d,s,e}]
    const busyR = new Map(); // roomId -> [{d,s,e}]
    const classDay = new Map(); // classId -> [count per day]
    const subjDay = new Map(); // class|subject|day -> count
    const add = (map, k, v) => { if (!k) return; if (!map.has(k)) map.set(k, []); map.get(k).push(v); };
    const isFree = (map, k, d, s, e) => !k || !(map.get(k) || []).some((x) => x.d === d && Utils.overlap(s, e, x.s, x.e));

    fixed.forEach((l) => {
      const c = classesById[l.classId];
      const tm = slotTime(settings, c ? Number(c.shift) || 1 : 1, l.num);
      add(busyT, l.teacherId, { d: l.day, ...tm });
      add(busyR, l.roomId, { d: l.day, ...tm });
    });

    // Разворачиваем план в единицы (1 час = 1 урок)
    const teacherLoad = {};
    items.forEach((it) => {
      teacherLoad[it.teacherId] = (teacherLoad[it.teacherId] || 0) + it.hours;
      if (it.teacherId2) teacherLoad[it.teacherId2] = (teacherLoad[it.teacherId2] || 0) + it.hours;
    });
    const jitter = 4 + rng() * 14;
    const units = [];
    items.forEach((it) => { for (let i = 0; i < it.hours; i++) units.push({ it, r: rng() }); });
    units.sort((a, b) => {
      const sa = a.it.teacherId2 ? 1 : 0, sb = b.it.teacherId2 ? 1 : 0;
      if (sa !== sb) return sb - sa; // сначала уроки с подгруппами
      // загруженные учителя и спецкабинеты — раньше; случайная добавка даёт разнообразие попыток
      const la = teacherLoad[a.it.teacherId] + (subjectsById[a.it.subjectId]?.roomType ? 8 : 0) + a.r * jitter;
      const lb = teacherLoad[b.it.teacherId] + (subjectsById[b.it.subjectId]?.roomType ? 8 : 0) + b.r * jitter;
      return lb - la;
    });

    const pickRoom = (teacherId, subjectId, d, s, e, exclude) => {
      const t = teachersById[teacherId];
      const subj = subjectsById[subjectId];
      const need = subj && subj.roomType ? subj.roomType : '';
      const free = (r) => r && r.id !== exclude && isFree(busyR, r.id, d, s, e);
      const home = t && rooms.find((r) => r.id === t.roomId);
      if (home && free(home) && (!need || home.type === need)) return home.id;
      if (need) {
        const typed = rooms.filter((r) => r.type === need && free(r));
        if (typed.length) return typed[Math.floor(rng() * typed.length)].id;
      }
      if (home && free(home)) return home.id;
      const regular = rooms.filter((r) => (r.type === 'regular' || !r.type) && free(r));
      if (regular.length) return regular[Math.floor(rng() * regular.length)].id;
      return '';
    };

    const lessons = [];
    const unplaced = {};

    units.forEach(({ it }) => {
      const c = classesById[it.classId];
      if (!c) return;
      const shift = Number(c.shift) || 1;
      if (!classDay.has(c.id)) classDay.set(c.id, Array.from({ length: D + 1 }, () => new Set()));
      const cd = classDay.get(c.id);
      let best = null;
      for (let d = 1; d <= D; d++) {
        const occ = cd[d];
        if (occ.size >= L) continue;
        let first = 1;
        while (occ.has(first)) first++;
        const sameSubj = subjDay.get(`${c.id}|${it.subjectId}|${d}`) || 0;
        // Сначала — ближайшая свободная позиция (уроки подряд); остальные — запасной вариант с «окном»
        for (let n = first; n <= L; n++) {
          if (occ.has(n)) continue;
          const { s, e } = slotTime(settings, shift, n);
          if (!isFree(busyT, it.teacherId, d, s, e)) continue;
          if (it.teacherId2 && !isFree(busyT, it.teacherId2, d, s, e)) continue;
          const gapPenalty = n === first ? 0 : 60 + (n - first) * 15;
          const score = sameSubj * 100 + occ.size * 10 + gapPenalty + rng() * 6;
          if (!best || score < best.score) best = { d, n, s, e, score };
        }
      }
      if (!best) { unplaced[it.id] = (unplaced[it.id] || 0) + 1; return; }
      const { d, n, s, e } = best;
      const room1 = pickRoom(it.teacherId, it.subjectId, d, s, e, '');
      add(busyT, it.teacherId, { d, s, e });
      add(busyR, room1, { d, s, e });
      if (it.teacherId2) {
        lessons.push({ id: `l_${c.id}_${d}_${n}_1`, classId: c.id, day: d, num: n, subjectId: it.subjectId, teacherId: it.teacherId, roomId: room1, group: 1 });
        const room2 = pickRoom(it.teacherId2, it.subjectId, d, s, e, room1);
        add(busyT, it.teacherId2, { d, s, e });
        add(busyR, room2, { d, s, e });
        lessons.push({ id: `l_${c.id}_${d}_${n}_2`, classId: c.id, day: d, num: n, subjectId: it.subjectId, teacherId: it.teacherId2, roomId: room2, group: 2 });
      } else {
        lessons.push({ id: `l_${c.id}_${d}_${n}_0`, classId: c.id, day: d, num: n, subjectId: it.subjectId, teacherId: it.teacherId, roomId: room1, group: 0 });
      }
      cd[d].add(n);
      const k = `${c.id}|${it.subjectId}|${d}`;
      subjDay.set(k, (subjDay.get(k) || 0) + 1);
    });

    // Метрики качества
    let teacherGaps = 0;
    busyT.forEach((arr) => {
      for (let d = 1; d <= D; d++) {
        const xs = arr.filter((x) => x.d === d).sort((a, b) => a.s - b.s);
        for (let i = 1; i < xs.length; i++) if (xs[i].s - xs[i - 1].e > 30) teacherGaps++;
      }
    });
    let repeats = 0;
    subjDay.forEach((v) => { if (v > 1) repeats += v - 1; });
    const unplacedCount = Utils.sum(Object.values(unplaced));
    const noRoom = lessons.filter((l) => !l.roomId).length;
    let classGaps = 0;
    classDay.forEach((days) => days.forEach((occ) => {
      if (!occ.size) return;
      classGaps += Math.max(...occ) - occ.size;
    }));
    return { lessons, unplaced, unplacedCount, teacherGaps, classGaps, repeats, noRoom, score: unplacedCount * 1000 + classGaps * 60 + noRoom * 50 + repeats * 8 + teacherGaps * 3 };
  };

  /**
   * @param data   — { settings, classes, teachers, subjects, rooms, plan, lessons }
   * @param opts   — { classIds?: string[], attempts?: number, seed?: number }
   */
  const run = (data, opts = {}) => {
    const settings = data.settings;
    const target = opts.classIds && opts.classIds.length ? new Set(opts.classIds) : null;
    const byId = (arr) => Object.fromEntries((arr || []).map((x) => [x.id, x]));
    const ctx = {
      settings,
      classesById: byId(data.classes),
      teachersById: byId(data.teachers),
      subjectsById: byId(data.subjects),
      rooms: data.rooms || [],
      items: (data.plan || []).filter((p) => p.hours > 0 && p.teacherId && (!target || target.has(p.classId)) && byId(data.classes)[p.classId]),
      fixed: target ? (data.lessons || []).filter((l) => !target.has(l.classId)) : []
    };
    const attempts = opts.attempts || 30;
    const seed = opts.seed ?? Math.floor(Math.random() * 1e9);
    let best = null;
    for (let a = 0; a < attempts; a++) {
      const res = attempt(data, ctx, mulberry32(seed + a * 7919));
      if (!best || res.score < best.score) best = res;
      if (best.score === 0) break;
    }
    return best;
  };

  return { run, slotTime };
})();
