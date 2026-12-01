import "server-only";
import { cache } from "react";
import { SAMPLE_HALLS, sampleChannels, sampleFreshness, sampleKeywords, sampleLive, sampleReports, sampleTraffic } from "./sample";
import { byWhen, todayKst } from "./calendar";
import { readSchedule } from "./schedule-store";

/* 화면이 부르는 자료 함수 — 지금은 전부 샘플(lib/platform/sample.ts)을 돌려줍니다.

   웨딩홀 화면에서는 hallId 를 로그인 세션에서 꺼낸 값만 넘깁니다(lib/platform/dal.ts 의 requireHall).
   주소창 값으로 다른 웨딩홀 자료를 열 수 없게 하기 위해서입니다. 웨딩홀 목록(listHalls)은 하람 계정 전용입니다.

   실제 출처를 붙일 자리
   - 키워드 순위 · 월 검색량 · 블로그 · 플레이스 숫자: PC 순위 프로그램(ranktracker)이 광고주별로 모은 자료를
     서버로 동기화해서 읽음. 웨딩홀과 광고주는 Hall.trackerClientId 로 연결
   - 홈페이지 방문: haram-analytics 수집기 (웨딩홀 홈페이지에 tracker.js)
   - 플레이스 조회수: 공식 연동이 없어 하람이 직접 입력
   - 인스타그램 도달 · 반응: Meta 연동
   - 월간 리포트: 하람이 올린 PDF
   마케팅 일정은 샘플이 아니라 하람이 넣은 값입니다(lib/platform/schedule-store.ts, 파일 저장).
   웨딩홀에게 보내지 않는 값: 계약 금액 · 내부 메모 · 경쟁 업체 추적 · 방문자 IP */

/** 방문 분석 기간 (일) */
export const TRAFFIC_RANGES = [7, 30, 90] as const;
export type TrafficRange = (typeof TRAFFIC_RANGES)[number];

export const getHall = cache(async (hallId: string) => SAMPLE_HALLS.find((hall) => hall.id === hallId) ?? null);

/** 하람 계정 전용 — 부르기 전에 requireAdmin() */
export async function listHalls() {
  return SAMPLE_HALLS;
}

export const getChannels = cache(async (hallId: string) => sampleChannels(hallId));

export const getKeywords = cache(async (hallId: string) => sampleKeywords(hallId));

export const getTraffic = cache(async (hallId: string, days: TrafficRange) => sampleTraffic(hallId, days));

export const getReports = cache(async (hallId: string) => sampleReports(hallId));

export const getFreshness = cache(async (hallId: string) => sampleFreshness(hallId));

/** 실시간 — 지금 방문 중 · 오늘 방문 · 최근 방문 · 순위 확인. 화면은 5초마다 /api/platform/live 로 다시 받습니다
   (실제 출처: 방문 수집기의 방문 기록 · PC 순위 프로그램의 확인 시각) */
export const getLive = cache(async (hallId: string) => sampleLive(hallId));

/* ── 마케팅 일정 ── */

/** 한 번 그릴 때 일정 파일은 한 번만 읽음 */
const readAllSchedule = cache(readSchedule);

/** 웨딩홀 한 곳의 한 달 일정 (날짜 · 시간 순) */
export const getMonthSchedule = cache(async (hallId: string, month: string) =>
  (await readAllSchedule()).filter((item) => item.hallId === hallId && item.date.startsWith(month)).sort(byWhen),
);

/** 오늘부터 다가오는 예정 일정 */
export const getUpcomingSchedule = cache(async (hallId: string, limit: number) => {
  const today = todayKst();
  return (await readAllSchedule())
    .filter((item) => item.hallId === hallId && item.date >= today && item.status === "planned")
    .sort(byWhen)
    .slice(0, limit);
});

/** 하람 계정 전용 — 모든 웨딩홀의 한 달 일정 (hallId 를 주면 그 웨딩홀만). 부르기 전에 requireAdmin() */
export async function listMonthSchedule(month: string, hallId?: string) {
  return (await readAllSchedule())
    .filter((item) => item.date.startsWith(month) && (!hallId || item.hallId === hallId))
    .sort(byWhen);
}

/** 하람 계정 전용 — 웨딩홀 한 곳의 다가오는 일정 (상세 화면). 부르기 전에 requireAdmin() */
export async function listUpcomingSchedule(hallId: string, limit: number) {
  return getUpcomingSchedule(hallId, limit);
}

/** 하람 계정 전용 — 일정 하나 (고치기). 부르기 전에 requireAdmin() */
export async function getScheduleItem(id: string) {
  return (await readAllSchedule()).find((item) => item.id === id) ?? null;
}
