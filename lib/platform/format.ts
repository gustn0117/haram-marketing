/* 웨딩홀 플랫폼 — 숫자 · 날짜 · 이름표 (서버와 화면 어디서든 써도 되는 값만) */

import type { ChannelKind, ChannelStatus, DataMode, HallMenu, RankSurface, ScheduleKind, ScheduleStatus, TargetKind } from "./types";

export const num = (value: number) => value.toLocaleString("ko-KR");

/** 'YYYY-MM-DD' → '11.25' */
export function dayLabel(day: string) {
  const [, month, date] = day.split("-");
  return `${Number(month)}.${Number(date)}`;
}

/** 'YYYY-MM' → '2026년 10월' */
export function monthLabel(month: string) {
  const [year, value] = month.split("-");
  return `${year}년 ${Number(value)}월`;
}

/** 'YYYY-MM-DD' → '2026.6.1' */
export function dateLabel(day: string) {
  const [year, month, date] = day.split("-");
  return `${year}.${Number(month)}.${Number(date)}`;
}

const stampFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** ISO 시각 → '11월 25일 09:33' (한국 시간) */
export const stampLabel = (iso: string) => stampFormat.format(new Date(iso));

/** ISO 시각 → '4분 전' · '3시간 전' · '어제' · '11월 20일 09:33' */
export function timeAgo(iso: string, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "방금";
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  if (hours < 48) return "어제";
  return stampLabel(iso);
}

/** 앞 기간 대비 증감(%) — 앞 기간이 0이면 비교하지 않음 */
export const percentChange = (current: number, previous: number) =>
  previous > 0 ? Math.round(((current - previous) / previous) * 1000) / 10 : null;

/** 주소 표시 — https:// 와 끝의 / 를 뺌 */
export const displayUrl = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

export const SURFACE_LABEL: Record<RankSurface, string> = {
  integrated: "통합검색",
  blog: "블로그",
  place: "플레이스",
  cafe: "카페",
};

/** 상단 노출을 적는 검색 영역 — 이 순서대로 고르는 칸에 나옴 */
export const TOP_SURFACES: RankSurface[] = ["integrated", "blog", "cafe", "place"];

/** 일정 하나에 넣는 상단 노출 검색어 줄 수 */
export const TOP_ROWS = 3;

/** 상단 노출 카드에 붙이는 마케팅 프로그램 순위의 영역 — 결과 글 종류를 따름 (블로그 글이면 블로그 탭 순위) */
export const TOP_RANK_SURFACE: Partial<Record<ScheduleKind, RankSurface>> = { blog: "blog", cafe: "cafe", place: "place" };

/** 검색어 견주기 — 앞뒤 · 겹친 빈칸과 대소문자는 무시, 붙여 쓴 검색어는 다른 검색어 */
export const keywordKey = (keyword: string) => keyword.trim().replace(/\s+/g, " ").toLowerCase();

/** 순위를 찾는 열쇠 — 영역 + 검색어(keywordKey) */
export const topRankKey = (keyword: string, surface: RankSurface) => `${surface}:${keywordKey(keyword)}`;

/** 실시간 순위 주소의 토큰 — PC 프로그램이 키워드마다 만드는 공개 주소 (/monitor 와 같은 규칙) */
export const RANK_FEED_TOKEN = /^[A-Za-z0-9_-]{22,64}$/;

/** 웨딩홀 하나에 붙이는 실시간 순위 주소 수 */
export const MAX_RANK_FEEDS = 20;

