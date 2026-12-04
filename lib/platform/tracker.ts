import "server-only";
import { promises as fs } from "node:fs";
import { RANK_FEED_TOKEN, topRankKey } from "./format";
import type { RankSurface, TopRank } from "./types";

/* 마케팅 프로그램(PC 순위 프로그램 ranktracker) 순위 — 읽기만 합니다.
   PC 프로그램은 자료를 같은 서버의 /monitor(haram-marketing-monitor)로 보내고, /monitor 는 마지막 자료를 snapshot.json 에 둡니다.
   이 앱은 그 파일이 든 볼륨을 읽기 전용으로 붙여(docker-compose.override.yml · 환경변수 TRACKER_SNAPSHOT_FILE) 순위만 꺼냅니다.
   - 파일이 없거나(로컬 · 볼륨을 붙이지 않은 서버) 모양이 틀리면 자료 없음 → 화면은 '연동 전' 그대로
   - 매일 확인 순위: keywords[].current (그 검색어를 마지막으로 확인한 값, 매일 09:00).
     웨딩홀에 연결한 광고주(Hall.trackerClientId)의 검색어만 씁니다.
   - 실시간 순위: rank_feeds — PC 프로그램의 실시간 순위 화면에서 [API 꺼내기 → 공개 시작]을 누른 키워드만 10분마다 올라옵니다.
     광고주 번호 없이 토큰 하나로만 찾을 수 있어서, 하람이 웨딩홀에 붙인 토큰(Hall.rankFeeds)의 것만 씁니다.
     /monitor 의 공개 순위 주소(/monitor/api/public/ranks/<토큰>)와 같은 자료이고, 파일을 바로 읽으니 따로 주소를 부르지 않습니다.
   다른 광고주 · 사이트(경쟁 업체 포함) · 알림 · 순위 기록은 읽어 두지 않습니다. */

export type TrackerClient = { id: number; name: string };

type TrackerKeyword = {
  clientId: number;
  keyword: string;
  /** 확인한 ISO 시각 */
  at: string;
  /** 영역별 순위 — 값이 없으면 확인하지 않는 영역, null 이면 확인한 범위 안에 없음 */
  ranks: Partial<Record<RankSurface, number | null>>;
};

/** 실시간 순위의 채널 — 네이버 검색 영역 + 웹사이트 */
export type FeedChannel = RankSurface | "web";
const FEED_CHANNELS: readonly string[] = ["blog", "web", "place", "integrated", "cafe"];

type TrackerFeed = {
  /** PC 프로그램에 적은 키워드 이름 */
  label: string;
  /** 대표 채널 */
  channel: FeedChannel;
  /** 실시간 추적 간격(분) — 실시간 추적이 아니면 null */
  interval: number | null;
  /** 채널별 마지막 확인 — 한 번도 확인하지 않은 채널은 없음, rank null 이면 확인한 범위 안에 없음 */
  ranks: Partial<Record<FeedChannel, { rank: number | null; at: string }>>;
};

type Tracker = {
  clients: TrackerClient[];
  keywords: TrackerKeyword[];
  /** 토큰 → 실시간 순위 */
  feeds: Map<string, TrackerFeed>;
  /** /monitor 가 PC 자료를 마지막으로 받은 시각(ms) — PC 가 켜져 있으면 30초마다 새로 받음 */
  receivedAt: number | null;
};

/** 파일을 다시 확인하는 간격 — 순위는 길게는 하루, 짧게는 10분마다 바뀜 */
const RECHECK_MS = 30_000;
/** /monitor 가 받는 자료 한도(3MB)보다 조금 넉넉히 */
const MAX_BYTES = 4 * 1024 * 1024;
/** 순위를 보여 주는 기간 — 확인한 지 이만큼 지나면 그 순위는 내림 */
const FRESH_DAYS = 7;
/** PC 소식이 이만큼 끊기면 '실시간' 표시를 내림 (/monitor 는 90초, 이 앱은 파일을 30초마다 보므로 넉넉히) */
const LINK_MS = 3 * 60_000;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** 1 이상의 정수만 순위로 (그 밖의 값은 null = 범위 안에 없음) */
const positive = (value: unknown) => (typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null);

