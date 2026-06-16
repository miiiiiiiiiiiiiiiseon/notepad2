# 🔮 오늘의 운세 (Today's Fortune)

띠별 운세와 생년월일 종합운세를 보여주는 웹 앱입니다.
기존 앱/웹의 운세보기와 유사하게 **총운 · 애정운 · 금전운 · 건강운**과
행운의 색/숫자/방향, 종합 점수를 제공합니다.

- **백엔드**: Node.js + Express
- **DB**: Turso (libSQL / SQLite, `@libsql/client`)
- **배포**: Render Blueprint (웹 서비스 **무료 플랜** + 외부 무료 Turso DB)

운세 결과는 날짜 + 띠/생년월일 기반의 결정적 해시로 선택되어,
**하루 동안은 같은 입력에 같은 결과**가 유지됩니다.

---

## 로컬 실행

```bash
# 1) 의존성 설치
npm install

# 2) 환경변수 설정
cp .env.example .env
#   .env 에 TURSO_DATABASE_URL 과 TURSO_AUTH_TOKEN 을 채우세요.
#   토큰 발급:  turso db tokens create <db-name>

# 3) DB 스키마 생성 + 운세 데이터 시드
npm run db:init

# 4) 서버 실행
npm start
#   → http://localhost:3000
```

> Turso는 URL 외에 **인증 토큰**이 필요합니다.
> `turso db tokens create <db-name>` 로 발급해 `TURSO_AUTH_TOKEN` 에 넣으세요.

---

## API

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/api/zodiac` | 12지신(띠) 목록 |
| GET | `/api/fortune/zodiac/:id` | 띠별 오늘의 운세 (`id` 0~11) |
| GET | `/api/fortune/birth?date=YYYY-MM-DD` | 생년월일 종합운세 |
| GET | `/healthz` | 헬스 체크 |

---

## Render 무료 배포 (Blueprint)

1. 이 저장소를 GitHub에 푸시합니다.
2. Render 대시보드 → **New → Blueprint** → 이 저장소 선택.
3. `render.yaml`이 자동 인식되어 **무료 웹 서비스**를 생성합니다.
   - 배포 중 `TURSO_DATABASE_URL` 과 `TURSO_AUTH_TOKEN` 값을 입력하라고 표시됩니다(시크릿).
   - 첫 배포 시 `npm run db:init`이 스키마/데이터를 자동으로 채웁니다.

> ⚠️ Render 무료 플랜 주의
> - 무료 웹 서비스는 15분간 요청이 없으면 잠들었다가 다음 요청 때 깨어납니다(첫 응답 지연).
> - DB는 외부 Turso 무료 플랜을 사용하므로 Render의 DB 만료 이슈는 없습니다.

---

## 프로젝트 구조

```
.
├── server.js          # Express 서버 / 라우팅
├── src/fortune.js     # 띠 계산 + 날짜 기반 운세 선택 로직
├── db/
│   ├── client.js      # Turso(libSQL) 클라이언트
│   ├── schema.sql     # 테이블 정의 (SQLite)
│   └── seed.js        # 스키마 생성 + 데이터 시드 (npm run db:init)
├── public/            # 프론트엔드 (index.html / style.css / app.js)
├── render.yaml        # Render Blueprint (무료 웹 + 외부 Turso DB)
└── .env.example       # 환경변수 예시
```
