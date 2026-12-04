import "server-only";
import { num } from "./format";
import { isDay, shiftMonth } from "./calendar";
import { DEFAULT_ADMIN_LOGIN_ID } from "./password";
import { DEFAULT_SETTINGS, SAMPLE_SETTINGS } from "./settings";
import type {
  ChannelRecord,
  DayValue,
  Hall,
  KeywordRecord,
  KeywordRow,
  LiveSnapshot,
  PlatformData,
  RankPoint,
  RankSurface,
  ReportRecord,
  ScheduleItem,
  ScheduleKind,
  Traffic,
} from "./types";

/* 샘플 자료 — 숫자는 실제 수치가 아닙니다.
   1) 처음 값(seedData): PLATFORM_SAMPLE_DATA=1 인 점검 · 시연용 서버에서 저장 파일(platform-data.json)이 아직 없을 때 쓰는
      웨딩홀 · 채널 · 키워드 · 리포트. 하람이 관리 화면에서 처음 저장하면 이 값이 파일에 들어가고, 그 뒤로는 파일 값을 씁니다.
      운영 서버는 이 값을 쓰지 않습니다(파일이 없으면 하람 계정만 있는 빈 상태).
   2) 샘플 숫자: 화면 구성에서 '샘플 숫자'로 둔 웨딩홀의 키워드 순위 · 홈페이지 방문 · 실시간.
   (아르떼벨라는 실제 웨딩홀이라 이름 · 로고 · 채널 주소는 실제 값이고, 숫자만 샘플입니다.)
   날짜는 오늘(한국 시간)을 기준으로 만들어 언제 열어도 최근 기간처럼 보이고,
   숫자는 웨딩홀 · 키워드마다 고정된 난수로 만들어 새로고침해도 바뀌지 않습니다. */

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
    crmUrl: "",
    managerTitle: "",
    managerEmail: "",
    managerKakao: "",
    targets: { blog: 4, instagram: 4, place: 1, shoot: 1 },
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
    crmUrl: "",
    managerTitle: "",
    managerEmail: "",
    managerKakao: "",
    targets: { blog: 3, cafe: 2, place: 2 },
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
    crmUrl: "",
    managerTitle: "",
    managerEmail: "",
    managerKakao: "",
    targets: {},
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
    logo: "/images/platform/halls/artebella",
    crmUrl: "https://artebella.cloud",
    managerTitle: "",
    managerEmail: "",
    managerKakao: "",
    // 월 목표는 하람이 계약대로 넣음
    targets: {},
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

/** 순위 확인 영역 순서 */
const SURFACE_ORDER: RankSurface[] = ["integrated", "blog", "place", "cafe"];

/** 키워드 하나의 샘플 순위 — 처음 값(KEYWORDS)에 있으면 그 값, 하람이 새로 넣은 키워드는 고정 난수 */
function sampleSeed(hallId: string, keyword: string) {
  const found = KEYWORDS[hallId]?.find((seed) => seed.keyword === keyword);
  const random = seeded(`kw:${hallId}:${keyword}`);
  const ranks = Object.fromEntries(
    SURFACE_ORDER.map((surface) => {
      const roll = random();
      const value = 1 + Math.floor(random() * 24);
      const own = found?.ranks[surface];
      return [surface, own !== undefined ? own : roll < 0.08 ? null : value];
    }),
  ) as Record<RankSurface, number | null>;
  const change = found ? found.change : Math.round((random() - 0.5) * 6);
  return { ranks, change };
}

/** 하람이 정한 키워드 → 웨딩홀 화면 행 (순위는 샘플) */
export function sampleKeywordRows(hallId: string, records: KeywordRecord[]): KeywordRow[] {
  return records.map((record) => {
    const surfaces = record.surfaces.length ? record.surfaces : (["integrated"] as RankSurface[]);
    const primary = surfaces.includes(record.primary) ? record.primary : surfaces[0];
    const seed = sampleSeed(hallId, record.keyword);
    const ranks: KeywordRow["ranks"] = {};
    for (const surface of SURFACE_ORDER) if (surfaces.includes(surface)) ranks[surface] = seed.ranks[surface];
    const current = ranks[primary];
    return {
      id: record.id,
      keyword: record.keyword,
      monthlySearches: record.monthlySearches,
      ranks,
      change7d: seed.change,
      primary,
      history: typeof current === "number" ? rankHistory(`rank:${hallId}:${record.keyword}`, current, seed.change) : [],
    };
  });
}

