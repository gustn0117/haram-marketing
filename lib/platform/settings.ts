import type { HallSettings } from "./types";

/* 웨딩홀 화면 구성 기본값 — 서버 · 화면 어디서든 씁니다 */

export const DEFAULT_SETTINGS: HallSettings = {
  menus: { schedule: true, keywords: true, traffic: true, channels: true, reports: true },
  rankData: "sample",
  trafficData: "sample",
  live: true,
  searchVolume: true,
  linkRequests: true,
};

/** 저장된 값에 빠진 칸이 있으면 기본값으로 채움 (새 칸을 더해도 옛 파일이 그대로 읽히게) */
export function withDefaults(value: Partial<HallSettings> | undefined, base: HallSettings = DEFAULT_SETTINGS): HallSettings {
  const menus = { ...base.menus, ...(value?.menus ?? {}) };
  return {
    menus,
    rankData: value?.rankData === "pending" ? "pending" : value?.rankData === "sample" ? "sample" : base.rankData,
    trafficData: value?.trafficData === "pending" ? "pending" : value?.trafficData === "sample" ? "sample" : base.trafficData,
    live: typeof value?.live === "boolean" ? value.live : base.live,
    searchVolume: typeof value?.searchVolume === "boolean" ? value.searchVolume : base.searchVolume,
    linkRequests: typeof value?.linkRequests === "boolean" ? value.linkRequests : base.linkRequests,
  };
}

/** 샘플 숫자가 하나라도 보이는지 — 보이면 웨딩홀 화면 맨 위에 '샘플 화면' 안내
   (홈페이지 방문 숫자는 방문 분석 · 채널 카드 · 실시간에 나옴) */
export const showsSample = (settings: HallSettings) =>
  (settings.menus.keywords && settings.rankData === "sample") ||
  ((settings.menus.traffic || settings.menus.channels || settings.live) && settings.trafficData === "sample");
