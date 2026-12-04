import "server-only";
import { cache } from "react";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { CHANNEL_KINDS, CHANNEL_STATUSES, MAX_RANK_FEEDS, RANK_FEED_TOKEN, RANK_SURFACES, TARGET_KINDS } from "./format";
import { DEFAULT_ADMIN_LOGIN_ID, LOGIN_ID } from "./password";
import { SAMPLE_DATA, seedData } from "./sample";
import { withDefaults } from "./settings";
import type {
  AdminRecord,
  ChannelRecord,
  HallRecord,
  KeywordRecord,
  NoticeRecord,
  PlatformData,
  ReportRecord,
} from "./types";

/* 하람이 관리 화면에서 넣는 값 — JSON 파일 하나(platform-data.json): 하람 계정 · 웨딩홀 계정 · 채널 · 키워드 · 리포트 · 공지.
   마케팅 일정은 따로(lib/platform/schedule-store.ts). 서버(Docker)에서는 DATA_DIR = /app/data 가 persistent-data 볼륨이라
   재배포해도 남습니다. 파일이 아직 없으면 하람 계정만 있는 빈 상태로 시작하고(점검 · 시연용 서버는 PLATFORM_SAMPLE_DATA=1 로
   lib/platform/sample.ts 의 샘플 웨딩홀 · 자료), 처음 저장할 때 파일을 만듭니다.
   파일이 깨졌으면 덮어쓰지 않고(저장을 막음) 빈 목록을 보여 줍니다 — 이때 하람 로그인은 환경변수 비밀번호로 됩니다. */

export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "platform-data.json");
/** 올린 파일 (리포트 PDF · 로고) */
export const FILES_DIR = path.join(DATA_DIR, "platform-files");

const text = (value: unknown, fallback = "") => (typeof value === "string" ? value : fallback);
const int = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? Math.round(value) : null);
const list = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
/** http(s) 주소만 (그 밖의 값은 빈 글자) — 웨딩홀 화면에 링크로 그대로 나가는 값 */
const webUrl = (value: unknown) => (typeof value === "string" && /^https?:\/\/[^\s]+$/i.test(value) ? value : "");
const email = (value: unknown) => (typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : "");

/** 월 목표 — 1 ~ 99건만 */
function targetsOf(value: unknown): HallRecord["targets"] {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const targets: HallRecord["targets"] = {};
  for (const kind of TARGET_KINDS) {
    const count = int(raw[kind]);
    if (count !== null && count >= 1 && count <= 99) targets[kind] = count;
  }
  return targets;
}

/** 실시간 순위 주소 — 토큰 모양인 것만, 겹치면 한 번 */
const feedTokensOf = (value: unknown) =>
  [...new Set(list<unknown>(value).filter((item): item is string => typeof item === "string" && RANK_FEED_TOKEN.test(item)))].slice(0, MAX_RANK_FEEDS);

/* 읽은 값 다듬기 — 빠진 칸은 기본값, 모양이 틀린 기록은 버림 (새 칸을 더해도 옛 파일이 그대로 읽히게) */

function adminOf(raw: Partial<AdminRecord> | undefined): AdminRecord {
  return {
    loginId: typeof raw?.loginId === "string" && LOGIN_ID.test(raw.loginId) ? raw.loginId : DEFAULT_ADMIN_LOGIN_ID,
    passwordHash: typeof raw?.passwordHash === "string" ? raw.passwordHash : null,
    sessionVersion: int(raw?.sessionVersion) ?? 0,
    phone: text(raw?.phone),
    defaults: withDefaults(raw?.defaults),
    lastLoginAt: typeof raw?.lastLoginAt === "string" ? raw.lastLoginAt : null,
  };
}

