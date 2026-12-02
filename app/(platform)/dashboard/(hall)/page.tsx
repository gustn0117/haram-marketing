import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconApps, IconChevron, IconOut, IconPhone, IconPlus } from "@/components/hall/icons";
import { ChannelAdd, ChannelTools, EditBar, KeywordAdd, KeywordEdit, ManagerEdit, NoticeAdd, NoticeTools, ReportAdd, ScheduleAdd, ScheduleItemTools, TargetsEdit } from "@/components/edit/tools";
import { MiniTrend } from "@/components/hall/analytics";
import LineChart from "@/components/hall/LineChart";
import { LiveProvider, LiveStrip } from "@/components/hall/live";
import {
  Change,
  ChannelIcon,
  ChannelTile,
  EmptyState,
  FreshnessList,
  HallLogo,
  ManagerCard,
  ProgressGrid,
  RankText,
  ReportArt,
  Section,
  Sparkline,
  StatusChip,
  rankKey,
} from "@/components/hall/ui";
import { dDay, dayShort, monthOf, todayKst } from "@/lib/platform/calendar";
import { requireHall } from "@/lib/platform/dal";
import {
  getChannels,
  getContactPhone,
  getFreshness,
  getHall,
  getKeywords,
  getLive,
  getMonthProgress,
  getMonthSchedule,
  getNotices,
  getReports,
  getSettings,
  getHallRecord,
  getTraffic,
  hasNumbers,
  listChannelRecords,
  listKeywordRecords,
  listNotices,
} from "@/lib/platform/data";
import { CHANNEL_LABEL, SCHEDULE_KIND_LABEL, SURFACE_LABEL, dayMonthLabel, displayUrl, num, percentChange, timeAgo } from "@/lib/platform/format";
import { keywordStats } from "@/lib/platform/keyword-stats";
import { progressTotal } from "@/lib/platform/progress";
import { company } from "@/lib/content";

export const metadata: Metadata = { title: "개요" };

/** 키워드 표 순서 (?kw=moved) */
const KEYWORD_TABS = [
  { id: "rank", label: "순위 높은 순" },
  { id: "moved", label: "많이 바뀐 순" },
] as const;

/** 'YYYY-MM' → '10월' */
const monthOnly = (month: string) => `${Number(month.split("-")[1])}월`;

/* 웨딩홀 첫 화면 — 인사 · 공지 · 실시간 한 줄(5초마다) · 요약 배너(방문 · 키워드 · 리포트) · 내 채널 바로가기 ·
   이번 달 진행(월 목표 대비 완료) · 이번 달 마케팅 일정(지난 일정 · 완료 포함, 날짜순, 결과 링크) · 키워드 순위 요약 표 ·
   홈페이지 방문(이전 30일과 비교) · 채널 · 담당 매니저 · 자료 기준 시각.
   하람이 화면 구성에서 끈 메뉴의 구역은 그리지 않고, 숫자가 '연동 전'이면 숫자 대신 '연동 전'만 보여 줍니다. */
