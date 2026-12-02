import type { Metadata } from "next";
import { requireHall } from "@/lib/platform/dal";
import HallSchedule, { type ScheduleQuery } from "./HallSchedule";

export const metadata: Metadata = { title: "마케팅 일정" };

/* 마케팅 일정 — 하람이 넣은 자기 웨딩홀 일정 달력 · 목록 (보기만). 하람이 일정을 넣는 화면은 웨딩홀 관리의 '일정' 탭과 '전체 일정' */
export default async function SchedulePage({ searchParams }: { searchParams: Promise<ScheduleQuery> }) {
  const [{ hallId, preview }, query] = await Promise.all([requireHall("schedule"), searchParams]);
  return <HallSchedule hallId={hallId} query={query} preview={preview} />;
}
