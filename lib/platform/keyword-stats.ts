import type { KeywordRow } from "./types";

/* 키워드 순위 통계 — 날마다 평균 순위 · 10위 안 개수 · 순위 구간별 개수, 검색량 기준 노출. 서버 · 화면 어디서든 씁니다.
   모두 키워드마다 '대표 검색 영역'의 최근 30일 순위(KeywordRow.history)로 셉니다. */

/** 순위 구간 — 1~3위 · 4~10위 · 11~20위 · 21위 아래와 순위 밖 */
export const RANK_BUCKETS = ["1~3위", "4~10위", "11~20위", "21위 아래 · 순위 밖"] as const;

export const bucketOf = (rank: number | null | undefined) =>
  typeof rank !== "number" ? 3 : rank <= 3 ? 0 : rank <= 10 ? 1 : rank <= 20 ? 2 : 3;

/** 대표 영역 지금 순위 (숫자가 아니면 null) */
export const currentRank = (row: KeywordRow) => {
  const rank = row.ranks[row.primary];
  return typeof rank === "number" ? rank : null;
};

/** 최근 30일 가장 높았던 순위 */
export const bestRank = (row: KeywordRow) => {
  const ranks = row.history.flatMap((point) => (point.rank === null ? [] : [point.rank]));
  return ranks.length ? Math.min(...ranks) : null;
};

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const round1 = (value: number) => Math.round(value * 10) / 10;

export function keywordStats(rows: KeywordRow[]) {
  const length = Math.max(0, ...rows.map((row) => row.history.length));
  const days = rows.find((row) => row.history.length === length)?.history.map((point) => point.day) ?? [];
  const daily = days.map((day, i) => {
    const ranks = rows.map((row) => row.history[i]?.rank ?? null);
    const counts = [0, 0, 0, 0];
    for (const rank of ranks) counts[bucketOf(rank)] += 1;
    const ranked = ranks.filter((rank): rank is number => rank !== null);
    return {
      day,
      counts,
      avg: ranked.length ? round1(sum(ranked) / ranked.length) : null,
      top10: ranked.filter((rank) => rank <= 10).length,
    };
  });
  const today = daily.at(-1);
  const weekAgo = daily.at(-8);
  const totalSearches = sum(rows.map((row) => row.monthlySearches ?? 0));
  const top10Searches = sum(rows.filter((row) => (currentRank(row) ?? 99) <= 10).map((row) => row.monthlySearches ?? 0));
  const up = rows.filter((row) => (row.change7d ?? 0) > 0).length;
  const down = rows.filter((row) => (row.change7d ?? 0) < 0).length;
  return {
    daily,
    avg: today?.avg ?? null,
    /** 7일 전보다 좋아진 평균 순위 (+ 좋아짐) */
    avgChange: today?.avg != null && weekAgo?.avg != null ? round1(weekAgo.avg - today.avg) : null,
    top10: rows.filter((row) => (currentRank(row) ?? 99) <= 10).length,
    top10Change: today && weekAgo ? today.top10 - weekAgo.top10 : null,
    totalSearches,
    top10Searches,
    /** 10위 안 키워드가 받는 월 검색량 비율 (%) */
    visibility: totalSearches ? Math.round((top10Searches / totalSearches) * 100) : 0,
    up,
    down,
    same: rows.length - up - down,
  };
}
