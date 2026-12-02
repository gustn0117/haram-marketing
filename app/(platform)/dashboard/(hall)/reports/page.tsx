import type { Metadata } from "next";
import { IconOut } from "@/components/hall/icons";
import { EmptyState, PageTitle, ReportArt } from "@/components/hall/ui";
import { requireHall } from "@/lib/platform/dal";
import { getReports } from "@/lib/platform/data";
import { dayMonthLabel, monthLabel, sizeLabel } from "@/lib/platform/format";

export const metadata: Metadata = { title: "월간 리포트" };

/* 월간 리포트 — 하람이 달마다 정리해 올리는 운영 결과.
   공개일이 지난 리포트는 핵심 숫자 · PDF(또는 링크)까지, 공개일 전 리포트는 하람이 '준비 중'으로 보이게 둔 것만 공개 예정일과 함께 */
export default async function ReportsPage() {
  const { hallId } = await requireHall("reports");
  const reports = await getReports(hallId);
  const ready = reports.filter((item) => item.status === "ready").length;

  return (
    <>
      <PageTitle title="월간 리포트" count={`리포트 ${ready}개`} aside={ready < reports.length ? `준비 중 ${reports.length - ready}개` : undefined} />
      {reports.length ? (
        <ul className="hp-reports">
          {reports.map((report) => {
            const isReady = report.status === "ready";
            return (
              <li key={report.id} className={isReady ? "hp-report" : "hp-report is-preparing"}>
                <span className="hp-report-art">
                  <ReportArt size={64} />
                </span>
                <div>
                  <span className={isReady ? "hp-tag is-dark" : "hp-tag is-line"}>
                    {isReady ? "발행" : `${dayMonthLabel(report.publishAt)} 공개 예정`}
                  </span>
                  <h2>{monthLabel(report.month)} 리포트</h2>
                  {report.summary ? <p>{report.summary}</p> : null}
                  {report.highlights.length ? (
                    <dl className="hp-report-facts">
                      {report.highlights.map((item) => (
                        <div key={item.label}>
                          <dt>{item.label}</dt>
                          <dd>{item.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </div>
                {report.file ? (
                  <a href={report.file.href} className="hp-btn is-line" target="_blank" rel="noopener">
                    PDF 보기
                    <span className="hp-btn-note">{sizeLabel(report.file.size)}</span>
                  </a>
                ) : report.link ? (
                  <a href={report.link} className="hp-btn is-line" target="_blank" rel="noopener noreferrer">
                    리포트 열기
                    <IconOut />
                    <span className="sr-only">(새 창)</span>
                  </a>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState>아직 올린 리포트가 없습니다. 리포트는 하람 담당자가 달마다 올립니다.</EmptyState>
      )}
    </>
  );
}
