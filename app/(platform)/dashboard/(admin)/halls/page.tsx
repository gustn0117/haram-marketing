import type { Metadata } from "next";
import Link from "next/link";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { AdminNotice, AdminTitle, DataChip, HallAvatar, HallStatus, Panel, firstParam } from "@/components/admin/ui";
import { ChannelIcon } from "@/components/hall/art";
import { IconEye, IconPlus } from "@/components/hall/icons";
import { dayShort, todayKst } from "@/lib/platform/calendar";
import { approveChannel, startPreview } from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
import { listUpcomingAll, reportState } from "@/lib/platform/data";
import { CHANNEL_LABEL, dateLabel, dayMonthLabel, displayUrl, monthLabel, timeAgo } from "@/lib/platform/format";
import { readPlatformData } from "@/lib/platform/store";

export const metadata: Metadata = { title: "웨딩홀 관리" };

type Query = { status?: string | string[]; notice?: string | string[] };

const FILTERS = [
  { id: "all", label: "전체" },
  { id: "active", label: "로그인 사용" },
  { id: "paused", label: "로그인 중지" },
] as const;

/* 하람 관리 첫 화면 — 확인할 일(웨딩홀이 등록한 링크 · 곧 공개할 리포트) · 웨딩홀 카드(계정 상태 · 마지막 로그인 · 숫자 자료 · 다음 일정) */
export default async function HallsPage({ searchParams }: { searchParams: Promise<Query> }) {
  await requireAdmin();
  const [data, upcoming, query] = await Promise.all([readPlatformData(), listUpcomingAll(7), searchParams]);
  const today = todayKst();
  const weekLater = new Date(Date.parse(`${today}T00:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
  const filter = FILTERS.find((item) => item.id === firstParam(query.status))?.id ?? "all";
  const halls = data.halls.filter((hall) => filter === "all" || hall.status === filter);
  const nameOf = (hallId: string) => data.halls.find((hall) => hall.id === hallId)?.name ?? "";
  const pendingLinks = data.channels.filter((item) => item.status === "pending");
  const soonReports = data.reports
    .filter((item) => item.publishAt > today && item.publishAt <= weekLater)
    .sort((a, b) => a.publishAt.localeCompare(b.publishAt));
  const active = data.halls.filter((hall) => hall.status === "active").length;

  return (
    <>
      <AdminTitle
        title="웨딩홀"
        lead="계약한 웨딩홀마다 계정을 만들고, 웨딩홀이 로그인해서 보는 화면을 하나하나 정합니다."
        actions={
          <Link href="/dashboard/halls/new" className="hp-btn is-dark">
            <IconPlus />
            웨딩홀 추가
          </Link>
        }
      />
      <AdminNotice code={query.notice} />

      <dl className="ad-stats">
        <div>
          <dt>로그인 사용</dt>
          <dd>
            {active}
            <small>곳</small>
          </dd>
        </div>
        <div>
          <dt>확인할 링크</dt>
          <dd className={pendingLinks.length ? "is-alert" : undefined}>
            {pendingLinks.length}
            <small>개</small>
          </dd>
        </div>
        <div>
          <dt>7일 안 일정</dt>
          <dd>
            {upcoming.length}
            <small>개</small>
          </dd>
        </div>
        <div>
          <dt>7일 안 공개할 리포트</dt>
          <dd>
            {soonReports.length}
            <small>개</small>
          </dd>
        </div>
      </dl>

      {pendingLinks.length || soonReports.length ? (
        <Panel title="확인할 일" note="웨딩홀이 등록한 링크와 곧 공개할 리포트" flush>
          <ul className="ad-todo">
            {pendingLinks.map((channel) => (
              <li key={channel.id}>
                <span className="ad-todo-icon">
                  <ChannelIcon kind={channel.kind} size={32} />
                </span>
                <div className="ad-todo-text">
                  <strong>
                    {nameOf(channel.hallId)} · {CHANNEL_LABEL[channel.kind]} 링크 확인
                  </strong>
                  <a href={channel.url} target="_blank" rel="noopener noreferrer">
                    {displayUrl(channel.url)}
                  </a>
                </div>
                <div className="ad-todo-actions">
                  <form action={approveChannel}>
                    <input type="hidden" name="id" value={channel.id} />
                    <input type="hidden" name="hallId" value={channel.hallId} />
                    <input type="hidden" name="back" value="/dashboard/halls" />
                    <ConfirmSubmit className="hp-btn is-dark is-sm" message={`${displayUrl(channel.url)} 주소를 확인 완료로 바꿀까요?`}>
                      확인 완료
                    </ConfirmSubmit>
                  </form>
                  <Link href={`/dashboard/halls/${channel.hallId}/channels?edit=${channel.id}#channel-form`} className="hp-btn is-line is-sm">
                    고치기
                  </Link>
                </div>
              </li>
            ))}
            {soonReports.map((report) => (
              <li key={report.id}>
                <span className="ad-todo-date">{dayMonthLabel(report.publishAt)}</span>
                <div className="ad-todo-text">
                  <strong>
                    {nameOf(report.hallId)} · {monthLabel(report.month)} 리포트 공개 예정
                  </strong>
                  <span>{report.file ? "PDF 올림" : report.link ? "링크 넣음" : "PDF · 링크 없음"}</span>
                </div>
                <div className="ad-todo-actions">
                  <Link href={`/dashboard/halls/${report.hallId}/reports?edit=${report.id}#report-form`} className="hp-btn is-line is-sm">
                    리포트 고치기
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      <div className="ad-bar">
        <nav className="hp-tabs" aria-label="웨딩홀 거르기">
          {FILTERS.map((item) => (
            <Link
              key={item.id}
              href={item.id === "all" ? "/dashboard/halls" : `/dashboard/halls?status=${item.id}`}
              aria-current={filter === item.id ? "true" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <p className="ad-bar-count">{halls.length}곳</p>
      </div>

      {halls.length ? (
        <ul className="ad-halls">
          {halls.map((hall) => {
            const channels = data.channels.filter((item) => item.hallId === hall.id);
            const keywords = data.keywords.filter((item) => item.hallId === hall.id);
            const reports = data.reports.filter((item) => item.hallId === hall.id);
            const published = reports.filter((item) => reportState(item, today) === "ready").length;
            const next = upcoming.find((item) => item.hallId === hall.id);
            const waiting = channels.filter((item) => item.status === "pending").length;
            return (
              <li key={hall.id} className={hall.status === "paused" ? "ad-hall is-paused" : "ad-hall"}>
                <div className="ad-hall-top">
                  <HallAvatar hall={hall} size={48} />
                  <div className="ad-hall-name">
                    <h2>
                      <Link href={`/dashboard/halls/${hall.id}`}>{hall.name}</Link>
                    </h2>
                    <p>
                      {hall.region ? `${hall.region} · ` : ""}아이디 {hall.loginId}
                    </p>
                  </div>
                  <HallStatus status={hall.status} />
                </div>
                <dl className="ad-hall-facts">
                  <div>
                    <dt>마지막 로그인</dt>
                    <dd>{hall.lastLoginAt ? timeAgo(hall.lastLoginAt) : "아직 없음"}</dd>
                  </div>
                  <div>
                    <dt>계약</dt>
                    <dd>
                      {hall.contractStart ? dateLabel(hall.contractStart) : "—"}
                      {hall.contractEnd ? ` ~ ${dateLabel(hall.contractEnd)}` : "부터"}
                    </dd>
                  </div>
                  <div>
                    <dt>키워드 · 채널 · 리포트</dt>
                    <dd>
                      {keywords.filter((item) => item.visible).length} · {channels.length}
                      {waiting ? <em> (확인 {waiting})</em> : null} · {published}
                    </dd>
                  </div>
                  <div>
                    <dt>다음 일정</dt>
                    <dd>{next ? `${dayShort(next.date)} ${next.title}` : "7일 안에 없음"}</dd>
                  </div>
                </dl>
                <p className="ad-hall-chips">
                  <DataChip label="순위" mode={hall.settings.rankData} />
                  <DataChip label="방문" mode={hall.settings.trafficData} />
                  {hall.settings.live ? <span className="ad-chip">실시간 켬</span> : null}
                </p>
                <div className="ad-hall-actions">
                  <Link href={`/dashboard/halls/${hall.id}`} className="hp-btn is-dark is-sm">
                    관리
                  </Link>
                  <form action={startPreview}>
                    <input type="hidden" name="id" value={hall.id} />
                    <button type="submit" className="hp-btn is-line is-sm">
                      <IconEye />
                      고객 화면
                    </button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="hp-empty">
          <p>{filter === "all" ? "아직 만든 웨딩홀 계정이 없습니다." : "이 조건에 맞는 웨딩홀이 없습니다."}</p>
          <Link href="/dashboard/halls/new" className="hp-btn is-dark">
            웨딩홀 추가
          </Link>
        </div>
      )}
    </>
  );
}
