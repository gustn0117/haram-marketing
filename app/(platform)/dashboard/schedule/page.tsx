import type { Metadata, Viewport } from "next";
import { getViewer, requireHall, requireViewer } from "@/lib/platform/dal";
import AdminSchedule from "./AdminSchedule";
import HallSchedule, { type ScheduleQuery } from "./HallSchedule";

export const metadata: Metadata = { title: "마케팅 일정" };

/** 웨딩홀 화면(흰 바탕)만 브라우저 위 막대를 흰색으로 — 하람 화면은 사이트 기본(어두운 색) */
export async function generateViewport(): Promise<Viewport> {
  const viewer = await getViewer();
  return viewer?.role === "admin" ? {} : { themeColor: "#ffffff" };
}

/* 마케팅 일정 — 같은 주소를 계정에 따라 다르게 보여 줍니다.
   웨딩홀 계정: 자기 웨딩홀 일정 달력 · 목록 (보기만) / 하람 계정: 모든 웨딩홀 일정 넣기 · 고치기 · 완료 표시 · 지우기 */
export default async function SchedulePage({ searchParams }: { searchParams: Promise<ScheduleQuery> }) {
  const [viewer, query] = await Promise.all([requireViewer(), searchParams]);
  if (viewer.role === "admin") return <AdminSchedule query={query} />;
  const { hallId } = await requireHall();
  return <HallSchedule hallId={hallId} query={query} />;
}
