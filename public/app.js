'use strict';

const $ = (sel) => document.querySelector(sel);

const els = {
  today: $('#today'),
  zodiacGrid: $('#zodiacGrid'),
  birthForm: $('#birthForm'),
  birthDate: $('#birthDate'),
  result: $('#result'),
  resEmoji: $('#resEmoji'),
  resTitle: $('#resTitle'),
  resDesc: $('#resDesc'),
  scoreRing: $('#scoreRing'),
  resScore: $('#resScore'),
  scoreLabel: $('#scoreLabel'),
  fortunes: $('#fortunes'),
  lucky: $('#lucky'),
  loading: $('#loading'),
  error: $('#error'),
};

let selectedZodiac = null;

// 오늘 날짜 표시
(function showToday() {
  const d = new Date();
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  els.today.textContent =
    `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${days[d.getDay()]})`;
})();

// 탭 전환
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    $(`#panel-${tab.dataset.tab}`).classList.add('active');
    hide(els.result);
    hide(els.error);
  });
});

function show(el) { el.hidden = false; }
function hide(el) { el.hidden = true; }

function showError(msg) {
  els.error.textContent = msg;
  show(els.error);
  hide(els.loading);
}

function starRate(level) {
  return '★'.repeat(level) + '☆'.repeat(5 - level);
}

function scoreLabelText(score) {
  if (score >= 85) return '대길 (大吉) — 최고의 하루!';
  if (score >= 70) return '길 (吉) — 기분 좋은 하루';
  if (score >= 50) return '평 (平) — 무난한 하루';
  if (score >= 35) return '소흉 (小凶) — 조심하는 하루';
  return '흉 (凶) — 신중함이 필요한 하루';
}

// 띠 목록 로드
async function loadZodiac() {
  try {
    const res = await fetch('/api/zodiac');
    const data = await res.json();
    if (!data.ok) throw new Error(data.error);
    els.zodiacGrid.innerHTML = '';
    data.zodiac.forEach((z) => {
      const card = document.createElement('div');
      card.className = 'zodiac-card';
      card.dataset.id = z.id;
      card.innerHTML = `<span class="emoji">${z.emoji}</span><span class="name">${z.name}</span>`;
      card.addEventListener('click', () => selectZodiac(z.id, card));
      els.zodiacGrid.appendChild(card);
    });
  } catch (err) {
    showError('띠 목록을 불러오지 못했습니다. 서버 상태를 확인하세요.');
  }
}

async function selectZodiac(id, card) {
  document.querySelectorAll('.zodiac-card').forEach((c) => c.classList.remove('selected'));
  card.classList.add('selected');
  selectedZodiac = id;
  await fetchFortune(`/api/fortune/zodiac/${id}`);
}

els.birthForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const date = els.birthDate.value;
  if (!date) return;
  await fetchFortune(`/api/fortune/birth?date=${encodeURIComponent(date)}`);
});

async function fetchFortune(url) {
  hide(els.result);
  hide(els.error);
  show(els.loading);
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || '운세를 불러오지 못했습니다.');
    renderResult(data);
  } catch (err) {
    showError(err.message);
  } finally {
    hide(els.loading);
  }
}

function renderResult(data) {
  const z = data.zodiac || {};
  els.resEmoji.textContent = z.emoji || '🔮';

  if (data.type === 'birth') {
    els.resTitle.textContent = `${data.birth} · ${z.name || ''}`;
    els.resDesc.textContent = z.description || '';
  } else {
    els.resTitle.textContent = z.name || '';
    els.resDesc.textContent = z.description || '';
  }

  // 점수 링
  els.resScore.textContent = data.score;
  els.scoreRing.style.setProperty('--pct', `${data.score}%`);
  els.scoreLabel.textContent = scoreLabelText(data.score);

  // 카테고리별 운세
  els.fortunes.innerHTML = '';
  const order = ['총운', '애정운', '금전운', '건강운'];
  order.forEach((cat) => {
    const f = data.fortune[cat];
    if (!f) return;
    const item = document.createElement('div');
    item.className = 'fortune-item';
    item.innerHTML = `
      <div class="cat">
        <strong>${cat}</strong>
        <span class="stars-rate">${starRate(f.level)}</span>
      </div>
      <p>${f.message}</p>`;
    els.fortunes.appendChild(item);
  });

  // 행운 아이템
  els.lucky.innerHTML = `
    <div class="lucky-item"><div class="label">행운의 색</div><div class="val">${data.luck.color || '-'}</div></div>
    <div class="lucky-item"><div class="label">행운의 숫자</div><div class="val">${data.luck.number || '-'}</div></div>
    <div class="lucky-item"><div class="label">행운의 방향</div><div class="val">${data.luck.direction || '-'}</div></div>`;

  show(els.result);
  els.result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

loadZodiac();
