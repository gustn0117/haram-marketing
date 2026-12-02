import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminForm from "@/components/admin/AdminForm";
import AdminSchedule, { type ScheduleQuery } from "@/components/admin/AdminSchedule";
import { TargetsFields } from "@/components/admin/forms";
import { AdminNotice, Panel, firstParam } from "@/components/admin/ui";
import { ProgressGrid } from "@/components/hall/ui";
import { saveTargets } from "@/lib/platform/admin-actions";
import { isMonth, monthOf, todayKst } from "@/lib/platform/calendar";
import { requireAdmin } from "@/lib/platform/dal";
import { listMonthSchedule } from "@/lib/platform/data";
import { progressOf } from "@/lib/platform/progress";
import { readPlatformData } from "@/lib/platform/store";

export const metadata: Metadata = { title: "일정" };

/* 웨딩홀 한 곳의 마케팅 일정 — 월 목표(종류별 건수 → 웨딩홀 화면 '이번 달 진행') · 넣기 · 고치기 · 완료 표시 · 지우기
   (모든 웨딩홀은 '전체 일정'). 보는 달(?m=)의 진행을 목표 칸 위에 함께 보여 줍니다 */
export default async function HallSchedulePage({ params, searchParams }: { params: Promise<{ hallId: string }>; searchParams: Promise<ScheduleQuery> }) {
  await requireAdmin();
  const [{ hallId }, query, data] = await Promise.all([params, searchParams, readPlatformData()]);
  const hall = data.halls.find((item) => item.id === hallId);
  if (!hall) notFound();
  const asked = firstParam(query.m);
  const month = isMonth(asked) ? asked : monthOf(todayKst());
  const progress = progressOf(hall.targets, await listMonthSchedule(month, hall.id));
  // 처리 뒤 안내는 이 화면 맨 위에 한 번만
  const { notice, ...rest } = query;

  return (
    <>
      <AdminNotice code={notice} />
      <Panel title="월 목표" note={progress.length ? `${Number(month.slice(5, 7))}월 진행` : undefined}>
        {progress.length ? <ProgressGrid rows={progress} /> : null}
        <AdminForm action={saveTargets} submit="월 목표 저장">
          <TargetsFields hallId={hall.id} targets={hall.targets} />
        </AdminForm>
      </Panel>
      <AdminSchedule query={rest} base={`/dashboard/halls/${hallId}/schedule`} fixedHall={hallId} />
    </>
  );
}
