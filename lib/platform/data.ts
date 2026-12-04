import "server-only";
import { cache } from "react";
import { company } from "@/lib/content";
import { byWhen, todayKst } from "./calendar";
import { CHANNEL_METRICS, TOP_RANK_SURFACE, topRankKey } from "./format";
import { progressOf } from "./progress";
import { pendingKeywordRows, sampleKeywordRows, sampleLive, sampleTraffic } from "./sample";
import { readSchedule } from "./schedule-store";
import { DEFAULT_SETTINGS, channelNumbersOn, shownStatus } from "./settings";
import { readPlatformData } from "./store";
import { trackerFeedRanks, trackerRanks } from "./tracker";
import type {
  Channel,
  ChannelRecord,
  Freshness,
  Hall,
  HallRecord,
  HallSettings,
  KeywordRecord,
  NoticeRecord,
  Report,
  ReportRecord,
  TopRank,
} from "./types";

/* 화면이 부르는 자료 함수.
   - 하람이 관리 화면에서 넣은 값(웨딩홀 · 채널 · 키워드 · 리포트 · 공지 · 화면 구성): lib/platform/store.ts
   - 마케팅 일정: lib/platform/schedule-store.ts
   - 키워드 순위 · 홈페이지 방문 · 실시간 숫자: 화면 구성에서 '샘플 숫자'면 lib/platform/sample.ts, '연동 전'이면 숫자 없음
   - 블로그 · 플레이스 · 인스타그램 숫자: 화면 구성의 '채널 숫자'가 샘플일 때만 하람이 넣은 값, '연동 전'이면 숫자 없음

   웨딩홀 화면에서는 hallId 를 로그인 세션(또는 하람의 '고객 화면으로 보기')에서 꺼낸 값만 넘깁니다(lib/platform/dal.ts).
   주소창 값으로 다른 웨딩홀 자료를 열 수 없게 하기 위해서입니다. list…Records · listHalls 는 하람 계정 전용입니다.

   실제 출처를 붙일 자리 (마케팅 프로그램 연동)
   - 키워드 순위 · 월 검색량 · 블로그 · 플레이스 숫자: 마케팅 프로그램(PC 순위 프로그램 ranktracker)이 광고주별로 모은 자료를 서버로 동기화.
     웨딩홀과 광고주는 Hall.trackerClientId. 지금 붙인 것은 상단 노출 순위(getTopRanks ← lib/platform/tracker.ts) —
     매일 확인 순위(광고주) + 실시간 순위(하람이 웨딩홀에 붙인 실시간 순위 주소, HallRecord.rankFeeds)
   - 홈페이지 방문: haram-analytics 수집기 (웨딩홀 홈페이지에 tracker.js)
   - 인스타그램 도달 · 반응: Meta 연동
   웨딩홀에게 보내지 않는 값: 비밀번호 해시 · 계약 금액 · 내부 메모 · 경쟁 업체 추적 · 방문자 IP */

/** 방문 분석 기간 (일) */
export const TRAFFIC_RANGES = [7, 30, 90] as const;
export type TrafficRange = (typeof TRAFFIC_RANGES)[number];

const byOrder = (a: { order: number; createdAt: string }, b: { order: number; createdAt: string }) =>
  a.order - b.order || a.createdAt.localeCompare(b.createdAt);

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

/* ── 웨딩홀 ── */

/** 하람만 보는 원본 (비밀번호 해시 · 내부 메모 포함) — 웨딩홀 화면에는 getHall */
export const getHallRecord = cache(async (hallId: string) => (await readPlatformData()).halls.find((hall) => hall.id === hallId) ?? null);

/** 웨딩홀 화면에 내려도 되는 값만 */
export function toHall(record: HallRecord): Hall {
  return {
    id: record.id,
    name: record.name,
    region: record.region,
    loginId: record.loginId,
    services: record.services,
    contractStart: record.contractStart,
    contractEnd: record.contractEnd,
    manager: record.manager,
    managerPhone: record.managerPhone,
    status: record.status,
    trackerClientId: record.trackerClientId,
    logo: record.logo,
    crmUrl: record.crmUrl,
    managerTitle: record.managerTitle,
    managerEmail: record.managerEmail,
    managerKakao: record.managerKakao,
    managerPhoto: record.managerPhoto,
    targets: record.targets,
  };
}

export const getHall = cache(async (hallId: string) => {
  const record = await getHallRecord(hallId);
  return record ? toHall(record) : null;
});

