/* 웨딩홀 플랫폼 자료 모양 — 화면은 이 모양만 압니다.
   하람이 관리 화면에서 넣은 값은 lib/platform/store.ts(파일 저장), 순위 · 방문 숫자는 아직 샘플(lib/platform/sample.ts)이고
   웨딩홀 화면용으로 고르는 일은 lib/platform/data.ts 가 합니다.
   ...Record 모양은 하람만 보는 원본(비밀번호 해시 · 내부 메모 포함)이라 웨딩홀 화면에 그대로 내리지 않습니다. */

export type Role = "hall" | "admin";

/** 로그인한 사람 — 화면에 내려가도 되는 값만 (비밀번호는 넣지 않음) */
export type Viewer = {
  accountId: string;
  role: Role;
  /** 웨딩홀 이름 또는 '하람마케팅' */
  name: string;
  /** 웨딩홀 계정이면 그 웨딩홀, 하람 계정이면 null */
  hallId: string | null;
};

/** 계약한 웨딩홀 — 하람이 계정(아이디 · 비밀번호)을 발급 */
export type Hall = {
  id: string;
  name: string;
  region: string;
  /** 하람이 발급한 로그인 아이디 */
  loginId: string;
  /** 계약한 서비스 이름 */
  services: string[];
  /** YYYY-MM-DD */
  contractStart: string;
  contractEnd: string | null;
  /** 하람 담당자 */
  manager: string;
  /** paused = 계약 종료 · 로그인 중지 */
  status: "active" | "paused";
  /** 마케팅 프로그램(PC 순위 프로그램 ranktracker)의 광고주 번호 — 연동 전이면 null */
  trackerClientId: number | null;
  /** 웨딩홀 로고 — 크기별 파일 이름 앞부분(…-32.webp ~ …-192.webp). 없으면 이름 첫 글자 */
  logo?: string;
  /** '담당자에게 전화하기' 번호 — 비어 있으면 하람 기본 번호 */
  managerPhone?: string;
  /** 웨딩홀 CRM · ERP 주소 — 웨딩홀 화면 머리 · 바로가기의 'CRM · ERP' (빈 글자면 안 보임) */
  crmUrl: string;
  /** 담당 매니저 직함 · 이메일 · 카카오톡 주소 (빈 글자면 안 보임) — 웨딩홀 화면 '담당 매니저' 카드 */
  managerTitle: string;
  managerEmail: string;
  managerKakao: string;
  /** 담당 매니저 사진 — 크기별 파일 이름 앞부분(로고와 같은 방식). 없으면 이름 첫 글자 */
  managerPhoto?: string;
  /** 일정 종류별 월 목표 건수 — 웨딩홀 화면 '이번 달 진행' (없는 종류는 목표 없음) */
  targets: Partial<Record<TargetKind, number>>;
};

/** 웨딩홀 화면 메뉴 (개요는 늘 보임) */
export type HallMenu = "schedule" | "keywords" | "traffic" | "channels" | "reports";

/** 숫자 자료 — sample = 시연용 샘플 숫자 · pending = 연동 전(숫자 없이 '연동 전'으로 표시). 마케팅 프로그램을 연동하면 실제 숫자 */
export type DataMode = "sample" | "pending";

/** 웨딩홀 화면 구성 — 하람이 웨딩홀마다 정합니다 */
export type HallSettings = {
  menus: Record<HallMenu, boolean>;
  /** 키워드 순위 숫자 */
  rankData: DataMode;
  /** 홈페이지 방문 숫자 */
  trafficData: DataMode;
  /** 채널 숫자 (블로그 · 플레이스 · 인스타그램) */
  channelData: DataMode;
  /** 실시간 영역 (지금 방문 · 순위 확인) */
  live: boolean;
  /** 월 검색량 보이기 */
  searchVolume: boolean;
  /** 웨딩홀이 채널 관리에서 링크 등록을 요청할 수 있음 */
  linkRequests: boolean;
};

