# 하람마케팅 (HARAM MARKETING)

웨딩홀·웨딩업계(스드메 업체 · 스튜디오 등) 전문 마케팅 회사 하람마케팅 공식 홈페이지입니다.
Next.js 16 · React 19 · Tailwind v4 기반.

## 개발

```bash
npm run dev      # 개발 서버 (http://localhost:3000)
npm run build    # 프로덕션 빌드
npm run start    # 빌드 결과 실행
```

## 네이버 색인 요청 (IndexNow)

배포 후 실행합니다. 키 파일은 `public/<키>.txt`입니다.

```bash
npm run indexnow                       # 사이트맵의 모든 페이지
npm run indexnow -- /about /services   # 바뀐 페이지만
```

## 콘텐츠 수정

사이트의 거의 모든 텍스트·서비스·이미지 정보는 [`lib/content.ts`](lib/content.ts) 한 파일에서 관리됩니다. 정보가 확정되면 이 파일만 교체하면 전체 사이트에 반영됩니다.

공개 사이트의 이미지 13종(홈 대표 · 회사소개 3종 · 서비스 9종)은 [`lib/site-images.ts`](lib/site-images.ts)에서 관리합니다. 파일은 `public/images/site/`에 있고, 홈의 서비스 카드와 각 상세 페이지가 같은 이미지를 사용합니다. 모든 이미지와 화면 속 사진에 인물을 넣지 않습니다.

- 사진 원본과 생성 프롬프트: [`docs/site-image-assets.json`](docs/site-image-assets.json). 자연광과 현실적인 질감의 홀 · 꽃 장식 · 작업 책상 사진을 사용합니다.
- 서비스 화면은 글자와 폼이 깨지지 않도록 [`scripts/site-images.mjs`](scripts/site-images.mjs)의 HTML/CSS를 Chrome으로 렌더링한 WebP입니다. Playwright를 사용할 수 있는 환경에서 `node scripts/site-images.mjs`로 다시 만듭니다(외부 설치는 `PLAYWRIGHT_MODULE`에 Playwright의 `index.mjs` 경로 지정).

## 고객 전용 (`/quote` · `/client`, 비밀번호 1234)

헤더의 **고객 전용**(모바일은 자물쇠 아이콘)을 누르고 비밀번호를 넣으면 **웹 견적서(`/quote`)**가 열립니다.
- 견적서의 서비스 안내 페이지(`/quote/<서비스>`)에는 서비스 상세 페이지(`/client/<서비스>`)로 넘어가는 버튼을 두지 않습니다. 상세 페이지는 주소로만 열립니다.
- 견적서 머리말의 **잠그기**를 누르면 열람이 끝나고 홈으로 돌아갑니다.

- 비밀번호: `lib/client-access.ts` 의 `CLIENT_PASSWORD` (서버 환경변수 `CLIENT_PASSWORD` 로도 변경 가능, 바꾸면 이미 열어 둔 브라우저도 다시 잠김)
- 잠금은 서버에서 합니다. 대상은 `/quote` · `/client` · `/documents`(견적서 PDF) 아래 전부입니다.
  - `proxy.ts`가 열람 쿠키가 없는 요청을 같은 주소 그대로 잠금 화면(`/locked`)으로 바꿉니다.
  - 각 페이지도 한 번 더 확인합니다.
  - 응답은 no-store이고, 검색 노출을 막고(noindex), 사이트맵에서 뺍니다.
- 화면: 사이트 머리말 대신 포털 틀(`components/client/PortalShell.tsx` — 위쪽 바 하나: 하람마케팅(홈페이지로) · 위치 표시 · 견적서 보기 · 잠그기 · 전화 상담). 대시보드 `app/(portal)/client/page.tsx`, 서비스 상세 `app/(portal)/client/[slug]/page.tsx`, 로그인 화면 `components/client/LockedPanel.tsx`
- 상세 문구: `lib/client-details.ts` · 예시 화면(목업): `components/client/Specimen.tsx` · 스타일: `app/(portal)/client/client.css`
- 비용: `lib/client-details.ts` 의 `CLIENT_PRICES`는 `lib/quote-data.ts`(견적서 data.ts 사본)에서 가져옵니다. 아래 '웹 견적서'의 갱신 방법을 따릅니다.
  - 금액은 서버 컴포넌트에서만 그려서 브라우저 JS 파일에는 들어가지 않습니다.

