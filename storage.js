const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

const DEV_CODE = 'BARS82144';
const DEFAULT_PASSWORD = '8326';

const DEFAULT_STUDENTS = [
  { id: 1, fullName: 'Аносов Артём Дмитриевич', shortName: 'Аносов Артём' },
  { id: 2, fullName: 'Барыбин Денис Олегович', shortName: 'Барыбин Денис' },
  { id: 3, fullName: 'Бортников Григорий Олегович', shortName: 'Бортников Григорий' },
  { id: 4, fullName: 'Ганичева Виолетта Алексеевна', shortName: 'Ганичева Виолетта' },
  { id: 5, fullName: 'Гусакова Софья Павловна', shortName: 'Гусакова Софья' },
  { id: 6, fullName: 'Дранко Екатерина Александровна', shortName: 'Дранко Екатерина' },
  { id: 7, fullName: 'Карташов Денис Сергеевич', shortName: 'Карташов Денис' },
  { id: 8, fullName: 'Колина Александра Александровна', shortName: 'Колина Александра' },
  { id: 9, fullName: 'Кондрашов Дмитрий Евгеньевич', shortName: 'Кондрашов Дмитрий' },
  { id: 10, fullName: 'Красноруцкая Александра Игоревна', shortName: 'Красноруцкая Александра' },
  { id: 11, fullName: 'Кузнецов Даниил Иванович', shortName: 'Кузнецов Даниил' },
  { id: 12, fullName: 'Маренков Павел Александрович', shortName: 'Маренков Павел' },
  { id: 13, fullName: 'Маринченко Полина Максимовна', shortName: 'Маринченко Полина' },
  { id: 14, fullName: 'Маршенко Иван Максимович', shortName: 'Маршенко Иван' },
  { id: 15, fullName: 'Машениченко Виктория Олеговна', shortName: 'Машениченко Виктория' },
  { id: 16, fullName: 'Оришак Кира Юрьевна', shortName: 'Оришак Кира' },
  { id: 17, fullName: 'Перкунов Кирилл Андреевич', shortName: 'Перкунов Кирилл' },
  { id: 18, fullName: 'Сад Дарья Александровна', shortName: 'Сад Дарья' },
  { id: 19, fullName: 'Сеничкина Алиса Романовна', shortName: 'Сеничкина Алиса' },
  { id: 20, fullName: 'Снежков Виталий Евгеньевич', shortName: 'Снежков Виталий' },
  { id: 21, fullName: 'Тимоц Софья Максимовна', shortName: 'Тимоц Софья' },
  { id: 22, fullName: 'Фалеева Ульяна Михайловна', shortName: 'Фалеева Ульяна' },
  { id: 23, fullName: 'Федоренко Владимир Иванович', shortName: 'Федоренко Владимир' },
  { id: 24, fullName: 'Шинкоренко Татьяна Владимировна', shortName: 'Шинкоренко Татьяна' },
  { id: 25, fullName: 'Шрейдер Анна Андреевна', shortName: 'Шрейдер Анна' }
];

const DEFAULT_PAIRS = [
  [1, 11],
  [2, 3],
  [4, 8],
  [7, 17],
  [20, 25],
  [15, 5],
  [9, 22],
  [10, 16],
  [12, 23],
  [6, 18],
  [21, 13],
  [19, 24]
];

function createDefaultState() {
  return {
    students: DEFAULT_STUDENTS,
    pairs: DEFAULT_PAIRS,
    startDate: '2026-12-07',
    lessonTime: 'После 3 пары',
    autoCreditPast: false,
    marks: {},
    substitutions: {},
    dayLessons: {},
    password: DEFAULT_PASSWORD,
    updatedAt: Date.now()
  };
}

function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STATE_FILE)) {
    const initial = createDefaultState();
    fs.writeFileSync(STATE_FILE, JSON.stringify(initial, null, 2), 'utf8');
  }
}

function readRawState() {
  ensureStorage();
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const base = createDefaultState();
    return {
      students: Array.isArray(parsed.students) && parsed.students.length ? parsed.students : base.students,
      pairs: Array.isArray(parsed.pairs) && parsed.pairs.length ? parsed.pairs : base.pairs,
      startDate: parsed.startDate || base.startDate,
      lessonTime: parsed.lessonTime || base.lessonTime,
      autoCreditPast: Boolean(parsed.autoCreditPast),
      marks: parsed.marks && typeof parsed.marks === 'object' ? parsed.marks : {},
      substitutions: parsed.substitutions && typeof parsed.substitutions === 'object' ? parsed.substitutions : {},
      dayLessons: parsed.dayLessons && typeof parsed.dayLessons === 'object' ? parsed.dayLessons : {},
      password: String(parsed.password || DEFAULT_PASSWORD).trim(),
      updatedAt: parsed.updatedAt || Date.now()
    };
  } catch (err) {
    console.error('Ошибка чтения state.json, восстановление по умолчанию:', err.message);
    const fallback = createDefaultState();
    writeRawState(fallback);
    return fallback;
  }
}