/** 하람만 보는 웨딩홀 원본 — 웨딩홀 화면에는 Hall 모양만 내려갑니다 */
export type HallRecord = Hall & {
  /** scrypt 해시. null = 아직 바꾸지 않은 샘플 비밀번호(1234) */
  passwordHash: string | null;
  /** 비밀번호를 바꾸거나 '모든 기기에서 로그아웃'하면 1 올라가고, 그 전 로그인은 끊깁니다 */
  sessionVersion: number;
  /** 실시간 순위 주소 — PC 프로그램에서 [API 꺼내기 → 공개 시작]한 키워드의 토큰. 웨딩홀 화면에는 토큰 대신 순위만 나감 */
  rankFeeds: string[];
  /** 계약 금액 메모 — 웨딩홀 화면에 보이지 않음 */
  fee: string;
  /** 내부 메모 — 웨딩홀 화면에 보이지 않음 */
  memo: string;
  settings: HallSettings;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
};

export type ChannelKind = "homepage" | "blog" | "place" | "instagram";

/** collecting = 숫자를 모으는 중 · pending = 등록 뒤 확인 중 · manual = 직접 입력 · planned = 연동 전 */
export type ChannelStatus = "collecting" | "pending" | "manual" | "planned";

export type Metric = {
  label: string;
  /** null = 아직 숫자 없음 (note 로 이유 표시) */
  value: number | null;
  unit?: string;
  note?: string;
};

/** 채널 원본 — 숫자는 하람이 직접 넣은 값(홈페이지 방문은 방문 자료에서 계산) */
export type ChannelRecord = {
  id: string;
  hallId: string;
  kind: ChannelKind;
  label: string;
  url: string;
  status: ChannelStatus;
  /** CHANNEL_METRICS 의 key → 값 (null = 아직 없음) */
  values: Record<string, number | null>;
  /** 숫자를 마지막으로 고친 ISO 시각 */
  updatedAt: string | null;
  /** hall = 웨딩홀이 등록 요청 · admin = 하람이 등록 */
  from: "hall" | "admin";
  order: number;
  createdAt: string;
};

/** 웨딩홀이 등록한 링크 하나 (홈페이지 · 블로그 · 플레이스 · 인스타그램) */
export type Channel = {
  id: string;
  kind: ChannelKind;
  label: string;
  url: string;
  status: ChannelStatus;
  metrics: Metric[];
  /** ISO 시각, 아직 숫자가 없으면 null */
  updatedAt: string | null;
};

/** 순위를 보는 네이버 검색 영역 */
export type RankSurface = "integrated" | "blog" | "place" | "cafe";

/** rank null = 확인한 범위 안에 없음 (순위 밖) */
export type RankPoint = { day: string; rank: number | null };

/** 키워드 원본 — 하람이 웨딩홀마다 정함 */
export type KeywordRecord = {
  id: string;
  hallId: string;
  keyword: string;
  /** 순위를 확인하는 검색 영역 */
  surfaces: RankSurface[];
  /** 추이 · 표에 쓰는 대표 영역 (surfaces 중 하나) */
  primary: RankSurface;
  monthlySearches: number | null;
  /** 웨딩홀 화면에 보이기 */
  visible: boolean;
  order: number;
  createdAt: string;
};

export type KeywordRow = {
  id: string;
  keyword: string;
  /** 월 검색량 (PC + 모바일) */
  monthlySearches: number | null;
  /** 영역별 지금 순위 — 값이 없으면 확인하지 않는 영역, null 이면 순위 밖 */
  ranks: Partial<Record<RankSurface, number | null>>;
  /** 7일 전보다 오른 계단 수 (+ 오름 · − 내림) */
  change7d: number | null;
  /** 추이를 보여 줄 대표 영역 */
  primary: RankSurface;
  /** 대표 영역의 최근 30일 */
  history: RankPoint[];
};