## 웨딩홀 플랫폼 (`/login` · `/dashboard`)

계약한 웨딩홀마다 하람이 아이디와 비밀번호를 발급하고, 웨딩홀이 로그인해서 마케팅 일정 · 키워드 순위 · 홈페이지 방문 · 채널 숫자 · 월간 리포트를 보는 화면입니다.
웨딩홀이 보는 것은 하람이 관리 화면에서 하나하나 정합니다. 키워드 순위 · 홈페이지 방문 · 실시간 숫자는 아직 샘플이고(화면 구성에서 '연결 전'으로 숨길 수 있음), 나머지는 하람이 넣은 실제 값입니다.

- 로그인: `/login` (홈페이지 머리말의 **로그인**, 모바일은 메뉴 안). 가입 화면은 없습니다. 같은 아이디로 8번 틀리면 10분 동안 막습니다.
  - 웨딩홀 계정: 하람이 관리 화면에서 웨딩홀마다 만듭니다. 운영 서버에는 샘플 계정이 없습니다.
  - 하람 계정: 아이디 · 비밀번호는 관리 화면 **설정**에서 바꿉니다(지금 비밀번호 확인, 바꾸면 다른 기기는 로그아웃). 한 번도 바꾸지 않은 새 설치는 아이디 `haram`, 비밀번호는 서버 환경변수 `ADMIN_PASSWORD`(없으면 `1234`)이니 처음 로그인한 뒤 바로 바꿉니다. 잊으면 서버의 `platform-data.json` 에서 `admin.loginId` 를 지우고 `admin.passwordHash` 를 `null` 로. 홈페이지 문의 관리(`/admin`)도 이 하람 비밀번호로 엽니다.
  - 하람이 정하거나 바꾼 비밀번호는 scrypt 해시로만 저장합니다.
  - 점검 · 시연용 서버는 `PLATFORM_SAMPLE_DATA=1` 로 띄우면 자료 파일이 없을 때 샘플 웨딩홀 · 샘플 자료(`lib/platform/sample.ts`)로 시작합니다. 운영 서버에서는 켜지 않습니다.
- 웨딩홀 화면 (`app/(platform)/dashboard/(hall)/`): 개요 `/dashboard` · 마케팅 일정 `/dashboard/schedule` · 키워드 순위 `/dashboard/keywords` · 방문 분석 `/dashboard/traffic` · 채널 관리 `/dashboard/channels` · 월간 리포트 `/dashboard/reports`
  - 메뉴 · 숫자 자료 · 실시간 · 월 검색량 · 링크 등록은 하람이 웨딩홀마다 정한 **화면 구성**대로 보입니다. 끈 메뉴는 주소로 들어와도 개요로 돌아갑니다.
  - 샘플 숫자가 하나라도 보이면 맨 위에 '샘플 화면' 안내가 나오고, 모두 '연결 전'이면 안내 없이 '연결 전'으로 표시합니다.
  - 공지는 개요 맨 위, 리포트는 공개일부터(공개 전에는 하람이 고르면 '준비 중'으로), 채널 관리의 링크 등록은 '확인 중'으로 들어갑니다.