function writeRawState(nextState) {
  ensureStorage();
  const tmpFile = STATE_FILE + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(nextState, null, 2), 'utf8');
  fs.renameSync(tmpFile, STATE_FILE);
}

function getPublicState() {
  const state = readRawState();
  const copy = Object.assign({}, state);
  delete copy.password;
  return copy;
}

function verifyAuth(passwordInput, devCodeInput) {
  const state = readRawState();
  const cleanDev = String(devCodeInput || '').trim().toUpperCase();
  const cleanPass = String(passwordInput || '').trim();

  if (cleanDev === DEV_CODE || cleanPass.toUpperCase() === DEV_CODE) {
    return { ok: true, role: 'dev' };
  }
  if (cleanPass && cleanPass === state.password) {
    return { ok: true, role: 'admin' };
  }
  return { ok: false, error: 'wrong_password' };
}

function updateState(incomingState, authPassword, devCode, newPassword) {
  const auth = verifyAuth(authPassword, devCode);
  if (!auth.ok) {
    return { ok: false, error: 'wrong_password' };
  }

  const current = readRawState();
  const next = {
    students: Array.isArray(incomingState.students) && incomingState.students.length
      ? incomingState.students
      : current.students,
    pairs: Array.isArray(incomingState.pairs) && incomingState.pairs.length
      ? incomingState.pairs
      : current.pairs,
    startDate: incomingState.startDate || current.startDate,
    lessonTime: incomingState.lessonTime || current.lessonTime,
    autoCreditPast: typeof incomingState.autoCreditPast === 'boolean'
      ? incomingState.autoCreditPast
      : current.autoCreditPast,
    marks: incomingState.marks && typeof incomingState.marks === 'object'
      ? incomingState.marks
      : current.marks,
    substitutions: incomingState.substitutions && typeof incomingState.substitutions === 'object'
      ? incomingState.substitutions
      : current.substitutions,
    dayLessons: incomingState.dayLessons && typeof incomingState.dayLessons === 'object'
      ? incomingState.dayLessons
      : current.dayLessons,
    password: current.password,
    updatedAt: Date.now()
  };

  if (newPassword && String(newPassword).trim().length >= 3) {
    next.password = String(newPassword).trim();
  }

  writeRawState(next);
  return { ok: true, state: getPublicState(), role: auth.role };
}

function getStarostaPassword(devCode) {
  const cleanDev = String(devCode || '').trim().toUpperCase();
  if (cleanDev !== DEV_CODE) {
    return { ok: false, error: 'forbidden' };
  }
  const state = readRawState();
  return { ok: true, password: state.password };
}

function getTodayDutySummary() {
  const state = readRawState();
  const now = new Date();
  const dow = now.getDay(); // 0 = Вс, 1 = Пн ... 6 = Сб
  if (dow === 0) {
    return 'Сегодня воскресенье — выходной, уборки нет.';
  }

  const pad = (n) => (n < 10 ? '0' + n : '' + n);
  const todayStr = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());

  const parseYMD = (str) => {
    const p = str.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2], 12, 0, 0);
  };

  const countSchoolDays = (startStr, targetStr) => {
    const d1 = parseYMD(startStr);
    const d2 = parseYMD(targetStr);
    const step = d2 >= d1 ? 1 : -1;
    let count = 0;
    const cur = new Date(d1.getTime());
    while ((step > 0 && cur < d2) || (step < 0 && cur > d2)) {
      if (cur.getDay() !== 0) count += step;
      cur.setDate(cur.getDate() + step);
    }
    return count;
  };

  const totalPairs = state.pairs.length;
  const idx = countSchoolDays(state.startDate, todayStr);
  const pairIndex = ((idx % totalPairs) + totalPairs) % totalPairs;
  const baseIds = state.pairs[pairIndex] || [];
  const subMap = state.substitutions[todayStr] || {};
  const lesson = state.dayLessons[todayStr] || state.lessonTime;

  const names = baseIds.map((origId) => {
    const activeId = subMap[origId] || origId;
    const st = state.students.find((s) => s.id === activeId);
    return st ? st.shortName : 'Студент #' + activeId;
  });

  return (
    '🧹 Дежурные сегодня (' + pad(now.getDate()) + '.' + pad(now.getMonth() + 1) + '):\n' +
    names.map((n, i) => (i + 1) + '. ' + n).join('\n') +
    '\n\n⏰ Время: ' + lesson + ' (Пара №' + (pairIndex + 1) + ')'
  );
}

module.exports = {
  getPublicState,
  verifyAuth,
  updateState,
  getStarostaPassword,
  getTodayDutySummary
};
