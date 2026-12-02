import type { Metadata } from "next";
import AdminSchedule, { type ScheduleQuery } from "@/components/admin/AdminSchedule";
import { AdminTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/platform/dal";

export const metadata: Metadata = { title: "전체 일정" };

/* 모든 웨딩홀의 마케팅 일정 — 웨딩홀마다 넣으면 그 웨딩홀이 로그인해서 달력으로 봅니다 */
export default async function CalendarPage({ searchParams }: { searchParams: Promise<ScheduleQuery> }) {
  await requireAdmin();
  const query = await searchParams;
  return (
    <>
      <AdminTitle title="전체 일정" lead="모든 웨딩홀의 마케팅 일정을 한 달력에서 넣고 고칩니다. 웨딩홀은 자기 일정만 봅니다." />
      <AdminSchedule query={query} base="/dashboard/calendar" />
    </>
  );
}