/** 순위 자료가 '연결 전'일 때 — 키워드와 영역만, 숫자 없음 */
export function pendingKeywordRows(records: KeywordRecord[]): KeywordRow[] {
  return records.map((record) => ({
    id: record.id,
    keyword: record.keyword,
    monthlySearches: record.monthlySearches,
    ranks: {},
    change7d: null,
    primary: record.surfaces.includes(record.primary) ? record.primary : (record.surfaces[0] ?? "integrated"),
    history: [],
  }));
}

/* ── 처음 값 — 저장 파일이 아직 없을 때 ── */

type ChannelSeed = Omit<ChannelRecord, "hallId" | "order" | "createdAt" | "from"> & { minutes: number | null };

const CHANNEL_SEEDS: Record<string, ChannelSeed[]> = {
  "hall-1": [
    { id: "ch-1-home", kind: "homepage", label: "웨딩홀 홈페이지", url: "https://hall.example.com", status: "collecting", values: {}, updatedAt: null, minutes: null },
    {
      id: "ch-1-blog",
      kind: "blog",
      label: "네이버 블로그",
      url: "https://blog.naver.com/sample_hall",
      status: "collecting",
      values: { yesterday: 312, neighbors: 1284, posts30: 12 },
      updatedAt: null,
      minutes: 9 * 60 + 10,
    },
    {
      id: "ch-1-place",
      kind: "place",
      label: "네이버 플레이스",
      url: "https://map.naver.com/p/entry/place/sample",
      status: "collecting",
      values: { visitorReviews: 1204, blogReviews: 386, views: null },
      updatedAt: null,
      minutes: 6 * 60 + 5,
    },
    { id: "ch-1-insta", kind: "instagram", label: "인스타그램", url: "https://www.instagram.com/sample_hall", status: "planned", values: {}, updatedAt: null, minutes: null },
  ],
  "hall-2": [
    { id: "ch-2-home", kind: "homepage", label: "웨딩홀 홈페이지", url: "https://convention.example.com", status: "collecting", values: {}, updatedAt: null, minutes: null },
    {
      id: "ch-2-blog",
      kind: "blog",
      label: "네이버 블로그",
      url: "https://blog.naver.com/sample_convention",
      status: "collecting",
      values: { yesterday: 147, neighbors: 516, posts30: 8 },
      updatedAt: null,
      minutes: 9 * 60 + 10,
    },
    { id: "ch-2-place", kind: "place", label: "네이버 플레이스", url: "https://map.naver.com/p/entry/place/sample2", status: "pending", values: {}, updatedAt: null, minutes: null },
  ],
  "hall-3": [
    { id: "ch-3-insta", kind: "instagram", label: "인스타그램", url: "https://www.instagram.com/sample_garden", status: "planned", values: {}, updatedAt: null, minutes: null },
  ],
  // 실제 웨딩홀 — 숫자는 마케팅 프로그램을 연동하기 전이라 비워 둠
  "hall-artebella": [
    { id: "ch-ab-home", kind: "homepage", label: "아르떼벨라 홈페이지", url: "https://artebella.co.kr", status: "planned", values: {}, updatedAt: null, minutes: null },
    { id: "ch-ab-blog", kind: "blog", label: "네이버 블로그", url: "https://blog.naver.com/ysho5858998", status: "planned", values: {}, updatedAt: null, minutes: null },
    { id: "ch-ab-place", kind: "place", label: "네이버 플레이스", url: "https://naver.me/FVFetj0k", status: "planned", values: {}, updatedAt: null, minutes: null },
    { id: "ch-ab-insta", kind: "instagram", label: "인스타그램", url: "https://www.instagram.com/artebella_wedding", status: "planned", values: {}, updatedAt: null, minutes: null },
  ],
};

function seedChannels(): ChannelRecord[] {
  return SAMPLE_HALLS.flatMap((hall) =>
    (CHANNEL_SEEDS[hall.id] ?? []).map(({ minutes, ...seed }, order) => ({
      ...seed,
      hallId: hall.id,
      updatedAt: minutes === null ? null : minutesAgo(minutes),
      from: "admin" as const,
      order,
      createdAt: `${hall.contractStart}T00:00:00.000Z`,
    })),
  );
}

function seedKeywords(): KeywordRecord[] {
  return SAMPLE_HALLS.flatMap((hall) =>
    (KEYWORDS[hall.id] ?? []).map((seed, order) => ({
      id: `kw-${hall.id.replace(/^hall-/, "")}-${order + 1}`,
      hallId: hall.id,
      keyword: seed.keyword,
      surfaces: SURFACE_ORDER.filter((surface) => seed.ranks[surface] !== undefined),
      primary: seed.primary ?? "integrated",
      monthlySearches: seed.searches,
      visible: true,
      order,
      createdAt: `${hall.contractStart}T00:00:00.000Z`,
    })),
  );
}

