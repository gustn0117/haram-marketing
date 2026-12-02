import type { Metadata } from "next";
import AdminSchedule, { type ScheduleQuery } from "@/components/admin/AdminSchedule";
import { requireAdmin } from "@/lib/platform/dal";

export const metadata: Metadata = { title: "일정" };

/* 웨딩홀 한 곳의 마케팅 일정 — 넣기 · 고치기 · 완료 표시 · 지우기 (모든 웨딩홀은 '전체 일정') */
export default async function HallSchedulePage({ params, searchParams }: { params: Promise<{ hallId: string }>; searchParams: Promise<ScheduleQuery> }) {
  await requireAdmin();
  const [{ hallId }, query] = await Promise.all([params, searchParams]);
  return <AdminSchedule query={query} base={`/dashboard/halls/${hallId}/schedule`} fixedHall={hallId} />;
}