- 하람 관리 화면 (`app/(platform)/dashboard/(admin)/`) — 웨딩홀 화면과 같은 흰 바탕
  - 웨딩홀 `/dashboard/halls`: 확인할 일(웨딩홀이 등록한 링크 · 7일 안 공개할 리포트), 웨딩홀 카드(로그인 상태 · 마지막 로그인 · 숫자 자료), 웨딩홀 추가 `/dashboard/halls/new`
  - 웨딩홀 한 곳 `/dashboard/halls/<웨딩홀>` — 탭: 요약 · 계정 · 계약 `/account` · 화면 구성 `/screen` · 채널 `/channels` · 키워드 `/keywords` · 리포트 `/reports` · 일정 `/schedule`
    - 계정 · 계약: 이름 · 지역 · 계약 서비스 · 기간 · 담당자(전화) · 마케팅 프로그램 광고주(프로그램 자료를 읽으면 이름으로 고름) · 실시간 순위 주소(PC 프로그램에서 복사한 위젯 코드를 붙여 넣음), 로고 올리기, 아이디 · 비밀번호 바꾸기(바꾸면 그 전 로그인은 끊김), 로그인 중지 · 다시 열기, 모든 기기에서 로그아웃, 하람만 보는 칸(계약 금액 · 내부 메모), 웨딩홀 지우기(자료 · 파일 · 일정까지)
    - 채널: 넣기 · 고치기 · 순서 · 확인 완료 · 지우기, 블로그 · 플레이스 · 인스타그램 숫자 직접 입력(홈페이지 숫자는 방문 자료에서 계산)
    - 키워드: 여러 개 한 번에 넣기, 줄마다 이름 · 확인 영역 · 대표 영역 · 월 검색량 · 보이기 · 순서 · 지우기
    - 리포트: 대상 달 · 공개일 · 공개 전 '준비 중' 표시 · 요약 · 핵심 숫자 4개 · PDF(25MB까지) 또는 링크, 지금 공개
  - 전체 일정 `/dashboard/calendar` · 공지 `/dashboard/notices`(모든 웨딩홀 또는 한 곳, 기간) · 설정 `/dashboard/settings`(하람 아이디 · 비밀번호 · '담당자에게 전화하기' 기본 번호 · 새 웨딩홀 기본 화면 구성)
  - **고객 화면으로 보기**: 그 웨딩홀이 로그인했을 때의 화면을 그대로 엽니다(쿠키 `hm_view`, 위에 미리보기 띠). 미리보기에서는 웨딩홀 쪽 저장을 하지 않습니다.
- 저장 (`DATA_DIR` — 서버는 `/app/data` = persistent-data 볼륨이라 재배포해도 남음, 로컬은 `data/`)
  - `platform-data.json`: 하람 계정 · 웨딩홀 계정 · 화면 구성 · 채널 · 키워드 · 리포트 · 공지 (`lib/platform/store.ts`). 파일이 없으면 하람 계정만 있는 빈 상태로 시작하고(`PLATFORM_SAMPLE_DATA=1` 이면 `lib/platform/sample.ts` 의 `seedData`), 처음 저장할 때 파일로 만듭니다. 파일이 깨졌으면 덮어쓰지 않고 저장을 막습니다.
  - `platform-schedule.json`: 마케팅 일정 (`lib/platform/schedule-store.ts`)
  - `platform-files/`: 리포트 PDF · 로고(올릴 때 32 ~ 192px 일곱 크기로 줄임). `/api/platform/files/<reports|logos>/<이름>` 으로 내려주고, PDF는 하람 또는 공개된 자기 리포트의 웨딩홀만 받습니다.
  - 업로드 한도: `next.config.ts` 의 `serverActions.bodySizeLimit` · `proxyClientMaxBodySize` 30MB
- 마케팅 일정: 하람이 웨딩홀마다 넣고(웨딩홀 탭의 '일정' 또는 '전체 일정'), 웨딩홀은 자기 일정을 달력과 목록으로 봅니다(보기만). 설명은 웨딩홀 화면에 그대로 보이므로 내부 메모는 적지 않습니다.
- 분석 화면 · 실시간 ('샘플 숫자'일 때)
  - 키워드 순위: 순위 자동 확인 · 핵심 숫자 · 고른 키워드 추이 · 순위 분포 · 정렬되는 표 · 최근 14일 순위 이력
  - 방문 분석: 맨 위 실시간 패널, 그 아래 기간 분석(이전 같은 기간과 비교, 어제까지)
  - 실시간 값은 `/api/platform/live`(웨딩홀 계정 또는 미리보기 중인 하람 계정, 그 밖은 401)를 화면이 5초마다 다시 읽습니다. 화면 구성에서 실시간을 끄면 null 입니다.
  - `proxy.ts` 가 `/api/platform` 응답에 `private, no-store` 를 붙입니다(사이트 전체 'no-cache' 헤더보다 우선).
