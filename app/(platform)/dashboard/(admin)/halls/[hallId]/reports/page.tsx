import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminForm from "@/components/admin/AdminForm";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { CtaRow, TextCta } from "@/components/LineCta";
import { ReportFields } from "@/components/admin/forms";
import { AdminNotice, Panel, firstParam } from "@/components/admin/ui";
import { IconOut } from "@/components/hall/icons";
import { dDay, shiftMonth, todayKst } from "@/lib/platform/calendar";
import { deleteReport, publishReportNow, saveReport } from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
import { reportState } from "@/lib/platform/data";
import { dayMonthLabel, monthLabel, sizeLabel } from "@/lib/platform/format";
import { readPlatformData } from "@/lib/platform/store";
import type { ReportRecord } from "@/lib/platform/types";

export const metadata: Metadata = { title: "리포트" };

const STATE_LABEL = { ready: "공개 중", preparing: "공개 전 · ‘준비 중’으로 보임", hidden: "공개 전 · 숨김" } as const;

/* 웨딩홀 월간 리포트 — 넣기 · 고치기(?edit=) · 지금 공개 · 지우기.
   공개일(publishAt)부터 웨딩홀 화면에 보이고, 공개일 전에는 '준비 중'으로 보일지 숨길지 고릅니다. PDF를 올리거나 링크를 넣습니다 */
export default async function HallReportsPage({
  params,
  searchParams,
}: {
  params: Promise<{ hallId: string }>;
  searchParams: Promise<{ notice?: string | string[]; edit?: string | string[] }>;
}) {
  await requireAdmin();
  const [{ hallId }, query, data] = await Promise.all([params, searchParams, readPlatformData()]);
  const hall = data.halls.find((item) => item.id === hallId);
  if (!hall) notFound();
  const today = todayKst();
  const reports = data.reports.filter((item) => item.hallId === hall.id).sort((a, b) => b.month.localeCompare(a.month) || b.publishAt.localeCompare(a.publishAt));
  const editing = reports.find((item) => item.id === firstParam(query.edit)) ?? null;
  const base = `/dashboard/halls/${hall.id}/reports`;
  const lastMonth = shiftMonth(today.slice(0, 7), -1);
  const keep = (report: ReportRecord) => (
    <>
      <input type="hidden" name="id" value={report.id} />
      <input type="hidden" name="hallId" value={hall.id} />
    </>
  );

  return (
    <>
      <AdminNotice code={query.notice} />

      <Panel
        id="report-form"
        title={editing ? `${monthLabel(editing.month)} 리포트 고치기` : "리포트 넣기"}
      >
        <AdminForm
          key={editing?.id ?? "new"}
          action={saveReport}
          submit={editing ? "리포트 저장" : "리포트 넣기"}
          pendingLabel="올리는 중…"
          extra={
            editing ? (
              <TextCta href={base} scroll={false} kind="secondary">
                고치기 취소
              </TextCta>
            ) : undefined
          }
        >
          <ReportFields hallId={hall.id} report={editing} defaults={{ month: lastMonth, publishAt: today }} />
        </AdminForm>
      </Panel>

      <Panel title={`리포트 ${reports.length}개`} flush>
        {reports.length ? (
          <ul className="ad-rows">
            {reports.map((report) => {
              const state = reportState(report, today);
              return (
                <li key={report.id} className={report.id === editing?.id ? "ad-row is-editing" : "ad-row"}>
                  <div className="ad-row-main">
                    <p className="ad-row-title">
                      <strong>{monthLabel(report.month)} 리포트</strong>
                      <span className={state === "ready" ? "hp-status is-collecting" : state === "preparing" ? "hp-status is-pending" : "hp-status"}>
                        <i aria-hidden="true" />
                        {STATE_LABEL[state]}
                      </span>
                    </p>
                    <p className="ad-row-meta">
                      공개일 {dayMonthLabel(report.publishAt)}
                      {state === "ready" ? "" : ` (${dDay(today, report.publishAt)})`}
                      {" · "}
                      {report.file ? `PDF ${sizeLabel(report.file.size)}` : report.link ? "링크" : "파일 없음"}
                      {report.highlights.length ? ` · 핵심 숫자 ${report.highlights.length}개` : ""}
                    </p>
                    {report.summary ? <p className="ad-row-text">{report.summary}</p> : null}
                  </div>
                  <CtaRow stack={false} className="ad-row-actions">
                    {report.file ? (
                      <TextCta href={`/api/platform/files/reports/${report.file.stored}`} target="_blank" rel="noopener" kind="secondary" size="sm">
                        PDF
                        <IconOut className="lc-ext" />
                        <span className="sr-only">(새 창)</span>
                      </TextCta>
                    ) : null}
                    {state !== "ready" ? (
                      <form action={publishReportNow}>
                        {keep(report)}
                        <ConfirmSubmit look={{ size: "sm" }} message={`${monthLabel(report.month)} 리포트를 오늘 날짜로 공개할까요?`}>
                          지금 공개
                        </ConfirmSubmit>
                      </form>
                    ) : null}
                    <TextCta href={`${base}?edit=${report.id}#report-form`} kind="secondary" size="sm">
                      고치기
                    </TextCta>
                    <form action={deleteReport}>
                      {keep(report)}
                      <ConfirmSubmit look={{ kind: "secondary", size: "sm" }} message={`${monthLabel(report.month)} 리포트를 지울까요?`}>
                        지우기
                      </ConfirmSubmit>
                    </form>
                  </CtaRow>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="ad-empty-line is-pad">아직 넣은 리포트가 없습니다.</p>
        )}
      </Panel>
    </>
  );
}
