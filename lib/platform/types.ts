/* 웨딩홀 플랫폼 자료 모양 — 화면은 이 모양만 압니다.
   지금은 lib/platform/sample.ts 의 샘플이 채우고, 실제 출처를 붙일 때는 lib/platform/data.ts 만 바꿉니다. */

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
  /** PC 순위 프로그램(ranktracker)의 광고주 번호 — 연결 전이면 null */
  trackerClientId: number | null;
  /** 웨딩홀 로고(동그란 그림) 경로 — 없으면 이름 첫 글자 */
  logo?: string;
};

export type ChannelKind = "homepage" | "blog" | "place" | "instagram";

/** collecting = 숫자를 모으는 중 · pending = 등록 뒤 확인 중 · manual = 직접 입력 · planned = 연동 예정 */
export type ChannelStatus = "collecting" | "pending" | "manual" | "planned";

export type Metric = {
  label: string;
  /** null = 아직 숫자 없음 (note 로 이유 표시) */
  value: number | null;
  unit?: string;
  note?: string;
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

export type Report = {
  /** YYYY-MM */
  month: string;
  status: "ready" | "preparing";
  summary: string;
};

/** 자료마다 마지막으로 가져온 시각 */
export type Freshness = {
  label: string;
  source: string;
  /** ISO 시각, 연결 전이면 null */
  at: string | null;
};

/** 마케팅 일정 종류 */
export type ScheduleKind = "blog" | "cafe" | "instagram" | "place" | "homepage" | "shoot" | "meeting" | "report" | "etc";

/** planned = 예정 · done = 완료 */
export type ScheduleStatus = "planned" | "done";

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
