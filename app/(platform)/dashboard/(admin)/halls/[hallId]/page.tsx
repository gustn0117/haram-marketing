import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminNotice, DataChip, MoreLink, Panel, firstParam } from "@/components/admin/ui";
import { dDay, dayShort, monthOf, todayKst } from "@/lib/platform/calendar";
import { requireAdmin } from "@/lib/platform/dal";
import { listMonthSchedule, noticeState, reportState } from "@/lib/platform/data";
import { CHANNEL_LABEL, HALL_MENUS, MENU_LABEL, SCHEDULE_KIND_LABEL, STATUS_LABEL, dateLabel, dayMonthLabel, displayUrl, monthLabel } from "@/lib/platform/format";
import { progressOf } from "@/lib/platform/progress";
import { showsSample, shownStatus } from "@/lib/platform/settings";
import { readPlatformData } from "@/lib/platform/store";

export const metadata: Metadata = { title: "웨딩홀 요약" };

/* 웨딩홀 한 곳 요약 — 탭마다 지금 상태를 한눈에(계정 · 화면 구성 · 채널 · 키워드 · 리포트 · 일정 · 공지 · 하람 메모), 누르면 그 탭으로 */
export default async function HallSummaryPage({
  params,
  searchParams,
}: {
  params: Promise<{ hallId: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  await requireAdmin();
  const [{ hallId }, query, data] = await Promise.all([params, searchParams, readPlatformData()]);
  const hall = data.halls.find((item) => item.id === hallId);
  if (!hall) notFound();
  const today = todayKst();
  const base = `/dashboard/halls/${hall.id}`;
  const thisMonth = monthOf(today);
  const monthPlan = await listMonthSchedule(thisMonth, hall.id);
  const planDone = monthPlan.filter((item) => item.status === "done").length;
  const progress = progressOf(hall.targets, monthPlan);
  const channels = data.channels.filter((item) => item.hallId === hall.id).sort((a, b) => a.order - b.order);
  const keywords = data.keywords.filter((item) => item.hallId === hall.id);
  const shownKeywords = keywords.filter((item) => item.visible);
  const reports = data.reports.filter((item) => item.hallId === hall.id).sort((a, b) => b.month.localeCompare(a.month));
  const published = reports.filter((item) => reportState(item, today) === "ready");
  const waiting = reports.filter((item) => reportState(item, today) !== "ready").sort((a, b) => a.publishAt.localeCompare(b.publishAt));
  const notices = data.notices.filter((item) => (item.hallId === null || item.hallId === hall.id) && noticeState(item, today) === "active");
  const menusOn = HALL_MENUS.filter((menu) => hall.settings.menus[menu]);
  const justCreated = firstParam(query.notice) === "created";

  return (
    <>
      <AdminNotice code={query.notice} />
      {justCreated ? (
        <ol className="ad-steps" aria-label="다음에 할 일">
          <li>
            <Link href={`${base}/channels`}>채널 넣기</Link>
          </li>
          <li>
            <Link href={`${base}/keywords`}>키워드 넣기</Link>
          </li>
          <li>
            <Link href={`${base}/screen`}>화면 구성</Link>
          </li>
          <li>
            <Link href={`${base}/schedule`}>일정 넣기</Link>
          </li>
        </ol>
      ) : null}

      <div className="ad-cards">
        <Panel title="계정 · 계약" end={<MoreLink href={`${base}/account`}>고치기</MoreLink>}>
          <dl className="ad-facts">
            <dt>아이디</dt>
            <dd>{hall.loginId}</dd>
            <dt>비밀번호</dt>
            <dd>{hall.passwordHash ? "하람이 정한 비밀번호" : "샘플 비밀번호 1234 (바꾸기 전)"}</dd>
            <dt>계약 서비스</dt>
            <dd>{hall.services.length ? hall.services.join(", ") : "—"}</dd>
            <dt>계약 기간</dt>
            <dd>
              {hall.contractStart ? dateLabel(hall.contractStart) : "—"}
              {hall.contractEnd ? ` ~ ${dateLabel(hall.contractEnd)}` : "부터"}
            </dd>
            <dt>담당자</dt>
            <dd>
              {hall.manager || "—"}
              {hall.managerTitle ? ` · ${hall.managerTitle}` : ""}
              {hall.managerPhone ? ` · ${hall.managerPhone}` : ""}
            </dd>
            <dt>CRM · ERP</dt>
            <dd>
              {hall.crmUrl ? (
                <a href={hall.crmUrl} target="_blank" rel="noopener noreferrer">
                  {displayUrl(hall.crmUrl)}
                </a>
              ) : (
                "—"
              )}
            </dd>
          </dl>
        </Panel>

        <Panel title="화면 구성" end={<MoreLink href={`${base}/screen`}>고치기</MoreLink>}>
          <dl className="ad-facts">
            <dt>보이는 메뉴</dt>
            <dd>개요 · {menusOn.map((menu) => MENU_LABEL[menu]).join(" · ") || "개요만"}</dd>
            <dt>숫자 자료</dt>
            <dd className="ad-chip-row">
              <DataChip label="순위" mode={hall.settings.rankData} />
              <DataChip label="방문" mode={hall.settings.trafficData} />
              <DataChip label="채널" mode={hall.settings.channelData} />
            </dd>
            <dt>실시간</dt>
            <dd>{hall.settings.live ? "켬" : "끔"}</dd>
            <dt>링크 등록</dt>
            <dd>{hall.settings.linkRequests ? "웨딩홀이 등록할 수 있음" : "하람만 등록"}</dd>
            <dt>샘플 안내 띠</dt>
            <dd>{showsSample(hall.settings) ? "보임" : "안 보임"}</dd>
          </dl>
        </Panel>

        <Panel title={`채널 ${channels.length}개`} end={<MoreLink href={`${base}/channels`}>관리</MoreLink>}>
          {channels.length ? (
            <ul className="ad-mini-list">
              {channels.map((channel) => {
                const status = shownStatus(hall.settings, channel);
                return (
                  <li key={channel.id}>
                    <span>{CHANNEL_LABEL[channel.kind]}</span>
                    <strong>{channel.label}</strong>
                    <span className={status === "pending" ? "hp-status is-pending" : status === "collecting" ? "hp-status is-collecting" : "hp-status"}>
                      <i aria-hidden="true" />
                      {STATUS_LABEL[status]}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="ad-empty-line">아직 넣은 채널이 없습니다.</p>
          )}
        </Panel>

        <Panel title={`키워드 ${keywords.length}개`} end={<MoreLink href={`${base}/keywords`}>관리</MoreLink>}>
          {keywords.length ? (
            <>
              <p className="ad-kw-cloud">
                {keywords.slice(0, 12).map((item) => (
                  <span key={item.id} className={item.visible ? undefined : "is-hidden"}>
                    {item.keyword}
                  </span>
                ))}
                {keywords.length > 12 ? <span className="is-more">+{keywords.length - 12}</span> : null}
              </p>
              <p className="ad-hint">보이는 키워드 {shownKeywords.length}개</p>
            </>
          ) : (
            <p className="ad-empty-line">아직 넣은 키워드가 없습니다.</p>
          )}
        </Panel>

        <Panel title={`리포트 ${reports.length}개`} end={<MoreLink href={`${base}/reports`}>관리</MoreLink>}>
          <dl className="ad-facts">
            <dt>최근 공개</dt>
            <dd>{published[0] ? `${monthLabel(published[0].month)} (${dayMonthLabel(published[0].publishAt)})` : "없음"}</dd>
            <dt>공개 예정</dt>
            <dd>
              {waiting[0]
                ? `${monthLabel(waiting[0].month)} · ${dayMonthLabel(waiting[0].publishAt)} ${dDay(today, waiting[0].publishAt)}${
                    reportState(waiting[0], today) === "hidden" ? " (공개 전 숨김)" : ""
                  }`
                : "없음"}
            </dd>
          </dl>
        </Panel>

        <Panel title={`지금 보이는 공지 ${notices.length}개`} end={<MoreLink href="/dashboard/notices">공지 관리</MoreLink>}>
          {notices.length ? (
            <ul className="ad-mini-list">
              {notices.map((item) => (
                <li key={item.id}>
                  <span>{item.hallId ? "이 웨딩홀" : "모든 웨딩홀"}</span>
                  <strong>{item.text}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ad-empty-line">지금 보이는 공지가 없습니다.</p>
          )}
        </Panel>

        <Panel
          wide
          title="이번 달 일정"
          note={monthPlan.length ? `${Number(thisMonth.slice(5, 7))}월 ${monthPlan.length}건${planDone ? ` · 완료 ${planDone}건` : ""}` : undefined}
          end={<MoreLink href={`${base}/schedule`}>일정 관리</MoreLink>}
        >
          {progress.length ? (
            <p className="ad-chip-row ad-plan-progress">
              {progress.map((row) => (
                <span key={row.kind} className={row.done >= row.target ? "ad-chip is-today" : "ad-chip"}>
                  {row.label} {row.done} / {row.target}
                </span>
              ))}
            </p>
          ) : null}
          {monthPlan.length ? (
            <ul className="ad-mini-list ad-plan">
              {monthPlan.map((item) => {
                const done = item.status === "done";
                const state = done ? "완료" : dDay(today, item.date);
                return (
                  <li key={item.id} className={`sc-k-${item.kind}${done || item.date < today ? " is-past" : ""}`}>
                    <span>{dayShort(item.date)}</span>
                    <strong>
                      <i className="sc-dot" aria-hidden="true" />
                      <span className="sr-only">{SCHEDULE_KIND_LABEL[item.kind]} · </span>
                      <span className="ad-plan-text">{item.title}</span>
                      {item.top.length ? <span className="ad-plan-top">상단 노출</span> : null}
                      {item.link ? (
                        <a href={item.link} target="_blank" rel="noopener noreferrer" className="ad-plan-link">
                          결과 보기
                        </a>
                      ) : null}
                    </strong>
                    <span className={state === "오늘" ? "ad-chip is-today" : "ad-chip"}>{state}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="ad-empty-line">이번 달 일정이 없습니다.</p>
          )}
        </Panel>

        <Panel wide title="하람 메모" tone="private" end={<MoreLink href={`${base}/account#memo`}>고치기</MoreLink>}>
          <dl className="ad-facts">
            <dt>계약 금액</dt>
            <dd>{hall.fee || "—"}</dd>
            <dt>메모</dt>
            <dd className="ad-pre">{hall.memo || "—"}</dd>
          </dl>
        </Panel>
      </div>
    </>
  );
}
