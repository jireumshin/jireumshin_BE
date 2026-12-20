# jireumshin_BE

지름신 재판소 백엔드 — NestJS 10 · Prisma 6 · PostgreSQL · Gemini

## 로컬 실행

요구 사항: Node 26 (`.node-version`, fnm이 자동 전환), Docker, Yarn 3 (`corepack enable`)

```bash
docker compose -f docker-compose.dev.yml up -d   # 로컬 Postgres (localhost:5432, db=jireumshin)
yarn install
# .env 작성 (아래 표 참고)
yarn prisma migrate deploy                        # 마이그레이션 적용 (스키마 변경 시 migrate dev)
yarn start:dev                                    # http://localhost:4000
```

- 헬스체크: `GET /health`
- API 문서(Swagger): http://localhost:4000/api-docs

## 환경변수 (`.env`, git 제외)

| 키 | 로컬 값 / 설명 |
|---|---|
| `DATABASE_URL`, `DIRECT_URL` | `postgresql://postgres:postgres@localhost:5432/jireumshin` |
| `PORT`, `NODE_ENV` | `4000`, `development` |
| `APP_URL`, `CORS_ORIGIN` | `http://localhost:3000` |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | 로컬 전용 임의 문자열, `7d` (서버 기동에 필수) |
| `KAKAO_CLIENT_ID`, `KAKAO_CLIENT_SECRET`, `KAKAO_REDIRECT_URI` | 카카오 로그인 (`http://localhost:4000/auth/kakao/callback`) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | 배심원 판결. 없으면 규칙기반 폴백 |
| `GEMINI_HOURLY_BUDGET` | 선택. 서버 전체 Gemini 시간당 호출 한도(기본 300). 넘으면 규칙기반 폴백 |
| `RESEND_API_KEY` 또는 `SMTP_HOST/PORT/USER/PASS`, `MAIL_FROM` | 메일 발송 |
| `AWS_REGION`, `S3_ENDPOINT`, `S3_UPLOAD_BUCKET`, `S3_PUBLIC_BASE_URL`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | 이미지 업로드 (Supabase Storage, S3 호환) |
| `CRON_SECRET` | `/internal/follow-up-reminders` 호출 인증 |
| `FOLLOW_UP_DELAY_DAYS` | 후회 재질문 지연일(기본 3). 쓰지 않으면 줄 자체를 생략 |

비밀값은 운영(Render Environment) 값을 참고하되, DB·URL·`JWT_SECRET`·`COOKIE_DOMAIN`은 운영 값을 쓰지 않는다.

## 테스트

```bash
yarn test               # 단위 테스트
yarn test:integration   # 실행 중인 서버 대상 (API_URL, 기본 localhost:4000)
```

## 배포

`main` push → Render 자동 배포 (`Dockerfile`, 컨테이너 시작 시 `prisma migrate deploy`). DB·Storage는 Supabase.