export type DayValue = { day: string; value: number };

export type Traffic = {
  days: number;
  visits: DayValue[];
  totalVisits: number;
  pageviews: number;
  /** 바로 앞 같은 길이 기간의 방문 수 */
  previousVisits: number;
  /** 바로 앞 같은 길이 기간의 하루 방문 (비교 선) */
  previousSeries: DayValue[];
  previousPageviews: number;
  /** previous = 바로 앞 같은 길이 기간 */
  sources: { label: string; value: number; previous: number }[];
  pages: { path: string; title: string; views: number; previous: number }[];
  /** 기기별 방문 */
  devices: { label: string; value: number }[];
  /** 요일(0 = 일요일) × 시간(0 ~ 23시) 평균 방문 */
  heat: number[][];
};

/** 리포트 원본 — 공개일(publishAt)부터 웨딩홀 화면에 보입니다 */
export type ReportRecord = {
  id: string;
  hallId: string;
  /** 리포트 대상 달 YYYY-MM */
  month: string;
  /** 웨딩홀에 보이기 시작하는 날 YYYY-MM-DD (한국 시간) */
  publishAt: string;
  /** 공개일 전에도 '준비 중'으로 보여 줄지 */
  showBefore: boolean;
  summary: string;
  /** 핵심 숫자 (최대 4개) */
  highlights: { label: string; value: string }[];
  /** 올린 PDF — stored 는 서버 파일 이름 */
  file: { name: string; size: number; stored: string } | null;
  /** PDF 대신 여는 주소 (없으면 빈 글자) */
  link: string;
  createdAt: string;
  updatedAt: string;
};

/** 웨딩홀 화면의 리포트 — 공개됐거나(ready) 준비 중으로 보이는(preparing) 것만 */
export type Report = {
  id: string;
  /** YYYY-MM */
  month: string;
  status: "ready" | "preparing";
  publishAt: string;
  summary: string;
  highlights: { label: string; value: string }[];
  /** 받을 PDF가 있으면 파일 이름 · 크기 · 받는 주소 */
  file: { name: string; size: number; href: string } | null;
  link: string;
};

/** 웨딩홀 화면 공지 — hallId null 이면 모든 웨딩홀 */
export type NoticeRecord = {
  id: string;
  hallId: string | null;
  text: string;
  /** YYYY-MM-DD부터 */
  from: string;
  /** YYYY-MM-DD까지 (null = 내릴 때까지) */
  until: string | null;
  createdAt: string;
  updatedAt: string;
};

/** 하람 계정 · 기본값 */
export type AdminRecord = {
  /** 하람 계정 아이디 — '설정'에서 바꿈 (저장 전에는 haram) */
  loginId: string;
  /** scrypt 해시. null = 서버 환경변수 ADMIN_PASSWORD (없으면 1234) */
  passwordHash: string | null;
  sessionVersion: number;
  /** 웨딩홀 화면 '담당자에게 전화하기' 기본 번호 (빈 글자 = 회사 대표 번호) */
  phone: string;
  /** 새 웨딩홀을 만들 때 쓰는 화면 구성 */
  defaults: HallSettings;
  lastLoginAt: string | null;
};

/** 자료마다 마지막으로 가져온 시각 */
export type Freshness = {
  label: string;
  source: string;
  /** ISO 시각, 연동 전이면 null */
  at: string | null;
};

/** 마케팅 일정 종류 */
export type ScheduleKind = "blog" | "cafe" | "instagram" | "place" | "homepage" | "shoot" | "meeting" | "report" | "etc";

/** planned = 예정 · done = 완료 */
export type ScheduleStatus = "planned" | "done";

/** 월 목표를 정하는 일정 종류 (미팅 · 리포트 · 기타는 빼고) */
export type TargetKind = Extract<ScheduleKind, "blog" | "cafe" | "instagram" | "place" | "homepage" | "shoot">;

