/**
 * Store — единая точка доступа к данным в памяти браузера.
 * Получает коллекции из DB (Firestore / localStorage), строит индексы,
 * содержит бизнес-логику: роли и видимость, время уроков по звонкам,
 * поиск конфликтов, замены на дату, нагрузка, «окна», каскадное удаление.
 */
const Store = (() => {
  const { sortBy, cmp, debounce } = Utils;

  const DEFAULT_SETTINGS = { ...Seed.settings, schoolName: '' };
  const data = {
    settings: { ...DEFAULT_SETTINGS },
    subjects: [], rooms: [], teachers: [], classes: [], plan: [], lessons: [], changes: [], announcements: [], users: []
  };
  const maps = {};
  const loaded = new Set();
  let user = null;      // документ users/{uid}
  let authUser = null;  // профиль из Google
  let version = 0;
  const listeners = new Set();

  const SORTERS = {
    classes: (a) => sortBy(a, (x) => `${String(x.grade).padStart(2, '0')} ${x.name}`),
    teachers: (a) => sortBy(a, (x) => x.fullName),
    subjects: (a) => sortBy(a, (x) => x.name),
    rooms: (a) => sortBy(a, (x) => x.name),
    users: (a) => sortBy(a, (x) => x.name),
    plan: (a) => a,
    lessons: (a) => [...a].sort((x, y) => x.day - y.day || x.num - y.num || (x.group || 0) - (y.group || 0)),
    changes: (a) => [...a].sort((x, y) => cmp(y.date, x.date)),
    announcements: (a) => [...a].sort((x, y) => cmp(y.date, x.date) || cmp(y.id, x.id))
  };

  const notify = debounce((coll) => listeners.forEach((fn) => fn(coll)), 30);
  const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

  DB.onData((coll, docs) => {
    if (coll === 'settings') {
      const main = docs.find((d) => d.id === 'main');
      data.settings = { ...DEFAULT_SETTINGS, ...(main || {}) };
    } else {
      data[coll] = (SORTERS[coll] || ((a) => a))(docs || []);
      maps[coll] = Object.fromEntries(data[coll].map((x) => [x.id, x]));
    }
    loaded.add(coll);
    version++;
    cache.clear();
    notify(coll);
  });

  const cache = new Map();
  const memo = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };

  // ---------- Доступ ----------
  const get = (coll) => data[coll] || [];
  const byId = (coll, id) => (maps[coll] || {})[id];
  const settings = () => data.settings;
  const isLoaded = (coll) => loaded.has(coll);

  const className = (id) => byId('classes', id)?.name || '—';
  const teacherName = (id, short = false) => {
    const t = byId('teachers', id);
    if (!t) return '—';
    return short ? Utils.shortName(t.fullName) : t.fullName;
  };
  const subjectName = (id, short = false) => {
    const s = byId('subjects', id);
    if (!s) return '—';
    return short && s.short ? s.short : s.name;
  };
  const subjectColor = (id) => byId('subjects', id)?.color || '#5b6cff';
  const roomName = (id) => byId('rooms', id)?.name || '—';

  // ---------- Пользователь и роли ----------
  const setUser = (u, auth) => { user = u; if (auth !== undefined) authUser = auth; version++; cache.clear(); };
  const currentUser = () => user;
  const currentAuth = () => authUser;
  /** admin | teacher | student | pending (учитель, ожидающий подтверждения) */
  const role = () => {
    if (!user) return 'guest';
    if (user.role === 'admin') return 'admin';
    if (user.role === 'teacher') return user.approved ? 'teacher' : 'pending';
    return 'student';
  };
  const isAdmin = () => role() === 'admin';
  const isTeacher = () => role() === 'teacher';
  const canEdit = () => isAdmin();
  const myClassId = () => (user && user.classId) || '';
  const myTeacherId = () => (isTeacher() && user.teacherId) || '';

  // ---------- Время уроков ----------
  const bells = (shift = 1) => (Number(shift) === 2 ? data.settings.bells2 : data.settings.bells1) || [];
  const shiftOf = (classId) => Number(byId('classes', classId)?.shift) || 1;
  const slot = (shift, num) => {
    const t = Generator.slotTime(data.settings, Number(shift) || 1, num);
    return { ...t, start: Utils.fromMin(t.s), end: Utils.fromMin(t.e) };
  };
  const lessonTime = (l) => slot(shiftOf(l.classId), l.num);
  const days = () => Number(data.settings.days) || 5;
  const lessonsPerDay = () => Number(data.settings.lessonsPerDay) || 7;

  // ---------- Выборки уроков ----------
  const lessonsWhere = ({ classId, teacherId, roomId, day } = {}) =>
    data.lessons.filter((l) =>
      (!classId || l.classId === classId) &&
      (!teacherId || l.teacherId === teacherId) &&
      (!roomId || l.roomId === roomId) &&
      (!day || l.day === day));

  const changesOn = (iso) => data.changes.filter((c) => c.date === iso);

  /**
   * Уроки на конкретную дату с учётом замен.
   * Возвращает [{ lesson, change, eff: {subjectId, teacherId, roomId, cancelled}, time }].
   * filter: { classId | teacherId | roomId } — фильтрация по фактическим (после замены) значениям.
   */
  const dayFor = (iso, filter = {}) => {
    const wd = Utils.weekday(iso);
    const ch = {};
    changesOn(iso).forEach((c) => { ch[c.lessonId] = c; });
    return data.lessons
      .filter((l) => l.day === wd)
      .map((l) => {
        const c = ch[l.id];
        const eff = { subjectId: l.subjectId, teacherId: l.teacherId, roomId: l.roomId, cancelled: false };
        if (c) {
          if (c.type === 'cancel') eff.cancelled = true;
          if (c.teacherId) eff.teacherId = c.teacherId;
          if (c.subjectId) eff.subjectId = c.subjectId;
          if (c.roomId) eff.roomId = c.roomId;
        }
        return { lesson: l, change: c || null, eff, time: lessonTime(l) };
      })
      .filter((x) =>
        (!filter.classId || x.lesson.classId === filter.classId) &&
        (!filter.teacherId || x.eff.teacherId === filter.teacherId || x.lesson.teacherId === filter.teacherId) &&
        (!filter.roomId || x.eff.roomId === filter.roomId))
      .sort((a, b) => a.time.s - b.time.s || (a.lesson.group || 0) - (b.lesson.group || 0));
  };

  // ---------- Конфликты ----------
  const groupsClash = (a, b) => !a.group || !b.group || a.group === b.group;

  /** Все конфликты в сетке: учитель/кабинет/класс заняты одновременно. */
  const conflicts = () => memo('conflicts', () => {
    const out = [];
    for (let d = 1; d <= 7; d++) {
      const ls = data.lessons.filter((l) => l.day === d).map((l) => ({ l, t: lessonTime(l) }));
      for (let i = 0; i < ls.length; i++) {
        for (let j = i + 1; j < ls.length; j++) {
          const a = ls[i], b = ls[j];
          if (!Utils.overlap(a.t.s, a.t.e, b.t.s, b.t.e)) continue;
          if (a.l.teacherId && a.l.teacherId === b.l.teacherId) out.push({ type: 'teacher', day: d, a: a.l, b: b.l, ref: a.l.teacherId });
          if (a.l.roomId && a.l.roomId === b.l.roomId) out.push({ type: 'room', day: d, a: a.l, b: b.l, ref: a.l.roomId });
          if (a.l.classId === b.l.classId && a.l.num === b.l.num && groupsClash(a.l, b.l)) out.push({ type: 'class', day: d, a: a.l, b: b.l, ref: a.l.classId });
        }
      }
    }
    return out;
  });
  const conflictIds = () => memo('conflictIds', () => {
    const s = new Set();
    conflicts().forEach((c) => { s.add(c.a.id); s.add(c.b.id); });
    return s;
  });

  /** Проверка урока перед сохранением. Возвращает список текстов ошибок. */
  const checkLesson = (cand) => {
    const errs = [];
    const t = lessonTime(cand);
    data.lessons.forEach((l) => {
      if (l.id === cand.id || l.day !== cand.day) return;
      const lt = lessonTime(l);
      if (!Utils.overlap(t.s, t.e, lt.s, lt.e)) return;
      if (cand.teacherId && l.teacherId === cand.teacherId)
        errs.push(I18n.t('conflict.teacherBusy', { teacher: teacherName(l.teacherId, true), cls: className(l.classId), num: l.num }));
      if (cand.roomId && l.roomId === cand.roomId)
        errs.push(I18n.t('conflict.roomBusy', { room: roomName(l.roomId), cls: className(l.classId), num: l.num }));
      if (l.classId === cand.classId && l.num === cand.num && groupsClash(l, cand))
        errs.push(I18n.t('conflict.classBusy', { cls: className(l.classId), num: l.num, subject: subjectName(l.subjectId) }));
    });
    return errs;
  };

  /** Свободные учителя / кабинеты в слот (с учётом замен на дату, если передана). */
  const busyAt = (day, s, e, iso, field) => {
    const set = new Set();
    const list = iso ? dayFor(iso).filter((x) => !x.eff.cancelled).map((x) => ({ v: x.eff[field], t: x.time }))
      : data.lessons.filter((l) => l.day === day).map((l) => ({ v: l[field], t: lessonTime(l) }));
    list.forEach((x) => { if (x.v && Utils.overlap(s, e, x.t.s, x.t.e)) set.add(x.v); });
    return set;
  };
  const freeTeachers = (lesson, iso) => {
    const t = lessonTime(lesson);
    const busy = busyAt(lesson.day, t.s, t.e, iso, 'teacherId');
    return data.teachers.filter((x) => !busy.has(x.id));
  };
  const freeRooms = (lesson, iso) => {
    const t = lessonTime(lesson);
    const busy = busyAt(lesson.day, t.s, t.e, iso, 'roomId');
    return data.rooms.filter((x) => !busy.has(x.id));
  };

  // ---------- Нагрузка и «окна» ----------
  const teacherHours = (id) => memo(`th_${id}`, () => data.lessons.filter((l) => l.teacherId === id).length);
  const planTeacherHours = (id) => Utils.sum(data.plan.filter((p) => p.teacherId === id || p.teacherId2 === id).map((p) => p.hours));
  /** Часов в неделю у класса (урок с подгруппами считается один раз). */
  const classHours = (id) => memo(`ch_${id}`, () => new Set(data.lessons.filter((l) => l.classId === id).map((l) => `${l.day}_${l.num}`)).size);
  const planClassHours = (id) => Utils.sum(data.plan.filter((p) => p.classId === id).map((p) => p.hours));
  const roomHours = (id) => memo(`rh_${id}`, () => data.lessons.filter((l) => l.roomId === id).length);

  const classGaps = (id) => memo(`cg_${id}`, () => {
    let gaps = 0;
    for (let d = 1; d <= days(); d++) {
      const nums = [...new Set(data.lessons.filter((l) => l.classId === id && l.day === d).map((l) => l.num))].sort((a, b) => a - b);
      if (nums.length) gaps += nums[nums.length - 1] - nums[0] + 1 - nums.length;
    }
    return gaps;
  });
  const teacherGaps = (id) => memo(`tg_${id}`, () => {
    let gaps = 0;
    for (let d = 1; d <= days(); d++) {
      const ts = data.lessons.filter((l) => l.teacherId === id && l.day === d).map(lessonTime).sort((a, b) => a.s - b.s);
      for (let i = 1; i < ts.length; i++) if (ts[i].s - ts[i - 1].e > 30) gaps++;
    }
    return gaps;
  });
  const maxPerDay = (classId) => {
    let m = 0;
    for (let d = 1; d <= days(); d++) m = Math.max(m, new Set(lessonsWhere({ classId, day: d }).map((l) => l.num)).size);
    return m;
  };

  /** Сравнение плана и сетки по каждой позиции нагрузки. */
  const planStatus = () => memo('planStatus', () => data.plan.map((p) => {
    const ls = data.lessons.filter((l) => l.classId === p.classId && l.subjectId === p.subjectId);
    const fact = new Set(ls.map((l) => `${l.day}_${l.num}`)).size;
    return { item: p, fact, diff: fact - (Number(p.hours) || 0) };
  }));

  // ---------- Запись ----------
  const save = (coll, obj) => DB.set(coll, obj);

  /** Удаление с каскадом, чтобы не нарушать целостность данных. */
  const remove = async (coll, id) => {
    const ops = [{ op: 'delete', coll, id }];
    const del = (c, list) => list.forEach((x) => ops.push({ op: 'delete', coll: c, id: x.id }));
    const upd = (c, list, patch) => list.forEach((x) => ops.push({ op: 'set', coll: c, data: { ...x, ...patch(x) } }));
    const lessonIds = (ls) => new Set(ls.map((l) => l.id));
    if (coll === 'classes') {
      const ls = data.lessons.filter((l) => l.classId === id);
      const ids = lessonIds(ls);
      del('lessons', ls);
      del('plan', data.plan.filter((p) => p.classId === id));
      del('changes', data.changes.filter((c) => ids.has(c.lessonId)));
    } else if (coll === 'teachers') {
      upd('lessons', data.lessons.filter((l) => l.teacherId === id), () => ({ teacherId: '' }));
      upd('plan', data.plan.filter((p) => p.teacherId === id || p.teacherId2 === id), (p) => ({ teacherId: p.teacherId === id ? '' : p.teacherId, teacherId2: p.teacherId2 === id ? '' : p.teacherId2 }));
      upd('classes', data.classes.filter((c) => c.homeroomId === id), () => ({ homeroomId: '' }));
      upd('changes', data.changes.filter((c) => c.teacherId === id), () => ({ teacherId: '' }));
    } else if (coll === 'subjects') {
      const ls = data.lessons.filter((l) => l.subjectId === id);
      const ids = lessonIds(ls);
      del('lessons', ls);
      del('plan', data.plan.filter((p) => p.subjectId === id));
      del('changes', data.changes.filter((c) => ids.has(c.lessonId)));
      upd('teachers', data.teachers.filter((t) => (t.subjectIds || []).includes(id)), (t) => ({ subjectIds: t.subjectIds.filter((s) => s !== id) }));
    } else if (coll === 'rooms') {
      upd('lessons', data.lessons.filter((l) => l.roomId === id), () => ({ roomId: '' }));
      upd('teachers', data.teachers.filter((t) => t.roomId === id), () => ({ roomId: '' }));
      upd('changes', data.changes.filter((c) => c.roomId === id), () => ({ roomId: '' }));
    } else if (coll === 'lessons') {
      del('changes', data.changes.filter((c) => c.lessonId === id));
    }
    await DB.batch(ops);
  };

  /** Применяет результат генератора: заменяет уроки выбранных классов. */
  const applyLessons = async (newLessons, classIds) => {
    const target = classIds && classIds.length ? new Set(classIds) : null;
    const fresh = Object.fromEntries(newLessons.map((l) => [l.id, l]));
    const old = data.lessons.filter((l) => !target || target.has(l.classId));
    const removed = new Set(old.filter((l) => !fresh[l.id]).map((l) => l.id));
    // Замены привязаны к уроку: если на его месте теперь другой предмет/учитель — замена теряет смысл
    const changedIds = new Set(old.filter((l) => fresh[l.id] && (fresh[l.id].subjectId !== l.subjectId || fresh[l.id].teacherId !== l.teacherId)).map((l) => l.id));
    const ops = [];
    old.forEach((l) => { if (removed.has(l.id)) ops.push({ op: 'delete', coll: 'lessons', id: l.id }); });
    data.changes.forEach((c) => { if (removed.has(c.lessonId) || changedIds.has(c.lessonId)) ops.push({ op: 'delete', coll: 'changes', id: c.id }); });
    newLessons.forEach((l) => ops.push({ op: 'set', coll: 'lessons', data: l }));
    await DB.batch(ops);
  };

  const snapshot = () => {
    const out = {};
    DB.COLLECTIONS.forEach((c) => { out[c] = c === 'settings' ? [data.settings] : data[c]; });
    return out;
  };

  return {
    subscribe, get, byId, settings, isLoaded, version: () => version,
    className, teacherName, subjectName, subjectColor, roomName,
    setUser, currentUser, currentAuth, role, isAdmin, isTeacher, canEdit, myClassId, myTeacherId,
    bells, shiftOf, slot, lessonTime, days, lessonsPerDay,
    lessonsWhere, changesOn, dayFor, conflicts, conflictIds, checkLesson, freeTeachers, freeRooms,
    teacherHours, planTeacherHours, classHours, planClassHours, roomHours, classGaps, teacherGaps, maxPerDay, planStatus,
    save, remove, applyLessons, snapshot
  };
})();
