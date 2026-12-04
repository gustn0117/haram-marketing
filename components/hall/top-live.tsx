"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { SURFACE_LABEL, timeAgo } from "@/lib/platform/format";
import type { RankSurface, TopRank } from "@/lib/platform/types";
import { RankText } from "./ui";

/* 상단 노출 순위 — 처음 값은 서버가 그려 주고(TopRanksProvider initial), 그 뒤로 1분마다 /api/platform/top-ranks 를 다시 읽습니다.
   PC 프로그램의 실시간 추적이 10분마다 확인하므로 1분이면 늦지 않습니다. 탭이 안 보이면 멈췄다가 다시 보이면 바로 읽고,
   'N분 전 확인'은 30초마다 다시 셉니다. 처음에 순위가 하나도 없으면(연결 전) 다시 읽지 않습니다.
   처음 그림은 서버가 그린 시각(at)으로 세어 서버 · 화면 글자가 어긋나지 않게 합니다. */

const POLL_MS = 60_000;
const TICK_MS = 30_000;

type TopRanks = Record<string, TopRank>;

const TopRanksContext = createContext<{ ranks: TopRanks; now: number }>({ ranks: {}, now: 0 });

export function TopRanksProvider({ initial, at, children }: { initial: TopRanks; at: string; children: ReactNode }) {
  const [ranks, setRanks] = useState(initial);
  const [now, setNow] = useState(() => Date.parse(at));
  const enabled = Object.keys(initial).length > 0;

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let busy = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const visible = () => document.visibilityState === "visible";
    const tick = async () => {
      clearTimeout(timer);
      if (visible() && !busy) {
        busy = true;
        try {
          const response = await fetch("/api/platform/top-ranks", { cache: "no-store" });
          if (response.ok && !stopped) setRanks(((await response.json()) as { ranks: TopRanks }).ranks);
        } catch {
          // 잠깐 끊겨도 다음 차례에 다시 읽음
        }
        busy = false;
        if (!stopped) setNow(Date.now());
      }
      if (!stopped) timer = setTimeout(tick, POLL_MS);
    };
    timer = setTimeout(tick, POLL_MS);
    const clock = setInterval(() => {
      if (visible()) setNow(Date.now());
    }, TICK_MS);
    const onVisible = () => {
      if (visible()) void tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(clock);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled]);

  return <TopRanksContext.Provider value={{ ranks, now }}>{children}</TopRanksContext.Provider>;
}

/** 카드 오른쪽 위 — 순위가 있으면 (실시간이면 ● 실시간) 마지막 확인 시각, 없으면 fallback('순위 연동 전') */
export function TopState({ keys, fallback }: { keys: string[]; fallback: ReactNode }) {
  const { ranks, now } = useContext(TopRanksContext);
  const shown = keys.flatMap((key) => ranks[key] ?? []);
  if (!shown.length) return fallback;
  const checked = shown.map((rank) => rank.at).sort().at(-1)!;
  return (
    <p className="hp-top-state">
      {shown.some((rank) => rank.live) ? (
        <span className="lv-badge">
          <i className="lv-dot" aria-hidden="true" />
          실시간
        </span>
      ) : null}
      <span>
        <time dateTime={checked}>{timeAgo(checked, now)}</time> 확인
      </span>
    </p>
  );
}

/** 검색어 옆 순위 — '블로그 1위' · '블로그 순위 밖' (순위가 없으면 빈 칸을 남겨 오른쪽 끝을 맞춤) */
export function TopRankCell({ rankKey, surface }: { rankKey: string; surface: RankSurface }) {
  const rank = useContext(TopRanksContext).ranks[rankKey];
  return (
    <span className="hp-top-rank">
      {rank ? (
        <>
          {SURFACE_LABEL[surface]} <RankText rank={rank.rank} />
        </>
      ) : null}
    </span>
  );
}
