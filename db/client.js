'use strict';

require('dotenv').config();
const { createClient } = require('@libsql/client');

const url = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  console.error(
    '[DB] TURSO_DATABASE_URL 환경변수가 설정되지 않았습니다. .env 파일을 확인하세요.'
  );
}
// libsql:// 원격 DB는 인증 토큰이 필요합니다(로컬 file: DB 제외).
if (url && url.startsWith('libsql://') && !authToken) {
  console.error(
    '[DB] TURSO_AUTH_TOKEN 이 없습니다. `turso db tokens create <db>` 로 발급해 .env 에 넣으세요.'
  );
}

const db = createClient({ url, authToken });

module.exports = db;