function hallOf(raw: Partial<HallRecord>, defaults: AdminRecord["defaults"]): HallRecord | null {
  if (typeof raw?.id !== "string" || typeof raw.name !== "string" || typeof raw.loginId !== "string") return null;
  return {
    id: raw.id,
    name: raw.name,
    region: text(raw.region),
    loginId: raw.loginId,
    services: list<string>(raw.services).filter((item) => typeof item === "string"),
    contractStart: text(raw.contractStart),
    contractEnd: typeof raw.contractEnd === "string" && raw.contractEnd ? raw.contractEnd : null,
    manager: text(raw.manager),
    managerPhone: text(raw.managerPhone),
    managerTitle: text(raw.managerTitle),
    managerEmail: email(raw.managerEmail),
    managerKakao: webUrl(raw.managerKakao),
    managerPhoto: typeof raw.managerPhoto === "string" && raw.managerPhoto ? raw.managerPhoto : undefined,
    targets: targetsOf(raw.targets),
    crmUrl: webUrl(raw.crmUrl),
    status: raw.status === "paused" ? "paused" : "active",
    trackerClientId: int(raw.trackerClientId),
    rankFeeds: feedTokensOf(raw.rankFeeds),
    logo: typeof raw.logo === "string" && raw.logo ? raw.logo : undefined,
    passwordHash: typeof raw.passwordHash === "string" ? raw.passwordHash : null,
    sessionVersion: int(raw.sessionVersion) ?? 0,
    fee: text(raw.fee),
    memo: text(raw.memo),
    settings: withDefaults(raw.settings, defaults),
    createdAt: text(raw.createdAt),
    updatedAt: text(raw.updatedAt),
    lastLoginAt: typeof raw.lastLoginAt === "string" ? raw.lastLoginAt : null,
  };
}

function channelOf(raw: Partial<ChannelRecord>): ChannelRecord | null {
  if (typeof raw?.id !== "string" || typeof raw.hallId !== "string" || !CHANNEL_KINDS.includes(raw.kind!)) return null;
  const values: ChannelRecord["values"] = {};
  for (const [key, value] of Object.entries(raw.values ?? {})) values[key] = int(value);
  return {
    id: raw.id,
    hallId: raw.hallId,
    kind: raw.kind!,
    label: text(raw.label),
    url: text(raw.url),
    status: CHANNEL_STATUSES.includes(raw.status!) ? raw.status! : "collecting",
    values,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
    from: raw.from === "hall" ? "hall" : "admin",
    order: int(raw.order) ?? 0,
    createdAt: text(raw.createdAt),
  };
}

function keywordOf(raw: Partial<KeywordRecord>): KeywordRecord | null {
  if (typeof raw?.id !== "string" || typeof raw.hallId !== "string" || typeof raw.keyword !== "string") return null;
  const surfaces = list<KeywordRecord["primary"]>(raw.surfaces).filter((item) => RANK_SURFACES.includes(item));
  const kept = surfaces.length ? surfaces : (["integrated"] as KeywordRecord["surfaces"]);
  return {
    id: raw.id,
    hallId: raw.hallId,
    keyword: raw.keyword,
    surfaces: kept,
    primary: raw.primary && kept.includes(raw.primary) ? raw.primary : kept[0],
    monthlySearches: int(raw.monthlySearches),
    visible: raw.visible !== false,
    order: int(raw.order) ?? 0,
    createdAt: text(raw.createdAt),
  };
}

function reportOf(raw: Partial<ReportRecord>): ReportRecord | null {
  if (typeof raw?.id !== "string" || typeof raw.hallId !== "string" || typeof raw.month !== "string") return null;
  const file = raw.file && typeof raw.file.stored === "string" ? { name: text(raw.file.name, "리포트.pdf"), size: int(raw.file.size) ?? 0, stored: raw.file.stored } : null;
  return {
    id: raw.id,
    hallId: raw.hallId,
    month: raw.month,
    publishAt: text(raw.publishAt, `${raw.month}-01`),
    showBefore: raw.showBefore !== false,
    summary: text(raw.summary),
    highlights: list<{ label: string; value: string }>(raw.highlights)
      .filter((item) => item && typeof item.label === "string" && typeof item.value === "string")
      .slice(0, 4),
    file,
    link: text(raw.link),
    createdAt: text(raw.createdAt),
    updatedAt: text(raw.updatedAt),
  };
}

