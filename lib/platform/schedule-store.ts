import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { isDay, isTime } from "./calendar";
import { SCHEDULE_KINDS, TOP_SURFACES } from "./format";
import { sampleSchedule } from "./sample";
import type { ScheduleItem, TopRank } from "./types";

/* 마케팅 일정 저장 — JSON 파일 하나 (문의 저장 lib/inquiries.ts 와 같은 폴더).
   서버(Docker)에서는 DATA_DIR = /app/data 가 persistent-data 볼륨이라 재배포해도 남습니다.
   파일이 아직 없으면 샘플 일정(lib/platform/sample.ts)을 보여 주고, 하람이 처음 저장할 때 샘플과 함께 파일을 만듭니다.
   계정 · 채널을 DB 로 옮길 때 이 파일의 함수만 바꾸면 화면 · 저장 처리(schedule-actions.ts)는 그대로입니다. */

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "platform-schedule.json");

/** 저장할 때 넣는 값 — 상단 노출 확인 시각(topAt)은 저장하면서 정함 */
export type ScheduleInput = Omit<ScheduleItem, "id" | "createdAt" | "updatedAt" | "topAt">;

/** 나중에 더한 칸 (결과 링크 · 결과 글 제목 · 상단 노출) — 옛 파일에는 없을 수 있음 */
type StoredItem = Omit<ScheduleItem, "link" | "linkTitle" | "top" | "topAt"> & { link?: unknown; linkTitle?: unknown; top?: unknown; topAt?: unknown };

/** 상단 노출 검색어 — 모양이 맞는 것만, 최대 3개 */
function topsOf(value: unknown): TopRank[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (row): row is TopRank =>
        !!row &&
        typeof row.keyword === "string" &&
        row.keyword.length > 0 &&
        row.keyword.length <= 30 &&
        TOP_SURFACES.includes(row.surface) &&
        (row.rank === null || (Number.isInteger(row.rank) && row.rank >= 1 && row.rank <= 99)),
    )
    .slice(0, 3)
    .map((row) => ({ keyword: row.keyword, surface: row.surface, rank: row.rank }));
}

const sameTops = (a: TopRank[], b: TopRank[]) => JSON.stringify(a) === JSON.stringify(b);

const isItem = (value: unknown): value is StoredItem => {
  const item = value as ScheduleItem;
  return (
    !!item &&
    typeof item.id === "string" &&
    typeof item.hallId === "string" &&
    isDay(item.date) &&
    (item.time === null || isTime(item.time)) &&
    SCHEDULE_KINDS.includes(item.kind) &&
    typeof item.title === "string" &&
    typeof item.note === "string" &&
    (item.status === "planned" || item.status === "done")
  );
};

/** ok=false 면 파일이 깨져 읽지 못한 것 — 이때는 덮어쓰지 않습니다 */
async function load(): Promise<{ ok: boolean; items: ScheduleItem[] }> {
  let raw: string;
  try {
    raw = await fs.readFile(FILE, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { ok: true, items: sampleSchedule() };
    console.error("[schedule] 일정 파일을 읽지 못했습니다", error);
    return { ok: false, items: [] };
  }
  try {
    const parsed = JSON.parse(raw) as { items?: unknown };
    // 나중에 더한 칸 — 결과 링크는 http(s) 주소만, 상단 노출은 검색어가 있을 때만 확인 시각을 둠
    const items = Array.isArray(parsed.items) ? parsed.items.filter(isItem) : [];
    return {
      ok: true,
      items: items.map((item) => {
        const link = typeof item.link === "string" && /^https?:\/\/\S+$/i.test(item.link) ? item.link : "";
        const top = topsOf(item.top);
        return {
          ...item,
          link,
          linkTitle: link && typeof item.linkTitle === "string" ? item.linkTitle.slice(0, 120) : "",
          top,
          topAt: top.length && typeof item.topAt === "string" && !Number.isNaN(Date.parse(item.topAt)) ? item.topAt : null,
        };
      }),
    };
  } catch (error) {
    console.error("[schedule] 일정 파일 내용이 깨졌습니다", error);
    return { ok: false, items: [] };
  }
}

/** 임시 파일에 쓴 뒤 이름을 바꿔서, 쓰는 도중에 꺼져도 파일이 반쯤 남지 않게 */
async function save(items: ScheduleItem[]) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temp = `${FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(temp, JSON.stringify({ version: 1, items }, null, 2), "utf8");
  await fs.rename(temp, FILE);
}

/* 읽고 · 고치고 · 쓰기를 한 번에 하나씩 — 동시에 두 번 저장해도 서로 덮어쓰지 않게 */
let queue: Promise<unknown> = Promise.resolve();

function mutate<T>(change: (items: ScheduleItem[]) => { items: ScheduleItem[]; result: T }): Promise<T> {
  const run = queue.then(async () => {
    const loaded = await load();
    if (!loaded.ok) throw new Error("일정 파일을 읽지 못해 저장하지 않았습니다.");
    const { items, result } = change(loaded.items);
    await save(items);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

/** 전체 일정 (걸러서 쓰는 쪽은 lib/platform/data.ts) */
export async function readSchedule() {
  return (await load()).items;
}

export function addScheduleItem(input: ScheduleInput) {
  const now = new Date().toISOString();
  const item: ScheduleItem = { ...input, topAt: input.top.length ? now : null, id: randomUUID(), createdAt: now, updatedAt: now };
  return mutate((items) => ({ items: [...items, item], result: item }));
}

/** 고친 일정 — 없는 번호면 null. 상단 노출 검색어 · 순위가 바뀌었거나 '오늘 다시 확인'(recheck)이면 확인 시각을 지금으로 */
export function updateScheduleItem(id: string, input: ScheduleInput, recheck = false) {
  return mutate((items) => {
    const found = items.find((item) => item.id === id);
    if (!found) return { items, result: null };
    const now = new Date().toISOString();
    const topAt = !input.top.length ? null : !recheck && sameTops(found.top, input.top) && found.topAt ? found.topAt : now;
    const next: ScheduleItem = { ...found, ...input, topAt, id, updatedAt: now };
    return { items: items.map((item) => (item.id === id ? next : item)), result: next };
  });
}

/** 예정 ↔ 완료 — 없는 번호면 null */
export function setScheduleStatus(id: string, status: ScheduleItem["status"]) {
  return mutate((items) => {
    const found = items.find((item) => item.id === id);
    if (!found) return { items, result: null };
    const next: ScheduleItem = { ...found, status, updatedAt: new Date().toISOString() };
    return { items: items.map((item) => (item.id === id ? next : item)), result: next };
  });
}

/** 지운 일정 — 없는 번호면 null */
export function removeScheduleItem(id: string) {
  return mutate((items) => ({
    items: items.filter((item) => item.id !== id),
    result: items.find((item) => item.id === id) ?? null,
  }));
}

/** 웨딩홀을 지울 때 — 그 웨딩홀 일정 전부. 지운 개수 */
export function removeHallSchedule(hallId: string) {
  return mutate((items) => ({
    items: items.filter((item) => item.hallId !== hallId),
    result: items.filter((item) => item.hallId === hallId).length,
  }));
}