/** 상단 노출 — 결과 글이 네이버 검색 위쪽에 나오는 검색어 하나 (순위 숫자는 여기 두지 않고 마케팅 프로그램 자료에서 붙임 — TopRank) */
export type TopKeyword = { keyword: string; surface: RankSurface };

/** 상단 노출 검색어의 마케팅 프로그램 순위 — rank null 이면 확인한 범위 안에 없음(순위 밖), at 은 확인한 ISO 시각,
   live 는 PC 의 실시간 추적(10분 간격 등)이 지금 이 검색어를 확인하고 있는 순위 */
export type TopRank = { rank: number | null; at: string; live: boolean };

/** 하람이 웨딩홀마다 넣는 마케팅 일정 하나 — 웨딩홀 화면에 그대로 보입니다(내부 메모 칸은 두지 않음) */
export type ScheduleItem = {
  id: string;
  hallId: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM, 시간을 정하지 않은 일정은 null */
  time: string | null;
  kind: ScheduleKind;
  title: string;
  /** 웨딩홀에 보이는 설명 (없으면 빈 글자) */
  note: string;
  /** 결과 링크 — 올린 글 · 게시물 주소 (없으면 빈 글자) */
  link: string;
  /** 결과 글 제목 — 상단 노출을 넣을 때 네이버 블로그 글이면 글 제목을 가져와 둠 (없으면 빈 글자) */
  linkTitle: string;
  /** 상단 노출 검색어 (최대 3개, 없으면 빈 배열) */
  top: TopKeyword[];
  /** 상단 노출을 확인한 ISO 시각 — 검색어를 넣거나 바꿀 때 저장 (없으면 null) */
  topAt: string | null;
  status: ScheduleStatus;
  /** ISO 시각 */
  createdAt: string;
  updatedAt: string;
};

/* ── 실시간 (홈페이지 방문 · 순위 확인) — 화면이 5초마다 /api/platform/live 로 다시 받습니다 ── */

export type LiveVisit = {
  id: string;
  /** 방문 시작 ISO 시각 */
  at: string;
  source: string;
  /** 처음 본 페이지 */
  page: string;
  device: string;
  /** 지금까지 본 페이지 수 */
  pages: number;
};

export type LiveCheck = {
  keywordId: string;
  keyword: string;
  surface: RankSurface;
  rank: number | null;
  /** 확인을 마친 ISO 시각 */
  at: string;
};

export type LiveSnapshot = {
  /** 서버가 값을 만든 ISO 시각 */
  at: string;
  /** 보여 주는 부분 — 방문(홈페이지 방문 숫자가 샘플일 때) · 순위 확인(순위 숫자가 샘플일 때) */
  parts: { visits: boolean; ranks: boolean };
  /** 지금 방문 중 (최근 15분 안에 들어와 아직 머무는 방문) */
  online: number;
  devices: { label: string; value: number }[];
  /** 오늘(한국 시간 0시부터) 방문 · 페이지뷰 */
  todayVisits: number;
  todayPageviews: number;
  /** 최근 30분 분당 방문 — 오래된 분부터 지금 분까지 */
  minutes: number[];
  /** 최근 방문 (최신 먼저) */
  visits: LiveVisit[];
  /** 지금 확인 중인 키워드 */
  checking: { keywordId: string; keyword: string; surface: RankSurface; startedAt: string; seconds: number; next: string | null } | null;
  /** 최근에 확인을 마친 키워드 (최신 먼저) */
  checks: LiveCheck[];
  /** 키워드 번호 → 마지막 확인 ISO 시각 */
  checkedAt: Record<string, string>;
};

/** 저장 파일 하나에 든 전부 (lib/platform/store.ts) — 마케팅 일정은 따로 platform-schedule.json */
export type PlatformData = {
  admin: AdminRecord;
  halls: HallRecord[];
  channels: ChannelRecord[];
  keywords: KeywordRecord[];
  reports: ReportRecord[];
  notices: NoticeRecord[];
};