function noticeOf(raw: Partial<NoticeRecord>): NoticeRecord | null {
  if (typeof raw?.id !== "string" || typeof raw.text !== "string" || typeof raw.from !== "string") return null;
  return {
    id: raw.id,
    hallId: typeof raw.hallId === "string" ? raw.hallId : null,
    text: raw.text,
    from: raw.from,
    until: typeof raw.until === "string" && raw.until ? raw.until : null,
    createdAt: text(raw.createdAt),
    updatedAt: text(raw.updatedAt),
  };
}

const kept = <T>(items: (T | null)[]) => items.filter((item): item is T => item !== null);

function normalize(raw: Partial<PlatformData>): PlatformData {
  const admin = adminOf(raw.admin);
  return {
    admin,
    halls: kept(list<Partial<HallRecord>>(raw.halls).map((item) => hallOf(item, admin.defaults))),
    channels: kept(list<Partial<ChannelRecord>>(raw.channels).map(channelOf)),
    keywords: kept(list<Partial<KeywordRecord>>(raw.keywords).map(keywordOf)),
    reports: kept(list<Partial<ReportRecord>>(raw.reports).map(reportOf)),
    notices: kept(list<Partial<NoticeRecord>>(raw.notices).map(noticeOf)),
  };
}

const EMPTY = (): PlatformData => ({
  admin: adminOf(undefined),
  halls: [],
  channels: [],
  keywords: [],
  reports: [],
  notices: [],
});

/** ok=false 면 파일이 깨져 읽지 못한 것 — 이때는 저장하지 않습니다 */
async function load(): Promise<{ ok: boolean; data: PlatformData }> {
  let raw: string;
  try {
    raw = await fs.readFile(FILE, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { ok: true, data: SAMPLE_DATA ? normalize(seedData()) : EMPTY() };
    console.error("[platform] 자료 파일을 읽지 못했습니다", error);
    return { ok: false, data: EMPTY() };
  }
  try {
    return { ok: true, data: normalize(JSON.parse(raw) as Partial<PlatformData>) };
  } catch (error) {
    console.error("[platform] 자료 파일 내용이 깨졌습니다", error);
    return { ok: false, data: EMPTY() };
  }
}

/** 임시 파일에 쓴 뒤 이름을 바꿔서, 쓰는 도중에 꺼져도 파일이 반쯤 남지 않게 */
async function save(data: PlatformData) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temp = `${FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(temp, JSON.stringify({ version: 1, ...data }, null, 2), "utf8");
  await fs.rename(temp, FILE);
}

/* 읽고 · 고치고 · 쓰기를 한 번에 하나씩 — 동시에 두 번 저장해도 서로 덮어쓰지 않게.
   change 는 읽어 온 값을 그 자리에서 고치고 결과를 돌려줍니다. 결과가 undefined 가 아니면 저장합니다
   (못 찾음 · 바꿀 것 없음은 undefined 로 돌려주면 파일을 건드리지 않음). */
let queue: Promise<unknown> = Promise.resolve();

export function mutate<T>(change: (data: PlatformData) => T | undefined | Promise<T | undefined>): Promise<T | undefined> {
  const run = queue.then(async () => {
    const loaded = await load();
    if (!loaded.ok) throw new Error("자료 파일을 읽지 못해 저장하지 않았습니다.");
    const result = await change(loaded.data);
    if (result !== undefined) await save(loaded.data);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

/** 전부 읽기 — 화면 한 번 그릴 때 파일은 한 번만 읽음 (화면용으로 고르는 일은 lib/platform/data.ts).
   서버 액션 안에서는 cache 가 기억하지 않으므로 저장 뒤 다시 그리는 화면은 새 값을 읽습니다. */
export const readPlatformData = cache(async () => (await load()).data);

/** 파일 상태 — 하람 화면 맨 위 경고용 */
export async function readPlatformState() {
  const loaded = await load();
  return { ok: loaded.ok, data: loaded.data };
}

/** 새 번호 — 'hall-3f9a1c2e' 처럼 앞말 + 8자리 */
export function newId(prefix: string, taken: { id: string }[] = []) {
  for (;;) {
    const id = `${prefix}-${randomUUID().slice(0, 8)}`;
    if (!taken.some((item) => item.id === id)) return id;
  }
}