- 디자인
  - 흰 바탕 플랫폼(참고: wedipedia.co.kr) — 흰 바탕 · 검은 글자 · 굵은 제목 · 둥근 카드. 좁은 화면(767px 이하)은 메뉴가 아래 탭바로.
  - 변동 표시는 한국식(오름 빨간 ▲ · 내림 파란 ▼, 읽기용 글자 함께).
  - 로고는 haramevent.kr 의 하람 HR 로고를 검은색으로(`public/images/platform/haram-mark.svg`).
  - 3D 아이콘(채널 · 리포트)은 `scripts/platform-art.py` 가 홈페이지 서비스 그림 무손실 원본에서 표시 크기별(1x · 2x · 3x)로 선명하게 줄여 둔 파일(`public/images/platform/art/`)을 씁니다. 크기를 새로 쓰면 스크립트의 크기 목록에 넣고 다시 만드세요.
- 잠금
  - `proxy.ts` 가 로그인 쿠키(`hm_platform`)가 없는 `/dashboard` 요청을 `/login?next=<주소>`로 보냅니다.
  - 각 레이아웃 · 페이지 · 저장 처리가 `lib/platform/dal.ts` 의 `requireHall` · `requireAdmin` 으로 다시 확인합니다. 웨딩홀 자료 함수에는 로그인 세션(또는 하람의 미리보기)의 웨딩홀만 넘기므로 주소를 바꿔도 다른 웨딩홀 자료는 열리지 않습니다.
  - 세션: `lib/platform/session.ts` — 서버가 서명한 쿠키(12시간, 계정의 세션 번호 포함). 서명 비밀 값은 서버 환경변수 `PLATFORM_SESSION_SECRET` 이고, 없으면 서버를 켤 때마다 새로 만들어서 재시작하면 모두 다시 로그인합니다.
- 파일: 자료 모양 `lib/platform/types.ts` · 저장 `lib/platform/store.ts` · 화면용 자료 `lib/platform/data.ts` · 샘플 · 처음 값 `lib/platform/sample.ts` · 화면 구성 기본값 `lib/platform/settings.ts` · 계정 `lib/platform/accounts.ts` · 비밀번호 `lib/platform/password.ts` · 올린 파일 `lib/platform/files.ts` · 하람 저장 처리 `lib/platform/admin-actions.ts` · 웨딩홀 링크 등록 `lib/platform/hall-actions.ts`
  - 웨딩홀 화면: 틀 `components/hall/HallShell.tsx` · 조각 `components/hall/ui.tsx` · 실시간 `components/hall/live.tsx` · 상단 노출 `components/hall/top.tsx` · `top-live.tsx` · 스타일 `app/(platform)/hall.css` · `analytics.css` · `schedule.css`
  - 하람 관리 화면: 틀 `components/admin/AdminShell.tsx` · 조각 `components/admin/ui.tsx` · 폼 `components/admin/AdminForm.tsx` · 일정 `components/admin/AdminSchedule.tsx` · 스타일 `app/(platform)/admin.css`
