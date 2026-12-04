import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { EditBar, KeywordAdd, KeywordEdit } from "@/components/edit/tools";
import { AnalyticsCard, Kpi, MiniTrend } from "@/components/hall/analytics";
import { IconClose, IconSearch } from "@/components/hall/icons";
import LineChart from "@/components/hall/LineChart";
import { TextCta } from "@/components/LineCta";
import { CheckedAgo, LastCheck, LiveProvider, RankChecker } from "@/components/hall/live";
import RankDistribution from "@/components/hall/RankDistribution";
import { Change, EmptyState, PageTitle, RankText, SURFACES, rankKey, rankWords } from "@/components/hall/ui";
import { requireHall } from "@/lib/platform/dal";
import { getHallRecord, getKeywords, getLive, getSettings, listKeywordRecords } from "@/lib/platform/data";
import { SURFACE_LABEL, dayLabel, num } from "@/lib/platform/format";
import { bestRank, bucketOf, keywordStats } from "@/lib/platform/keyword-stats";
import type { KeywordRow } from "@/lib/platform/types";

export const metadata: Metadata = { title: "키워드 순위" };

type Query = { k?: string | string[]; q?: string | string[]; view?: string | string[]; sort?: string | string[] };
type Choice = { id: string; label: string };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const VIEWS: (Choice & { test: (row: KeywordRow) => boolean })[] = [
  { id: "all", label: "전체", test: () => true },
  { id: "top10", label: "10위 안", test: (row) => rankKey(row) <= 10 },
  { id: "up", label: "오른 키워드", test: (row) => (row.change7d ?? 0) > 0 },
  { id: "down", label: "내린 키워드", test: (row) => (row.change7d ?? 0) < 0 },
];

/** 표 머리를 눌러 정렬 — order 는 화면 읽기용 (aria-sort) */
const SORTS: (Choice & { order: "ascending" | "descending"; compare: (a: KeywordRow, b: KeywordRow) => number })[] = [
  { id: "rank", label: "순위", order: "ascending", compare: (a, b) => rankKey(a) - rankKey(b) },
  {
    id: "change",
    label: "7일",
    order: "descending",
    compare: (a, b) => Math.abs(b.change7d ?? 0) - Math.abs(a.change7d ?? 0) || rankKey(a) - rankKey(b),
  },
  { id: "search", label: "월 검색량", order: "descending", compare: (a, b) => (b.monthlySearches ?? -1) - (a.monthlySearches ?? -1) },
];

/** 띄어쓰기를 빼고 비교 — '수원웨딩홀'로 찾아도 '수원 웨딩홀'이 나오게 */
const squash = (text: string) => text.replace(/\s+/g, "").toLowerCase();

/* 키워드 순위 — 순위 추적 도구처럼: 실시간 확인 · 핵심 숫자 · 고른 키워드 추이(?k) · 순위 분포 · 정렬되는 표(?sort) ·
   보기 거르기(?view) · 검색(?q) · 최근 14일 순위 이력. 모두 대표 검색 영역 기준.
   하람이 순위 숫자를 '연동 전'으로 두면 확인할 키워드 목록만, 월 검색량을 끄면 검색량 칸을 뺍니다. */
