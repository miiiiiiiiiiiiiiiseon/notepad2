'use strict';

require('dotenv').config();
const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error(
    '[DB] DATABASE_URL 환경변수가 설정되지 않았습니다. .env 파일을 확인하세요.'
  );
}

// Render의 관리형 PostgreSQL은 SSL을 요구합니다. 로컬 개발에서는 끕니다.
const useSSL =
  process.env.PGSSL === 'true' ||
  (connectionString && connectionString.includes('render.com'));

const pool = new Pool({
  connectionString,
  ssl: useSSL ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  console.error('[DB] 예기치 못한 풀 오류:', err.message);
});

module.exports = pool;
