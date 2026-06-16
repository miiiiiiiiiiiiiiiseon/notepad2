'use strict';

require('dotenv').config();
const path = require('path');
const express = require('express');
const db = require('./db/client');
const fortune = require('./src/fortune');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 헬스 체크 (Render가 서비스 상태 확인에 사용)
app.get('/healthz', (_req, res) => res.json({ ok: true }));

// 띠 목록
app.get('/api/zodiac', async (_req, res) => {
  try {
    const list = await fortune.listZodiac();
    res.json({ ok: true, zodiac: list });
  } catch (err) {
    console.error('[GET /api/zodiac]', err.message);
    res.status(500).json({ ok: false, error: '띠 목록을 불러오지 못했습니다.' });
  }
});

// 띠별 오늘의 운세  /api/fortune/zodiac/:id  (id: 0~11)
app.get('/api/fortune/zodiac/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 0 || id > 11) {
    return res.status(400).json({ ok: false, error: '올바른 띠를 선택하세요.' });
  }
  try {
    const result = await fortune.getZodiacFortune(id);
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error('[GET /api/fortune/zodiac]', err.message);
    res.status(500).json({ ok: false, error: '운세를 불러오지 못했습니다.' });
  }
});

// 생년월일 종합운세  /api/fortune/birth?date=YYYY-MM-DD
app.get('/api/fortune/birth', async (req, res) => {
  const date = String(req.query.date || '');
  try {
    const result = await fortune.getBirthFortune(date);
    res.json({ ok: true, ...result });
  } catch (err) {
    const isClient = /형식|값/.test(err.message);
    if (!isClient) console.error('[GET /api/fortune/birth]', err.message);
    res.status(isClient ? 400 : 500).json({ ok: false, error: err.message });
  }
});

// SPA가 아니므로 루트는 정적 index.html이 처리한다.

async function start() {
  try {
    // 시작 시 DB 연결 확인 (실패해도 서버는 떠서 헬스체크/안내는 가능)
    await db.execute('SELECT 1');
    console.log('[server] DB 연결 확인 완료');
  } catch (err) {
    console.error('[server] DB 연결 실패 — TURSO_DATABASE_URL/TURSO_AUTH_TOKEN을 확인하세요:', err.message);
  }
  app.listen(PORT, () => {
    console.log(`[server] http://localhost:${PORT} 에서 실행 중`);
  });
}

start();
