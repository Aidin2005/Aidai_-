/**
 * Seed — демонстрационные данные школы: предметы, учителя, кабинеты,
 * классы, учебная нагрузка (план), звонки, объявления.
 * Уроки (сетка расписания) строятся автоматически генератором.
 */
const Seed = (() => {
  const settings = {
    id: 'main',
    schoolName: 'Средняя школа №1',
    days: 5,
    lessonsPerDay: 7,
    bells1: [
      { start: '08:00', end: '08:45' }, { start: '08:55', end: '09:40' },
      { start: '09:50', end: '10:35' }, { start: '10:55', end: '11:40' },
      { start: '11:50', end: '12:35' }, { start: '12:45', end: '13:30' },
      { start: '13:40', end: '14:25' }, { start: '14:35', end: '15:20' }
    ],
    bells2: [
      { start: '13:00', end: '13:45' }, { start: '13:55', end: '14:40' },
      { start: '14:50', end: '15:35' }, { start: '15:45', end: '16:30' },
      { start: '16:40', end: '17:25' }, { start: '17:35', end: '18:20' },
      { start: '18:25', end: '19:10' }, { start: '19:15', end: '20:00' }
    ]
  };

  const subjects = [
    { id: 'sub_math', name: 'Математика', short: 'Матем.', color: '#5b6cff', roomType: '' },
    { id: 'sub_alg', name: 'Алгебра', short: 'Алгебра', color: '#4f46e5', roomType: '' },
    { id: 'sub_geom', name: 'Геометрия', short: 'Геом.', color: '#7c3aed', roomType: '' },
    { id: 'sub_rus', name: 'Русский язык', short: 'Рус. яз.', color: '#e04848', roomType: '' },
    { id: 'sub_lit', name: 'Литература', short: 'Лит-ра', color: '#e0559b', roomType: '' },
    { id: 'sub_kg', name: 'Кыргызский язык', short: 'Кырг. яз.', color: '#f97316', roomType: '' },
    { id: 'sub_kglit', name: 'Кыргыз адабияты', short: 'Кырг. лит.', color: '#f0a020', roomType: '' },
    { id: 'sub_eng', name: 'Английский язык', short: 'Англ. яз.', color: '#1c8ed6', roomType: '' },
    { id: 'sub_hist', name: 'История', short: 'История', color: '#8a6d3b', roomType: '' },
    { id: 'sub_soc', name: 'Человек и общество', short: 'Общ-во', color: '#a16207', roomType: '' },
    { id: 'sub_bio', name: 'Биология', short: 'Биол.', color: '#12a66a', roomType: 'lab' },
    { id: 'sub_chem', name: 'Химия', short: 'Химия', color: '#14b8a6', roomType: 'lab' },
    { id: 'sub_phys', name: 'Физика', short: 'Физика', color: '#0ea5e9', roomType: 'lab' },
    { id: 'sub_geo', name: 'География', short: 'Геогр.', color: '#84cc16', roomType: '' },
    { id: 'sub_it', name: 'Информатика', short: 'Информ.', color: '#64748b', roomType: 'computer' },
    { id: 'sub_pe', name: 'Физическая культура', short: 'Физ-ра', color: '#22c55e', roomType: 'gym' },
    { id: 'sub_music', name: 'Музыка', short: 'Музыка', color: '#a855f7', roomType: 'art' },
    { id: 'sub_art', name: 'Изобразительное искусство', short: 'ИЗО', color: '#d946ef', roomType: 'art' }
  ];

  const rooms = [
    { id: 'r_101', name: '101', type: 'regular', capacity: 30, floor: 1 },
    { id: 'r_102', name: '102', type: 'regular', capacity: 30, floor: 1 },
    { id: 'r_103', name: '103', type: 'regular', capacity: 30, floor: 1 },
    { id: 'r_104', name: '104', type: 'regular', capacity: 30, floor: 1 },
    { id: 'r_105', name: '105', type: 'regular', capacity: 30, floor: 1 },
    { id: 'r_106', name: '106', type: 'regular', capacity: 28, floor: 1 },
    { id: 'r_201', name: '201', type: 'regular', capacity: 26, floor: 2 },
    { id: 'r_202', name: '202', type: 'regular', capacity: 26, floor: 2 },
    { id: 'r_203', name: '203', type: 'regular', capacity: 30, floor: 2 },
    { id: 'r_204', name: '204 (биология)', type: 'lab', capacity: 28, floor: 2 },
    { id: 'r_205', name: '205 (химия)', type: 'lab', capacity: 28, floor: 2 },
    { id: 'r_206', name: '206 (физика)', type: 'lab', capacity: 28, floor: 2 },
    { id: 'r_207', name: '207', type: 'regular', capacity: 30, floor: 2 },
    { id: 'r_301', name: '301 (компьютерный)', type: 'computer', capacity: 16, floor: 3 },
    { id: 'r_302', name: '302 (музыка/ИЗО)', type: 'art', capacity: 30, floor: 3 },
    { id: 'r_303', name: '303', type: 'regular', capacity: 30, floor: 3 },
    { id: 'r_gym', name: 'Спортзал', type: 'gym', capacity: 60, floor: 1 }
  ];

  const teachers = [
    { id: 't_01', fullName: 'Абдыкадырова Гульнара Асановна', subjectIds: ['sub_alg', 'sub_geom'], roomId: 'r_101', maxHours: 27, phone: '+996 555 101 201', email: '' },
    { id: 't_02', fullName: 'Иванова Елена Сергеевна', subjectIds: ['sub_math'], roomId: 'r_102', maxHours: 24, phone: '+996 555 101 202', email: '' },
    { id: 't_03', fullName: 'Петрова Наталья Викторовна', subjectIds: ['sub_rus', 'sub_lit'], roomId: 'r_103', maxHours: 24, phone: '+996 555 101 203', email: '' },
    { id: 't_04', fullName: 'Садыкова Айгуль Тологоновна', subjectIds: ['sub_rus', 'sub_lit'], roomId: 'r_104', maxHours: 24, phone: '+996 555 101 204', email: '' },
    { id: 't_05', fullName: 'Жумабекова Нургуль Кубанычбековна', subjectIds: ['sub_kg', 'sub_kglit'], roomId: 'r_105', maxHours: 22, phone: '+996 555 101 205', email: '' },
    { id: 't_06', fullName: 'Осмонова Динара Эркиновна', subjectIds: ['sub_kg', 'sub_kglit'], roomId: 'r_106', maxHours: 22, phone: '+996 555 101 206', email: '' },
    { id: 't_07', fullName: 'Мамытова Асель Жыргалбековна', subjectIds: ['sub_eng'], roomId: 'r_201', maxHours: 22, phone: '+996 555 101 207', email: '' },
    { id: 't_08', fullName: 'Ким Ольга Владимировна', subjectIds: ['sub_eng'], roomId: 'r_202', maxHours: 22, phone: '+996 555 101 208', email: '' },
    { id: 't_09', fullName: 'Бейшеналиев Азамат Урматович', subjectIds: ['sub_hist', 'sub_soc'], roomId: 'r_203', maxHours: 24, phone: '+996 555 101 209', email: '' },
    { id: 't_10', fullName: 'Кадырова Чолпон Айбековна', subjectIds: ['sub_bio'], roomId: 'r_204', maxHours: 20, phone: '+996 555 101 210', email: '' },
    { id: 't_11', fullName: 'Усенова Жылдыз Таировна', subjectIds: ['sub_chem'], roomId: 'r_205', maxHours: 18, phone: '+996 555 101 211', email: '' },
    { id: 't_12', fullName: 'Токтогулов Бакыт Маратович', subjectIds: ['sub_phys'], roomId: 'r_206', maxHours: 20, phone: '+996 555 101 212', email: '' },
    { id: 't_13', fullName: 'Сулайманов Эрлан Капарович', subjectIds: ['sub_geo'], roomId: 'r_207', maxHours: 18, phone: '+996 555 101 213', email: '' },
    { id: 't_14', fullName: 'Нуриев Тимур Рашидович', subjectIds: ['sub_it'], roomId: 'r_301', maxHours: 20, phone: '+996 555 101 214', email: '' },
    { id: 't_15', fullName: 'Асанов Канат Бакирович', subjectIds: ['sub_pe'], roomId: 'r_gym', maxHours: 24, phone: '+996 555 101 215', email: '' },
    { id: 't_16', fullName: 'Лебедева Мария Андреевна', subjectIds: ['sub_music', 'sub_art'], roomId: 'r_302', maxHours: 18, phone: '+996 555 101 216', email: '' }
  ];

  const classes = [
    { id: 'c_5a', name: '5А', grade: 5, shift: 1, homeroomId: 't_02', students: 28 },
    { id: 'c_5b', name: '5Б', grade: 5, shift: 1, homeroomId: 't_05', students: 27 },
    { id: 'c_6a', name: '6А', grade: 6, shift: 1, homeroomId: 't_03', students: 29 },
    { id: 'c_7a', name: '7А', grade: 7, shift: 1, homeroomId: 't_07', students: 26 },
    { id: 'c_8a', name: '8А', grade: 8, shift: 1, homeroomId: 't_09', students: 25 },
    { id: 'c_9a', name: '9А', grade: 9, shift: 1, homeroomId: 't_01', students: 27 },
    { id: 'c_10a', name: '10А', grade: 10, shift: 1, homeroomId: 't_12', students: 22 },
    { id: 'c_11a', name: '11А', grade: 11, shift: 1, homeroomId: 't_04', students: 21 }
  ];

  // Недельная нагрузка по параллелям: [предмет, часов]
  const curriculum = {
    5: [['sub_math', 5], ['sub_rus', 4], ['sub_lit', 2], ['sub_kg', 3], ['sub_kglit', 1], ['sub_eng', 3], ['sub_hist', 2], ['sub_bio', 1], ['sub_it', 1], ['sub_pe', 2], ['sub_music', 1], ['sub_art', 1]],
    6: [['sub_math', 5], ['sub_rus', 4], ['sub_lit', 2], ['sub_kg', 3], ['sub_kglit', 1], ['sub_eng', 3], ['sub_hist', 2], ['sub_bio', 1], ['sub_geo', 1], ['sub_it', 1], ['sub_pe', 2], ['sub_music', 1], ['sub_art', 1]],
    7: [['sub_alg', 3], ['sub_geom', 2], ['sub_rus', 3], ['sub_lit', 2], ['sub_kg', 3], ['sub_kglit', 1], ['sub_eng', 3], ['sub_hist', 2], ['sub_bio', 2], ['sub_geo', 2], ['sub_phys', 2], ['sub_it', 1], ['sub_pe', 2], ['sub_music', 1]],
    8: [['sub_alg', 3], ['sub_geom', 2], ['sub_rus', 3], ['sub_lit', 2], ['sub_kg', 2], ['sub_kglit', 1], ['sub_eng', 3], ['sub_hist', 2], ['sub_soc', 1], ['sub_bio', 2], ['sub_chem', 2], ['sub_phys', 2], ['sub_geo', 2], ['sub_it', 1], ['sub_pe', 2]],
    10: [['sub_alg', 3], ['sub_geom', 2], ['sub_rus', 2], ['sub_lit', 2], ['sub_kg', 2], ['sub_kglit', 1], ['sub_eng', 3], ['sub_hist', 2], ['sub_soc', 1], ['sub_bio', 2], ['sub_chem', 2], ['sub_phys', 3], ['sub_geo', 1], ['sub_it', 2], ['sub_pe', 2]]
  };
  curriculum[9] = curriculum[8];
  curriculum[11] = curriculum[10];

  // Кто ведёт предмет в каком классе
  const junior = ['c_5a', 'c_5b', 'c_6a', 'c_7a'];
  const teacherFor = (classId, subjectId) => {
    const jr = junior.includes(classId);
    switch (subjectId) {
      case 'sub_math': return 't_02';
      case 'sub_alg': case 'sub_geom': return 't_01';
      case 'sub_rus': case 'sub_lit': return jr ? 't_03' : 't_04';
      case 'sub_kg': case 'sub_kglit': return jr ? 't_05' : 't_06';
      case 'sub_eng': return jr ? 't_07' : 't_08';
      case 'sub_hist': case 'sub_soc': return 't_09';
      case 'sub_bio': return 't_10';
      case 'sub_chem': return 't_11';
      case 'sub_phys': return 't_12';
      case 'sub_geo': return 't_13';
      case 'sub_it': return 't_14';
      case 'sub_pe': return 't_15';
      default: return 't_16';
    }
  };

  const buildPlan = () => {
    const plan = [];
    classes.forEach((c) => {
      curriculum[c.grade].forEach(([subjectId, hours]) => {
        const item = { id: `p_${c.id}_${subjectId}`, classId: c.id, subjectId, teacherId: teacherFor(c.id, subjectId), teacherId2: '', hours };
        // Деление на подгруппы: английский в 10–11 классах
        if (subjectId === 'sub_eng' && c.grade >= 10) { item.teacherId = 't_08'; item.teacherId2 = 't_07'; }
        plan.push(item);
      });
    });
    return plan;
  };

  const announcements = () => {
    const today = Utils.todayISO();
    return [
      { id: 'a_1', title: 'Родительское собрание', text: 'В пятницу в 18:00 в актовом зале состоится общешкольное родительское собрание.', classId: '', authorName: 'Учебная часть', authorId: 'demo-admin', date: today },
      { id: 'a_2', title: 'Олимпиада по математике', text: 'Ученики 8–11 классов, желающие участвовать в районной олимпиаде, записываются у Абдыкадыровой Г. А. до конца недели.', classId: '', authorName: 'Абдыкадырова Г. А.', authorId: 'demo-teacher', date: Utils.addDays(today, -1) },
      { id: 'a_3', title: 'Экскурсия 9А', text: 'В среду после 4-го урока — экскурсия в Исторический музей. Сбор у главного входа.', classId: 'c_9a', authorName: 'Абдыкадырова Г. А.', authorId: 'demo-teacher', date: Utils.addDays(today, -2) }
    ];
  };

  /** Замены на сегодня/ближайший учебный день — чтобы демо выглядело «живым». */
  const changes = (lessons, days) => {
    let date = Utils.todayISO();
    while (Utils.weekday(date) > days) date = Utils.addDays(date, 1);
    const wd = Utils.weekday(date);
    const dayLessons = lessons.filter((l) => l.day === wd);
    const out = [];
    const l1 = dayLessons.find((l) => l.classId === 'c_9a' && l.num === 2) || dayLessons[0];
    const l2 = dayLessons.find((l) => l.classId === 'c_7a' && l.num === 4) || dayLessons[1];
    if (l1) {
      const busy = new Set(dayLessons.filter((l) => l.num === l1.num).map((l) => l.teacherId));
      const free = teachers.find((t) => !busy.has(t.id) && t.subjectIds.includes(l1.subjectId)) || teachers.find((t) => !busy.has(t.id));
      out.push({ id: 'ch_1', date, lessonId: l1.id, type: 'replace', teacherId: free ? free.id : '', subjectId: '', roomId: '', note: 'Учитель на курсах повышения квалификации' });
    }
    if (l2) out.push({ id: 'ch_2', date, lessonId: l2.id, type: 'cancel', teacherId: '', subjectId: '', roomId: '', note: 'Урок отменён: учитель на больничном' });
    return out;
  };

  /** Полный набор демо-данных. */
  const build = () => {
    const plan = buildPlan();
    const data = { settings: [settings], subjects, rooms, teachers, classes, plan, lessons: [], changes: [], announcements: announcements(), users: [] };
    const res = Generator.run({ ...data, settings }, { attempts: 60, seed: 7 });
    data.lessons = res.lessons;
    data.changes = changes(res.lessons, settings.days);
    return JSON.parse(JSON.stringify(data));
  };

  return { build, settings };
})();