/** 붙여 넣은 글(위젯 코드 · 순위 주소 · 토큰)에서 토큰만 — 붙여 넣은 차례대로, 겹치면 한 번 */
export function rankFeedTokens(text: string): string[] {
  const found: string[] = [];
  const add = (token: string | undefined) => {
    if (token && RANK_FEED_TOKEN.test(token) && !found.includes(token)) found.push(token);
  };
  for (const match of text.matchAll(/data-haram-rank\s*=\s*["']?([A-Za-z0-9_-]+)|\/(?:ranks|embed)\/([A-Za-z0-9_-]+)/g)) add(match[1] ?? match[2]);
  for (const word of text.split(/[\s,;"'<>]+/)) add(word);
  return found.slice(0, MAX_RANK_FEEDS);
}

/** 네이버에서 그 검색어의 그 영역 결과를 여는 주소 (휴대폰은 네이버가 모바일 검색으로 넘김) */
export function naverSearchUrl(keyword: string, surface: RankSurface) {
  const query = encodeURIComponent(keyword);
  if (surface === "blog") return `https://search.naver.com/search.naver?ssc=tab.blog.all&query=${query}`;
  if (surface === "cafe") return `https://search.naver.com/search.naver?ssc=tab.cafe.all&query=${query}`;
  if (surface === "place") return `https://map.naver.com/p/search/${query}`;
  return `https://search.naver.com/search.naver?query=${query}`;
}

export const CHANNEL_LABEL: Record<ChannelKind, string> = {
  homepage: "홈페이지",
  blog: "블로그",
  place: "플레이스",
  instagram: "인스타그램",
};

export const STATUS_LABEL: Record<ChannelStatus, string> = {
  collecting: "수집 중",
  pending: "확인 중",
  manual: "직접 입력",
  planned: "연동 전",
};

/** 마케팅 일정 종류 — 이 순서대로 거르기 · 고르는 칸에 나옴 */
export const SCHEDULE_KIND_LABEL: Record<ScheduleKind, string> = {
  blog: "블로그",
  cafe: "카페",
  instagram: "인스타그램",
  place: "플레이스",
  homepage: "홈페이지",
  shoot: "촬영",
  meeting: "미팅",
  report: "리포트",
  etc: "기타",
};

export const SCHEDULE_KINDS = Object.keys(SCHEDULE_KIND_LABEL) as ScheduleKind[];

/** 월 목표를 정하는 일정 종류 — 이 순서대로 목표 칸 · '이번 달 진행'에 나옴 */
export const TARGET_KINDS: TargetKind[] = ["blog", "cafe", "instagram", "place", "homepage", "shoot"];

export const SCHEDULE_STATUS_LABEL: Record<ScheduleStatus, string> = {
  planned: "예정",
  done: "완료",
};

/** 채널 종류마다 보여 주는 숫자 — 홈페이지는 방문 자료에서 계산, 나머지는 하람이 넣은 값(연동하면 마케팅 프로그램) */
export const CHANNEL_METRICS: Record<ChannelKind, { key: string; label: string; unit: string }[]> = {
  homepage: [
    { key: "visits30", label: "최근 30일 방문", unit: "회" },
    { key: "pageviews30", label: "페이지뷰", unit: "회" },
  ],
  blog: [
    { key: "yesterday", label: "어제 방문자", unit: "명" },
    { key: "neighbors", label: "이웃", unit: "명" },
    { key: "posts30", label: "최근 30일 발행", unit: "건" },
  ],
  place: [
    { key: "visitorReviews", label: "방문자 리뷰", unit: "개" },
    { key: "blogReviews", label: "블로그 리뷰", unit: "개" },
    { key: "views", label: "조회수", unit: "회" },
  ],
  instagram: [
    { key: "followers", label: "팔로워", unit: "명" },
    { key: "reach", label: "게시물 도달", unit: "회" },
    { key: "reactions", label: "반응", unit: "회" },
  ],
};

export const CHANNEL_KINDS = Object.keys(CHANNEL_LABEL) as ChannelKind[];

/** 채널 등록할 때 기본 이름 */
export const CHANNEL_DEFAULT_NAME: Record<ChannelKind, string> = {
  homepage: "웨딩홀 홈페이지",
  blog: "네이버 블로그",
  place: "네이버 플레이스",
  instagram: "인스타그램",
};

export const CHANNEL_STATUSES = Object.keys(STATUS_LABEL) as ChannelStatus[];

/** 순위를 확인하는 영역 — 하람 화면에서 고르는 순서 (카페는 자료를 붙일 때 추가) */
export const RANK_SURFACES: RankSurface[] = ["integrated", "blog", "place"];

/** 웨딩홀 화면 메뉴 이름 */
export const MENU_LABEL: Record<HallMenu, string> = {
  schedule: "마케팅 일정",
  keywords: "키워드 순위",
  traffic: "방문 분석",
  channels: "채널 관리",
  reports: "월간 리포트",
};

export const HALL_MENUS = Object.keys(MENU_LABEL) as HallMenu[];

export const DATA_MODE_LABEL: Record<DataMode, string> = {
  sample: "샘플 숫자",
  pending: "연동 전",
};

/** 계약 서비스 고르는 칸 (그 밖의 서비스는 직접 입력) */
export const SERVICE_OPTIONS = [
  "인스타그램 관리 대행",
  "블로그 관리 대행",
  "블로그·카페 포스팅",
  "플레이스 마케팅",
  "홈페이지 제작",
  "랜딩페이지 제작",
  "CRM·ERP 관리 프로그램",
  "웨딩박람회 플랫폼 제작",
  "멤버십 프로그램 제작",
];

/** 파일 크기 — '2.4MB' · '820KB' */
export function sizeLabel(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
  return `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

/** 'YYYY-MM-DD' → '12월 5일' */
export function dayMonthLabel(day: string) {
  const [, month, date] = day.split("-");
  return `${Number(month)}월 ${Number(date)}일`;
}
