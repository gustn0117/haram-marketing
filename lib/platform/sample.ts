import "server-only";
import { num } from "./format";
import { isDay, shiftMonth } from "./calendar";
import type {
  Channel,
  ChannelKind,
  DayValue,
  Freshness,
  Hall,
  KeywordRow,
  LiveSnapshot,
  RankPoint,
  RankSurface,
  Report,
  ScheduleItem,
  ScheduleKind,
  Traffic,
} from "./types";

/* 샘플 자료 — 틀 단계에서 화면을 채우는 값입니다. 숫자는 실제 수치가 아닙니다.
   (아르떼벨라는 실제 웨딩홀이라 이름 · 로고 · 채널 주소는 실제 값이고, 숫자만 샘플입니다.)
   날짜는 오늘(한국 시간)을 기준으로 만들어 언제 열어도 최근 기간처럼 보입니다.
   숫자는 웨딩홀마다 고정된 난수로 만들어 새로고침해도 바뀌지 않습니다. */

export const SAMPLE_HALLS: Hall[] = [
  {
    id: "hall-1",
    name: "샘플 웨딩홀",
    region: "수원",
    loginId: "sample",
    services: ["인스타그램 관리 대행", "블로그 관리 대행", "플레이스 마케팅", "홈페이지 제작"],
    contractStart: "2026-06-01",
    contractEnd: null,
    manager: "하람 담당자",
    status: "active",
    trackerClientId: null,
  },
  {
    id: "hall-2",
    name: "샘플 컨벤션",
    region: "평택",
    loginId: "sample2",
    services: ["블로그·카페 포스팅", "플레이스 마케팅"],
    contractStart: "2026-09-01",
    contractEnd: "2027-08-31",
    manager: "하람 담당자",
    status: "active",
    trackerClientId: null,
  },
  {
    id: "hall-3",
    name: "샘플 가든홀",
    region: "천안",
    loginId: "sample3",
    services: ["인스타그램 관리 대행"],
    contractStart: "2026-03-01",
    contractEnd: "2026-10-31",
    manager: "하람 담당자",
    status: "paused",
    trackerClientId: null,
  },
  {
    // 실제 웨딩홀 — 계약 서비스 · 기간은 임시 값(하람이 확인 후 고침)
    id: "hall-artebella",
    name: "아르떼벨라",
    region: "동탄",
    loginId: "artebella",
    services: ["블로그 관리 대행", "인스타그램 관리 대행", "플레이스 마케팅"],
    contractStart: "2026-09-01",
    contractEnd: null,
    manager: "하람 담당자",
    status: "active",
    trackerClientId: null,
    logo: "/images/platform/halls/artebella.png",
  },
];

const DAY = 86_400_000;
const KST = 9 * 3_600_000;

/** 오늘(한국 시간)에서 offset 일 전 — 'YYYY-MM-DD' */
const kstDay = (offset: number) => new Date(Date.now() + KST - offset * DAY).toISOString().slice(0, 10);

/** 오늘까지 n일 */
const lastDays = (n: number) => Array.from({ length: n }, (_, i) => kstDay(n - 1 - i));

/** 지금에서 minutes 분 전 — ISO 시각 */
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