- 마케팅 프로그램 순위 (개요 상단 노출): PC 순위 프로그램(ranktracker)이 서버의 `/monitor`(haram-marketing-monitor)로 보낸 마지막 자료(`snapshot.json`)를 읽기 전용으로 붙여 읽습니다(`docker-compose.override.yml` · 환경변수 `TRACKER_SNAPSHOT_FILE` · `lib/platform/tracker.ts`).
  - 하람 관리의 계정 · 계약에서 '마케팅 프로그램 광고주'를 고른 웨딩홀만, 상단 노출 검색어마다 결과 글 종류에 맞는 순위(블로그 글이면 블로그 탭)와 확인 시각이 붙습니다. 고르지 않았거나 자료를 못 읽으면 '연동 전'.
  - 순위는 PC가 보내는 `keywords[].current`(그 검색어의 마지막 확인 값)이고, 확인한 지 7일이 넘은 순위는 내립니다.
  - 실시간 순위(10분 간격): PC 프로그램의 실시간 순위 화면에서 [API 꺼내기 → 공개 시작]을 누른 키워드는 같은 파일의 `rank_feeds` 로 올라옵니다(`/monitor/api/public/ranks/<토큰>` 과 같은 자료). 광고주 번호 없이 토큰으로만 찾으므로, 계정 · 계약의 '실시간 순위 주소'에 위젯 코드(`<div data-haram-rank="토큰">` · 주소 · 토큰 어느 것이든)를 붙여 넣은 웨딩홀에만 붙습니다. 키워드 이름이 상단 노출 검색어와 같아야 하고(빈칸 · 대소문자 무시), 매일 확인 순위와 견줘 더 최근 것을 보여 줍니다.
  - PC가 연결돼 있고(3분 안에 소식) 추적 간격의 두 배 + 5분 안에 확인한 순위면 카드 오른쪽 위에 '● 실시간'. 카드는 1분마다 `/api/platform/top-ranks`(로그인한 웨딩홀 자기 카드의 순위만)를 다시 읽어 새로고침 없이 바뀝니다(`components/hall/top-live.tsx`). 토큰은 웨딩홀 화면으로 보내지 않습니다.
- 아직 연결하지 않은 것: 실제 숫자 — `lib/platform/data.ts` 의 함수만 바꾸면 화면은 그대로입니다.
  - 키워드 순위 · 월 검색량: PC 순위 프로그램(ranktracker)이 광고주별로 모은 자료를 서버로 동기화 (`Hall.trackerClientId` 로 웨딩홀과 광고주 연결)
  - 홈페이지 방문: haram-analytics 수집기 (웨딩홀 홈페이지에 tracker.js)
  - 인스타그램 도달 · 반응: Meta 연동
  - 웨딩홀에게 보내지 않는 값: 비밀번호 해시 · 계약 금액 · 내부 메모 · 경쟁 업체 추적 · 방문자 IP

## 웹 견적서 (`/quote`)

haram-marketing.co.kr/quote 는 견적서를 받은 분께 보내는 웹 견적서입니다. 고객 전용이라 비밀번호(1234)를 넣어야 열립니다.

- 화면은 두 가지입니다.
  - **`/quote` 견적서 메뉴(흰 바탕):** 첫 화면, 서비스 9가지 카드, 견적 정리, 진행 방식, 하람 소개가 이어집니다. 카드를 누르면 서비스 안내 페이지가 열립니다.
  - **`/quote/[서비스]` 서비스 안내 페이지:** 서비스 하나를 랜딩페이지 한 장으로 보여 줍니다(예: `/quote/instagram`).
    - 구성: 첫 화면, 포함 사항, 진행 방식, 비용, 이전 · 다음 서비스
    - 첫 화면은 플랫폼 색입니다. 인스타그램은 그라데이션, 네이버 블로그 · 카페 · 플레이스는 네이버 초록, 제작 · 개발은 서비스별 배경색입니다.
    - 아래 구역은 흰 바탕이고, 같은 색을 포인트로 씁니다.
