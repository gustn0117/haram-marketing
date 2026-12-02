import type { Metadata } from "next";
import Link from "next/link";
import { AnalyticsCard, DeviceSplit, HourHeat, Kpi, ShareTable } from "@/components/hall/analytics";
import { IconOut } from "@/components/hall/icons";
import LineChart from "@/components/hall/LineChart";
import { LiveProvider, RealtimePanel } from "@/components/hall/live";
import { Change, EmptyState, PageTitle } from "@/components/hall/ui";
import { requireHall } from "@/lib/platform/dal";
import { TRAFFIC_RANGES, getChannels, getLive, getSettings, getTraffic } from "@/lib/platform/data";
import { dayLabel, displayUrl, num, percentChange } from "@/lib/platform/format";

export const metadata: Metadata = { title: "방문 분석" };

/* 방문 분석 — 트래픽 분석 도구처럼: 맨 위 실시간(5초마다), 그 아래 기간 분석(?range=7 · 30 · 90, 기본 30일, 어제까지).
   기간 분석은 이전 같은 기간과 비교 — 핵심 숫자 · 하루 방문(점선 = 이전 기간) · 유입 경로 · 많이 본 페이지 · 요일 · 시간대 · 기기 */
export default async function TrafficPage({ searchParams }: { searchParams: Promise<{ range?: string | string[] }> }) {
  const { hallId } = await requireHall("traffic");
  const query = await searchParams;
  const days = TRAFFIC_RANGES.find((item) => String(item) === query.range) ?? 30;
  const [traffic, channels, live, settings] = await Promise.all([getTraffic(hallId, days), getChannels(hallId), getLive(hallId), getSettings(hallId)]);
  const homepage = channels.find((item) => item.kind === "homepage");
  const canRegister = settings.menus.channels && settings.linkRequests;

  if (!homepage) {
    return (
      <>
        <PageTitle title="방문 분석" />
        <EmptyState
          action={
            canRegister ? (
              <Link href="/dashboard/channels#channel-form" className="hp-btn is-dark">
                홈페이지 주소 등록
              </Link>
            ) : undefined
          }
        >
          등록한 홈페이지가 없습니다. 홈페이지 주소를 등록하면 방문 수를 모읍니다.
        </EmptyState>
      </>
    );
  }

  if (homepage.status === "pending" || settings.trafficData === "pending") {
    return (
      <>
        <PageTitle
          title="방문 분석"
          count={
            <a href={homepage.url} target="_blank" rel="noopener noreferrer" className="hp-title-link">
              <span className="hp-out-text">{displayUrl(homepage.url)}</span>
              <IconOut />
              <span className="sr-only">(새 창)</span>
            </a>
          }
        />
        <EmptyState>
          {homepage.status === "pending"
            ? "등록한 홈페이지 주소를 하람 담당자가 확인하고 있습니다. 확인이 끝나면 방문 수를 모읍니다."
            : "방문 자료를 연결하는 중입니다. 연결하면 실시간 방문, 하루 방문, 유입 경로, 많이 본 페이지가 여기에 나옵니다."}
        </EmptyState>
      </>
    );
  }

  const peak = traffic.visits.reduce((best, item) => (item.value > best.value ? item : best));
  const perVisit = traffic.pageviews / Math.max(1, traffic.totalVisits);
  const previousPerVisit = traffic.previousPageviews / Math.max(1, traffic.previousVisits);
  const against = `이전 ${days}일`;

  return (
    <LiveProvider initial={live}>
      <PageTitle
        title="방문 분석"
        count={
          <a href={homepage.url} target="_blank" rel="noopener noreferrer" className="hp-title-link">
            <span className="hp-out-text">{displayUrl(homepage.url)}</span>
            <IconOut />
            <span className="sr-only">(새 창)</span>
          </a>
        }
        aside="실시간 · 기간 분석은 어제까지"
      />

      <RealtimePanel site={displayUrl(homepage.url)} />

      <div className="an-bar">
        <h2 className="an-bar-title">
          기간 분석<small>최근 {days}일 · 어제까지</small>
        </h2>
        <nav className="an-seg" aria-label="기간">
          {TRAFFIC_RANGES.map((item) => (
            <Link key={item} href={`/dashboard/traffic?range=${item}`} scroll={false} aria-current={item === days ? "true" : undefined}>
              최근 {item}일
            </Link>
          ))}
        </nav>
      </div>

      <dl className="an-kpis">
        <Kpi
          label="방문"
          value={traffic.totalVisits}
          unit="회"
          delta={<Change value={percentChange(traffic.totalVisits, traffic.previousVisits)} kind="percent" against={against} />}
          trend={traffic.visits.map((item) => item.value)}
        />
        <Kpi
          label="페이지뷰"
          value={traffic.pageviews}
          unit="회"
          delta={<Change value={percentChange(traffic.pageviews, traffic.previousPageviews)} kind="percent" against={against} />}
        />
        <Kpi
          label="방문당 페이지뷰"
          value={perVisit.toFixed(2)}
          unit="페이지"
          delta={<Change value={percentChange(perVisit, previousPerVisit)} kind="percent" against={against} />}
        />
        <Kpi
          label="하루 평균 방문"
          value={Math.round(traffic.totalVisits / days)}
          unit="회"
          note={`가장 많은 날 ${dayLabel(peak.day)} · ${num(peak.value)}회`}
        />
      </dl>

      <AnalyticsCard title="하루 방문" note={`최근 ${days}일 · 점선은 바로 앞 ${days}일`}>
        <LineChart
          points={traffic.visits}
          compare={traffic.previousSeries}
          seriesLabel={`최근 ${days}일`}
          compareLabel={against}
          kind="count"
          unit="회"
          title={`최근 ${days}일 하루 방문`}
        />
      </AnalyticsCard>

      <div className="an-grid">
        <AnalyticsCard title="유입 경로" note={`최근 ${days}일 방문 기준`}>
          <ShareTable
            caption="유입 경로별 방문"
            head={["경로", "방문"]}
            rows={traffic.sources.map((source) => ({ key: source.label, label: source.label, value: source.value, previous: source.previous }))}
            unit="회"
          />
        </AnalyticsCard>
        <AnalyticsCard title="많이 본 페이지" note={`최근 ${days}일 페이지뷰 기준`}>
          <ShareTable
            caption="페이지별 조회수"
            head={["페이지", "조회수"]}
            rows={traffic.pages.map((page) => ({
              key: page.path,
              label: (
                <>
                  {page.title}
                  <span className="an-path">{page.path}</span>
                </>
              ),
              value: page.views,
              previous: page.previous,
            }))}
            unit="회"
          />
        </AnalyticsCard>
      </div>

      <div className="an-grid is-wide-first">
        <AnalyticsCard title="요일 · 시간대별 방문" note={`최근 ${days}일 평균 · 진할수록 많음`}>
          <HourHeat heat={traffic.heat} />
        </AnalyticsCard>
        <AnalyticsCard title="기기" note={`최근 ${days}일 방문 기준`}>
          <DeviceSplit devices={traffic.devices} />
        </AnalyticsCard>
      </div>
    </LiveProvider>
  );
}