/** 고정 난수 (mulberry32) — 같은 글자면 같은 순서의 0~1 값 */
function seeded(text: string) {
  let seed = 2166136261;
  for (let i = 0; i < text.length; i++) seed = Math.imul(seed ^ text.charCodeAt(i), 16777619);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ── 홈페이지 방문 ── */

const TRAFFIC_PROFILE: Record<string, { base: number; growth: number }> = {
  "hall-1": { base: 128, growth: 0.22 },
  "hall-2": { base: 71, growth: 0.12 },
  "hall-3": { base: 38, growth: 0 },
  "hall-artebella": { base: 152, growth: 0.18 },
};

/** 요일별 비율 (일 ~ 토) — 주말에 웨딩홀을 많이 찾아보는 흐름 */
const WEEKDAY = [1.32, 0.9, 0.86, 0.88, 0.92, 1.05, 1.38];

const SOURCES: [string, number][] = [
  ["네이버 검색", 0.41],
  ["네이버 블로그", 0.18],
  ["인스타그램", 0.14],
  ["직접 방문", 0.12],
  ["구글 검색", 0.09],
  ["기타", 0.06],
];

const PAGES: [string, string, number][] = [
  ["/", "첫 화면", 0.34],
  ["/hall", "홀 안내", 0.19],
  ["/gallery", "웨딩 갤러리", 0.16],
  ["/dining", "식사 안내", 0.12],
  ["/reservation", "상담 예약", 0.1],
  ["/location", "오시는 길", 0.09],
];

/** 시간대별 비율 (0 ~ 23시, 한국 시간) — 점심과 밤 9시 앞뒤에 많이 찾아봄 */
const HOURLY = [0.32, 0.2, 0.12, 0.08, 0.07, 0.1, 0.2, 0.42, 0.66, 0.84, 0.95, 1.02, 1.22, 1.16, 1.0, 0.97, 1.0, 1.06, 1.14, 1.32, 1.5, 1.62, 1.4, 0.9];
const HOURLY_SUM = HOURLY.reduce((sum, value) => sum + value, 0);

const DEVICES: [string, number][] = [
  ["모바일", 0.74],
  ["PC", 0.23],
  ["태블릿", 0.03],
];

const total = (items: DayValue[]) => items.reduce((sum, item) => sum + item.value, 0);
const normalize = (values: number[]) => {
  const sum = values.reduce((acc, value) => acc + value, 0) || 1;
  return values.map((value) => value / sum);
};

/** 최근 180일 하루 방문 — 어제까지 (오늘은 실시간 영역에서 지금까지 숫자로 보여 줌) */
function visitSeries(hallId: string): DayValue[] {
  const profile = TRAFFIC_PROFILE[hallId] ?? { base: 40, growth: 0 };
  const random = seeded(`visits:${hallId}`);
  const days = lastDays(181).slice(0, -1);
  return days.map((day, i) => {
    const trend = 1 + profile.growth * (i / (days.length - 1));
    const weekday = WEEKDAY[new Date(`${day}T00:00:00Z`).getUTCDay()];
    return { day, value: Math.round(profile.base * trend * weekday * (0.84 + random() * 0.32)) };
  });
}

/** 합계를 비율대로 나눔 — 반올림 차이는 마지막 칸이 받음 */
function split(total: number, shares: number[]) {
  const parts = shares.map((share) => Math.round(total * share));
  parts[parts.length - 1] = total - parts.slice(0, -1).reduce((sum, value) => sum + value, 0);
  return parts;
}

export function sampleTraffic(hallId: string, days: number): Traffic {
  const series = visitSeries(hallId);
  const random = seeded(`traffic:${hallId}:${days}`);
  const visits = series.slice(-days);
  const previousSeries = series.slice(-days * 2, -days);
  const totalVisits = total(visits);
  const previousVisits = total(previousSeries);
  const pageviews = Math.round(totalVisits * 2.6);
  const previousPageviews = Math.round(previousVisits * (2.45 + random() * 0.2));
  /** 앞 기간 비율은 조금씩 다르게 */
  const shifted = (shares: number[]) => normalize(shares.map((share) => share * (0.82 + random() * 0.36)));
  const sourceShares = SOURCES.map(([, share]) => share);
  const pageShares = PAGES.map(([, , share]) => share);
  const sourceValues = split(totalVisits, sourceShares);
  const sourcePrevious = split(previousVisits, shifted(sourceShares));
  const pageValues = split(pageviews, pageShares);
  const pagePrevious = split(previousPageviews, shifted(pageShares));
  const deviceValues = split(totalVisits, DEVICES.map(([, share]) => share));
  const daily = totalVisits / days;
  return {
    days,
    visits,
    totalVisits,
    pageviews,
    previousVisits,
    previousSeries,
    previousPageviews,
    sources: SOURCES.map(([label], i) => ({ label, value: sourceValues[i], previous: sourcePrevious[i] })),
    pages: PAGES.map(([path, title], i) => ({ path, title, views: pageValues[i], previous: pagePrevious[i] })),
    devices: DEVICES.map(([label], i) => ({ label, value: deviceValues[i] })),
    heat: WEEKDAY.map((weekday) =>
      HOURLY.map((hour) => Math.round(((daily * weekday * hour) / HOURLY_SUM) * (0.8 + random() * 0.4) * 10) / 10),
    ),
  };
}

/* ── 키워드 순위 ── */

type KeywordSeed = {
  keyword: string;
  searches: number;
  ranks: Partial<Record<RankSurface, number | null>>;
  /** 7일 전보다 오른 계단 수 */
  change: number;
  primary?: RankSurface;
};

const KEYWORDS: Record<string, KeywordSeed[]> = {
  "hall-1": [
    { keyword: "수원 웨딩홀", searches: 8900, ranks: { integrated: 4, blog: 6, place: 3 }, change: 2 },
    { keyword: "수원 결혼식장", searches: 3100, ranks: { integrated: 7, blog: 9, place: 5 }, change: -1 },
    { keyword: "영통 웨딩홀", searches: 1450, ranks: { integrated: 2, blog: 3, place: 1 }, change: 1 },
    { keyword: "광교 웨딩홀", searches: 2300, ranks: { integrated: 11, blog: 14, place: 8 }, change: 3 },
    { keyword: "수원 스몰웨딩", searches: 720, ranks: { integrated: 5, blog: 4 }, change: 0 },
    { keyword: "수원 웨딩홀 추천", searches: 1900, ranks: { integrated: 9, blog: 12, place: null }, change: 0 },
    { keyword: "수원 상견례 장소", searches: 1100, ranks: { integrated: 18, blog: 21, place: 12 }, change: -4 },
    { keyword: "수원 돌잔치 장소", searches: 980, ranks: { integrated: null, blog: 22, place: 15 }, change: 4, primary: "blog" },
  ],
  "hall-2": [
    { keyword: "평택 웨딩홀", searches: 5400, ranks: { integrated: 6, blog: 8, place: 4 }, change: 1 },
    { keyword: "평택 결혼식장", searches: 2100, ranks: { integrated: 10, blog: 13, place: 7 }, change: -2 },
    { keyword: "평택 컨벤션", searches: 880, ranks: { integrated: 3, blog: 5, place: 2 }, change: 0 },
    { keyword: "송탄 웨딩홀", searches: 610, ranks: { integrated: 8, blog: 11 }, change: 2 },
    { keyword: "평택 돌잔치", searches: 1300, ranks: { integrated: 15, blog: 19, place: 9 }, change: 1 },
  ],
  "hall-artebella": [
    { keyword: "동탄 웨딩홀", searches: 7400, ranks: { integrated: 3, blog: 5, place: 2 }, change: 1 },
    { keyword: "동탄 결혼식장", searches: 2600, ranks: { integrated: 5, blog: 7, place: 3 }, change: 2 },
    { keyword: "아르떼벨라", searches: 1300, ranks: { integrated: 1, blog: 1, place: 1 }, change: 0 },
    { keyword: "화성 웨딩홀", searches: 3800, ranks: { integrated: 8, blog: 11, place: 6 }, change: -1 },
    { keyword: "동탄 웨딩홀 추천", searches: 1700, ranks: { integrated: 6, blog: 9, place: null }, change: 3 },
    { keyword: "동탄역 웨딩홀", searches: 900, ranks: { integrated: 4, blog: 6 }, change: 0 },
    { keyword: "동탄 상견례 장소", searches: 1200, ranks: { integrated: 14, blog: 17, place: 9 }, change: -3 },
    { keyword: "동탄 돌잔치 장소", searches: 1600, ranks: { integrated: null, blog: 19, place: 12 }, change: 2, primary: "blog" },
  ],
};

/** 최근 30일 순위 — 7일 전 순위에서 지금 순위로 이어지고, 그 앞은 조금씩 움직임. 30위 밖은 '순위 밖' */
function rankHistory(seedText: string, current: number, change: number): RankPoint[] {
  const random = seeded(seedText);
  const days = lastDays(30);
  const ranks: number[] = new Array(days.length);
  const last = days.length - 1;
  const weekAgo = Math.max(1, current + change);
  for (let i = 0; i <= 7; i++) ranks[last - i] = Math.round(current + (weekAgo - current) * (i / 7));
  for (let i = last - 8; i >= 0; i--) {
    const roll = random();
    ranks[i] = Math.max(1, ranks[i + 1] + (roll < 0.5 ? 0 : roll < 0.75 ? 1 : -1));
  }
  return days.map((day, i) => ({
    day,
    rank: ranks[i] > 30 || (i < last - 7 && ranks[i] >= 20 && random() < 0.15) ? null : ranks[i],
  }));
}

export function sampleKeywords(hallId: string): KeywordRow[] {
  return (KEYWORDS[hallId] ?? []).map((seed, i) => {
    const primary = seed.primary ?? "integrated";
    const current = seed.ranks[primary];
    return {
      id: `kw-${i + 1}`,
      keyword: seed.keyword,
      monthlySearches: seed.searches,
      ranks: seed.ranks,
      change7d: seed.change,
      primary,
      history: typeof current === "number" ? rankHistory(`rank:${hallId}:${seed.keyword}`, current, seed.change) : [],
    };
  });
}

/* ── 등록한 채널 ── */

export function sampleChannels(hallId: string): Channel[] {
  const visits = sampleTraffic(hallId, 30);
  const homepage = (id: string, url: string, label = "웨딩홀 홈페이지"): Channel => ({
    id,
    kind: "homepage",
    label,
    url,
    status: "collecting",
    metrics: [
      { label: "최근 30일 방문", value: visits.totalVisits, unit: "회" },
      { label: "페이지뷰", value: visits.pageviews, unit: "회" },
    ],
    updatedAt: minutesAgo(4),
  });

  if (hallId === "hall-1") {
    return [
      homepage("ch-1-home", "https://hall.example.com"),
      {
        id: "ch-1-blog",
        kind: "blog",
        label: "네이버 블로그",
        url: "https://blog.naver.com/sample_hall",
        status: "collecting",
        metrics: [
          { label: "어제 방문자", value: 312, unit: "명" },
          { label: "이웃", value: 1284, unit: "명" },
          { label: "최근 30일 발행", value: 12, unit: "건" },
        ],
        updatedAt: minutesAgo(9 * 60 + 10),
      },
      {
        id: "ch-1-place",
        kind: "place",
        label: "네이버 플레이스",
        url: "https://map.naver.com/p/entry/place/sample",
        status: "collecting",
        metrics: [
          { label: "방문자 리뷰", value: 1204, unit: "개" },
          { label: "블로그 리뷰", value: 386, unit: "개" },
          { label: "조회수", value: null, note: "직접 입력" },
        ],
        updatedAt: minutesAgo(6 * 60 + 5),
      },
      {
        id: "ch-1-insta",
        kind: "instagram",
        label: "인스타그램",
        url: "https://www.instagram.com/sample_hall",
        status: "planned",
        metrics: [
          { label: "게시물 도달", value: null, note: "연동 후" },
          { label: "반응", value: null, note: "연동 후" },
        ],
        updatedAt: null,
      },
    ];
  }

  if (hallId === "hall-2") {
    return [
      homepage("ch-2-home", "https://convention.example.com"),
      {
        id: "ch-2-blog",
        kind: "blog",
        label: "네이버 블로그",
        url: "https://blog.naver.com/sample_convention",
        status: "collecting",
        metrics: [
          { label: "어제 방문자", value: 147, unit: "명" },
          { label: "이웃", value: 516, unit: "명" },
          { label: "최근 30일 발행", value: 8, unit: "건" },
        ],
        updatedAt: minutesAgo(9 * 60 + 10),
      },
      {
        id: "ch-2-place",
        kind: "place",
        label: "네이버 플레이스",
        url: "https://map.naver.com/p/entry/place/sample2",
        status: "pending",
        metrics: [
          { label: "방문자 리뷰", value: null, note: "확인 중" },
          { label: "블로그 리뷰", value: null, note: "확인 중" },
        ],
        updatedAt: null,
      },
    ];
  }

  if (hallId === "hall-artebella") {
    return [
      homepage("ch-ab-home", "https://artebella.co.kr", "아르떼벨라 홈페이지"),
      {
        id: "ch-ab-blog",
        kind: "blog",
        label: "네이버 블로그",
        url: "https://blog.naver.com/ysho5858998",
        status: "collecting",
        metrics: [
          { label: "어제 방문자", value: 268, unit: "명" },
          { label: "이웃", value: 2140, unit: "명" },
          { label: "최근 30일 발행", value: 14, unit: "건" },
        ],
        updatedAt: minutesAgo(8 * 60 + 40),
      },
      {
        id: "ch-ab-place",
        kind: "place",
        label: "네이버 플레이스",
        url: "https://naver.me/FVFetj0k",
        status: "collecting",
        metrics: [
          { label: "방문자 리뷰", value: 932, unit: "개" },
          { label: "블로그 리뷰", value: 518, unit: "개" },
          { label: "조회수", value: null, note: "직접 입력" },
        ],
        updatedAt: minutesAgo(5 * 60 + 20),
      },
      {
        id: "ch-ab-insta",
        kind: "instagram",
        label: "인스타그램",
        url: "https://www.instagram.com/artebella_wedding",
        status: "planned",
        metrics: [
          { label: "게시물 도달", value: null, note: "연동 후" },
          { label: "반응", value: null, note: "연동 후" },
        ],
        updatedAt: null,
      },
    ];
  }

  if (hallId === "hall-3") {
    return [
      {
        id: "ch-3-insta",
        kind: "instagram",
        label: "인스타그램",
        url: "https://www.instagram.com/sample_garden",
        status: "planned",
        metrics: [
          { label: "게시물 도달", value: null, note: "연동 후" },
          { label: "반응", value: null, note: "연동 후" },
        ],
        updatedAt: null,
      },
    ];
  }

  return [];
}

/* ── 자료 기준 시각 ── */

const FRESHNESS: Record<ChannelKind, Omit<Freshness, "at"> & { minutes: number | null }> = {
  homepage: { label: "홈페이지 방문", source: "하람 방문 수집", minutes: 4 },
  blog: { label: "블로그 숫자", source: "네이버 블로그", minutes: 9 * 60 + 10 },
  place: { label: "플레이스 리뷰", source: "네이버 플레이스", minutes: 6 * 60 + 5 },
  instagram: { label: "인스타그램", source: "Meta 연동 전", minutes: null },
};

export function sampleFreshness(hallId: string): Freshness[] {
  const kinds = new Set(sampleChannels(hallId).map((channel) => channel.kind));
  const live = sampleLive(hallId);
  const rows: Freshness[] = [{ label: "키워드 순위", source: "PC 순위 프로그램", at: live.checks[0]?.at ?? minutesAgo(3 * 60 + 12) }];
  for (const kind of ["homepage", "blog", "place", "instagram"] as const) {
    if (!kinds.has(kind)) continue;
    const { minutes, ...row } = FRESHNESS[kind];
    const at = kind === "homepage" ? (live.visits[0]?.at ?? minutesAgo(minutes ?? 4)) : minutes === null ? null : minutesAgo(minutes);
    rows.push({ ...row, at });
  }
  return rows;
}

/* ── 월간 리포트 ── */

export function sampleReports(hallId: string): Report[] {
  const hall = SAMPLE_HALLS.find((item) => item.id === hallId);
  if (!hall) return [];
  const random = seeded(`reports:${hallId}`);
  const [year, month] = kstDay(0).split("-").map(Number);
  const first = hall.contractStart.slice(0, 7);
  const last = hall.contractEnd?.slice(0, 7) ?? "9999-12";
  const reports: Report[] = [];
  for (let i = 0; i < 6; i++) {
    const value = new Date(Date.UTC(year, month - 1 - i, 1)).toISOString().slice(0, 7);
    if (value < first || value > last) continue;
    if (i === 0) {
      if (hall.status === "active") reports.push({ month: value, status: "preparing", summary: "이번 달 리포트는 다음 달 초에 올립니다." });
      continue;
    }
    const visits = Math.round((TRAFFIC_PROFILE[hallId]?.base ?? 40) * 30 * (0.9 + random() * 0.3));
    const top10 = 2 + Math.floor(random() * 5);
    const posts = 6 + Math.floor(random() * 8);
    reports.push({ month: value, status: "ready", summary: `홈페이지 방문 ${num(visits)}회, 10위 안 키워드 ${top10}개, 블로그 발행 ${posts}건` });
  }
  return reports;
}

/* ── 마케팅 일정 — 일정 파일이 아직 없을 때 처음 보여 줄 샘플 ──
   지난달 · 이번 달 · 다음 달에 같은 날짜로 깔고, 지난 날은 완료. 번호는 웨딩홀 · 날짜 · 종류로 고정해서
   하람이 샘플 일정을 고치거나 지워도 같은 일정을 가리킵니다(처음 저장할 때 파일에 함께 들어감). */

type PlanRow = [date: number, kind: ScheduleKind, title: string, time: string | null, note: string];

const REPORT_NOTE = "지난달 방문 수 · 키워드 순위 · 발행한 글을 정리해 올립니다.";

const SCHEDULE_PLAN: Record<string, PlanRow[]> = {
  "hall-1": [
    [2, "report", "", null, REPORT_NOTE],
    [3, "blog", "홀 투어 후기 글", null, ""],
    [5, "instagram", "본식 하이라이트 릴스", null, ""],
    [8, "meeting", "월간 운영 미팅", "14:00", "다음 달 키워드와 촬영 일정을 정합니다."],
    [10, "blog", "식사 메뉴 소개 글", null, ""],
    [12, "instagram", "야간 조명 사진", null, ""],
    [15, "place", "이달의 혜택 소식 등록", null, ""],
    [17, "blog", "계절별 예식 준비 글", null, ""],
    [19, "shoot", "홀 사진 · 영상 촬영", "10:00", "그랜드홀 · 채플홀, 3시간 정도 걸립니다."],
    [22, "instagram", "촬영 사진 게시", null, ""],
    [24, "blog", "상담 예약 안내 글", null, ""],
    [26, "homepage", "갤러리 사진 교체", null, "19일에 찍은 사진으로 바꿉니다."],
    [29, "instagram", "신랑 신부 후기", null, ""],
  ],
  "hall-2": [
    [2, "report", "", null, REPORT_NOTE],
    [4, "blog", "컨벤션 상담 후기 글", null, ""],
    [6, "cafe", "지역 카페 웨딩홀 비교 글", null, ""],
    [11, "blog", "주차 · 교통 안내 글", null, ""],
    [13, "place", "플레이스 사진 교체", null, ""],
    [18, "cafe", "지역 카페 후기 글", null, ""],
    [20, "meeting", "월간 운영 미팅", "15:00", "다음 달 글 주제를 정합니다."],
    [25, "blog", "돌잔치 안내 글", null, ""],
    [27, "place", "플레이스 소식 등록", null, ""],
  ],
};

export function sampleSchedule(): ScheduleItem[] {
  const today = kstDay(0);
  const month = today.slice(0, 7);
  const stamp = `${today}T00:00:00.000Z`;
  const items: ScheduleItem[] = [];
  for (const hall of SAMPLE_HALLS) {
    if (hall.status !== "active") continue;
    for (const offset of [-1, 0, 1]) {
      const target = shiftMonth(month, offset);
      if (target < hall.contractStart.slice(0, 7)) continue;
      for (const [date, kind, title, time, note] of SCHEDULE_PLAN[hall.id] ?? []) {
        const day = `${target}-${String(date).padStart(2, "0")}`;
        if (!isDay(day)) continue;
        items.push({
          id: `sample-${hall.id}-${day}-${kind}`,
          hallId: hall.id,
          date: day,
          time,
          kind,
          title: kind === "report" ? `${Number(shiftMonth(target, -1).slice(5))}월 리포트 발행` : title,
          note,
          status: day < today ? "done" : "planned",
          createdAt: stamp,
          updatedAt: stamp,
        });
      }
    }
  }
  return items;
}

/* ── 실시간 — 홈페이지 방문 · 순위 확인 ──
   분마다 고정된 난수라서 같은 분은 몇 번을 다시 읽어도 같고, 시간이 흐르면 새 방문 · 새 확인이 생깁니다.
   실제로는 방문 수집기(tracker.js)의 방문 기록과 PC 순위 프로그램의 확인 시각으로 바꿉니다. */

const MINUTE = 60_000;
/** 키워드 하나를 확인하는 간격 (샘플) */
const CHECK_SECONDS = 75;

/** 비율대로 하나 고름 */
function pickShare(items: [string, number][], roll: number) {
  let sum = 0;
  for (const [label, share] of items) {
    sum += share;
    if (roll < sum) return label;
  }
  return items[items.length - 1][0];
}

const PAGE_SHARES: [string, number][] = PAGES.map(([, title, share]) => [title, share]);

/** 그날(한국 시간) 예상 방문 수 — 방문 추이와 같은 흐름 */
function expectedDaily(hallId: string, day: string) {
  const profile = TRAFFIC_PROFILE[hallId] ?? { base: 40, growth: 0 };
  return profile.base * (1 + profile.growth) * WEEKDAY[new Date(`${day}T00:00:00Z`).getUTCDay()];
}

type LiveSession = { id: string; start: number; source: string; page: string; device: string; pages: number; duration: number };

/** 그 분(epoch 분)에 들어온 방문 */
function sessionsAt(hallId: string, minute: number): LiveSession[] {
  const kst = new Date(minute * MINUTE + KST);
  const lambda = (expectedDaily(hallId, kst.toISOString().slice(0, 10)) * HOURLY[kst.getUTCHours()]) / HOURLY_SUM / 60;
  const random = seeded(`live:${hallId}:${minute}`);
  let count = 0;
  for (let p = random(), limit = Math.exp(-lambda); p > limit; p *= random()) count++;
  return Array.from({ length: count }, (_, i) => ({
    id: `v${minute}-${i}`,
    start: minute * MINUTE + Math.floor(random() * MINUTE),
    source: pickShare(SOURCES, random()),
    page: pickShare(PAGE_SHARES, random()),
    device: pickShare(DEVICES, random()),
    pages: 1 + Math.floor(random() * random() * 6),
    duration: (2 + Math.floor(random() * 12)) * MINUTE,
  }));
}

/** 지금까지 본 페이지 수 — 머무는 동안 고르게 늘어남 */
const pagesSoFar = (session: LiveSession, now: number) =>
  Math.min(session.pages, 1 + Math.floor(((now - session.start) / session.duration) * session.pages));

export function sampleLive(hallId: string, now = Date.now()): LiveSnapshot {
  const minute = Math.floor(now / MINUTE);
  const todayStart = Math.floor((Math.floor((now + KST) / DAY) * DAY - KST) / MINUTE);
  let todayVisits = 0;
  let todayPageviews = 0;
  const minutes: number[] = [];
  const recent: LiveSession[] = [];
  for (let m = Math.min(todayStart, minute - 29); m <= minute; m++) {
    const sessions = sessionsAt(hallId, m).filter((session) => session.start <= now);
    if (m >= todayStart) {
      todayVisits += sessions.length;
      todayPageviews += sessions.reduce((sum, session) => sum + pagesSoFar(session, now), 0);
    }
    if (m > minute - 30) {
      minutes.push(sessions.length);
      recent.push(...sessions);
    }
  }
  const online = recent.filter((session) => session.start > now - 15 * MINUTE && session.start + session.duration > now);

  const keywords = sampleKeywords(hallId);
  const checks: LiveSnapshot["checks"] = [];
  const checkedAt: LiveSnapshot["checkedAt"] = {};
  let checking: LiveSnapshot["checking"] = null;
  if (keywords.length) {
    const count = keywords.length;
    const slot = Math.floor(now / 1000 / CHECK_SECONDS);
    const current = keywords[slot % count];
    checking = {
      keywordId: current.id,
      keyword: current.keyword,
      surface: current.primary,
      startedAt: new Date(slot * CHECK_SECONDS * 1000).toISOString(),
      seconds: CHECK_SECONDS,
      next: count > 1 ? keywords[(slot + 1) % count].keyword : null,
    };
    for (let back = 1; back <= count; back++) {
      const done = slot - back;
      const row = keywords[((done % count) + count) % count];
      const at = new Date((done + 1) * CHECK_SECONDS * 1000).toISOString();
      checkedAt[row.id] ??= at;
      if (back <= 6) checks.push({ keywordId: row.id, keyword: row.keyword, surface: row.primary, rank: row.ranks[row.primary] ?? null, at });
    }
  }

  return {
    at: new Date(now).toISOString(),
    online: online.length,
    devices: DEVICES.map(([label]) => ({ label, value: online.filter((session) => session.device === label).length })),
    todayVisits,
    todayPageviews,
    minutes,
    visits: recent
      .sort((a, b) => b.start - a.start)
      .slice(0, 8)
      .map((session) => ({
        id: session.id,
        at: new Date(session.start).toISOString(),
        source: session.source,
        page: session.page,
        device: session.device,
        pages: pagesSoFar(session, now),
      })),
    checking,
    checks,
    checkedAt,
  };
}
