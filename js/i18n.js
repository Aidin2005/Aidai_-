/**
 * I18n — мультиязычность (русский, кыргызский, английский).
 * Все тексты интерфейса вынесены в словарь translations.
 * При смене языка генерируется событие langchange, и роутер перерисовывает страницу.
 */
const I18n = (() => {
  const KEY = 'ss_lang';
  const LANGS = [
    { id: 'ru', short: 'RU', name: 'Русский' },
    { id: 'ky', short: 'KG', name: 'Кыргызча' },
    { id: 'en', short: 'EN', name: 'English' }
  ];
  let current = 'ru';
  try { current = localStorage.getItem(KEY) || 'ru'; } catch (e) { /* noop */ }

  const translations = {
    ru: {
      'app.name': 'Расписание', 'app.tagline': 'School Timetable',
      'nav.main': 'Главное', 'nav.manage': 'Управление', 'nav.reports': 'Отчёты', 'nav.system': 'Система',
      'menu.dashboard': 'Главная', 'menu.my': 'Моё расписание', 'menu.schedule': 'Расписание', 'menu.changes': 'Замены', 'menu.bells': 'Звонки',
      'menu.announcements': 'Объявления', 'menu.classes': 'Классы', 'menu.teachers': 'Учителя', 'menu.subjects': 'Предметы', 'menu.rooms': 'Кабинеты',
      'menu.plan': 'Нагрузка', 'menu.analytics': 'Аналитика', 'menu.users': 'Пользователи', 'menu.settings': 'Настройки',
      'page.dashboard.title': 'Главная', 'page.dashboard.subtitle': 'Сводка по расписанию на сегодня',
      'page.my.title': 'Моё расписание', 'page.my.subtitle': '',
      'page.schedule.title': 'Расписание', 'page.schedule.subtitle': 'Сетка уроков по классам, учителям и кабинетам',
      'page.changes.title': 'Замены', 'page.changes.subtitle': 'Изменения в расписании на конкретную дату',
      'page.bells.title': 'Звонки', 'page.bells.subtitle': 'Время уроков и перемен по сменам',
      'page.announcements.title': 'Объявления', 'page.announcements.subtitle': 'Новости школы и классов',
      'page.classes.title': 'Классы', 'page.classes.subtitle': 'Классы школы, смены и классные руководители',
      'page.teachers.title': 'Учителя', 'page.teachers.subtitle': 'Педагогический состав и нагрузка',
      'page.subjects.title': 'Предметы', 'page.subjects.subtitle': 'Учебные дисциплины',
      'page.rooms.title': 'Кабинеты', 'page.rooms.subtitle': 'Аудитории и их загруженность',
      'page.plan.title': 'Учебная нагрузка', 'page.plan.subtitle': 'Часы в неделю по предметам и автосоставление расписания',
      'page.analytics.title': 'Аналитика', 'page.analytics.subtitle': 'Качество расписания, конфликты и загрузка',
      'page.users.title': 'Пользователи', 'page.users.subtitle': 'Учётные записи и права доступа',
      'page.settings.title': 'Настройки', 'page.settings.subtitle': 'Оформление, профиль и параметры школы',

      'day.1': 'Понедельник', 'day.2': 'Вторник', 'day.3': 'Среда', 'day.4': 'Четверг', 'day.5': 'Пятница', 'day.6': 'Суббота', 'day.7': 'Воскресенье',
      'day.s1': 'Пн', 'day.s2': 'Вт', 'day.s3': 'Ср', 'day.s4': 'Чт', 'day.s5': 'Пт', 'day.s6': 'Сб', 'day.s7': 'Вс',

      'role.admin': 'Администратор', 'role.teacher': 'Учитель', 'role.student': 'Ученик', 'role.pending': 'Учитель (ожидает)', 'role.guest': 'Гость',

      'action.save': 'Сохранить', 'action.cancel': 'Отмена', 'action.delete': 'Удалить', 'action.edit': 'Изменить', 'action.logout': 'Выйти',
      'action.search': 'Поиск…', 'action.print': 'Печать', 'action.all': 'Все', 'action.week': 'Неделя', 'action.today': 'Сегодня',
      'action.schedule': 'Расписание', 'action.copy': 'Копировать', 'action.apply': 'Применить', 'action.selectAll': 'Выбрать все',
      'action.selectNone': 'Снять все', 'action.showAll': 'Показать все ({n})', 'action.less': 'Свернуть',

      'login.title': 'Вход в систему', 'login.text': 'Войдите, чтобы увидеть расписание своего класса, замены и объявления.',
      'login.google': 'Войти через Google', 'login.googleNote': 'При первом входе выберите свой класс (ученик/родитель) или карточку учителя.',
      'login.demoAdmin': 'Завуч: полный доступ, генерация и редактирование', 'login.demoTeacher': 'Абдыкадырова Г. А.: своё расписание и замены',
      'login.demoStudent': 'Ученик 9А: расписание класса и объявления',
      'login.demoNote': 'Демо-режим: данные хранятся в этом браузере. Чтобы включить вход через Google и общую базу, заполните js/firebase-config.js.',
      'demo.banner': 'Демо-режим: данные хранятся только в этом браузере. Подключите Firebase для общей базы и входа через Google.',

      'reg.title': 'Завершите регистрацию', 'reg.text': 'Укажите, кто вы, чтобы система показывала нужное расписание.',
      'reg.student': 'Ученик / родитель', 'reg.studentText': 'Расписание класса и замены', 'reg.teacherText': 'Нужно подтверждение администратора',
      'reg.chooseClass': 'Выберите класс', 'reg.chooseTeacher': 'Выберите карточку учителя', 'reg.yourCard': 'Ваша карточка учителя',
      'reg.teacherHint': 'Администратор подтвердит, что это вы. До подтверждения доступ только на просмотр.',
      'reg.submit': 'Продолжить', 'reg.pendingToast': 'Заявка отправлена администратору', 'reg.doneToast': 'Добро пожаловать!',
      'pending.title': 'Учётная запись ожидает подтверждения', 'pending.text': 'Администратор должен подтвердить вашу учётную запись учителя. Пока доступен только просмотр.',

      'field.name': 'Имя', 'field.fullName': 'ФИО', 'field.class': 'Класс', 'field.className': 'Название класса', 'field.grade': 'Параллель',
      'field.shift': 'Смена', 'field.homeroom': 'Классный руководитель', 'field.students': 'Учеников', 'field.subject': 'Предмет',
      'field.subjects': 'Предметы', 'field.subjectName': 'Название предмета', 'field.short': 'Сокращение', 'field.color': 'Цвет',
      'field.teacher': 'Учитель', 'field.teacher2': 'Учитель 2-й подгруппы', 'field.room': 'Каб.', 'field.roomName': 'Номер / название',
      'field.roomType': 'Тип кабинета', 'field.capacity': 'Вместимость', 'field.floor': 'Этаж', 'field.homeRoom': 'Свой кабинет',
      'field.maxHours': 'Макс. часов в неделю', 'field.phone': 'Телефон', 'field.day': 'День', 'field.num': 'Урок №', 'field.group': 'Подгруппа',
      'field.date': 'Дата', 'field.lesson': 'Урок', 'field.changeType': 'Тип изменения', 'field.newTeacher': 'Заменяющий учитель',
      'field.newRoom': 'Кабинет', 'field.newSubject': 'Новый предмет', 'field.note': 'Комментарий', 'field.hours': 'Часов в неделю',
      'field.role': 'Роль', 'field.status': 'Статус', 'field.title': 'Заголовок', 'field.text': 'Текст', 'field.audience': 'Для кого',
      'ph.fullName': 'Фамилия Имя Отчество',

      'filter.allGrades': 'Все параллели', 'filter.grade': '{n} классы', 'filter.allShifts': 'Все смены', 'filter.shift': '{n} смена',
      'filter.allSubjects': 'Все предметы', 'filter.allTypes': 'Все типы',
      'room.type.regular': 'Обычный', 'room.type.lab': 'Лаборатория', 'room.type.computer': 'Компьютерный', 'room.type.gym': 'Спортзал', 'room.type.art': 'Музыка/ИЗО',
      'room.any': 'Любой', 'hint.roomType': 'Генератор поставит урок в кабинет нужного типа (например, физкультуру — в спортзал).',

      'col.hoursPlan': 'Часы (факт/план)', 'col.gaps': '«Окна»', 'col.load': 'Нагрузка', 'col.hoursWeek': 'Уроков в неделю',
      'col.occupancy': 'Загруженность', 'col.planHours': 'План', 'col.factHours': 'Факт', 'col.status': 'Статус',
      'table.actions': 'Действия', 'table.shown': 'Показано {range} из {total}',

      'classes.add': 'Добавить класс', 'classes.edit': 'Редактировать класс', 'classes.confirmDelete': 'Удалить класс {name}? Его уроки, нагрузка и замены тоже будут удалены.',
      'teachers.add': 'Добавить учителя', 'teachers.edit': 'Редактировать учителя', 'teachers.confirmDelete': 'Удалить учителя {name}? В его уроках учитель станет не назначен.',
      'subjects.add': 'Добавить предмет', 'subjects.edit': 'Редактировать предмет', 'subjects.confirmDelete': 'Удалить предмет {name}? Все уроки и нагрузка по нему будут удалены.',
      'rooms.add': 'Добавить кабинет', 'rooms.edit': 'Редактировать кабинет', 'rooms.confirmDelete': 'Удалить кабинет {name}? В уроках кабинет станет не назначен.',

      'tt.lesson': 'Урок', 'tt.lessonShort': 'ур.', 'tt.time': 'Время', 'tt.noLessons': 'Уроков нет',
      'tt.by.class': 'Класс', 'tt.by.teacher': 'Учитель', 'tt.by.room': 'Кабинет',
      'tt.mode.base': 'Основное', 'tt.mode.week': 'На неделю с заменами',
      'tt.ofClass': 'Расписание {name}', 'tt.ofTeacher': 'Расписание: {name}', 'tt.ofRoom': 'Кабинет {name}',
      'tt.editHint': 'Нажмите на ячейку, чтобы изменить', 'tt.weekHint': 'Разовые изменения — в разделе «Замены»',
      'legend.changed': 'Замена', 'legend.conflict': 'Конфликт', 'legend.now': 'Идёт сейчас',
      'group.all': 'Весь класс', 'group.n': '{n} подгруппа', 'group.short': '{n} гр.',
      'lesson.add': 'Добавить урок', 'lesson.edit': 'Урок', 'lesson.force': 'Сохранить, несмотря на конфликты',
      'lesson.confirmDelete': 'Удалить урок из расписания?',
      'my.noLink': 'Учётная запись не привязана к классу или учителю. Укажите класс в настройках.',

      'conflict.title': 'Обнаружены конфликты:', 'conflict.teacherBusy': 'Учитель {teacher} уже ведёт урок в {cls} ({num} урок)',
      'conflict.roomBusy': 'Кабинет {room} занят: {cls} ({num} урок)', 'conflict.classBusy': 'У {cls} уже есть {num} урок: {subject}',

      'change.add': 'Добавить замену', 'change.edit': 'Изменить замену', 'change.confirmDelete': 'Удалить эту замену?',
      'change.type.replace': 'Замена учителя', 'change.type.room': 'Смена кабинета', 'change.type.subject': 'Замена предмета', 'change.type.cancel': 'Отмена урока',
      'change.cancelledShort': 'отменён', 'change.replacedBy': 'заменяет {name}', 'change.free': 'свободен', 'change.busy': 'занят',
      'change.freeHint': 'Свободные учителя в начале списка, ★ — ведёт этот предмет.', 'change.notePh': 'Причина, например: больничный',
      'change.onlyMine': 'Только мои', 'change.count': 'Замен: {n}', 'change.was': 'Было', 'change.became': 'Стало',
      'change.weekend': 'Выходной день', 'change.upcoming': 'Ближайшие дни с заменами',

      'dash.now': 'Сейчас', 'dash.next': 'Следующий урок', 'dash.nextDay': 'Первый урок · {date}', 'dash.dayOver': 'Уроки на сегодня закончились',
      'dash.noLessons': 'Уроков нет', 'dash.minLeft': 'до конца {n} мин', 'dash.minTo': 'через {n} мин',
      'dash.today': 'Сегодня', 'dash.nextSchoolDay': 'Ближайший учебный день', 'dash.changesDay': 'Замены дня',
      'dash.emptyTitle': 'База данных пуста', 'dash.emptyText': 'Загрузите пример школы или заполните справочники вручную.',
      'stat.classes': 'Классов', 'stat.teachers': 'Учителей', 'stat.lessonsWeek': 'Уроков в неделю', 'stat.conflicts': 'Конфликтов',
      'stat.studentsN': 'учеников: {n}', 'stat.changesToday': 'замен сегодня: {n}', 'stat.needFix': 'требуют исправления', 'stat.allGood': 'всё в порядке',
      'stat.lessonsToday': 'Уроков сегодня', 'stat.lessonsNext': 'Уроков в учебный день', 'stat.hoursWeek': 'Часов в неделю', 'stat.ofMax': 'из {n} возможных',
      'stat.myClasses': 'Моих классов', 'stat.myChanges': 'Замен', 'stat.subjects': 'Предметов',
      'chart.perDay': 'Уроков по дням недели', 'chart.subjects': 'Распределение по предметам', 'chart.lessons': 'Уроков', 'chart.other': 'Другие',
      'chart.unavailable': 'Графики недоступны (нет соединения с CDN)',

      'plan.add': 'Добавить предмет в нагрузку', 'plan.edit': 'Нагрузка', 'plan.confirmDelete': 'Удалить предмет из нагрузки класса?',
      'plan.copy': 'Копировать нагрузку', 'plan.copyFrom': 'Из класса', 'plan.copyHint': 'Текущая нагрузка {cls} будет заменена.',
      'plan.ofClass': 'Нагрузка {name}', 'plan.summary': 'План: {plan} ч · в расписании: {fact} ч · максимум: {cap} ч',
      'plan.overCap': 'План превышает максимум уроков в неделю ({cap}). Генератор не сможет разместить все часы.',
      'plan.ok': 'Совпадает', 'plan.missing': 'Не хватает {n}', 'plan.extra': 'Лишних {n}', 'plan.empty': 'Нагрузка класса не заполнена',
      'plan.teacherHint': '★ — учитель ведёт этот предмет; в скобках — часы по плану / максимум.', 'plan.splitHint': 'Укажите, если класс делится на подгруппы (иностранный язык, информатика).',
      'plan.noSplit': 'Без деления на подгруппы',

      'gen.title': 'Сгенерировать расписание', 'gen.forClass': 'Сгенерировать для класса', 'gen.run': 'Запустить',
      'gen.text': 'Алгоритм расставит уроки по нагрузке: без «окон» у классов, без пересечений учителей и кабинетов, равномерно по дням.',
      'gen.classes': 'Классы', 'gen.attempts': 'Число попыток', 'gen.attemptsHint': 'Больше попыток — выше качество, но дольше расчёт.',
      'gen.warn': 'Текущие уроки выбранных классов будут заменены, связанные замены — удалены.',
      'gen.noClasses': 'Выберите хотя бы один класс', 'gen.noPlan': 'У выбранных классов нет нагрузки', 'gen.result': 'Результат генерации',
      'gen.placed': 'Размещено часов', 'gen.unplaced': 'Не размещено', 'gen.tGaps': '«Окна» учителей', 'gen.repeats': 'Повторы предмета в день',
      'gen.time': 'Время расчёта: {ms} мс', 'gen.noRoom': 'уроков без кабинета: {n}', 'gen.unplacedHint': 'Не удалось разместить часы — проверьте нагрузку учителей или увеличьте число уроков в день.',
      'gen.perfect': 'Все часы размещены без конфликтов.', 'gen.apply': 'Применить расписание', 'gen.applied': 'Расписание обновлено',

      'bells.start': 'Начало', 'bells.end': 'Конец', 'bells.duration': 'Длительность', 'bells.break': 'Перемена', 'bells.auto': 'Автозаполнение',
      'bells.firstStart': 'Начало 1-го урока', 'bells.count': 'Количество уроков', 'bells.bigBreak': 'Большая перемена', 'bells.bigAfter': 'Большая перемена после урока №',
      'bells.errRange': 'Урок {n}: время окончания должно быть позже начала', 'bells.errOrder': 'Урок {n} начинается раньше окончания предыдущего',
      'bells.errCount': 'Для 1-й смены нужно не меньше {n} звонков', 'bells.errDay': 'Расписание выходит за пределы суток',
      'bells.shift2Hint': 'Сейчас ни один класс не учится во 2-ю смену. Смену класса можно указать в разделе «Классы».',

      'ann.add': 'Новое объявление', 'ann.edit': 'Редактировать объявление', 'ann.confirmDelete': 'Удалить объявление?', 'ann.published': 'Объявление опубликовано',
      'ann.everyone': 'Вся школа', 'ann.scope.all': 'Все', 'ann.scope.school': 'Общешкольные', 'ann.scope.class': 'Для классов',

      'an.quality': 'Индекс качества', 'an.qualityHint': 'конфликты, «окна», план', 'an.gaps': '«окон»: классы {c}, учителя {t}',
      'an.teacherLoad': 'Загрузка учителей', 'an.avgOfMax': 'в среднем от максимума', 'an.roomLoad': 'Загрузка кабинетов', 'an.avgRooms': 'в среднем по школе',
      'an.insights': 'Выводы', 'an.problems': 'Проблемы расписания', 'an.noProblems': 'Проблем не найдено',
      'an.teacherChart': 'Нагрузка учителей (уроков в неделю)', 'an.roomChart': 'Загруженность кабинетов, %', 'an.heat': 'Одновременно идущих уроков',
      'an.heatHint': 'классов на уроке', 'an.classDays': 'Уроков в день по классам',
      'problem.teacher': 'Учитель {who}: два урока одновременно ({day}: {a} и {b})', 'problem.room': 'Кабинет {who} занят дважды ({day}: {a} и {b})',
      'problem.class': 'Класс {who}: два урока в одном слоте ({day})', 'problem.overload': '{who}: {h} ч при максимуме {max}',
      'problem.classGaps': '{cls}: «окон» в неделю — {n}', 'problem.dayNorm': '{cls}: до {n} уроков в день (рекомендуется не больше {norm})',
      'problem.planMissing': '{cls}, {subj}: не хватает {n} ч по плану', 'problem.planExtra': '{cls}, {subj}: на {n} ч больше плана',
      'problem.noTeacher': '{cls}, {day} {num} урок: не назначен учитель', 'problem.noRoom': '{cls}, {day} {num} урок: не назначен кабинет',
      'insight.conflicts': 'Найдено конфликтов: {n}. Их нужно исправить в первую очередь.', 'insight.noConflicts': 'Конфликтов по учителям, кабинетам и классам нет.',
      'insight.busiest': 'Больше всех уроков у {who}: {n} в неделю.', 'insight.days': 'Самый загруженный день — {max} ({a} ур.), самый лёгкий — {min} ({b} ур.).',
      'insight.freeRoom': 'Меньше всего занят кабинет {room} ({pct}%) — его можно использовать для замен.',
      'insight.classGaps': 'Суммарно «окон» у классов: {n}.', 'insight.noClassGaps': 'У классов нет «окон» — уроки идут подряд.',
      'insight.plan': 'Соответствуют плану {ok} из {all} позиций нагрузки.',

      'users.edit': 'Пользователь', 'users.pending': 'Ожидают подтверждения', 'users.pendingShort': 'Ожидает', 'users.approve': 'Подтвердить',
      'users.approved': 'Подтверждён', 'users.approvedToast': 'Учитель подтверждён', 'users.claims': 'указал карточку', 'users.active': 'Активен',
      'users.allRoles': 'Все роли', 'users.link': 'Привязка', 'users.teacherCard': 'Карточка учителя', 'users.selfDemote': 'Нельзя снять с себя роль администратора',
      'users.confirmDelete': 'Удалить пользователя {name}? Он сможет зарегистрироваться заново.',
      'users.demoNote': 'В демо-режиме здесь показаны демонстрационные учётные записи.',

      'settings.appearance': 'Оформление', 'settings.theme': 'Тема', 'settings.theme.light': 'Светлая', 'settings.theme.dark': 'Тёмная',
      'settings.language': 'Язык', 'settings.profile': 'Профиль', 'settings.school': 'Школа', 'settings.schoolName': 'Название школы',
      'settings.days': 'Учебная неделя', 'settings.days5': '5 дней', 'settings.days6': '6 дней', 'settings.lessonsPerDay': 'Уроков в день (максимум)',
      'settings.data': 'Данные', 'settings.export': 'Скачать резервную копию (JSON)', 'settings.import': 'Восстановить из копии',
      'settings.loadDemo': 'Загрузить пример школы', 'settings.loadDemoConfirm': 'Текущие данные школы будут заменены демонстрационными. Продолжить?',
      'settings.demoLoaded': 'Демо-данные загружены', 'settings.clearSchedule': 'Очистить расписание', 'settings.clearConfirm': 'Удалить все уроки и замены? Справочники сохранятся.',
      'settings.resetDemo': 'Сбросить демо-базу', 'settings.resetConfirm': 'Вернуть демо-базу к исходному состоянию?',
      'settings.importBad': 'Файл не похож на резервную копию расписания', 'settings.importConfirm': 'Данные будут заменены данными из файла. Продолжить?',
      'settings.imported': 'Данные восстановлены', 'settings.about': 'О системе', 'settings.mode': 'Режим', 'settings.demoMode': 'Демо (localStorage)',
      'settings.stats': 'Уроков: {l} · классов: {c} · учителей: {t}',

      'valid.name': 'Укажите название / имя', 'valid.fullName': 'Укажите фамилию и имя', 'valid.unique': 'Такая запись уже существует',
      'valid.email': 'Неверный формат email', 'valid.maxHours': 'Максимум часов: от 1 до 40', 'valid.students': 'Учеников: от 0 до 60',
      'valid.classSubject': 'Выберите класс и предмет', 'valid.date': 'Укажите дату', 'valid.weekend': 'В этот день нет уроков',
      'valid.lesson': 'Выберите урок', 'valid.teacher': 'Выберите учителя', 'valid.subject': 'Выберите предмет', 'valid.room': 'Выберите кабинет',
      'valid.dupChange': 'Для этого урока на эту дату уже есть замена', 'valid.hours': 'Часов: от 1 до 10', 'valid.sameTeacher': 'Учителя подгрупп должны быть разными',
      'valid.planDup': 'Этот предмет уже есть в нагрузке класса', 'valid.title': 'Заголовок слишком короткий', 'valid.text': 'Введите текст',
      'valid.required': 'Заполните обязательные поля', 'valid.lessonsPerDay': 'Уроков в день: от 4 до 10', 'valid.bellsShort': 'Звонков настроено только {n}. Добавьте звонки в разделе «Звонки».',

      'toast.saved': 'Сохранено', 'toast.added': 'Добавлено', 'toast.deleted': 'Удалено',
      'confirm.title': 'Подтверждение',
      'empty.noData': 'Нет данных', 'empty.changes': 'Замен нет', 'empty.announcements': 'Объявлений пока нет',
      'error.permission': 'Нет прав доступа (проверьте правила Firestore)', 'error.noAccess': 'Раздел недоступен для вашей роли',
      'error.domain': 'Домен не добавлен в Firebase → Authentication → Authorized domains',
      'error.init': 'Не удалось подключиться к Firebase. Проверьте js/firebase-config.js и интернет.',
      'unit.h': 'ч', 'unit.min': 'мин'
    },

    ky: {
      'app.name': 'Сабак жадыбалы', 'app.tagline': 'School Timetable',
      'nav.main': 'Негизги', 'nav.manage': 'Башкаруу', 'nav.reports': 'Отчёттор', 'nav.system': 'Система',
      'menu.dashboard': 'Башкы бет', 'menu.my': 'Менин жадыбалым', 'menu.schedule': 'Жадыбал', 'menu.changes': 'Алмаштыруулар', 'menu.bells': 'Коңгуроолор',
      'menu.announcements': 'Кулактандыруулар', 'menu.classes': 'Класстар', 'menu.teachers': 'Мугалимдер', 'menu.subjects': 'Сабактар', 'menu.rooms': 'Кабинеттер',
      'menu.plan': 'Жүктөм', 'menu.analytics': 'Аналитика', 'menu.users': 'Колдонуучулар', 'menu.settings': 'Жөндөөлөр',
      'page.dashboard.title': 'Башкы бет', 'page.dashboard.subtitle': 'Бүгүнкү жадыбал боюнча кыскача маалымат',
      'page.my.title': 'Менин жадыбалым', 'page.my.subtitle': '',
      'page.schedule.title': 'Жадыбал', 'page.schedule.subtitle': 'Класстар, мугалимдер жана кабинеттер боюнча сабактар',
      'page.changes.title': 'Алмаштыруулар', 'page.changes.subtitle': 'Белгилүү күнгө жадыбалдагы өзгөрүүлөр',
      'page.bells.title': 'Коңгуроолор', 'page.bells.subtitle': 'Сабактардын жана танапистердин убактысы',
      'page.announcements.title': 'Кулактандыруулар', 'page.announcements.subtitle': 'Мектептин жана класстардын жаңылыктары',
      'page.classes.title': 'Класстар', 'page.classes.subtitle': 'Класстар, нөөмөттөр жана класс жетекчилери',
      'page.teachers.title': 'Мугалимдер', 'page.teachers.subtitle': 'Педагогдор жана алардын жүктөмү',
      'page.subjects.title': 'Сабактар', 'page.subjects.subtitle': 'Окуу предметтери',
      'page.rooms.title': 'Кабинеттер', 'page.rooms.subtitle': 'Кабинеттер жана алардын жүктөлүшү',
      'page.plan.title': 'Окуу жүктөмү', 'page.plan.subtitle': 'Жумасына сааттар жана жадыбалды автоматтык түзүү',
      'page.analytics.title': 'Аналитика', 'page.analytics.subtitle': 'Жадыбалдын сапаты, кайчылаштар жана жүктөм',
      'page.users.title': 'Колдонуучулар', 'page.users.subtitle': 'Аккаунттар жана укуктар',
      'page.settings.title': 'Жөндөөлөр', 'page.settings.subtitle': 'Көрүнүш, профиль жана мектептин параметрлери',

      'day.1': 'Дүйшөмбү', 'day.2': 'Шейшемби', 'day.3': 'Шаршемби', 'day.4': 'Бейшемби', 'day.5': 'Жума', 'day.6': 'Ишемби', 'day.7': 'Жекшемби',
      'day.s1': 'Дш', 'day.s2': 'Шш', 'day.s3': 'Шр', 'day.s4': 'Бш', 'day.s5': 'Жм', 'day.s6': 'Иш', 'day.s7': 'Жк',

      'role.admin': 'Администратор', 'role.teacher': 'Мугалим', 'role.student': 'Окуучу', 'role.pending': 'Мугалим (күтүүдө)', 'role.guest': 'Конок',

      'action.save': 'Сактоо', 'action.cancel': 'Жокко чыгаруу', 'action.delete': 'Өчүрүү', 'action.edit': 'Өзгөртүү', 'action.logout': 'Чыгуу',
      'action.search': 'Издөө…', 'action.print': 'Басып чыгаруу', 'action.all': 'Баары', 'action.week': 'Жума', 'action.today': 'Бүгүн',
      'action.schedule': 'Жадыбал', 'action.copy': 'Көчүрүү', 'action.apply': 'Колдонуу', 'action.selectAll': 'Баарын тандоо',
      'action.selectNone': 'Тандоону алып салуу', 'action.showAll': 'Баарын көрсөтүү ({n})', 'action.less': 'Жыйноо',

      'login.title': 'Системага кирүү', 'login.text': 'Классыңыздын жадыбалын, алмаштырууларды жана кулактандырууларды көрүү үчүн кириңиз.',
      'login.google': 'Google аркылуу кирүү', 'login.googleNote': 'Биринчи киргенде классыңызды (окуучу/ата-эне) же мугалимдин карточкасын тандаңыз.',
      'login.demoAdmin': 'Окуу бөлүмү: толук укук, түзүү жана оңдоо', 'login.demoTeacher': 'Абдыкадырова Г. А.: өз жадыбалы жана алмаштыруулар',
      'login.demoStudent': '9А окуучусу: класстын жадыбалы жана кулактандыруулар',
      'login.demoNote': 'Демо-режим: маалыматтар ушул браузерде сакталат. Google аркылуу кирүү үчүн js/firebase-config.js файлын толтуруңуз.',
      'demo.banner': 'Демо-режим: маалыматтар ушул браузерде гана сакталат. Жалпы база үчүн Firebase туташтырыңыз.',

      'reg.title': 'Каттоону аяктаңыз', 'reg.text': 'Система керектүү жадыбалды көрсөтүшү үчүн ким экениңизди көрсөтүңүз.',
      'reg.student': 'Окуучу / ата-эне', 'reg.studentText': 'Класстын жадыбалы жана алмаштыруулар', 'reg.teacherText': 'Администратордун ырастоосу керек',
      'reg.chooseClass': 'Классты тандаңыз', 'reg.chooseTeacher': 'Мугалимдин карточкасын тандаңыз', 'reg.yourCard': 'Сиздин мугалим карточкаңыз',
      'reg.teacherHint': 'Администратор бул сиз экениңизди ырастайт. Ага чейин көрүү гана мүмкүн.',
      'reg.submit': 'Улантуу', 'reg.pendingToast': 'Арыз администраторго жөнөтүлдү', 'reg.doneToast': 'Кош келиңиз!',
      'pending.title': 'Аккаунт ырастоону күтүүдө', 'pending.text': 'Администратор мугалимдин аккаунтун ырасташы керек. Азырынча көрүү гана жеткиликтүү.',

      'field.name': 'Аты', 'field.fullName': 'Аты-жөнү', 'field.class': 'Класс', 'field.className': 'Класстын аталышы', 'field.grade': 'Параллель',
      'field.shift': 'Нөөмөт', 'field.homeroom': 'Класс жетекчи', 'field.students': 'Окуучулар', 'field.subject': 'Сабак',
      'field.subjects': 'Сабактар', 'field.subjectName': 'Сабактын аталышы', 'field.short': 'Кыскартылышы', 'field.color': 'Түсү',
      'field.teacher': 'Мугалим', 'field.teacher2': '2-топтун мугалими', 'field.room': 'Каб.', 'field.roomName': 'Номери / аталышы',
      'field.roomType': 'Кабинеттин түрү', 'field.capacity': 'Сыйымдуулугу', 'field.floor': 'Кабат', 'field.homeRoom': 'Өз кабинети',
      'field.maxHours': 'Жумасына макс. саат', 'field.phone': 'Телефон', 'field.day': 'Күн', 'field.num': 'Сабак №', 'field.group': 'Топ',
      'field.date': 'Күнү', 'field.lesson': 'Сабак', 'field.changeType': 'Өзгөрүүнүн түрү', 'field.newTeacher': 'Алмаштыруучу мугалим',
      'field.newRoom': 'Кабинет', 'field.newSubject': 'Жаңы сабак', 'field.note': 'Түшүндүрмө', 'field.hours': 'Жумасына саат',
      'field.role': 'Ролу', 'field.status': 'Абалы', 'field.title': 'Аталышы', 'field.text': 'Тексти', 'field.audience': 'Кимге',
      'ph.fullName': 'Фамилиясы Аты Атасынын аты',

      'filter.allGrades': 'Бардык параллелдер', 'filter.grade': '{n}-класстар', 'filter.allShifts': 'Бардык нөөмөттөр', 'filter.shift': '{n}-нөөмөт',
      'filter.allSubjects': 'Бардык сабактар', 'filter.allTypes': 'Бардык түрлөрү',
      'room.type.regular': 'Жөнөкөй', 'room.type.lab': 'Лаборатория', 'room.type.computer': 'Компьютердик', 'room.type.gym': 'Спорт зал', 'room.type.art': 'Музыка/Сүрөт',
      'room.any': 'Каалаган', 'hint.roomType': 'Генератор сабакты керектүү кабинетке коёт (мисалы, дене тарбиясын — спорт залга).',

      'col.hoursPlan': 'Саат (факт/план)', 'col.gaps': '«Терезелер»', 'col.load': 'Жүктөм', 'col.hoursWeek': 'Жумасына сабак',
      'col.occupancy': 'Жүктөлүшү', 'col.planHours': 'План', 'col.factHours': 'Факт', 'col.status': 'Абалы',
      'table.actions': 'Аракеттер', 'table.shown': '{total} ичинен {range} көрсөтүлдү',

      'classes.add': 'Класс кошуу', 'classes.edit': 'Классты өзгөртүү', 'classes.confirmDelete': '{name} классын өчүрөсүзбү? Анын сабактары, жүктөмү жана алмаштыруулары да өчөт.',
      'teachers.add': 'Мугалим кошуу', 'teachers.edit': 'Мугалимди өзгөртүү', 'teachers.confirmDelete': '{name} мугалимди өчүрөсүзбү? Анын сабактарында мугалим дайындалбай калат.',
      'subjects.add': 'Сабак кошуу', 'subjects.edit': 'Сабакты өзгөртүү', 'subjects.confirmDelete': '{name} сабагын өчүрөсүзбү? Бардык сабактар жана жүктөм өчөт.',
      'rooms.add': 'Кабинет кошуу', 'rooms.edit': 'Кабинетти өзгөртүү', 'rooms.confirmDelete': '{name} кабинетин өчүрөсүзбү? Сабактарда кабинет дайындалбай калат.',

      'tt.lesson': 'Сабак', 'tt.lessonShort': 'саб.', 'tt.time': 'Убакыт', 'tt.noLessons': 'Сабак жок',
      'tt.by.class': 'Класс', 'tt.by.teacher': 'Мугалим', 'tt.by.room': 'Кабинет',
      'tt.mode.base': 'Негизги', 'tt.mode.week': 'Алмаштыруулар менен жума',
      'tt.ofClass': '{name} жадыбалы', 'tt.ofTeacher': 'Жадыбал: {name}', 'tt.ofRoom': '{name} кабинети',
      'tt.editHint': 'Өзгөртүү үчүн уячаны басыңыз', 'tt.weekHint': 'Бир жолку өзгөрүүлөр — «Алмаштыруулар» бөлүмүндө',
      'legend.changed': 'Алмаштыруу', 'legend.conflict': 'Кайчылаш', 'legend.now': 'Азыр жүрүп жатат',
      'group.all': 'Бүт класс', 'group.n': '{n}-топ', 'group.short': '{n}-топ',
      'lesson.add': 'Сабак кошуу', 'lesson.edit': 'Сабак', 'lesson.force': 'Кайчылаштарга карабай сактоо',
      'lesson.confirmDelete': 'Сабакты жадыбалдан өчүрөсүзбү?',
      'my.noLink': 'Аккаунт класска же мугалимге байланган эмес. Жөндөөлөрдөн классты көрсөтүңүз.',

      'conflict.title': 'Кайчылаштар табылды:', 'conflict.teacherBusy': '{teacher} мугалим {cls} классында сабак өтүп жатат ({num}-сабак)',
      'conflict.roomBusy': '{room} кабинети бош эмес: {cls} ({num}-сабак)', 'conflict.classBusy': '{cls} классында {num}-сабак бар: {subject}',

      'change.add': 'Алмаштыруу кошуу', 'change.edit': 'Алмаштырууну өзгөртүү', 'change.confirmDelete': 'Бул алмаштырууну өчүрөсүзбү?',
      'change.type.replace': 'Мугалимди алмаштыруу', 'change.type.room': 'Кабинетти алмаштыруу', 'change.type.subject': 'Сабакты алмаштыруу', 'change.type.cancel': 'Сабак болбойт',
      'change.cancelledShort': 'болбойт', 'change.replacedBy': '{name} алмаштырат', 'change.free': 'бош', 'change.busy': 'бош эмес',
      'change.freeHint': 'Бош мугалимдер тизменин башында, ★ — ушул сабакты окутат.', 'change.notePh': 'Себеби, мисалы: ооруп калды',
      'change.onlyMine': 'Меники гана', 'change.count': 'Алмаштыруулар: {n}', 'change.was': 'Болгон', 'change.became': 'Болду',
      'change.weekend': 'Дем алыш күнү', 'change.upcoming': 'Алмаштыруулары бар жакынкы күндөр',

      'dash.now': 'Азыр', 'dash.next': 'Кийинки сабак', 'dash.nextDay': 'Биринчи сабак · {date}', 'dash.dayOver': 'Бүгүнкү сабактар бүттү',
      'dash.noLessons': 'Сабак жок', 'dash.minLeft': 'бүтүшүнө {n} мүн', 'dash.minTo': '{n} мүнөттөн кийин',
      'dash.today': 'Бүгүн', 'dash.nextSchoolDay': 'Жакынкы окуу күнү', 'dash.changesDay': 'Күндүн алмаштыруулары',
      'dash.emptyTitle': 'Маалымат базасы бош', 'dash.emptyText': 'Мектептин үлгүсүн жүктөңүз же маалымдамаларды кол менен толтуруңуз.',
      'stat.classes': 'Класстар', 'stat.teachers': 'Мугалимдер', 'stat.lessonsWeek': 'Жумасына сабак', 'stat.conflicts': 'Кайчылаштар',
      'stat.studentsN': 'окуучулар: {n}', 'stat.changesToday': 'бүгүн алмаштыруу: {n}', 'stat.needFix': 'оңдоо керек', 'stat.allGood': 'баары жайында',
      'stat.lessonsToday': 'Бүгүнкү сабактар', 'stat.lessonsNext': 'Окуу күнүндөгү сабактар', 'stat.hoursWeek': 'Жумасына саат', 'stat.ofMax': '{n} мүмкүн болгондон',
      'stat.myClasses': 'Менин класстарым', 'stat.myChanges': 'Алмаштыруулар', 'stat.subjects': 'Сабактар',
      'chart.perDay': 'Жуманын күндөрү боюнча сабактар', 'chart.subjects': 'Сабактар боюнча бөлүштүрүү', 'chart.lessons': 'Сабактар', 'chart.other': 'Башкалар',
      'chart.unavailable': 'Графиктер жеткиликсиз (CDN менен байланыш жок)',

      'plan.add': 'Жүктөмгө сабак кошуу', 'plan.edit': 'Жүктөм', 'plan.confirmDelete': 'Сабакты класстын жүктөмүнөн өчүрөсүзбү?',
      'plan.copy': 'Жүктөмдү көчүрүү', 'plan.copyFrom': 'Класстан', 'plan.copyHint': '{cls} классынын учурдагы жүктөмү алмаштырылат.',
      'plan.ofClass': '{name} жүктөмү', 'plan.summary': 'План: {plan} с · жадыбалда: {fact} с · максимум: {cap} с',
      'plan.overCap': 'План жумасына максималдуу сабактан ашат ({cap}). Генератор бардык сааттарды жайгаштыра албайт.',
      'plan.ok': 'Дал келет', 'plan.missing': '{n} жетишпейт', 'plan.extra': '{n} ашыкча', 'plan.empty': 'Класстын жүктөмү толтурулган эмес',
      'plan.teacherHint': '★ — мугалим ушул сабакты окутат; кашаада — план боюнча саат / максимум.', 'plan.splitHint': 'Эгер класс топторго бөлүнсө көрсөтүңүз (чет тили, информатика).',
      'plan.noSplit': 'Топторго бөлүнбөйт',

      'gen.title': 'Жадыбалды түзүү', 'gen.forClass': 'Класс үчүн түзүү', 'gen.run': 'Баштоо',
      'gen.text': 'Алгоритм сабактарды жүктөм боюнча жайгаштырат: класстарда «терезе» жок, мугалимдер жана кабинеттер кайчылашпайт, күндөргө бирдей.',
      'gen.classes': 'Класстар', 'gen.attempts': 'Аракеттердин саны', 'gen.attemptsHint': 'Аракет көп болсо сапат жогору, бирок узагыраак эсептейт.',
      'gen.warn': 'Тандалган класстардын учурдагы сабактары алмаштырылат, байланышкан алмаштыруулар өчүрүлөт.',
      'gen.noClasses': 'Жок дегенде бир классты тандаңыз', 'gen.noPlan': 'Тандалган класстардын жүктөмү жок', 'gen.result': 'Түзүүнүн жыйынтыгы',
      'gen.placed': 'Жайгаштырылган саат', 'gen.unplaced': 'Жайгаштырылган жок', 'gen.tGaps': 'Мугалимдердин «терезелери»', 'gen.repeats': 'Күнүнө кайталанган сабак',
      'gen.time': 'Эсептөө убактысы: {ms} мс', 'gen.noRoom': 'кабинетсиз сабактар: {n}', 'gen.unplacedHint': 'Сааттарды жайгаштыруу мүмкүн болгон жок — мугалимдердин жүктөмүн текшериңиз же күнүнө сабакты көбөйтүңүз.',
      'gen.perfect': 'Бардык сааттар кайчылашсыз жайгаштырылды.', 'gen.apply': 'Жадыбалды колдонуу', 'gen.applied': 'Жадыбал жаңыртылды',

      'bells.start': 'Башталышы', 'bells.end': 'Аякташы', 'bells.duration': 'Узактыгы', 'bells.break': 'Танапис', 'bells.auto': 'Автотолтуруу',
      'bells.firstStart': '1-сабактын башталышы', 'bells.count': 'Сабактардын саны', 'bells.bigBreak': 'Чоң танапис', 'bells.bigAfter': 'Чоң танапис №-сабактан кийин',
      'bells.errRange': '{n}-сабак: аяктоо убактысы башталышынан кеч болушу керек', 'bells.errOrder': '{n}-сабак мурунку сабак бүтө электе башталат',
      'bells.errCount': '1-нөөмөт үчүн кеминде {n} коңгуроо керек', 'bells.errDay': 'Жадыбал суткадан ашып кетет',
      'bells.shift2Hint': 'Азыр бир дагы класс 2-нөөмөттө окубайт. Класстын нөөмөтүн «Класстар» бөлүмүндө көрсөтсө болот.',

      'ann.add': 'Жаңы кулактандыруу', 'ann.edit': 'Кулактандырууну өзгөртүү', 'ann.confirmDelete': 'Кулактандырууну өчүрөсүзбү?', 'ann.published': 'Кулактандыруу жарыяланды',
      'ann.everyone': 'Бүт мектеп', 'ann.scope.all': 'Баары', 'ann.scope.school': 'Жалпы мектептик', 'ann.scope.class': 'Класстар үчүн',

      'an.quality': 'Сапат индекси', 'an.qualityHint': 'кайчылаштар, «терезелер», план', 'an.gaps': '«терезелер»: класстар {c}, мугалимдер {t}',
      'an.teacherLoad': 'Мугалимдердин жүктөмү', 'an.avgOfMax': 'максимумдан орточо', 'an.roomLoad': 'Кабинеттердин жүктөмү', 'an.avgRooms': 'мектеп боюнча орточо',
      'an.insights': 'Жыйынтыктар', 'an.problems': 'Жадыбалдын көйгөйлөрү', 'an.noProblems': 'Көйгөй табылган жок',
      'an.teacherChart': 'Мугалимдердин жүктөмү (жумасына сабак)', 'an.roomChart': 'Кабинеттердин жүктөлүшү, %', 'an.heat': 'Бир убакта өтүп жаткан сабактар',
      'an.heatHint': 'сабактагы класстар', 'an.classDays': 'Класстар боюнча күнүнө сабактар',
      'problem.teacher': '{who} мугалим: бир убакта эки сабак ({day}: {a} жана {b})', 'problem.room': '{who} кабинети эки жолу ээленген ({day}: {a} жана {b})',
      'problem.class': '{who} классы: бир уячада эки сабак ({day})', 'problem.overload': '{who}: {h} с, максимум {max}',
      'problem.classGaps': '{cls}: жумасына «терезелер» — {n}', 'problem.dayNorm': '{cls}: күнүнө {n} сабакка чейин (сунушталат {norm} ашпашы)',
      'problem.planMissing': '{cls}, {subj}: план боюнча {n} с жетишпейт', 'problem.planExtra': '{cls}, {subj}: пландан {n} с ашык',
      'problem.noTeacher': '{cls}, {day} {num}-сабак: мугалим дайындалган эмес', 'problem.noRoom': '{cls}, {day} {num}-сабак: кабинет дайындалган эмес',
      'insight.conflicts': 'Кайчылаштар табылды: {n}. Аларды биринчи кезекте оңдоо керек.', 'insight.noConflicts': 'Мугалимдер, кабинеттер жана класстар боюнча кайчылаш жок.',
      'insight.busiest': 'Эң көп сабак {who} мугалимде: жумасына {n}.', 'insight.days': 'Эң жүктөлгөн күн — {max} ({a} саб.), эң жеңил — {min} ({b} саб.).',
      'insight.freeRoom': 'Эң аз колдонулган кабинет — {room} ({pct}%), аны алмаштырууларга колдонсо болот.',
      'insight.classGaps': 'Класстардын «терезелери» жалпы: {n}.', 'insight.noClassGaps': 'Класстарда «терезе» жок — сабактар катары менен өтөт.',
      'insight.plan': 'Жүктөмдүн {all} позициясынын {ok} планга дал келет.',

      'users.edit': 'Колдонуучу', 'users.pending': 'Ырастоону күтүүдө', 'users.pendingShort': 'Күтүүдө', 'users.approve': 'Ырастоо',
      'users.approved': 'Ырасталган', 'users.approvedToast': 'Мугалим ырасталды', 'users.claims': 'тандаган карточка', 'users.active': 'Активдүү',
      'users.allRoles': 'Бардык ролдор', 'users.link': 'Байланыш', 'users.teacherCard': 'Мугалимдин карточкасы', 'users.selfDemote': 'Өзүңүздөн администратор ролун ала албайсыз',
      'users.confirmDelete': '{name} колдонуучусун өчүрөсүзбү? Ал кайра катталышы мүмкүн.',
      'users.demoNote': 'Демо-режимде бул жерде демонстрациялык аккаунттар көрсөтүлөт.',

      'settings.appearance': 'Көрүнүш', 'settings.theme': 'Тема', 'settings.theme.light': 'Жарык', 'settings.theme.dark': 'Караңгы',
      'settings.language': 'Тил', 'settings.profile': 'Профиль', 'settings.school': 'Мектеп', 'settings.schoolName': 'Мектептин аталышы',
      'settings.days': 'Окуу жумасы', 'settings.days5': '5 күн', 'settings.days6': '6 күн', 'settings.lessonsPerDay': 'Күнүнө сабак (максимум)',
      'settings.data': 'Маалыматтар', 'settings.export': 'Камдык көчүрмөнү жүктөп алуу (JSON)', 'settings.import': 'Көчүрмөдөн калыбына келтирүү',
      'settings.loadDemo': 'Мектептин үлгүсүн жүктөө', 'settings.loadDemoConfirm': 'Мектептин учурдагы маалыматтары демо-маалыматтар менен алмаштырылат. Улантасызбы?',
      'settings.demoLoaded': 'Демо-маалыматтар жүктөлдү', 'settings.clearSchedule': 'Жадыбалды тазалоо', 'settings.clearConfirm': 'Бардык сабактарды жана алмаштырууларды өчүрөсүзбү? Маалымдамалар сакталат.',
      'settings.resetDemo': 'Демо-базаны баштапкы абалга келтирүү', 'settings.resetConfirm': 'Демо-базаны баштапкы абалга кайтарасызбы?',
      'settings.importBad': 'Файл жадыбалдын камдык көчүрмөсүнө окшобойт', 'settings.importConfirm': 'Маалыматтар файлдагы маалыматтар менен алмаштырылат. Улантасызбы?',
      'settings.imported': 'Маалыматтар калыбына келтирилди', 'settings.about': 'Система жөнүндө', 'settings.mode': 'Режим', 'settings.demoMode': 'Демо (localStorage)',
      'settings.stats': 'Сабактар: {l} · класстар: {c} · мугалимдер: {t}',

      'valid.name': 'Аталышын / атын көрсөтүңүз', 'valid.fullName': 'Фамилиясын жана атын көрсөтүңүз', 'valid.unique': 'Мындай жазуу бар',
      'valid.email': 'Email туура эмес', 'valid.maxHours': 'Максимум саат: 1ден 40ка чейин', 'valid.students': 'Окуучулар: 0дөн 60ка чейин',
      'valid.classSubject': 'Классты жана сабакты тандаңыз', 'valid.date': 'Күндү көрсөтүңүз', 'valid.weekend': 'Бул күнү сабак жок',
      'valid.lesson': 'Сабакты тандаңыз', 'valid.teacher': 'Мугалимди тандаңыз', 'valid.subject': 'Сабакты тандаңыз', 'valid.room': 'Кабинетти тандаңыз',
      'valid.dupChange': 'Бул күнгө бул сабак үчүн алмаштыруу бар', 'valid.hours': 'Саат: 1ден 10го чейин', 'valid.sameTeacher': 'Топтордун мугалимдери башка болушу керек',
      'valid.planDup': 'Бул сабак класстын жүктөмүндө бар', 'valid.title': 'Аталышы өтө кыска', 'valid.text': 'Текст жазыңыз',
      'valid.required': 'Милдеттүү талааларды толтуруңуз', 'valid.lessonsPerDay': 'Күнүнө сабак: 4төн 10го чейин', 'valid.bellsShort': 'Болгону {n} коңгуроо жөндөлгөн. «Коңгуроолор» бөлүмүндө кошуңуз.',

      'toast.saved': 'Сакталды', 'toast.added': 'Кошулду', 'toast.deleted': 'Өчүрүлдү',
      'confirm.title': 'Ырастоо',
      'empty.noData': 'Маалымат жок', 'empty.changes': 'Алмаштыруу жок', 'empty.announcements': 'Азырынча кулактандыруу жок',
      'error.permission': 'Укук жок (Firestore эрежелерин текшериңиз)', 'error.noAccess': 'Бул бөлүм сиздин ролуңуз үчүн жеткиликсиз',
      'error.domain': 'Домен Firebase → Authentication → Authorized domains тизмесине кошулган эмес',
      'error.init': 'Firebase менен туташуу мүмкүн болгон жок. js/firebase-config.js жана интернетти текшериңиз.',
      'unit.h': 'с', 'unit.min': 'мүн'
    },

    en: {
      'app.name': 'Timetable', 'app.tagline': 'School Timetable',
      'nav.main': 'Main', 'nav.manage': 'Management', 'nav.reports': 'Reports', 'nav.system': 'System',
      'menu.dashboard': 'Dashboard', 'menu.my': 'My timetable', 'menu.schedule': 'Timetable', 'menu.changes': 'Substitutions', 'menu.bells': 'Bells',
      'menu.announcements': 'Announcements', 'menu.classes': 'Classes', 'menu.teachers': 'Teachers', 'menu.subjects': 'Subjects', 'menu.rooms': 'Rooms',
      'menu.plan': 'Workload', 'menu.analytics': 'Analytics', 'menu.users': 'Users', 'menu.settings': 'Settings',
      'page.dashboard.title': 'Dashboard', 'page.dashboard.subtitle': 'Today\'s timetable at a glance',
      'page.my.title': 'My timetable', 'page.my.subtitle': '',
      'page.schedule.title': 'Timetable', 'page.schedule.subtitle': 'Lessons by class, teacher and room',
      'page.changes.title': 'Substitutions', 'page.changes.subtitle': 'Timetable changes for a specific date',
      'page.bells.title': 'Bells', 'page.bells.subtitle': 'Lesson and break times per shift',
      'page.announcements.title': 'Announcements', 'page.announcements.subtitle': 'School and class news',
      'page.classes.title': 'Classes', 'page.classes.subtitle': 'Classes, shifts and form teachers',
      'page.teachers.title': 'Teachers', 'page.teachers.subtitle': 'Teaching staff and workload',
      'page.subjects.title': 'Subjects', 'page.subjects.subtitle': 'School subjects',
      'page.rooms.title': 'Rooms', 'page.rooms.subtitle': 'Classrooms and their occupancy',
      'page.plan.title': 'Teaching workload', 'page.plan.subtitle': 'Weekly hours per subject and automatic scheduling',
      'page.analytics.title': 'Analytics', 'page.analytics.subtitle': 'Timetable quality, conflicts and load',
      'page.users.title': 'Users', 'page.users.subtitle': 'Accounts and access rights',
      'page.settings.title': 'Settings', 'page.settings.subtitle': 'Appearance, profile and school parameters',

      'day.1': 'Monday', 'day.2': 'Tuesday', 'day.3': 'Wednesday', 'day.4': 'Thursday', 'day.5': 'Friday', 'day.6': 'Saturday', 'day.7': 'Sunday',
      'day.s1': 'Mon', 'day.s2': 'Tue', 'day.s3': 'Wed', 'day.s4': 'Thu', 'day.s5': 'Fri', 'day.s6': 'Sat', 'day.s7': 'Sun',

      'role.admin': 'Administrator', 'role.teacher': 'Teacher', 'role.student': 'Student', 'role.pending': 'Teacher (pending)', 'role.guest': 'Guest',

      'action.save': 'Save', 'action.cancel': 'Cancel', 'action.delete': 'Delete', 'action.edit': 'Edit', 'action.logout': 'Log out',
      'action.search': 'Search…', 'action.print': 'Print', 'action.all': 'All', 'action.week': 'Week', 'action.today': 'Today',
      'action.schedule': 'Timetable', 'action.copy': 'Copy', 'action.apply': 'Apply', 'action.selectAll': 'Select all',
      'action.selectNone': 'Clear', 'action.showAll': 'Show all ({n})', 'action.less': 'Show less',

      'login.title': 'Sign in', 'login.text': 'Sign in to see your class timetable, substitutions and announcements.',
      'login.google': 'Sign in with Google', 'login.googleNote': 'On first sign-in choose your class (student/parent) or your teacher profile.',
      'login.demoAdmin': 'Deputy head: full access, generation and editing', 'login.demoTeacher': 'G. A. Abdykadyrova: own timetable and substitutions',
      'login.demoStudent': 'Student of 9A: class timetable and announcements',
      'login.demoNote': 'Demo mode: data is stored in this browser. Fill in js/firebase-config.js to enable Google sign-in and a shared database.',
      'demo.banner': 'Demo mode: data is stored only in this browser. Connect Firebase for a shared database and Google sign-in.',

      'reg.title': 'Finish registration', 'reg.text': 'Tell us who you are so the system shows the right timetable.',
      'reg.student': 'Student / parent', 'reg.studentText': 'Class timetable and substitutions', 'reg.teacherText': 'Requires administrator approval',
      'reg.chooseClass': 'Choose a class', 'reg.chooseTeacher': 'Choose a teacher profile', 'reg.yourCard': 'Your teacher profile',
      'reg.teacherHint': 'An administrator will confirm it is you. Until then access is read-only.',
      'reg.submit': 'Continue', 'reg.pendingToast': 'Request sent to the administrator', 'reg.doneToast': 'Welcome!',
      'pending.title': 'Account awaiting approval', 'pending.text': 'An administrator has to approve your teacher account. Read-only access for now.',

      'field.name': 'Name', 'field.fullName': 'Full name', 'field.class': 'Class', 'field.className': 'Class name', 'field.grade': 'Grade',
      'field.shift': 'Shift', 'field.homeroom': 'Form teacher', 'field.students': 'Students', 'field.subject': 'Subject',
      'field.subjects': 'Subjects', 'field.subjectName': 'Subject name', 'field.short': 'Short name', 'field.color': 'Colour',
      'field.teacher': 'Teacher', 'field.teacher2': 'Teacher of group 2', 'field.room': 'Rm.', 'field.roomName': 'Number / name',
      'field.roomType': 'Room type', 'field.capacity': 'Capacity', 'field.floor': 'Floor', 'field.homeRoom': 'Own room',
      'field.maxHours': 'Max hours per week', 'field.phone': 'Phone', 'field.day': 'Day', 'field.num': 'Lesson #', 'field.group': 'Group',
      'field.date': 'Date', 'field.lesson': 'Lesson', 'field.changeType': 'Change type', 'field.newTeacher': 'Substitute teacher',
      'field.newRoom': 'Room', 'field.newSubject': 'New subject', 'field.note': 'Comment', 'field.hours': 'Hours per week',
      'field.role': 'Role', 'field.status': 'Status', 'field.title': 'Title', 'field.text': 'Text', 'field.audience': 'Audience',
      'ph.fullName': 'Surname Name Patronymic',

      'filter.allGrades': 'All grades', 'filter.grade': 'Grade {n}', 'filter.allShifts': 'All shifts', 'filter.shift': 'Shift {n}',
      'filter.allSubjects': 'All subjects', 'filter.allTypes': 'All types',
      'room.type.regular': 'Regular', 'room.type.lab': 'Laboratory', 'room.type.computer': 'Computer lab', 'room.type.gym': 'Gym', 'room.type.art': 'Music/Art',
      'room.any': 'Any', 'hint.roomType': 'The generator puts the lesson into a room of this type (e.g. PE into the gym).',

      'col.hoursPlan': 'Hours (actual/plan)', 'col.gaps': 'Gaps', 'col.load': 'Load', 'col.hoursWeek': 'Lessons per week',
      'col.occupancy': 'Occupancy', 'col.planHours': 'Plan', 'col.factHours': 'Actual', 'col.status': 'Status',
      'table.actions': 'Actions', 'table.shown': 'Showing {range} of {total}',

      'classes.add': 'Add class', 'classes.edit': 'Edit class', 'classes.confirmDelete': 'Delete class {name}? Its lessons, workload and substitutions will be deleted too.',
      'teachers.add': 'Add teacher', 'teachers.edit': 'Edit teacher', 'teachers.confirmDelete': 'Delete teacher {name}? Their lessons will have no teacher assigned.',
      'subjects.add': 'Add subject', 'subjects.edit': 'Edit subject', 'subjects.confirmDelete': 'Delete subject {name}? All its lessons and workload will be deleted.',
      'rooms.add': 'Add room', 'rooms.edit': 'Edit room', 'rooms.confirmDelete': 'Delete room {name}? Lessons will have no room assigned.',

      'tt.lesson': 'Lesson', 'tt.lessonShort': '', 'tt.time': 'Time', 'tt.noLessons': 'No lessons',
      'tt.by.class': 'Class', 'tt.by.teacher': 'Teacher', 'tt.by.room': 'Room',
      'tt.mode.base': 'Regular', 'tt.mode.week': 'Week with substitutions',
      'tt.ofClass': 'Timetable of {name}', 'tt.ofTeacher': 'Timetable: {name}', 'tt.ofRoom': 'Room {name}',
      'tt.editHint': 'Click a cell to edit', 'tt.weekHint': 'One-off changes are made in Substitutions',
      'legend.changed': 'Substitution', 'legend.conflict': 'Conflict', 'legend.now': 'Now',
      'group.all': 'Whole class', 'group.n': 'Group {n}', 'group.short': 'Gr. {n}',
      'lesson.add': 'Add lesson', 'lesson.edit': 'Lesson', 'lesson.force': 'Save despite conflicts',
      'lesson.confirmDelete': 'Remove this lesson from the timetable?',
      'my.noLink': 'Your account is not linked to a class or teacher. Choose your class in Settings.',

      'conflict.title': 'Conflicts found:', 'conflict.teacherBusy': '{teacher} already teaches {cls} (lesson {num})',
      'conflict.roomBusy': 'Room {room} is taken: {cls} (lesson {num})', 'conflict.classBusy': '{cls} already has lesson {num}: {subject}',

      'change.add': 'Add substitution', 'change.edit': 'Edit substitution', 'change.confirmDelete': 'Delete this substitution?',
      'change.type.replace': 'Teacher substitution', 'change.type.room': 'Room change', 'change.type.subject': 'Subject change', 'change.type.cancel': 'Lesson cancelled',
      'change.cancelledShort': 'cancelled', 'change.replacedBy': 'covered by {name}', 'change.free': 'free', 'change.busy': 'busy',
      'change.freeHint': 'Free teachers are listed first, ★ — teaches this subject.', 'change.notePh': 'Reason, e.g. sick leave',
      'change.onlyMine': 'Only mine', 'change.count': 'Changes: {n}', 'change.was': 'Was', 'change.became': 'Now',
      'change.weekend': 'Day off', 'change.upcoming': 'Upcoming days with substitutions',

      'dash.now': 'Now', 'dash.next': 'Next lesson', 'dash.nextDay': 'First lesson · {date}', 'dash.dayOver': 'Lessons are over for today',
      'dash.noLessons': 'No lessons', 'dash.minLeft': '{n} min left', 'dash.minTo': 'in {n} min',
      'dash.today': 'Today', 'dash.nextSchoolDay': 'Next school day', 'dash.changesDay': 'Substitutions of the day',
      'dash.emptyTitle': 'The database is empty', 'dash.emptyText': 'Load a sample school or fill in the directories manually.',
      'stat.classes': 'Classes', 'stat.teachers': 'Teachers', 'stat.lessonsWeek': 'Lessons per week', 'stat.conflicts': 'Conflicts',
      'stat.studentsN': 'students: {n}', 'stat.changesToday': 'substitutions today: {n}', 'stat.needFix': 'need fixing', 'stat.allGood': 'all good',
      'stat.lessonsToday': 'Lessons today', 'stat.lessonsNext': 'Lessons on school day', 'stat.hoursWeek': 'Hours per week', 'stat.ofMax': 'of {n} max',
      'stat.myClasses': 'My classes', 'stat.myChanges': 'Substitutions', 'stat.subjects': 'Subjects',
      'chart.perDay': 'Lessons per weekday', 'chart.subjects': 'Distribution by subject', 'chart.lessons': 'Lessons', 'chart.other': 'Other',
      'chart.unavailable': 'Charts unavailable (no connection to CDN)',

      'plan.add': 'Add subject to workload', 'plan.edit': 'Workload', 'plan.confirmDelete': 'Remove this subject from the class workload?',
      'plan.copy': 'Copy workload', 'plan.copyFrom': 'From class', 'plan.copyHint': 'The current workload of {cls} will be replaced.',
      'plan.ofClass': 'Workload of {name}', 'plan.summary': 'Plan: {plan} h · in timetable: {fact} h · maximum: {cap} h',
      'plan.overCap': 'The plan exceeds the weekly maximum ({cap}). The generator will not place all hours.',
      'plan.ok': 'Matches', 'plan.missing': '{n} missing', 'plan.extra': '{n} extra', 'plan.empty': 'The class workload is empty',
      'plan.teacherHint': '★ — teaches this subject; in brackets — planned hours / maximum.', 'plan.splitHint': 'Set it if the class is split into groups (languages, IT).',
      'plan.noSplit': 'No group split',

      'gen.title': 'Generate timetable', 'gen.forClass': 'Generate for class', 'gen.run': 'Run',
      'gen.text': 'The algorithm places lessons from the workload: no gaps for classes, no teacher or room clashes, evenly across the week.',
      'gen.classes': 'Classes', 'gen.attempts': 'Attempts', 'gen.attemptsHint': 'More attempts give better quality but take longer.',
      'gen.warn': 'Current lessons of the selected classes will be replaced; related substitutions will be deleted.',
      'gen.noClasses': 'Select at least one class', 'gen.noPlan': 'Selected classes have no workload', 'gen.result': 'Generation result',
      'gen.placed': 'Hours placed', 'gen.unplaced': 'Not placed', 'gen.tGaps': 'Teacher gaps', 'gen.repeats': 'Same subject twice a day',
      'gen.time': 'Calculated in {ms} ms', 'gen.noRoom': 'lessons without a room: {n}', 'gen.unplacedHint': 'Some hours could not be placed — check teacher workload or increase lessons per day.',
      'gen.perfect': 'All hours were placed without conflicts.', 'gen.apply': 'Apply timetable', 'gen.applied': 'Timetable updated',

      'bells.start': 'Start', 'bells.end': 'End', 'bells.duration': 'Duration', 'bells.break': 'Break', 'bells.auto': 'Auto-fill',
      'bells.firstStart': 'First lesson starts', 'bells.count': 'Number of lessons', 'bells.bigBreak': 'Long break', 'bells.bigAfter': 'Long break after lesson #',
      'bells.errRange': 'Lesson {n}: end time must be after start time', 'bells.errOrder': 'Lesson {n} starts before the previous one ends',
      'bells.errCount': 'Shift 1 needs at least {n} bells', 'bells.errDay': 'The schedule goes past midnight',
      'bells.shift2Hint': 'No class studies in shift 2 right now. A class\'s shift can be set in Classes.',

      'ann.add': 'New announcement', 'ann.edit': 'Edit announcement', 'ann.confirmDelete': 'Delete this announcement?', 'ann.published': 'Announcement published',
      'ann.everyone': 'Whole school', 'ann.scope.all': 'All', 'ann.scope.school': 'School-wide', 'ann.scope.class': 'For classes',

      'an.quality': 'Quality index', 'an.qualityHint': 'conflicts, gaps, plan', 'an.gaps': 'gaps: classes {c}, teachers {t}',
      'an.teacherLoad': 'Teacher load', 'an.avgOfMax': 'average of maximum', 'an.roomLoad': 'Room occupancy', 'an.avgRooms': 'school average',
      'an.insights': 'Insights', 'an.problems': 'Timetable issues', 'an.noProblems': 'No issues found',
      'an.teacherChart': 'Teacher load (lessons per week)', 'an.roomChart': 'Room occupancy, %', 'an.heat': 'Lessons running at the same time',
      'an.heatHint': 'classes in lesson', 'an.classDays': 'Lessons per day by class',
      'problem.teacher': 'Teacher {who}: two lessons at once ({day}: {a} and {b})', 'problem.room': 'Room {who} double-booked ({day}: {a} and {b})',
      'problem.class': 'Class {who}: two lessons in one slot ({day})', 'problem.overload': '{who}: {h} h with a maximum of {max}',
      'problem.classGaps': '{cls}: {n} gaps per week', 'problem.dayNorm': '{cls}: up to {n} lessons a day (recommended max {norm})',
      'problem.planMissing': '{cls}, {subj}: {n} h short of the plan', 'problem.planExtra': '{cls}, {subj}: {n} h over the plan',
      'problem.noTeacher': '{cls}, {day} lesson {num}: no teacher assigned', 'problem.noRoom': '{cls}, {day} lesson {num}: no room assigned',
      'insight.conflicts': '{n} conflicts found. Fix them first.', 'insight.noConflicts': 'No teacher, room or class conflicts.',
      'insight.busiest': '{who} has the most lessons: {n} per week.', 'insight.days': 'Busiest day is {max} ({a} lessons), lightest is {min} ({b}).',
      'insight.freeRoom': 'Room {room} is the least used ({pct}%) — handy for substitutions.',
      'insight.classGaps': 'Total class gaps: {n}.', 'insight.noClassGaps': 'Classes have no gaps — lessons run back to back.',
      'insight.plan': '{ok} of {all} workload items match the plan.',

      'users.edit': 'User', 'users.pending': 'Awaiting approval', 'users.pendingShort': 'Pending', 'users.approve': 'Approve',
      'users.approved': 'Approved', 'users.approvedToast': 'Teacher approved', 'users.claims': 'claims profile', 'users.active': 'Active',
      'users.allRoles': 'All roles', 'users.link': 'Linked to', 'users.teacherCard': 'Teacher profile', 'users.selfDemote': 'You cannot remove your own admin role',
      'users.confirmDelete': 'Delete user {name}? They will be able to register again.',
      'users.demoNote': 'In demo mode this page shows demo accounts.',

      'settings.appearance': 'Appearance', 'settings.theme': 'Theme', 'settings.theme.light': 'Light', 'settings.theme.dark': 'Dark',
      'settings.language': 'Language', 'settings.profile': 'Profile', 'settings.school': 'School', 'settings.schoolName': 'School name',
      'settings.days': 'School week', 'settings.days5': '5 days', 'settings.days6': '6 days', 'settings.lessonsPerDay': 'Lessons per day (max)',
      'settings.data': 'Data', 'settings.export': 'Download backup (JSON)', 'settings.import': 'Restore from backup',
      'settings.loadDemo': 'Load sample school', 'settings.loadDemoConfirm': 'Current school data will be replaced with demo data. Continue?',
      'settings.demoLoaded': 'Demo data loaded', 'settings.clearSchedule': 'Clear timetable', 'settings.clearConfirm': 'Delete all lessons and substitutions? Directories will be kept.',
      'settings.resetDemo': 'Reset demo database', 'settings.resetConfirm': 'Reset the demo database to its initial state?',
      'settings.importBad': 'The file does not look like a timetable backup', 'settings.importConfirm': 'Data will be replaced with the file contents. Continue?',
      'settings.imported': 'Data restored', 'settings.about': 'About', 'settings.mode': 'Mode', 'settings.demoMode': 'Demo (localStorage)',
      'settings.stats': 'Lessons: {l} · classes: {c} · teachers: {t}',

      'valid.name': 'Enter a name', 'valid.fullName': 'Enter surname and name', 'valid.unique': 'This record already exists',
      'valid.email': 'Invalid email', 'valid.maxHours': 'Max hours: 1 to 40', 'valid.students': 'Students: 0 to 60',
      'valid.classSubject': 'Choose a class and a subject', 'valid.date': 'Enter a date', 'valid.weekend': 'There are no lessons on this day',
      'valid.lesson': 'Choose a lesson', 'valid.teacher': 'Choose a teacher', 'valid.subject': 'Choose a subject', 'valid.room': 'Choose a room',
      'valid.dupChange': 'This lesson already has a substitution on this date', 'valid.hours': 'Hours: 1 to 10', 'valid.sameTeacher': 'Group teachers must be different',
      'valid.planDup': 'This subject is already in the class workload', 'valid.title': 'Title is too short', 'valid.text': 'Enter the text',
      'valid.required': 'Fill in the required fields', 'valid.lessonsPerDay': 'Lessons per day: 4 to 10', 'valid.bellsShort': 'Only {n} bells are set up. Add more in Bells.',

      'toast.saved': 'Saved', 'toast.added': 'Added', 'toast.deleted': 'Deleted',
      'confirm.title': 'Confirmation',
      'empty.noData': 'No data', 'empty.changes': 'No substitutions', 'empty.announcements': 'No announcements yet',
      'error.permission': 'Permission denied (check Firestore rules)', 'error.noAccess': 'This section is not available for your role',
      'error.domain': 'Domain is not in Firebase → Authentication → Authorized domains',
      'error.init': 'Could not connect to Firebase. Check js/firebase-config.js and your connection.',
      'unit.h': 'h', 'unit.min': 'min'
    }
  };

  const t = (key, params) => {
    let s = translations[current]?.[key];
    if (s === undefined) s = translations.ru[key];
    if (s === undefined) return key;
    if (params) Object.keys(params).forEach((k) => { s = s.split(`{${k}}`).join(String(params[k])); });
    return s;
  };

  const lang = () => current;

  const setLang = (l) => {
    if (!translations[l] || l === current) return;
    current = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* noop */ }
    document.documentElement.lang = l === 'ky' ? 'ky' : l;
    window.dispatchEvent(new CustomEvent('langchange', { detail: l }));
  };

  /** Переводит статические элементы с атрибутом data-i18n. */
  const apply = (root = document) => {
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.documentElement.lang = current;
  };

  return { t, lang, setLang, apply, LANGS, translations };
})();