/** 웨딩홀 화면 구성 */
export const getSettings = cache(async (hallId: string) => (await getHallRecord(hallId))?.settings ?? DEFAULT_SETTINGS);

/** '담당자에게 전화하기' 번호 — 웨딩홀마다 넣은 번호 → 하람 기본 번호 → 회사 대표 번호 */
export const getContactPhone = cache(async (hallId: string | null) => {
  const data = await readPlatformData();
  const hall = hallId ? data.halls.find((item) => item.id === hallId) : null;
  return hall?.managerPhone || data.admin.phone || company.phone;
});

/** 하람 계정 전용 — 부르기 전에 requireAdmin() */
export async function listHalls() {
  return (await readPlatformData()).halls;
}

/* ── 채널 ── */

/** 하람 계정 전용 — 웨딩홀 한 곳의 채널 원본 (순서대로) */
export async function listChannelRecords(hallId: string) {
  return (await readPlatformData()).channels.filter((item) => item.hallId === hallId).sort(byOrder);
}

/** 채널 하나를 웨딩홀 화면 모양으로 — 확인 중 · 연동 전이면 숫자 없이 그 말만 */
function toChannel(record: ChannelRecord, settings: HallSettings, homepage: { visits: number; pageviews: number } | null): Channel {
  const status = shownStatus(settings, record);
  const base = { id: record.id, kind: record.kind, label: record.label, url: record.url, status };
  if (status === "pending" || status === "planned") {
    const note = status === "pending" ? "확인 중" : "연동 전";
    return { ...base, metrics: CHANNEL_METRICS[record.kind].map((metric) => ({ label: metric.label, value: null, unit: metric.unit, note })), updatedAt: null };
  }
  if (record.kind === "homepage") {
    return {
      ...base,
      metrics: CHANNEL_METRICS.homepage.map((metric, i) => ({
        label: metric.label,
        value: homepage ? (i === 0 ? homepage.visits : homepage.pageviews) : null,
        unit: metric.unit,
        note: homepage ? undefined : "연동 전",
      })),
      updatedAt: homepage ? minutesAgo(4) : null,
    };
  }
  return {
    ...base,
    metrics: CHANNEL_METRICS[record.kind].map((metric) => {
      const value = record.values[metric.key] ?? null;
      return { label: metric.label, value, unit: metric.unit, note: value === null ? "입력 전" : undefined };
    }),
    updatedAt: record.updatedAt,
  };
}

/** 숫자를 보여 주는 채널인지 (확인 중 · 연동 전이 아님) */
export const hasNumbers = (channel: Pick<Channel, "status">) => channel.status !== "pending" && channel.status !== "planned";

/** 웨딩홀 화면의 채널 — 홈페이지 숫자는 '홈페이지 방문', 나머지는 '채널 숫자'가 샘플일 때만 */
export const getChannels = cache(async (hallId: string) => {
  const [records, settings] = await Promise.all([listChannelRecords(hallId), getSettings(hallId)]);
  const sample = channelNumbersOn(settings, "homepage") ? sampleTraffic(hallId, 30) : null;
  const homepage = sample ? { visits: sample.totalVisits, pageviews: sample.pageviews } : null;
  return records.map((record) => toChannel(record, settings, homepage));
});

/* ── 키워드 ── */

/** 하람 계정 전용 — 웨딩홀 한 곳의 키워드 원본 (숨긴 것 포함, 순서대로) */
export async function listKeywordRecords(hallId: string) {
  return (await readPlatformData()).keywords.filter((item) => item.hallId === hallId).sort(byOrder);
}

/** 웨딩홀 화면의 키워드 — '보이기'만, 순위는 '샘플 숫자'면 샘플 · '연동 전'이면 없음 */
export const getKeywords = cache(async (hallId: string) => {
  const [records, settings] = await Promise.all([listKeywordRecords(hallId), getSettings(hallId)]);
  const shown: KeywordRecord[] = records.filter((item) => item.visible);
  return settings.rankData === "sample" ? sampleKeywordRows(hallId, shown) : pendingKeywordRows(shown);
});

/* ── 홈페이지 방문 ── */

/** 기간 분석 (어제까지) — 화면 구성이 '샘플 숫자'일 때만 부릅니다 */
export const getTraffic = cache(async (hallId: string, days: TrafficRange) => sampleTraffic(hallId, days));

/* ── 월간 리포트 ── */

/** 하람 계정 전용 — 웨딩홀 한 곳의 리포트 원본 (최근 달부터) */
export async function listReportRecords(hallId: string) {
  return (await readPlatformData()).reports
    .filter((item) => item.hallId === hallId)
    .sort((a, b) => b.month.localeCompare(a.month) || b.publishAt.localeCompare(a.publishAt));
}