- 기존 카드 그리드·구역·이미지 자리의 위치와 크기를 그대로 유지합니다. `components/quote/shared.tsx`의 `Hatch`가 정해진 사진 자리를 채우고, `components/client/Specimen.tsx`는 기존 기기 프레임 안의 예시 화면만 구성합니다.
- 사진: `public/images/preview-photos/` · 사진 생성 기록: `docs/preview-photo-assets.json`. 기기 목업 내부는 `components/client/previews/screens.tsx`에서 사진·상세 수치 없이 도형과 짧은 기능명으로 표현합니다. 각 포함 사항의 이미지 내용은 `components/client/ServiceFeature.tsx`에 있습니다.
- 인스타그램 대표 비주얼: `components/client/InstagramVisual.tsx` · 문구 없이 투명 배경의 3D 로고와 웨딩 링(`public/images/service-art/instagram-wedding-3d-lossless.webp`)만 표시합니다. 원본 1254px 무손실 이미지에 추가 압축을 적용하지 않습니다. 생성 기록은 `docs/instagram-wedding-3d.json`에 있습니다.
- 블로그 관리 · 블로그/카페 포스팅 · 플레이스 대표 비주얼: `components/client/NaverVisual.tsx` · 서비스별 3D 심벌과 웨딩 링을 각각 사용합니다. `public/images/service-art/`의 원본 해상도 무손실 이미지를 추가 압축 없이 표시하고, 뒤 사진과 장식 문구는 표시하지 않습니다. 생성 프롬프트와 파일 정보는 `docs/naver-service-art.json`에 있습니다.
- 제작·개발 5종 대표 비주얼: `components/client/DevelopmentVisual.tsx` · 전사 관리 = 흑연색 세로 클립보드·A4 종이·체크, 홈페이지 = 펄 화이트·크롬 기기, 랜딩페이지 = 밝은 가로형 브라우저 창·검은 클릭 커서, 박람회 플랫폼 = 실버·반투명 유리 연결 허브, 멤버십 = 따뜻한 토프 카드·브라스 혜택 배지로 구분합니다. 무채색 계열 안에서 명도·재질·형태를 달리하고, 기존 이미지 자리·그리드·원본 해상도·무손실 화질을 유지합니다. 생성 프롬프트와 파일 정보는 `docs/development-service-materials.json`에 있습니다.
- 전사 관리·랜딩페이지·멤버십은 입체 레이어, 시점, 모서리, 금속 마감을 정교하게 다시 제작했습니다. 클립보드는 겹친 종이와 완료 배지, 랜딩페이지는 UI·버튼·커서의 깊이, 멤버십은 얇은 금속 카드·혜택 바우처·작은 등급 배지로 표현합니다. 현재 생성 기록과 파일 정보는 `docs/refined-service-art.json`에 있습니다.
- 3D 이미지 뒤 배경: `components/client/service-backgrounds.css`에서 전사 관리 = 남색 그라데이션·점, 홈페이지 = 블루그레이 그라데이션·격자, 랜딩페이지 = 슬레이트 블루 그라데이션·사선, 플랫폼 = 세이지 그라데이션·동심원, 멤버십 = 그레이지 그라데이션·세로 선으로 구분합니다. 부드러운 빛 번짐을 더하고, `/quote`의 카드·첫 화면과 `/client`의 카드·상세 이미지 영역에 동일한 배경을 사용합니다. 이미지와 기존 배치는 유지합니다.
- 파일:
  - `app/(quote)/quote/page.tsx`(메뉴)
  - `app/(quote)/quote/[slug]/page.tsx`(안내 페이지)
  - `app/(quote)/quote/quote.css`
  - `components/quote/` — `QuoteHeader` · `shared` · `PriceLines`
- 머리말은 사이트 머리말(`components/Header.tsx`)과 같은 모양이고, 메뉴만 견적서 목차입니다.
  - 묶음에 마우스를 올리면 서비스 목록이 흰 바탕으로 펼쳐집니다.
  - 휴대폰 전체 메뉴도 흰 바탕입니다.
- 연결:
  - [자세히 보기]와 '고객 전용'은 고객 전용 페이지(`/client`, 비밀번호)로 갑니다.
  - [PDF 받기]는 `public/documents/haram-service-quotation.pdf`를 내려받습니다.
- 머리말 '고객 전용'과 고객 전용 페이지의 [견적서 보기]가 `/quote`로 옵니다. 모든 페이지는 검색 노출을 막고(noindex) 사이트맵에 넣지 않습니다.
- 금액 · 문구를 바꿀 때:
  1. 견적서 저장소(haram-service-quote)의 `data.ts`를 고칩니다.
  2. 그 파일을 `lib/quote-data.ts`에 그대로 복사합니다. 맨 위 '사본' 안내 주석은 남깁니다.
  3. 견적서 저장소에서 `npm run pdf`로 PDF를 다시 만듭니다.
  4. 만든 PDF를 `public/documents/haram-service-quotation.pdf`에 덮어씁니다.
