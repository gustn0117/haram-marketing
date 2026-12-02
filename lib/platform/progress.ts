import { SCHEDULE_KIND_LABEL, TARGET_KINDS } from "./format";
import type { ScheduleItem, TargetKind } from "./types";

/* 이번 달 진행 — 하람이 정한 월 목표(건수)와 그 달 일정을 맞대어 셉니다. 서버 · 화면 어디서든 씁니다 */

export type ProgressRow = {
  kind: TargetKind;
  label: string;
  /** 월 목표 건수 */
  target: number;
  /** 그 달에 완료한 일정 */
  done: number;
  /** 그 달에 남은 예정 일정 */
  planned: number;
};

/** 목표가 있는 종류만, 정한 순서대로 — items 는 한 웨딩홀의 한 달 일정 */
export function progressOf(targets: Partial<Record<TargetKind, number>>, items: ScheduleItem[]): ProgressRow[] {
  return TARGET_KINDS.filter((kind) => (targets[kind] ?? 0) > 0).map((kind) => {
    const mine = items.filter((item) => item.kind === kind);
    const done = mine.filter((item) => item.status === "done").length;
    return { kind, label: SCHEDULE_KIND_LABEL[kind], target: targets[kind] ?? 0, done, planned: mine.length - done };
  });
}

/** 목표 합계 · 완료 합계 (목표보다 많이 한 건 목표까지만 셈) */
export function progressTotal(rows: ProgressRow[]) {
  return rows.reduce((sum, row) => ({ target: sum.target + row.target, done: sum.done + Math.min(row.done, row.target) }), { target: 0, done: 0 });
}
