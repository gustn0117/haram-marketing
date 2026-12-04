import "server-only";
import { promises as fs } from "node:fs";
import { topRankKey } from "./format";
import type { RankSurface, TopRank } from "./types";

/* 마케팅 프로그램(PC 순위 프로그램 ranktracker) 순위 — 읽기만 합니다.
   PC 프로그램은 자료를 같은 서버의 /monitor(haram-marketing-monitor)로 보내고, /monitor 는 마지막 자료를 snapshot.json 에 둡니다.
   이 앱은 그 파일이 든 볼륨을 읽기 전용으로 붙여(docker-compose.override.yml · 환경변수 TRACKER_SNAPSHOT_FILE) 순위만 꺼냅니다.
   - 파일이 없거나(로컬 · 볼륨을 붙이지 않은 서버) 모양이 틀리면 자료 없음 → 화면은 '연동 전' 그대로
   - 웨딩홀 화면에는 그 웨딩홀에 연결한 광고주(Hall.trackerClientId)의 검색어 순위만 나갑니다.
     다른 광고주 · 사이트(경쟁 업체 포함) · 알림 · 순위 기록은 읽어 두지 않습니다.
   - 순위는 PC 가 보내는 keywords[].current (그 검색어를 마지막으로 확인한 값)입니다.
     PC 가 실시간 추적(10분 간격) 결과를 current 에 실어 보내면 화면도 그 시각 순위로 바뀝니다. */

export type TrackerClient = { id: number; name: string };

type TrackerKeyword = {
  clientId: number;
  keyword: string;
  /** 확인한 ISO 시각 */
  at: string;
  /** 영역별 순위 — 값이 없으면 확인하지 않는 영역, null 이면 확인한 범위 안에 없음 */
  ranks: Partial<Record<RankSurface, number | null>>;
};

type Tracker = { clients: TrackerClient[]; keywords: TrackerKeyword[] };

/** 파일을 다시 확인하는 간격 — 순위는 길게는 하루, 짧게는 10분마다 바뀜 */
const RECHECK_MS = 30_000;
/** /monitor 가 받는 자료 한도(3MB)보다 조금 넉넉히 */
const MAX_BYTES = 4 * 1024 * 1024;
/** 순위를 보여 주는 기간 — 확인한 지 이만큼 지나면 그 순위는 내림 */
const FRESH_DAYS = 7;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** 1 이상의 정수만 순위로 (그 밖의 값은 null = 범위 안에 없음) */
const positive = (value: unknown) => (typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null);

function keywordOf(row: unknown): TrackerKeyword | null {
  if (!isObject(row) || row.active !== true || typeof row.keyword !== "string") return null;
  const clientId = positive(row.client_id);
  const current = row.current;
  if (clientId === null || !isObject(current) || typeof current.checked_at !== "string") return null;
  const time = Date.parse(current.checked_at);
  if (!Number.isFinite(time)) return null;
  const ranks: TrackerKeyword["ranks"] = {};
  if (row.track_blog === true && positive(current.blog_depth) !== null) ranks.blog = positive(current.blog_rank);
  if (row.track_integrated === true && current.int_checked === true) ranks.integrated = positive(current.int_rank);
  if (row.track_place === true && current.place_checked === true) ranks.place = positive(current.place_rank);
  if (row.track_cafe === true && current.cafe_checked === true) ranks.cafe = positive(current.cafe_rank);
  return { clientId, keyword: row.keyword, at: new Date(time).toISOString(), ranks };
}

/** /monitor 의 저장 파일 { version: 1, snapshot: { clients, keywords, … }, received_at } 에서 광고주 이름과 순위만 */
function parse(raw: unknown): Tracker | null {
  if (!isObject(raw) || raw.version !== 1 || !isObject(raw.snapshot)) return null;
  const { clients, keywords } = raw.snapshot;
  if (!Array.isArray(clients) || !Array.isArray(keywords)) return null;
  return {
    clients: clients
      .flatMap((row) => {
        const id = isObject(row) ? positive(row.id) : null;
        return id !== null && isObject(row) && typeof row.name === "string" ? [{ id, name: row.name.trim().slice(0, 60) }] : [];
      })
      .sort((a, b) => a.id - b.id),
    keywords: keywords.flatMap((row) => keywordOf(row) ?? []),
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

/** 광고주 한 곳의 검색어 · 영역별 지금 순위 (키: topRankKey). 최근 7일 안에 확인한 것만, 같은 검색어가 여러 줄이면 높은 순위 */
export async function trackerRanks(clientId: number): Promise<Record<string, TopRank>> {
  const tracker = await readTracker();
  const since = Date.now() - FRESH_DAYS * 86_400_000;
  const ranks: Record<string, TopRank> = {};
  for (const row of tracker?.keywords ?? []) {
    if (row.clientId !== clientId || Date.parse(row.at) < since) continue;
    for (const [surface, rank] of Object.entries(row.ranks) as [RankSurface, number | null][]) {
      const key = topRankKey(row.keyword, surface);
      const before = ranks[key];
      if (!before || better(rank, before.rank)) ranks[key] = { rank, at: row.at };
    }
  }
  return ranks;
}
