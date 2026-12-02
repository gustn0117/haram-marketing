import type { ChannelKind, ChannelStatus, DataMode, HallSettings } from "./types";

/* 웨딩홀 화면 구성 기본값 — 서버 · 화면 어디서든 씁니다.
   숫자 자료(순위 · 방문 · 채널 숫자)는 마케팅 프로그램을 연동하기 전까지 '연동 전'이 기본입니다. */

export const DEFAULT_SETTINGS: HallSettings = {
  menus: { schedule: true, keywords: true, traffic: true, channels: true, reports: true },
  rankData: "pending",
  trafficData: "pending",
  channelData: "pending",
  live: true,
  searchVolume: true,
  linkRequests: true,
};

/** 시연용 샘플 웨딩홀 — 숫자 자료를 모두 샘플로 */
export const SAMPLE_SETTINGS: HallSettings = { ...DEFAULT_SETTINGS, rankData: "sample", trafficData: "sample", channelData: "sample" };

const modeOf = (value: unknown): DataMode | null => (value === "pending" || value === "sample" ? value : null);

/** 저장된 값에 빠진 칸이 있으면 기본값으로 채움 (새 칸을 더해도 옛 파일이 그대로 읽히게).
   채널 숫자는 나중에 더한 칸이라, 빠져 있으면 순위 · 방문 중 하나라도 샘플일 때만 샘플로 봅니다 */
export function withDefaults(value: Partial<HallSettings> | undefined, base: HallSettings = DEFAULT_SETTINGS): HallSettings {
  const menus = { ...base.menus, ...(value?.menus ?? {}) };
  const rankData = modeOf(value?.rankData) ?? base.rankData;
  const trafficData = modeOf(value?.trafficData) ?? base.trafficData;
  return {
    menus,
    rankData,
    trafficData,
    channelData: modeOf(value?.channelData) ?? (rankData === "sample" || trafficData === "sample" ? "sample" : "pending"),
    live: typeof value?.live === "boolean" ? value.live : base.live,
    searchVolume: typeof value?.searchVolume === "boolean" ? value.searchVolume : base.searchVolume,
    linkRequests: typeof value?.linkRequests === "boolean" ? value.linkRequests : base.linkRequests,
  };
}

/** 새로 만드는 웨딩홀 — 기본 구성에서 메뉴 · 보이는 것만 받고, 숫자 자료는 모두 연동 전 */
export const newHallSettings = (defaults: HallSettings): HallSettings => ({
  ...structuredClone(defaults),
  rankData: "pending",
  trafficData: "pending",
  channelData: "pending",
});

/** 채널 숫자를 보여 주는지 — 홈페이지는 '홈페이지 방문', 나머지는 '채널 숫자' */
export const channelNumbersOn = (settings: HallSettings, kind: ChannelKind) =>
  (kind === "homepage" ? settings.trafficData : settings.channelData) === "sample";

/** 화면에 보이는 채널 상태 — 확인 중은 그대로, 숫자가 연동 전이면 '연동 전' */
export const shownStatus = (settings: HallSettings, channel: { kind: ChannelKind; status: ChannelStatus }): ChannelStatus =>
  channel.status === "pending" ? "pending" : channelNumbersOn(settings, channel.kind) ? channel.status : "planned";

/** 샘플 숫자가 하나라도 보이는지 — 보이면 웨딩홀 화면 맨 위에 '샘플 화면' 띠
   (홈페이지 방문 숫자는 방문 분석 · 채널 카드 · 실시간에 나옴) */
export const showsSample = (settings: HallSettings) =>
  (settings.menus.keywords && settings.rankData === "sample") ||
  ((settings.menus.traffic || settings.menus.channels || settings.live) && settings.trafficData === "sample") ||
  (settings.menus.channels && settings.channelData === "sample");
