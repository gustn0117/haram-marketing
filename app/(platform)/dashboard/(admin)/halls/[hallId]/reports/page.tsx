import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdminForm from "@/components/admin/AdminForm";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { AdminNotice, Field, Panel, firstParam } from "@/components/admin/ui";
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
  const highlights = [0, 1, 2, 3].map((i) => editing?.highlights[i] ?? { label: "", value: "" });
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
        note="공개일부터 웨딩홀 화면 ‘월간 리포트’에 보입니다."
      >
        <AdminForm
          key={editing?.id ?? "new"}
          action={saveReport}
          submit={editing ? "리포트 저장" : "리포트 넣기"}
          pendingLabel="올리는 중…"
          extra={
            editing ? (
              <Link href={base} className="hp-btn is-line" scroll={false}>
                고치기 취소
              </Link>
            ) : undefined
          }
        >
          <input type="hidden" name="id" value={editing?.id ?? ""} />
          <input type="hidden" name="hallId" value={hall.id} />
          <div className="ad-grid is-3">
            <Field label="리포트 달" htmlFor="r-month" required hint="어느 달의 결과인지">
              <input id="r-month" className="hp-input" name="month" type="month" defaultValue={editing?.month ?? lastMonth} required />
            </Field>
            <Field label="공개일" htmlFor="r-publish" required hint="이날부터 웨딩홀 화면에 보입니다.">
              <input id="r-publish" className="hp-input" name="publishAt" type="date" defaultValue={editing?.publishAt ?? today} required />
            </Field>
            <div className="ad-field">
              <span className="ad-label">공개일 전</span>
              <label className="ad-switch">
                <input type="checkbox" name="showBefore" defaultChecked={editing ? editing.showBefore : true} role="switch" />
                <span className="ad-switch-track" aria-hidden="true" />
                <span className="ad-switch-text">
                  <strong>‘준비 중’으로 보이기</strong>
                  <small>끄면 공개일까지 숨김</small>
                </span>
              </label>
            </div>
            <Field label="요약" htmlFor="r-summary" wide hint="리포트 제목 아래 한두 문장 (400자까지)">
              <textarea id="r-summary" className="hp-input" name="summary" rows={3} maxLength={400} defaultValue={editing?.summary ?? ""} />
            </Field>
          </div>
          <fieldset className="ad-group">
            <legend>핵심 숫자</legend>
            <p className="ad-group-note">공개된 리포트 카드에 보입니다. 이름과 값을 둘 다 넣은 칸만 보입니다. 예: 홈페이지 방문 · 4,980회</p>
            <div className="ad-pairs">
              {highlights.map((item, i) => (
                <div key={i} className="ad-pair">
                  <input className="hp-input" name={`hl_label_${i}`} defaultValue={item.label} maxLength={20} placeholder="이름" aria-label={`핵심 숫자 ${i + 1} 이름`} />
                  <input className="hp-input" name={`hl_value_${i}`} defaultValue={item.value} maxLength={20} placeholder="값" aria-label={`핵심 숫자 ${i + 1} 값`} />
                </div>
              ))}
            </div>
          </fieldset>
          <fieldset className="ad-group">
            <legend>리포트 파일</legend>
            <div className="ad-grid">
              <Field
                label="PDF 올리기"
                htmlFor="r-file"
                hint={editing?.file ? `지금 파일: ${editing.file.name} (${sizeLabel(editing.file.size)}). 새로 올리면 바뀝니다.` : "25MB까지. 웨딩홀은 ‘PDF 보기’로 엽니다."}
              >
                <input id="r-file" className="ad-file" name="file" type="file" accept="application/pdf,.pdf" />
              </Field>
              <Field label="또는 링크" htmlFor="r-link" hint="구글 드라이브 등. PDF가 있으면 PDF가 먼저 보입니다.">
                <input id="r-link" className="hp-input" name="link" defaultValue={editing?.link ?? ""} placeholder="https://" inputMode="url" />
              </Field>
            </div>
            {editing?.file ? (
              <label className="ad-check-line">
                <input type="checkbox" name="removeFile" />
                지금 올린 PDF 지우기
              </label>
            ) : null}
          </fieldset>
        </AdminForm>
      </Panel>

      <Panel title={`리포트 ${reports.length}개`} note="최근 달부터" flush>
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
                  <div className="ad-row-actions">
                    {report.file ? (
                      <a href={`/api/platform/files/reports/${report.file.stored}`} target="_blank" rel="noopener" className="hp-btn is-ghost is-sm">
                        PDF
                        <IconOut />
                      </a>
                    ) : null}
                    {state !== "ready" ? (
                      <form action={publishReportNow}>
                        {keep(report)}
                        <ConfirmSubmit className="hp-btn is-dark is-sm" message={`${monthLabel(report.month)} 리포트를 오늘 날짜로 공개할까요?`}>
                          지금 공개
                        </ConfirmSubmit>
                      </form>
                    ) : null}
                    <Link href={`${base}?edit=${report.id}#report-form`} className="hp-btn is-line is-sm">
                      고치기
                    </Link>
                    <form action={deleteReport}>
                      {keep(report)}
                      <ConfirmSubmit className="hp-btn is-ghost is-sm" message={`${monthLabel(report.month)} 리포트를 지울까요? 올린 PDF도 지워집니다.`}>
                        지우기
                      </ConfirmSubmit>
                    </form>
                  </div>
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
