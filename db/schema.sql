-- 오늘의 운세 데이터베이스 스키마 (SQLite / libSQL / Turso)

-- 12지신(띠) 정보
CREATE TABLE IF NOT EXISTS zodiac (
  id          INTEGER PRIMARY KEY,          -- 0=쥐 ... 11=돼지
  name        TEXT    NOT NULL,             -- 띠 이름 (예: 쥐띠)
  animal      TEXT    NOT NULL,             -- 동물 이름
  emoji       TEXT    NOT NULL,             -- 대표 이모지
  description TEXT    NOT NULL              -- 한 줄 성격 설명
);

-- 운세 문구 풀. category 별로 여러 문구를 두고 날짜/생일 해시로 선택한다.
CREATE TABLE IF NOT EXISTS fortune_messages (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  category  TEXT    NOT NULL,   -- 총운 / 애정운 / 금전운 / 건강운
  level     INTEGER NOT NULL,   -- 1(나쁨) ~ 5(좋음)
  message   TEXT    NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_fortune_category ON fortune_messages (category);

-- 행운 아이템 풀 (색/숫자/방향)
CREATE TABLE IF NOT EXISTS lucky_items (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  kind      TEXT NOT NULL,   -- color / number / direction
  value     TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_lucky_kind ON lucky_items (kind);