/** 리포트가 웨딩홀 화면에 어떻게 보이는지 — 공개일이 지났으면 ready, 아니면 '준비 중'으로 보이거나(preparing) 숨김(hidden) */
export function reportState(report: ReportRecord, today = todayKst()) {
  return report.publishAt <= today ? "ready" : report.showBefore ? "preparing" : "hidden";
}

/** 웨딩홀 화면의 리포트 — 공개됐거나 '준비 중'으로 보이는 것만 */
export const getReports = cache(async (hallId: string): Promise<Report[]> => {
  const today = todayKst();
  return (await listReportRecords(hallId)).flatMap((record) => {
    const state = reportState(record, today);
    if (state === "hidden") return [];
    return [
      {
        id: record.id,
        month: record.month,
        status: state,
        publishAt: record.publishAt,
        summary: record.summary,
        highlights: state === "ready" ? record.highlights : [],
        file:
          state === "ready" && record.file
            ? { name: record.file.name, size: record.file.size, href: `/api/platform/files/reports/${record.file.stored}` }
            : null,
        link: state === "ready" ? record.link : "",
      },
    ];
  });
});

/** 하람 계정 전용 — 리포트 하나 */
export async function getReportRecord(id: string) {
  return (await readPlatformData()).reports.find((item) => item.id === id) ?? null;
}

/* ── 공지 ── */

/** 공지가 지금 보이는지 */
export const noticeState = (notice: NoticeRecord, today = todayKst()) =>
  notice.from > today ? "scheduled" : notice.until && notice.until < today ? "ended" : "active";

/** 웨딩홀 화면의 공지 — 오늘 보이는 것만 (모든 웨딩홀 공지 + 이 웨딩홀 공지) */
export const getNotices = cache(async (hallId: string) => {
  const today = todayKst();
  return (await readPlatformData()).notices
    .filter((item) => (item.hallId === null || item.hallId === hallId) && noticeState(item, today) === "active")
    .sort((a, b) => b.from.localeCompare(a.from) || b.createdAt.localeCompare(a.createdAt))
    .map((item) => ({ id: item.id, text: item.text, from: item.from, until: item.until }));
});

/** 하람 계정 전용 — 모든 공지 */
export async function listNotices() {
  return [...(await readPlatformData()).notices].sort((a, b) => b.from.localeCompare(a.from) || b.createdAt.localeCompare(a.createdAt));
}

/* ── 실시간 ── */

/** 실시간 — 화면 구성에서 실시간을 켜고, 방문 · 순위 숫자가 '샘플 숫자'인 부분만. 보여 줄 게 없으면 null.
   화면은 5초마다 /api/platform/live 로 다시 받습니다 (실제 출처: 방문 수집기의 방문 기록 · PC 순위 프로그램의 확인 시각) */
export const getLive = cache(async (hallId: string) => {
  const settings = await getSettings(hallId);
  if (!settings.live) return null;
  const [channels, keywords] = await Promise.all([getChannels(hallId), getKeywords(hallId)]);
  const parts = {
    visits: settings.menus.traffic && settings.trafficData === "sample" && channels.some((item) => item.kind === "homepage" && hasNumbers(item)),
    ranks: settings.menus.keywords && settings.rankData === "sample" && keywords.length > 0,
  };
  if (!parts.visits && !parts.ranks) return null;
  return sampleLive(hallId, parts.ranks ? keywords : [], parts);
});

/* ── 자료 기준 시각 ── */

export const getFreshness = cache(async (hallId: string): Promise<Freshness[]> => {
  const [settings, channels, live] = await Promise.all([getSettings(hallId), getChannels(hallId), getLive(hallId)]);
  const rows: Freshness[] = [];
  if (settings.menus.keywords) {
    rows.push({
      label: "키워드 순위",
      source: "마케팅 프로그램",
      at: settings.rankData === "sample" ? (live?.checks[0]?.at ?? minutesAgo(3 * 60 + 12)) : null,
    });
  }
  const find = (kind: Channel["kind"]) => channels.find((item) => item.kind === kind);
  const homepage = find("homepage");
  if (homepage) rows.push({ label: "홈페이지 방문", source: "하람 방문 수집", at: homepage.updatedAt ? (live?.visits[0]?.at ?? homepage.updatedAt) : null });
  const blog = find("blog");
  if (blog) rows.push({ label: "블로그 숫자", source: "네이버 블로그", at: blog.updatedAt });
  const place = find("place");
  if (place) rows.push({ label: "플레이스 리뷰", source: "네이버 플레이스", at: place.updatedAt });
  const instagram = find("instagram");
  if (instagram) rows.push({ label: "인스타그램", source: "인스타그램", at: instagram.updatedAt });
  return rows;
});