/** 지난 다섯 달은 다음 달 2일에 공개한 리포트, 이번 달은 다음 달 2일 공개 예정('준비 중'으로 보임) */
function seedReports(): ReportRecord[] {
  const reports: ReportRecord[] = [];
  const month = kstDay(0).slice(0, 7);
  for (const hall of SAMPLE_HALLS) {
    const random = seeded(`reports:${hall.id}`);
    const first = hall.contractStart.slice(0, 7);
    const last = hall.contractEnd?.slice(0, 7) ?? "9999-12";
    for (let i = 0; i < 6; i++) {
      const value = shiftMonth(month, -i);
      if (value < first || value > last) continue;
      const stamp = `${kstDay(0)}T00:00:00.000Z`;
      const base = { id: `rp-${hall.id}-${value}`, hallId: hall.id, month: value, publishAt: `${shiftMonth(value, 1)}-02`, file: null, link: "", createdAt: stamp, updatedAt: stamp };
      if (i === 0) {
        if (hall.status === "active") reports.push({ ...base, showBefore: true, summary: "이번 달 리포트는 다음 달 초에 올립니다.", highlights: [] });
        continue;
      }
      const visits = Math.round((TRAFFIC_PROFILE[hall.id]?.base ?? 40) * 30 * (0.9 + random() * 0.3));
      const top10 = 2 + Math.floor(random() * 5);
      const posts = 6 + Math.floor(random() * 8);
      reports.push({
        ...base,
        showBefore: true,
        summary: "방문 수 · 키워드 순위 · 발행한 글을 정리했습니다.",
        highlights: [
          { label: "홈페이지 방문", value: `${num(visits)}회` },
          { label: "10위 안 키워드", value: `${top10}개` },
          { label: "블로그 발행", value: `${posts}건` },
        ],
      });
    }
  }
  return reports;
}

/** 샘플 자료로 시작하는 서버인지 — 점검 · 시연용만 켬 (운영은 끔) */
export const SAMPLE_DATA = process.env.PLATFORM_SAMPLE_DATA === "1";

/** 샘플 서버에서 저장 파일이 없을 때의 전부 — 웨딩홀 비밀번호는 샘플 1234(passwordHash null), 하람 비밀번호는 환경변수 */
export function seedData(): PlatformData {
  const now = new Date().toISOString();
  return structuredClone({
    admin: { loginId: DEFAULT_ADMIN_LOGIN_ID, passwordHash: null, sessionVersion: 0, phone: "", defaults: DEFAULT_SETTINGS, lastLoginAt: null },
    halls: SAMPLE_HALLS.map((hall) => ({
      ...hall,
      managerPhone: "",
      rankFeeds: [],
      passwordHash: null,
      sessionVersion: 0,
      fee: "",
      memo: hall.id === "hall-artebella" ? "계약 서비스 · 기간은 임시 값입니다. 확인한 뒤 고쳐 주세요." : "",
      // 샘플 웨딩홀은 시연용 샘플 숫자, 실제 웨딩홀(아르떼벨라)은 연동 전
      settings: hall.id === "hall-artebella" ? DEFAULT_SETTINGS : SAMPLE_SETTINGS,
      createdAt: `${hall.contractStart}T00:00:00.000Z`,
      updatedAt: now,
      lastLoginAt: null,
    })),
    channels: seedChannels(),
    keywords: seedKeywords(),
    reports: seedReports(),
    notices: [],
  });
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
          link: "",
          linkTitle: "",
          top: [],
          topAt: null,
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

/** 실시간 샘플 — parts 로 방문 · 순위 확인 중 보여 줄 것만 채움. keywords 는 웨딩홀 화면에 보이는 키워드(순서대로 돌며 확인) */
export function sampleLive(hallId: string, keywords: KeywordRow[], parts: LiveSnapshot["parts"], now = Date.now()): LiveSnapshot {
  const minute = Math.floor(now / MINUTE);
  const todayStart = Math.floor((Math.floor((now + KST) / DAY) * DAY - KST) / MINUTE);
  let todayVisits = 0;
  let todayPageviews = 0;
  const minutes: number[] = [];
  const recent: LiveSession[] = [];
  for (let m = parts.visits ? Math.min(todayStart, minute - 29) : minute + 1; m <= minute; m++) {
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

  const checks: LiveSnapshot["checks"] = [];
  const checkedAt: LiveSnapshot["checkedAt"] = {};
  let checking: LiveSnapshot["checking"] = null;
  if (parts.ranks && keywords.length) {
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
    parts,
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