export default async function KeywordsPage({ searchParams }: { searchParams: Promise<Query> }) {
  const { hallId, preview } = await requireHall("keywords");
  // 하람 계정의 '고객 화면으로 보기'일 때만 — 키워드 넣기 · 고치기 팝업
  const [record, records] = preview ? await Promise.all([getHallRecord(hallId), listKeywordRecords(hallId)]) : [null, []];
  const tools = record ? (
    <EditBar>
      <KeywordAdd hall={{ id: record.id, name: record.name }} back="/dashboard/keywords" />
      <KeywordEdit hall={{ id: record.id, name: record.name }} keywords={records} back="/dashboard/keywords" />
    </EditBar>
  ) : null;
  const [keywords, live, settings, query] = await Promise.all([getKeywords(hallId), getLive(hallId), getSettings(hallId), searchParams]);
  const volume = settings.searchVolume;

  if (keywords.length === 0) {
    return (
      <>
        <PageTitle title="키워드 순위" count="키워드 0개" />
        {tools}
        <EmptyState>확인하는 키워드가 없습니다.</EmptyState>
      </>
    );
  }

  if (settings.rankData === "pending") {
    return (
      <>
        <PageTitle title="키워드 순위" count={`키워드 ${keywords.length}개`} aside="연동 전" />
        {tools}
        <div className="an-card is-flush">
          <div className="an-table-wrap" role="region" aria-label="확인할 키워드" tabIndex={0}>
            <table className="an-table">
              <thead>
                <tr>
                  <th scope="col">키워드</th>
                  <th scope="col">대표 검색 영역</th>
                  {volume ? (
                    <th scope="col" className="is-num">
                      월 검색량
                    </th>
                  ) : null}
                  <th scope="col" className="is-num">
                    순위
                  </th>
                </tr>
              </thead>
              <tbody>
                {keywords.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">{row.keyword}</th>
                    <td>{SURFACE_LABEL[row.primary]}</td>
                    {volume ? <td className="is-num">{row.monthlySearches === null ? "—" : num(row.monthlySearches)}</td> : null}
                    <td className="is-num an-mute">연동 전</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  const stats = keywordStats(keywords);
  const liveRanks = Boolean(live?.parts.ranks);
  const sorts = volume ? SORTS : SORTS.filter((item) => item.id !== "search");
  const q = (first(query.q) ?? "").trim().slice(0, 40);
  const view = VIEWS.find((item) => item.id === first(query.view)) ?? VIEWS[0];
  const sort = sorts.find((item) => item.id === first(query.sort)) ?? sorts[0];
  const k = first(query.k) ?? "";

  /** 지금 고른 값에서 몇 개만 바꾼 주소 — 기본값은 주소에서 뺌 */
  const href = (patch: Partial<Record<"q" | "view" | "sort" | "k", string>>) => {
    const next = { q, view: view.id, sort: sort.id, k, ...patch };
    const params = new URLSearchParams();
    if (next.q) params.set("q", next.q);
    if (next.view !== "all") params.set("view", next.view);
    if (next.sort !== "rank") params.set("sort", next.sort);
    if (next.k) params.set("k", next.k);
    const text = params.toString();
    return text ? `/dashboard/keywords?${text}` : "/dashboard/keywords";
  };

  const matching = q ? keywords.filter((row) => squash(row.keyword).includes(squash(q))) : keywords;
  const rows = matching.filter(view.test).sort(sort.compare);
  const selected = keywords.find((row) => row.id === k) ?? rows[0] ?? matching[0] ?? keywords[0];
  const surface = SURFACE_LABEL[selected.primary];
  const others = (row: KeywordRow) =>
    SURFACES.filter((item) => item !== row.primary && row.ranks[item] !== undefined)
      .map((item) => `${SURFACE_LABEL[item]} ${rankWords(row.ranks[item])}`)
      .join(" · ");
  const recentDays = stats.daily.slice(-14).map((item) => item.day);

  const sortHead = (id: string, label: string) => {
    const item = sorts.find((row) => row.id === id)!;
    const on = sort.id === id;
    return (
      <th scope="col" className="is-num" aria-sort={on ? item.order : undefined}>
        <Link href={href({ sort: id, k: "" })} scroll={false} className={on ? "an-sort is-on" : "an-sort"}>
          {label}
          <span aria-hidden="true">{on ? (item.order === "ascending" ? "↑" : "↓") : "↕"}</span>
        </Link>
      </th>
    );
  };

  return (
    <LiveProvider initial={live}>
      <PageTitle title="키워드 순위" count={`키워드 ${keywords.length}개`} aside={liveRanks ? <LastCheck /> : undefined} />
      {tools}

      <RankChecker />

      <dl className="an-kpis">
        <Kpi
          label="평균 순위"
          value={stats.avg === null ? "—" : stats.avg.toFixed(1)}
          unit={stats.avg === null ? undefined : "위"}
          delta={<Change value={stats.avgChange} kind="rank" against="7일 전" />}
          trend={stats.daily.map((item) => item.avg)}
          invert
        />
        <Kpi
          label="10위 안 키워드"
          value={stats.top10}
          unit={`/ ${keywords.length}개`}
          delta={<Change value={stats.top10Change} kind="count" against="7일 전" />}
          trend={stats.daily.map((item) => item.top10)}
        />
        {volume ? (
          <Kpi
            label="10위 안 검색량"
            value={stats.visibility}
            unit="%"
            note={`월 ${num(stats.top10Searches)}회 / 전체 ${num(stats.totalSearches)}회`}
          />
        ) : null}
        <Kpi
          label="7일 변동"
          value={
            <span className="an-moves">
              <span className="is-up">
                <span aria-hidden="true">▲</span>
                {stats.up}
                <span className="sr-only">개 오름</span>
              </span>
              <span className="is-down">
                <span aria-hidden="true">▼</span>
                {stats.down}
                <span className="sr-only">개 내림</span>
              </span>
              <span className="is-same">
                유지 {stats.same}
                <span className="sr-only">개</span>
              </span>
            </span>
          }
        />
      </dl>

      <div className="an-grid">
        <AnalyticsCard
          id="rank-chart"
          title={selected.keyword}
          note={`${surface} · 최근 30일`}
          className="is-detail"
          end={
            <p className="an-now">
              <strong>{rankWords(selected.ranks[selected.primary])}</strong>
              <Change value={selected.change7d} kind="rank" against="7일 전" />
            </p>
          }
        >
          <LineChart
            points={selected.history.map((point) => ({ day: point.day, value: point.rank }))}
            kind="rank"
            title={`${selected.keyword} ${surface} 순위`}
            emptyText="순위 밖"
            height={232}
          />
        </AnalyticsCard>
        <AnalyticsCard title="순위 분포 추이" note="최근 30일">
          <RankDistribution days={stats.daily.map((item) => ({ day: item.day, counts: item.counts }))} total={keywords.length} height={232} />
        </AnalyticsCard>
      </div>

      <AnalyticsCard
        title="키워드 목록"
        note={`${rows.length}개`}
        className="is-table"
        end={
          <Form action="/dashboard/keywords" className="an-search" role="search">
            {view.id !== "all" ? <input type="hidden" name="view" value={view.id} /> : null}
            {sort.id !== "rank" ? <input type="hidden" name="sort" value={sort.id} /> : null}
            <label htmlFor="kw-q" className="sr-only">
              키워드 찾기
            </label>
            <input id="kw-q" name="q" type="search" defaultValue={q} placeholder="키워드 찾기" autoComplete="off" />
            <button type="submit" aria-label="찾기">
              <IconSearch />
            </button>
          </Form>
        }
      >
        <div className="an-toolbar">
          <nav className="an-seg" aria-label="보기">
            {VIEWS.map((item) => (
              <Link key={item.id} href={href({ view: item.id, k: "" })} scroll={false} aria-current={item.id === view.id ? "true" : undefined}>
                {item.label}
                <small>{matching.filter(item.test).length}</small>
              </Link>
            ))}
          </nav>
          {q ? (
            <p className="an-search-state">
              ‘{q}’ 검색 결과 {matching.length}개
              <Link href={href({ q: "", k: "" })} scroll={false}>
                <IconClose />
                검색 지우기
              </Link>
            </p>
          ) : null}
        </div>

        {matching.length === 0 ? (
          <EmptyState
            action={
              <TextCta href={href({ q: "", k: "" })} kind="secondary">
                전체 키워드 보기
              </TextCta>
            }
          >
            ‘{q}’ 들어간 키워드가 없습니다.
          </EmptyState>
        ) : rows.length === 0 ? (
          <EmptyState
            action={
              <TextCta href={href({ view: "all", k: "" })} scroll={false} kind="secondary">
                전체 보기
              </TextCta>
            }
          >
            ‘{view.label}’에 맞는 키워드가 없습니다.
          </EmptyState>
        ) : (
          <>
            <div className="an-table-wrap hp-kw-table" role="region" aria-label="키워드 순위 표" tabIndex={0}>
              <table className="an-table is-keywords">
                <thead>
                  <tr>
                    <th scope="col">키워드</th>
                    {sortHead("rank", "순위")}
                    {sortHead("change", "7일")}
                    <th scope="col" className="is-num">
                      30일 최고
                    </th>
                    <th scope="col">30일 추이</th>
                    {SURFACES.map((item) => (
                      <th key={item} scope="col" className="is-num">
                        {SURFACE_LABEL[item]}
                      </th>
                    ))}
                    {volume ? sortHead("search", "월 검색량") : null}
                    {liveRanks ? (
                      <th scope="col" className="is-num">
                        마지막 확인
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const best = bestRank(row);
                    return (
                      <tr key={row.id} aria-current={row.id === selected.id ? "true" : undefined}>
                        <th scope="row">
                          <Link href={`${href({ k: row.id })}#rank-chart`}>{row.keyword}</Link>
                          <span className="an-surface">{SURFACE_LABEL[row.primary]}</span>
                        </th>
                        <td className="is-num an-strong">
                          <RankText rank={row.ranks[row.primary]} />
                        </td>
                        <td className="is-num">
                          <Change value={row.change7d} kind="rank" />
                        </td>
                        <td className="is-num">{best === null ? "—" : `${best}위`}</td>
                        <td>
                          <MiniTrend values={row.history.map((point) => point.rank)} invert label={`${row.keyword} 최근 30일 순위`} />
                        </td>
                        {SURFACES.map((item) => (
                          <td key={item} className="is-num">
                            <RankText rank={row.ranks[item]} />
                          </td>
                        ))}
                        {volume ? <td className="is-num">{row.monthlySearches === null ? "—" : num(row.monthlySearches)}</td> : null}
                        {liveRanks ? (
                          <td className="is-num">
                            <CheckedAgo keywordId={row.id} />
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="hp-kw-list">
              {rows.map((row) => (
                <li key={row.id} aria-current={row.id === selected.id ? "true" : undefined}>
                  <Link href={`${href({ k: row.id })}#rank-chart`} className="hp-kw-row">
                    <span className="hp-kw-row-name">{row.keyword}</span>
                    <span className="hp-kw-row-rank">
                      {SURFACE_LABEL[row.primary]} <RankText rank={row.ranks[row.primary]} />
                    </span>
                    <span className="hp-kw-row-meta">
                      {[volume ? `월 검색 ${row.monthlySearches === null ? "—" : num(row.monthlySearches)}` : "", others(row)].filter(Boolean).join(" · ")}
                    </span>
                    <Change value={row.change7d} kind="rank" />
                    <span className="hp-kw-row-trend">
                      <MiniTrend values={row.history.map((point) => point.rank)} invert width={120} height={26} />
                    </span>
                    {liveRanks ? (
                      <span className="hp-kw-row-check">
                        <CheckedAgo keywordId={row.id} />
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </AnalyticsCard>

      {rows.length ? (
        <AnalyticsCard title="순위 이력" note="최근 14일">
          <div className="an-table-wrap" role="region" aria-label="최근 14일 순위 이력 표" tabIndex={0}>
            <table className="an-heat">
              <caption className="sr-only">키워드별 최근 14일 순위</caption>
              <thead>
                <tr>
                  <th scope="col">키워드</th>
                  {recentDays.map((day) => (
                    <th key={day} scope="col">
                      {dayLabel(day)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">{row.keyword}</th>
                    {recentDays.map((day) => {
                      const rank = row.history.find((point) => point.day === day)?.rank ?? null;
                      return (
                        <td key={day} className={`an-heat-b${bucketOf(rank)}`}>
                          {rank === null ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="sr-only">순위 밖</span>
                            </>
                          ) : (
                            <>
                              {rank}
                              <span className="sr-only">위</span>
                            </>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AnalyticsCard>
      ) : null}
    </LiveProvider>
  );
}