/* ── 마케팅 일정 ── */

/** 이번 달 진행 — 하람이 정한 월 목표 대비 그 달 완료 · 예정 (목표 없는 종류는 빠짐) */
export const getMonthProgress = cache(async (hallId: string, month: string) => {
  const [record, items] = await Promise.all([getHallRecord(hallId), getMonthSchedule(hallId, month)]);
  return record ? progressOf(record.targets, items) : [];
});

/** 한 번 그릴 때 일정 파일은 한 번만 읽음 */
const readAllSchedule = cache(readSchedule);

/** 웨딩홀 한 곳의 한 달 일정 (날짜 · 시간 순) */
export const getMonthSchedule = cache(async (hallId: string, month: string) =>
  (await readAllSchedule()).filter((item) => item.hallId === hallId && item.date.startsWith(month)).sort(byWhen),
);

/** 상단 노출을 개요에 보여 주는 기간 — 확인한 지 이만큼 지나면 내려감 (순위는 바뀌므로) */
export const TOP_SHOW_DAYS = 30;

/** 개요의 상단 노출 — 최근 30일 안에 확인한 결과 글, 최근 확인 먼저 3개까지 */
export const getTopResults = cache(async (hallId: string) => {
  const since = Date.now() - TOP_SHOW_DAYS * 86_400_000;
  return (await readAllSchedule())
    .filter((item) => item.hallId === hallId && item.top.length > 0 && item.link && item.topAt && Date.parse(item.topAt) >= since)
    .sort((a, b) => (b.topAt ?? "").localeCompare(a.topAt ?? ""))
    .slice(0, 3);
});

/** 상단 노출 순위 — 개요에 보이는 상단 노출 검색어만 (키: topRankKey, 결과 글 종류의 영역).
   마케팅 프로그램의 매일 확인 순위(하람이 연결한 광고주 trackerClientId)와 실시간 순위(하람이 붙인 실시간 순위 주소 rankFeeds) 중
   더 최근에 확인한 것. 연결 전이거나 프로그램 자료를 못 읽으면 빈 값 → 카드는 '연동 전'.
   웨딩홀 화면이 1분마다 다시 읽으므로(/api/platform/top-ranks) 카드에 쓰는 열쇠만 내려보냅니다. */
export const getTopRanks = cache(async (hallId: string): Promise<Record<string, TopRank>> => {
  const [record, tops] = await Promise.all([getHallRecord(hallId), getTopResults(hallId)]);
  if (!record || !tops.length) return {};
  const [daily, live] = await Promise.all([
    record.trackerClientId ? trackerRanks(record.trackerClientId) : Promise.resolve({} as Record<string, TopRank>),
    trackerFeedRanks(record.rankFeeds),
  ]);
  const ranks: Record<string, TopRank> = {};
  for (const item of tops) {
    const surface = TOP_RANK_SURFACE[item.kind];
    if (!surface) continue;
    for (const row of item.top) {
      const key = topRankKey(row.keyword, surface);
      const day = daily[key];
      const now = live[key];
      const pick = day && now ? (now.at >= day.at ? now : day) : (now ?? day);
      if (pick) ranks[key] = pick;
    }
  }
  return ranks;
});

/** 하람 계정 전용 — 모든 웨딩홀의 한 달 일정 (hallId 를 주면 그 웨딩홀만). 부르기 전에 requireAdmin() */
export async function listMonthSchedule(month: string, hallId?: string) {
  return (await readAllSchedule())
    .filter((item) => item.date.startsWith(month) && (!hallId || item.hallId === hallId))
    .sort(byWhen);
}

/** 하람 계정 전용 — 모든 웨딩홀의 다가오는 예정 일정. 부르기 전에 requireAdmin() */
export async function listUpcomingAll(days: number) {
  const today = todayKst();
  const until = new Date(Date.parse(`${today}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
  return (await readAllSchedule()).filter((item) => item.status === "planned" && item.date >= today && item.date <= until).sort(byWhen);
}

/** 하람 계정 전용 — 일정 하나 (고치기). 부르기 전에 requireAdmin() */
export async function getScheduleItem(id: string) {
  return (await readAllSchedule()).find((item) => item.id === id) ?? null;
}
