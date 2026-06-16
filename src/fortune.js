'use strict';

const db = require('../db/client');

const CATEGORIES = ['총운', '애정운', '금전운', '건강운'];

/**
 * 생년(서기)으로 12지신 인덱스를 구한다. 0=쥐 ... 11=돼지
 * 기준: 서기 4년 = 쥐띠.
 */
function zodiacIndexFromYear(year) {
  return (((year - 4) % 12) + 12) % 12;
}

/** 문자열을 안정적인 32bit 정수 해시로 변환 (FNV-1a 변형). */
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0; // unsigned
}

/** 배열에서 seed로 결정적 요소 하나를 고른다. */
function pick(arr, seed) {
  if (arr.length === 0) return null;
  return arr[seed % arr.length];
}

/** YYYY-MM-DD (Asia/Seoul 기준 오늘) */
function todayKST() {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

/**
 * 카테고리별 운세 문구를 DB에서 모두 읽어 캐시한다.
 * 운세 문구는 자주 바뀌지 않으므로 프로세스 메모리에 캐싱한다.
 */
let cache = null;
async function loadData() {
  if (cache) return cache;
  const [msgs, lucky, zodiac] = await Promise.all([
    db.execute('SELECT category, level, message FROM fortune_messages ORDER BY id'),
    db.execute('SELECT kind, value FROM lucky_items ORDER BY id'),
    db.execute('SELECT id, name, animal, emoji, description FROM zodiac ORDER BY id'),
  ]);

  const byCategory = {};
  for (const c of CATEGORIES) byCategory[c] = [];
  for (const row of msgs.rows) {
    if (byCategory[row.category]) byCategory[row.category].push(row);
  }

  const luckyByKind = { color: [], number: [], direction: [] };
  for (const row of lucky.rows) {
    if (luckyByKind[row.kind]) luckyByKind[row.kind].push(row.value);
  }

  cache = {
    byCategory,
    luckyByKind,
    zodiac: zodiac.rows,
  };
  return cache;
}

/** 테스트/시드 갱신 후 캐시 비우기 */
function clearCache() {
  cache = null;
}

/**
 * 주어진 seed 문자열로 카테고리별 운세 한 세트를 만든다.
 * 같은 seed면 항상 같은 결과 → 하루 동안 운세가 고정된다.
 */
function buildFortune(data, seedBase, date) {
  const result = {};
  for (const category of CATEGORIES) {
    const pool_ = data.byCategory[category] || [];
    const seed = hashString(`${seedBase}|${category}|${date}`);
    const chosen = pick(pool_, seed);
    result[category] = chosen
      ? { level: chosen.level, message: chosen.message }
      : { level: 3, message: '운세 데이터를 불러올 수 없습니다.' };
  }

  const luck = {
    color: pick(data.luckyByKind.color, hashString(`${seedBase}|color|${date}`)),
    number: pick(data.luckyByKind.number, hashString(`${seedBase}|number|${date}`)),
    direction: pick(data.luckyByKind.direction, hashString(`${seedBase}|dir|${date}`)),
  };

  // 총점 = 카테고리 평균을 5점 → 100점 환산
  const levels = CATEGORIES.map((c) => result[c].level);
  const avg = levels.reduce((a, b) => a + b, 0) / levels.length;
  const score = Math.round((avg / 5) * 100);

  return { fortune: result, luck, score };
}

/**
 * 띠별 오늘의 운세.
 * @param {number} zodiacId 0~11
 */
async function getZodiacFortune(zodiacId) {
  const data = await loadData();
  const date = todayKST();
  const z = data.zodiac.find((row) => row.id === zodiacId);
  if (!z) throw new Error('유효하지 않은 띠입니다.');

  const built = buildFortune(data, `zodiac:${zodiacId}`, date);
  return {
    type: 'zodiac',
    date,
    zodiac: z,
    ...built,
  };
}

/**
 * 생년월일 종합 운세.
 * @param {string} birth 'YYYY-MM-DD'
 */
async function getBirthFortune(birth) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth)) {
    throw new Error('생년월일 형식이 올바르지 않습니다. (YYYY-MM-DD)');
  }
  const year = Number(birth.slice(0, 4));
  const month = Number(birth.slice(5, 7));
  const day = Number(birth.slice(8, 10));
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error('생년월일 값이 올바르지 않습니다.');
  }

  const data = await loadData();
  const date = todayKST();
  const zIndex = zodiacIndexFromYear(year);
  const z = data.zodiac.find((row) => row.id === zIndex);

  const built = buildFortune(data, `birth:${birth}`, date);
  return {
    type: 'birth',
    date,
    birth,
    zodiac: z,
    ...built,
  };
}

/** 띠 목록 (프론트 선택용) */
async function listZodiac() {
  const data = await loadData();
  return data.zodiac;
}

module.exports = {
  CATEGORIES,
  zodiacIndexFromYear,
  getZodiacFortune,
  getBirthFortune,
  listZodiac,
  clearCache,
  todayKST,
};