export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ kw?: string | string[] }> }) {
  const { hallId, preview } = await requireHall();
  const today = todayKst();
  const thisMonth = monthOf(today);
  const [hall, settings, channels, keywords, reports, freshness, monthPlan, progress, live, notices, phone, query] = await Promise.all([
    getHall(hallId),
    getSettings(hallId),
    getChannels(hallId),
    getKeywords(hallId),
    getReports(hallId),
    getFreshness(hallId),
    getMonthSchedule(hallId, thisMonth),
    getMonthProgress(hallId, thisMonth),
    getLive(hallId),
    getNotices(hallId),
    getContactPhone(hallId),
    searchParams,
  ]);
  if (!hall) notFound();

  // 하람 계정의 '고객 화면으로 보기'일 때만 — 편집 팝업에 넣을 원본 (웨딩홀 계정에는 읽지도 그리지도 않음)
  const edit = preview
    ? await Promise.all([getHallRecord(hallId), listChannelRecords(hallId), listKeywordRecords(hallId), listNotices()]).then(
        ([record, channelRecords, keywordRecords, noticeRecords]) =>
          record ? { record, ref: { id: record.id, name: record.name }, channelRecords, keywordRecords, noticeRecords } : null,
      )
    : null;

  const { menus } = settings;
  const ranksOn = settings.rankData === "sample";
  const homepage = channels.find((item) => item.kind === "homepage");
  const visitsOn = settings.trafficData === "sample" && homepage !== undefined && hasNumbers(homepage);
  const traffic = menus.traffic && visitsOn ? await getTraffic(hallId, 30) : null;
  const linkForm = menus.channels && settings.linkRequests;

  const tab = KEYWORD_TABS.find((item) => item.id === query.kw)?.id ?? "rank";
  const ordered =
    tab === "moved"
      ? keywords
          .filter((row) => row.change7d)
          .sort((a, b) => Math.abs(b.change7d ?? 0) - Math.abs(a.change7d ?? 0) || rankKey(a) - rankKey(b))
      : [...keywords].sort((a, b) => rankKey(a) - rankKey(b));
  const shown = ordered.slice(0, 5);
  const stats = keywordStats(keywords);
  const top10 = stats.top10;
  const latest = reports.find((item) => item.status === "ready");
  const preparing = reports.find((item) => item.status === "preparing");
  const rankAt = ranksOn ? freshness.find((item) => item.label === "키워드 순위")?.at : null;
  const tel = `tel:${phone.replace(/\D/g, "")}`;
  const planDone = monthPlan.filter((item) => item.status === "done").length;
  const progressSum = progressTotal(progress);
  const banners = [menus.traffic, menus.keywords, menus.reports].filter(Boolean).length;

  return (
    <LiveProvider initial={live}>
      <section className="hp-hello" aria-labelledby="hp-hello-name">
        <div className="hp-hello-id">
          {hall.logo ? (
            <HallLogo base={hall.logo} size={64} className="hp-avatar is-xl is-logo" eager />
          ) : (
            <span className="hp-avatar is-xl" aria-hidden="true">
              {hall.name.slice(0, 1)}
            </span>
          )}
          <div>
            <h1 id="hp-hello-name">{hall.name}</h1>
            <p className="hp-meta">
              {hall.region ? (
                <>
                  {hall.region}
                  <i aria-hidden="true" />
                </>
              ) : null}
              계약 서비스 {hall.services.length}개
              {menus.keywords && rankAt ? (
                <>
                  <i aria-hidden="true" />
                  순위 갱신 {timeAgo(rankAt)}
                </>
              ) : null}
            </p>
          </div>
        </div>
        {linkForm || menus.reports ? (
          <div className="hp-hello-actions">
            {linkForm ? (
              <Link href="/dashboard/channels#channel-form" className="hp-btn is-line">
                링크 등록
              </Link>
            ) : null}
            {menus.reports ? (
              <Link href="/dashboard/reports" className="hp-btn is-dark">
                월간 리포트
              </Link>
            ) : null}
          </div>
        ) : null}
      </section>

      {edit ? (
        <EditBar>
          <NoticeAdd hall={edit.ref} back="/dashboard" today={today} />
          {menus.schedule ? <ScheduleAdd hall={edit.ref} back="/dashboard" date={today} /> : null}
          {menus.keywords ? <KeywordAdd hall={edit.ref} back="/dashboard" /> : null}
          {menus.channels ? <ChannelAdd hall={edit.record} back="/dashboard" /> : null}
          {menus.reports ? <ReportAdd hall={edit.ref} back="/dashboard" today={today} /> : null}
        </EditBar>
      ) : null}

      {notices.length ? (
        <ul className="hp-notices" aria-label="하람 공지">
          {notices.map((notice) => {
            const record = edit?.noticeRecords.find((item) => item.id === notice.id);
            return (
              <li key={notice.id}>
                <span className="hp-notice-tag">공지</span>
                <p>{notice.text}</p>
                <span className="hp-notice-date">{dayMonthLabel(notice.from)}</span>
                {edit && record ? <NoticeTools hall={edit.ref} notice={record} back="/dashboard" today={today} /> : null}
              </li>
            );
          })}
        </ul>
      ) : null}

      <LiveStrip />

      {banners ? (
        <ul className={`hp-banners is-${banners}`} aria-label="요약">
          {menus.traffic ? (
            <li>
              {traffic ? (
                <Link href="/dashboard/traffic" className="hp-banner is-dark">
                  <span className="hp-banner-label">홈페이지 방문 · 최근 30일</span>
                  <strong className="hp-banner-value">
                    {num(traffic.totalVisits)}
                    <small>회</small>
                  </strong>
                  <Change value={percentChange(traffic.totalVisits, traffic.previousVisits)} kind="percent" against="이전 30일" />
                  <span className="hp-banner-go">
                    방문 분석 보기
                    <IconChevron />
                  </span>
                  <Sparkline values={traffic.visits.map((item) => item.value)} className="hp-banner-spark" />
                </Link>
              ) : homepage ? (
                <Link href="/dashboard/traffic" className="hp-banner is-dark">
                  <span className="hp-banner-label">홈페이지 방문</span>
                  <strong className="hp-banner-value is-text">{homepage.status === "pending" ? "확인 중" : "연동 전"}</strong>
                  <span className="hp-banner-sub">{displayUrl(homepage.url)}</span>
                  <span className="hp-banner-go">
                    방문 분석 보기
                    <IconChevron />
                  </span>
                </Link>
              ) : (
                <Link href={linkForm ? "/dashboard/channels#channel-form" : "/dashboard/traffic"} className="hp-banner is-dark">
                  <span className="hp-banner-label">홈페이지 방문</span>
                  <strong className="hp-banner-value is-text">등록한 홈페이지가 없습니다</strong>
                  <span className="hp-banner-go">
                    {linkForm ? "링크 등록하기" : "방문 분석 보기"}
                    <IconChevron />
                  </span>
                </Link>
              )}
            </li>
          ) : null}
          {menus.keywords ? (
            <li>
              {ranksOn ? (
                <Link href="/dashboard/keywords?view=top10" className="hp-banner is-bone">
                  <span className="hp-banner-label">키워드 순위 · 대표 검색 영역</span>
                  <strong className="hp-banner-value">
                    10위 안 {top10}
                    <small>개</small>
                  </strong>
                  <span className="hp-banner-sub">확인하는 키워드 {keywords.length}개 중</span>
                  {keywords.length ? (
                    <span className="hp-dots" aria-hidden="true">
                      {keywords.map((row, i) => (
                        <i key={row.id} className={i < top10 ? "is-on" : undefined} />
                      ))}
                    </span>
                  ) : null}
                  <span className="hp-banner-go">
                    키워드 순위 보기
                    <IconChevron />
                  </span>
                </Link>
              ) : (
                <Link href="/dashboard/keywords" className="hp-banner is-bone">
                  <span className="hp-banner-label">키워드 순위</span>
                  <strong className="hp-banner-value is-text">연동 전</strong>
                  <span className="hp-banner-sub">키워드 {keywords.length}개</span>
                  <span className="hp-banner-go">
                    키워드 보기
                    <IconChevron />
                  </span>
                </Link>
              )}
            </li>
          ) : null}
          {menus.reports ? (
            <li>
              <Link href="/dashboard/reports" className="hp-banner is-gray">
                <span className="hp-banner-label">월간 리포트</span>
                {latest ? (
                  <strong className="hp-banner-value">
                    {monthOnly(latest.month)}
                    <small>리포트</small>
                  </strong>
                ) : (
                  <strong className="hp-banner-value is-text">아직 올린 리포트가 없습니다</strong>
                )}
                {preparing ? (
                  <span className="hp-banner-sub">
                    {monthOnly(preparing.month)} 리포트 {dayMonthLabel(preparing.publishAt)} 공개 예정
                  </span>
                ) : null}
                <span className="hp-banner-go">
                  리포트 보기
                  <IconChevron />
                </span>
                <ReportArt size={128} className="hp-banner-art" />
              </Link>
            </li>
          ) : null}
        </ul>
      ) : null}

      <nav className="hp-quick" aria-label="바로가기">
        <ul>
          {menus.channels
            ? channels
                .filter((channel) => channel.status !== "pending")
                .map((channel) => (
                  <li key={channel.id}>
                    <a href={channel.url} target="_blank" rel="noopener noreferrer" className="hp-pill">
                      <span className="hp-pill-icon">
                        <ChannelIcon kind={channel.kind} size={32} />
                      </span>
                      내 {CHANNEL_LABEL[channel.kind]}
                      <IconOut className="hp-pill-out" />
                      <span className="sr-only">(새 창)</span>
                    </a>
                  </li>
                ))
            : null}
          {linkForm ? (
            <li>
              <Link href="/dashboard/channels#channel-form" className="hp-pill">
                <span className="hp-pill-icon">
                  <IconPlus />
                </span>
                링크 등록
              </Link>
            </li>
          ) : null}
          {hall.crmUrl ? (
            <li>
              <a href={hall.crmUrl} target="_blank" rel="noopener noreferrer" className="hp-pill">
                <span className="hp-pill-icon">
                  <IconApps />
                </span>
                CRM · ERP
                <IconOut className="hp-pill-out" />
                <span className="sr-only">(새 창)</span>
              </a>
            </li>
          ) : null}
          <li>
            <a href={tel} className="hp-pill">
              <span className="hp-pill-icon">
                <IconPhone />
              </span>
              담당자 전화
            </a>
          </li>
        </ul>
      </nav>

      {menus.schedule && (progress.length || edit) ? (
        <Section
          title="이번 달 진행"
          note={progress.length ? `${monthOnly(thisMonth)} · 완료 ${progressSum.done} / ${progressSum.target}건` : undefined}
          more={{ href: "/dashboard/schedule", label: "마케팅 일정" }}
          className={progress.length ? "" : "ed-only"}
          end={
            edit ? (
              <EditBar>
                <TargetsEdit hall={edit.record} back="/dashboard" />
              </EditBar>
            ) : undefined
          }
        >
          {progress.length ? <ProgressGrid rows={progress} /> : <p className="ed-empty">월 목표 없음</p>}
        </Section>
      ) : null}

      {menus.schedule ? (
        <Section
          title="이번 달 일정"
          note={monthPlan.length ? `${monthOnly(thisMonth)} 마케팅 일정 ${monthPlan.length}건${planDone ? ` · 완료 ${planDone}건` : ""}` : undefined}
          more={{ href: "/dashboard/schedule", label: "마케팅 일정" }}
        >
          {monthPlan.length ? (
            <ul className="hp-plan">
              {monthPlan.map((item) => {
                const done = item.status === "done";
                const past = done || item.date < today;
                const state = done ? "완료" : dDay(today, item.date);
                return (
                  <li key={item.id} className={`sc-k-${item.kind}${past ? " is-past" : ""}${edit ? " has-tools" : ""}`}>
                    <span className={done ? "hp-dday is-done" : state === "오늘" ? "hp-dday is-today" : "hp-dday"}>{state}</span>
                    <span className="hp-plan-day">{dayShort(item.date)}</span>
                    <span className="sc-kind">
                      <i className="sc-dot" aria-hidden="true" />
                      {SCHEDULE_KIND_LABEL[item.kind]}
                    </span>
                    <Link href={`/dashboard/schedule#s-${item.id}`} className="hp-plan-title">
                      {item.title}
                    </Link>
                    {item.link ? (
                      <a href={item.link} target="_blank" rel="noopener noreferrer" className="hp-plan-time is-link">
                        결과 보기
                        <IconOut />
                        <span className="sr-only">(새 창)</span>
                      </a>
                    ) : (
                      <span className="hp-plan-time">{item.time ?? ""}</span>
                    )}
                    {edit ? <ScheduleItemTools hall={edit.ref} item={item} back="/dashboard" /> : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              action={
                <Link href="/dashboard/schedule" className="hp-btn is-line">
                  달력 보기
                </Link>
              }
            >
              이번 달 일정이 없습니다.
            </EmptyState>
          )}
        </Section>
      ) : null}

      {menus.keywords ? (
        <Section
          title="키워드 순위"
          end={
            !ranksOn ? (
              <StatusChip status="planned" />
            ) : keywords.length ? (
              <nav className="hp-tabs" aria-label="키워드 순서">
                {KEYWORD_TABS.map((item) => (
                  <Link
                    key={item.id}
                    href={item.id === "rank" ? "/dashboard" : `/dashboard?kw=${item.id}`}
                    scroll={false}
                    aria-current={tab === item.id ? "true" : undefined}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            ) : null
          }
        >
          {edit && edit.keywordRecords.length ? (
            <EditBar>
              <KeywordEdit hall={edit.ref} keywords={edit.keywordRecords} back="/dashboard" />
            </EditBar>
          ) : null}
          {!ranksOn && keywords.length ? (
            <>
              <ul className="hp-kw-plain">
                {keywords.slice(0, 8).map((row) => (
                  <li key={row.id}>
                    <strong>{row.keyword}</strong>
                    <span>{SURFACE_LABEL[row.primary]}</span>
                    {settings.searchVolume && row.monthlySearches !== null ? <small>월 {num(row.monthlySearches)}회 검색</small> : null}
                  </li>
                ))}
              </ul>
            </>
          ) : shown.length ? (
            <>
              <div className="an-card is-flush">
                <dl className={settings.searchVolume ? "an-mini" : "an-mini is-2"}>
                  <div>
                    <dt>평균 순위</dt>
                    <dd>
                      {stats.avg === null ? "—" : `${stats.avg.toFixed(1)}위`}
                      <Change value={stats.avgChange} kind="rank" />
                    </dd>
                  </div>
                  <div>
                    <dt>10위 안</dt>
                    <dd>
                      {stats.top10}
                      <small> / {keywords.length}개</small>
                      <Change value={stats.top10Change} kind="count" />
                    </dd>
                  </div>
                  {settings.searchVolume ? (
                    <div>
                      <dt>10위 안 검색량</dt>
                      <dd>{stats.visibility}%</dd>
                    </div>
                  ) : null}
                </dl>
                <div className="an-table-wrap">
                  <table className="an-table is-summary">
                    <caption className="sr-only">키워드 순위 요약 ({tab === "moved" ? "많이 바뀐 순" : "순위 높은 순"})</caption>
                    <thead>
                      <tr>
                        <th scope="col">키워드</th>
                        <th scope="col" className="is-num">
                          순위
                        </th>
                        <th scope="col" className="is-num">
                          7일
                        </th>
                        <th scope="col" className="an-hide-sm">
                          30일 추이
                        </th>
                        {settings.searchVolume ? (
                          <th scope="col" className="is-num an-hide-sm">
                            월 검색량
                          </th>
                        ) : null}
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((row) => (
                        <tr key={row.id}>
                          <th scope="row">
                            <Link href={`/dashboard/keywords?k=${row.id}#rank-chart`}>{row.keyword}</Link>
                            <span className="an-surface">{SURFACE_LABEL[row.primary]}</span>
                          </th>
                          <td className="is-num an-strong">
                            <RankText rank={row.ranks[row.primary]} />
                          </td>
                          <td className="is-num">
                            <Change value={row.change7d} kind="rank" />
                          </td>
                          <td className="an-hide-sm">
                            <MiniTrend values={row.history.map((point) => point.rank)} invert label={`${row.keyword} 최근 30일 순위`} />
                          </td>
                          {settings.searchVolume ? (
                            <td className="is-num an-hide-sm">{row.monthlySearches === null ? "—" : num(row.monthlySearches)}</td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="hp-more-row">
                <Link href="/dashboard/keywords" className="hp-btn is-line is-wide">
                  키워드 {keywords.length}개 전체 보기
                  <IconChevron />
                </Link>
              </div>
            </>
          ) : (
            <EmptyState>
              {tab === "moved" && keywords.length
                ? "7일 동안 순위가 바뀐 키워드가 없습니다."
                : "확인하는 키워드가 없습니다."}
            </EmptyState>
          )}
        </Section>
      ) : null}

      {traffic && homepage ? (
        <Section
          title="홈페이지 방문"
          note={`${displayUrl(homepage.url)} · 최근 30일`}
          more={{ href: "/dashboard/traffic", label: "방문 분석" }}
        >
          <div className="hp-card">
            <LineChart
              points={traffic.visits}
              compare={traffic.previousSeries}
              seriesLabel="최근 30일"
              compareLabel="이전 30일"
              kind="count"
              unit="회"
              title="최근 30일 하루 방문"
            />
          </div>
        </Section>
      ) : null}

      {menus.channels ? (
        <Section title="내 채널" more={{ href: "/dashboard/channels", label: "채널 관리" }}>
          {channels.length ? (
            <ul className="hp-tile-grid">
              {channels.map((channel) => {
                const record = edit?.channelRecords.find((item) => item.id === channel.id);
                return (
                  <li key={channel.id}>
                    <ChannelTile channel={channel} tools={edit && record ? <ChannelTools hall={edit.record} channel={record} back="/dashboard" /> : undefined} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              action={
                linkForm ? (
                  <Link href="/dashboard/channels#channel-form" className="hp-btn is-dark">
                    링크 등록
                  </Link>
                ) : undefined
              }
            >
              등록한 채널이 없습니다.
            </EmptyState>
          )}
        </Section>
      ) : null}

      <Section
        title="담당 매니저"
        end={
          edit ? (
            <EditBar>
              <ManagerEdit hall={edit.record} back="/dashboard" />
            </EditBar>
          ) : undefined
        }
      >
        <ManagerCard
          manager={{
            name: hall.manager || company.nameKo,
            title: hall.managerTitle,
            phone,
            email: hall.managerEmail,
            kakao: hall.managerKakao,
            photo: hall.managerPhoto,
            hours: company.hours,
          }}
        />
      </Section>

      {freshness.some((item) => item.at) ? (
        <Section title="자료 기준 시각">
          <FreshnessList items={freshness} />
        </Section>
      ) : null}
    </LiveProvider>
  );
}
