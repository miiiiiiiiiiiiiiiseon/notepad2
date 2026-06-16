'use strict';

/**
 * DB 스키마를 생성하고 운세 데이터를 채워 넣는다.
 * 실행:  npm run db:init
 * 이미 데이터가 있으면 다시 채우지 않는다(멱등).
 */

const fs = require('fs');
const path = require('path');
const pool = require('./pool');

const ZODIAC = [
  [0, '쥐띠', '쥐', '🐭', '재치 있고 부지런하며 기회를 잘 포착합니다.'],
  [1, '소띠', '소', '🐮', '성실하고 끈기 있어 한번 시작하면 끝을 봅니다.'],
  [2, '호랑이띠', '호랑이', '🐯', '용맹하고 리더십이 강해 주변을 이끕니다.'],
  [3, '토끼띠', '토끼', '🐰', '온화하고 섬세하며 대인관계가 원만합니다.'],
  [4, '용띠', '용', '🐲', '포부가 크고 카리스마가 넘칩니다.'],
  [5, '뱀띠', '뱀', '🐍', '지혜롭고 직관이 뛰어나 통찰력이 깊습니다.'],
  [6, '말띠', '말', '🐴', '활동적이고 자유로우며 추진력이 좋습니다.'],
  [7, '양띠', '양', '🐑', '온순하고 예술적 감각이 풍부합니다.'],
  [8, '원숭이띠', '원숭이', '🐵', '영리하고 재주가 많아 임기응변에 강합니다.'],
  [9, '닭띠', '닭', '🐔', '꼼꼼하고 계획적이며 책임감이 강합니다.'],
  [10, '개띠', '개', '🐶', '의리 있고 정직하며 신뢰를 줍니다.'],
  [11, '돼지띠', '돼지', '🐷', '복이 많고 너그러우며 마음이 따뜻합니다.'],
];

// category, level(1~5), message
const MESSAGES = [
  // ── 총운 ──
  ['총운', 5, '막혔던 일이 시원하게 풀리는 최고의 하루입니다. 자신감을 가지세요.'],
  ['총운', 5, '귀인이 나타나 큰 도움을 받습니다. 기회를 놓치지 마세요.'],
  ['총운', 4, '전반적으로 순조롭습니다. 작은 결실이 큰 기쁨으로 이어집니다.'],
  ['총운', 4, '노력한 만큼 인정받는 흐뭇한 하루가 될 것입니다.'],
  ['총운', 3, '평온한 하루입니다. 무리하지 말고 페이스를 유지하세요.'],
  ['총운', 3, '큰 변화는 없지만 마음의 여유를 갖기 좋은 날입니다.'],
  ['총운', 2, '사소한 일에 신경이 쓰일 수 있습니다. 한 박자 쉬어가세요.'],
  ['총운', 2, '예상치 못한 변수가 생길 수 있으니 일정을 여유 있게 잡으세요.'],
  ['총운', 1, '조급함이 화를 부를 수 있는 날. 중요한 결정은 미루는 것이 좋습니다.'],
  ['총운', 1, '오늘은 한 발 물러서서 관망하는 지혜가 필요합니다.'],

  // ── 애정운 ──
  ['애정운', 5, '설레는 만남이 기다리고 있습니다. 솔직한 마음을 표현해 보세요.'],
  ['애정운', 5, '연인과의 사이가 더없이 깊어집니다. 사랑이 넘치는 하루입니다.'],
  ['애정운', 4, '따뜻한 대화가 관계를 단단하게 만듭니다.'],
  ['애정운', 4, '주변의 호감을 한 몸에 받습니다. 미소를 잃지 마세요.'],
  ['애정운', 3, '평범하지만 안정적인 하루. 작은 배려가 중요합니다.'],
  ['애정운', 3, '서두르지 않아도 좋은 인연은 자연스럽게 다가옵니다.'],
  ['애정운', 2, '오해가 생길 수 있으니 말 한마디를 조심하세요.'],
  ['애정운', 2, '감정 기복이 있을 수 있습니다. 혼자만의 시간을 가져보세요.'],
  ['애정운', 1, '작은 다툼이 커질 수 있는 날. 한 발 양보가 약입니다.'],
  ['애정운', 1, '서운한 감정은 마음에 담아두지 말고 차분히 풀어내세요.'],

  // ── 금전운 ──
  ['금전운', 5, '뜻밖의 수입이 생깁니다. 재물운이 활짝 열립니다.'],
  ['금전운', 5, '투자나 거래에서 좋은 성과를 기대할 수 있습니다.'],
  ['금전운', 4, '들어올 돈이 제때 들어옵니다. 금전 흐름이 원활합니다.'],
  ['금전운', 4, '아꼈던 만큼 보상이 따릅니다. 알뜰함이 빛을 봅니다.'],
  ['금전운', 3, '큰 지출도 큰 수입도 없는 무난한 하루입니다.'],
  ['금전운', 3, '계획적인 소비가 안정을 가져다줍니다.'],
  ['금전운', 2, '충동구매를 조심하세요. 지갑을 한 번 더 단속할 때입니다.'],
  ['금전운', 2, '예상 밖 지출이 생길 수 있으니 여유 자금을 챙기세요.'],
  ['금전운', 1, '금전 거래나 보증은 피하는 것이 좋은 날입니다.'],
  ['금전운', 1, '오늘은 큰돈이 오가는 결정을 미루세요.'],

  // ── 건강운 ──
  ['건강운', 5, '몸과 마음이 모두 가뿐합니다. 활력이 넘치는 하루입니다.'],
  ['건강운', 5, '컨디션 최상! 미뤄둔 운동을 시작하기 좋은 날입니다.'],
  ['건강운', 4, '전반적으로 건강합니다. 가벼운 산책이 기분을 끌어올립니다.'],
  ['건강운', 4, '규칙적인 생활이 몸에 좋은 기운을 더합니다.'],
  ['건강운', 3, '무난한 컨디션입니다. 충분한 수분 섭취를 잊지 마세요.'],
  ['건강운', 3, '큰 이상은 없으나 과로는 금물입니다.'],
  ['건강운', 2, '피로가 쌓일 수 있습니다. 일찍 잠자리에 드세요.'],
  ['건강운', 2, '소화기관에 부담이 갈 수 있으니 식사를 가볍게 하세요.'],
  ['건강운', 1, '무리한 활동은 탈이 날 수 있습니다. 휴식이 최우선입니다.'],
  ['건강운', 1, '환절기 감기를 조심하고 보온에 신경 쓰세요.'],
];