/** 읽을 수 있는 시각이면 ISO 로, 아니면 null */
function isoOf(value: unknown) {
  const time = typeof value === "string" ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

function keywordOf(row: unknown): TrackerKeyword | null {
  if (!isObject(row) || row.active !== true || typeof row.keyword !== "string") return null;
  const clientId = positive(row.client_id);
  const current = row.current;
  if (clientId === null || !isObject(current)) return null;
  const at = isoOf(current.checked_at);
  if (!at) return null;
  const ranks: TrackerKeyword["ranks"] = {};
  if (row.track_blog === true && positive(current.blog_depth) !== null) ranks.blog = positive(current.blog_rank);
  if (row.track_integrated === true && current.int_checked === true) ranks.integrated = positive(current.int_rank);
  if (row.track_place === true && current.place_checked === true) ranks.place = positive(current.place_rank);
  if (row.track_cafe === true && current.cafe_checked === true) ranks.cafe = positive(current.cafe_rank);
  return { clientId, keyword: row.keyword, at, ranks };
}

function feedOf(row: unknown): [string, TrackerFeed] | null {
  if (!isObject(row) || typeof row.token !== "string" || !RANK_FEED_TOKEN.test(row.token)) return null;
  if (typeof row.label !== "string" || !row.label.trim() || typeof row.channel !== "string" || !FEED_CHANNELS.includes(row.channel)) return null;
  if (!Array.isArray(row.channels)) return null;
  const ranks: TrackerFeed["ranks"] = {};
  for (const item of row.channels) {
    if (!isObject(item) || typeof item.id !== "string" || !FEED_CHANNELS.includes(item.id)) continue;
    const at = isoOf(item.checked_at);
    if (at) ranks[item.id as FeedChannel] = { rank: positive(item.rank), at };
  }
  const feed: TrackerFeed = {
    label: row.label.trim().replace(/\s+/g, " ").slice(0, 100),
    channel: row.channel as FeedChannel,
    interval: row.live === true ? positive(row.interval_minutes) : null,
    ranks,
  };
  return [row.token, feed];
}

/** /monitor 의 저장 파일 { version: 1, snapshot: { clients, keywords, rank_feeds, … }, received_at } 에서 광고주 이름과 순위만 */
function parse(raw: unknown): Tracker | null {
  if (!isObject(raw) || raw.version !== 1 || !isObject(raw.snapshot)) return null;
  const { clients, keywords, rank_feeds: feeds } = raw.snapshot;
  if (!Array.isArray(clients) || !Array.isArray(keywords)) return null;
  const received = isoOf(raw.received_at);
  return {
    clients: clients
      .flatMap((row) => {
        const id = isObject(row) ? positive(row.id) : null;
        return id !== null && isObject(row) && typeof row.name === "string" ? [{ id, name: row.name.trim().slice(0, 60) }] : [];
      })
      .sort((a, b) => a.id - b.id),
    keywords: keywords.flatMap((row) => keywordOf(row) ?? []),
    feeds: new Map(
      Array.isArray(feeds)
        ? feeds.flatMap((row) => {
            const entry = feedOf(row);
            return entry ? [entry] : [];
          })
        : [],
    ),
    receivedAt: received ? Date.parse(received) : null,
  };
}

let memo: { checkedAt: number; mtimeMs: number; size: number; value: Tracker | null } | null = null;

/** 마지막으로 읽은 자료 — 30초에 한 번 파일이 바뀌었는지 보고, 바뀌었을 때만 다시 읽음.
   잠깐 못 읽으면 앞서 읽은 자료를 그대로 씀 */
async function readTracker(): Promise<Tracker | null> {
  const file = process.env.TRACKER_SNAPSHOT_FILE?.trim();
  if (!file) return null;
  const now = Date.now();
  if (memo && now - memo.checkedAt < RECHECK_MS) return memo.value;
  try {
    const info = await fs.stat(file);
    if (memo && memo.mtimeMs === info.mtimeMs && memo.size === info.size) {
      memo.checkedAt = now;
    } else {
      if (!info.isFile() || info.size > MAX_BYTES) throw new Error("tracker file");
      const value = parse(JSON.parse(await fs.readFile(file, "utf8")));
      if (!value) throw new Error("tracker shape");
      memo = { checkedAt: now, mtimeMs: info.mtimeMs, size: info.size, value };
    }
  } catch {
    memo = memo ? { ...memo, checkedAt: now } : { checkedAt: now, mtimeMs: -1, size: -1, value: null };
  }
  return memo.value;
}

/** 하람 계정 전용 — 마케팅 프로그램의 광고주 (관리 화면에서 웨딩홀과 연결). 자료를 못 읽으면 null */
export async function listTrackerClients(): Promise<TrackerClient[] | null> {
  return (await readTracker())?.clients ?? null;
}

const better = (rank: number | null, than: number | null) => rank !== null && (than === null || rank < than);

/** 광고주 한 곳의 검색어 · 영역별 매일 확인 순위 (키: topRankKey). 최근 7일 안에 확인한 것만, 같은 검색어가 여러 줄이면 높은 순위 */
export async function trackerRanks(clientId: number): Promise<Record<string, TopRank>> {
  const tracker = await readTracker();
  const since = Date.now() - FRESH_DAYS * 86_400_000;
  const ranks: Record<string, TopRank> = {};
  for (const row of tracker?.keywords ?? []) {
    if (row.clientId !== clientId || Date.parse(row.at) < since) continue;
    for (const [surface, rank] of Object.entries(row.ranks) as [RankSurface, number | null][]) {
      const key = topRankKey(row.keyword, surface);
      const before = ranks[key];
      if (!before || better(rank, before.rank)) ranks[key] = { rank, at: row.at, live: false };
    }
  }
  return ranks;
}

/** 실시간 추적이 지금 도는지 — PC 가 연결돼 있고, 추적 간격의 두 배 + 5분 안에 확인한 순위 */
function isLive(feed: TrackerFeed, at: string, receivedAt: number | null, now: number) {
  if (feed.interval === null || receivedAt === null || now - receivedAt > LINK_MS) return false;
  return now - Date.parse(at) <= (feed.interval * 2 + 5) * 60_000;
}

/** 웨딩홀에 붙인 실시간 순위 주소(토큰)의 검색어 · 영역별 순위 (키: topRankKey). 최근 7일 안에 확인한 것만, 같은 열쇠면 최근 확인 */
export async function trackerFeedRanks(tokens: string[]): Promise<Record<string, TopRank>> {
  if (!tokens.length) return {};
  const tracker = await readTracker();
  if (!tracker) return {};
  const now = Date.now();
  const since = now - FRESH_DAYS * 86_400_000;
  const ranks: Record<string, TopRank> = {};
  for (const token of tokens) {
    const feed = tracker.feeds.get(token);
    if (!feed) continue;
    for (const [channel, value] of Object.entries(feed.ranks) as [FeedChannel, { rank: number | null; at: string }][]) {
      if (channel === "web" || Date.parse(value.at) < since) continue;
      const key = topRankKey(feed.label, channel);
      const before = ranks[key];
      if (!before || value.at > before.at) ranks[key] = { rank: value.rank, at: value.at, live: isLive(feed, value.at, tracker.receivedAt, now) };
    }
  }
  return ranks;
}

/** 관리 화면에 보이는 실시간 순위 주소 하나 — found false 면 프로그램 자료에 없는 토큰(공개를 껐거나 바뀐 주소) */
export type TrackerFeedState =
  | { token: string; found: false }
  | { token: string; found: true; label: string; channel: FeedChannel; rank: number | null; at: string | null; live: boolean };

/** 하람 계정 전용 — 웨딩홀에 붙인 실시간 순위 주소마다 지금 상태 (대표 채널 순위). 자료를 못 읽으면 null */
export async function trackerFeedStates(tokens: string[]): Promise<TrackerFeedState[] | null> {
  const tracker = await readTracker();
  if (!tracker) return null;
  const now = Date.now();
  return tokens.map((token): TrackerFeedState => {
    const feed = tracker.feeds.get(token);
    if (!feed) return { token, found: false };
    const main = feed.ranks[feed.channel];
    return {
      token,
      found: true,
      label: feed.label,
      channel: feed.channel,
      rank: main?.rank ?? null,
      at: main?.at ?? null,
      live: main ? isLive(feed, main.at, tracker.receivedAt, now) : false,
    };
  });
}
