import type { ScheduleItem } from "./types";

/* 마케팅 일정 달력 계산 — 달 'YYYY-MM' · 날 'YYYY-MM-DD' (한국 시간 기준). 서버 · 화면 어디서든 씁니다 */

const DAY = 86_400_000;
const KST = 9 * 3_600_000;

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

/** 오늘(한국 시간) 'YYYY-MM-DD' */
export const todayKst = (now = Date.now()) => new Date(now + KST).toISOString().slice(0, 10);

export const isMonth = (value: unknown): value is string =>
  typeof value === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(value);

/** 실제로 있는 날짜인지까지 확인 (2026-02-30 같은 값은 거름) */
export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/** 'HH:MM' (00:00 ~ 23:59) */
export const isTime = (value: unknown): value is string => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export const monthOf = (day: string) => day.slice(0, 7);

/** 달을 앞뒤로 옮김 — shiftMonth('2026-12', 1) = '2027-01' */
export function shiftMonth(month: string, delta: number) {
  const [year, value] = month.split("-").map(Number);
  return new Date(Date.UTC(year, value - 1 + delta, 1)).toISOString().slice(0, 7);
}

export const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();

/** 'YYYY-MM' → '2026년 12월' */
export const monthTitle = (month: string) => `${month.slice(0, 4)}년 ${Number(month.slice(5, 7))}월`;

/** 'YYYY-MM-DD' → '12월 3일 (수)' */
export const dayTitle = (day: string) => `${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일 (${WEEKDAYS[weekdayOf(day)]})`;

/** 'YYYY-MM-DD' → '12.3 (수)' */
export const dayShort = (day: string) => `${Number(day.slice(5, 7))}.${Number(day.slice(8, 10))} (${WEEKDAYS[weekdayOf(day)]})`;

/** 오늘 · 내일 · D-3 · 2일 전 */
export function dDay(today: string, day: string) {
  const diff = Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY);
  if (diff === 0) return "오늘";
  if (diff === 1) return "내일";
  return diff > 0 ? `D-${diff}` : `${-diff}일 전`;
}

/** 달력 칸 — 일요일부터 한 주씩. 앞뒤 달 날짜는 inMonth=false */
export function monthWeeks(month: string) {
  const [year, value] = month.split("-").map(Number);
  const first = Date.UTC(year, value - 1, 1);
  const last = Date.UTC(year, value, 0);
  const start = first - new Date(first).getUTCDay() * DAY;
  const end = last + (6 - new Date(last).getUTCDay()) * DAY;
  const weeks: { day: string; inMonth: boolean }[][] = [];
  for (let week = start; week <= end; week += 7 * DAY) {
    weeks.push(
      Array.from({ length: 7 }, (_, i) => {
        const day = new Date(week + i * DAY).toISOString().slice(0, 10);
        return { day, inMonth: day.startsWith(month) };
      }),
    );
  }
  return weeks;
}

/** 날짜 · 시간 · 제목 순 (시간을 정하지 않은 일정은 그날 맨 앞) */
export const byWhen = (a: ScheduleItem, b: ScheduleItem) =>
  a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? "") || a.title.localeCompare(b.title, "ko");

/** 날짜별로 묶음 — [날짜, 그날 일정][] (날짜순) */
export function groupByDay(items: ScheduleItem[]) {
  const days = new Map<string, ScheduleItem[]>();
  for (const item of [...items].sort(byWhen)) days.set(item.date, [...(days.get(item.date) ?? []), item]);
  return [...days.entries()];
}