const LUCKY = [
  ['color', '빨강'], ['color', '주황'], ['color', '노랑'], ['color', '초록'],
  ['color', '파랑'], ['color', '남색'], ['color', '보라'], ['color', '분홍'],
  ['color', '하양'], ['color', '검정'], ['color', '금색'], ['color', '하늘색'],
  ['number', '1'], ['number', '3'], ['number', '5'], ['number', '7'],
  ['number', '8'], ['number', '9'], ['number', '13'], ['number', '21'],
  ['direction', '동쪽'], ['direction', '서쪽'], ['direction', '남쪽'],
  ['direction', '북쪽'], ['direction', '남동쪽'], ['direction', '북서쪽'],
];

async function seed() {
  const client = await pool.connect();
  try {
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await client.query(schema);
    console.log('[seed] 스키마 생성 완료');

    await client.query('BEGIN');

    // zodiac (멱등 upsert)
    for (const [id, name, animal, emoji, desc] of ZODIAC) {
      await client.query(
        `INSERT INTO zodiac (id, name, animal, emoji, description)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE
           SET name = EXCLUDED.name, animal = EXCLUDED.animal,
               emoji = EXCLUDED.emoji, description = EXCLUDED.description`,
        [id, name, animal, emoji, desc]
      );
    }
    console.log(`[seed] 띠 ${ZODIAC.length}개 입력 완료`);

    // fortune_messages — 비어있을 때만 채운다
    const { rows } = await client.query(
      'SELECT COUNT(*)::int AS n FROM fortune_messages'
    );
    if (rows[0].n === 0) {
      for (const [category, level, message] of MESSAGES) {
        await client.query(
          'INSERT INTO fortune_messages (category, level, message) VALUES ($1, $2, $3)',
          [category, level, message]
        );
      }
      console.log(`[seed] 운세 문구 ${MESSAGES.length}개 입력 완료`);
    } else {
      console.log(`[seed] 운세 문구가 이미 ${rows[0].n}개 존재 — 건너뜀`);
    }

    // lucky_items — 비어있을 때만 채운다
    const lucky = await client.query(
      'SELECT COUNT(*)::int AS n FROM lucky_items'
    );
    if (lucky.rows[0].n === 0) {
      for (const [kind, value] of LUCKY) {
        await client.query(
          'INSERT INTO lucky_items (kind, value) VALUES ($1, $2)',
          [kind, value]
        );
      }
      console.log(`[seed] 행운 아이템 ${LUCKY.length}개 입력 완료`);
    } else {
      console.log(`[seed] 행운 아이템이 이미 존재 — 건너뜀`);
    }

    await client.query('COMMIT');
    console.log('[seed] 완료 ✅');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[seed] 실패:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
