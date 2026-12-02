"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { SURFACE_LABEL, num } from "@/lib/platform/format";
import { IconServer } from "./icons";
import type { LiveSnapshot } from "@/lib/platform/types";

/* 실시간 영역 — 처음 값은 서버가 그려 주고(LiveProvider initial), 그 뒤로 5초마다 /api/platform/live 를 다시 읽습니다.
   탭이 안 보이면 멈췄다가 다시 보이면 바로 읽습니다. 시각 · 'N초 전'은 1초마다 다시 셉니다.
   하람이 화면 구성에서 실시간을 껐거나 숫자가 '연결 전'이면 값이 null 이라 각 조각은 아무것도 그리지 않습니다.
   live.parts 로 방문 · 순위 확인 중 켜진 부분만 그립니다.
   움직임 줄이기 설정이면 깜빡임 · 숫자 강조를 끕니다(app/(platform)/analytics.css). */

const POLL_MS = 5000;

const LiveContext = createContext<LiveSnapshot | null>(null);

export function LiveProvider({ initial, children }: { initial: LiveSnapshot | null; children: ReactNode }) {
  const [live, setLive] = useState(initial);
  const enabled = initial !== null;

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      clearTimeout(timer);
      if (document.visibilityState === "visible") {
        try {
          const response = await fetch("/api/platform/live", { cache: "no-store" });
          if (response.ok && !stopped) setLive((await response.json()) as LiveSnapshot | null);
        } catch {
          // 잠깐 끊겨도 다음 차례에 다시 읽음
        }
      }
      if (!stopped) timer = setTimeout(tick, POLL_MS);
    };
    timer = setTimeout(tick, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled]);

  return <LiveContext.Provider value={live}>{children}</LiveContext.Provider>;
}

/** 실시간 값 — 꺼져 있으면 null */
function useLive() {
  return useContext(LiveContext);
}

/** 1초마다 바뀌는 지금 시각 — 처음에는 서버 값 시각으로 그려 화면이 어긋나지 않게 */
function useNow() {
  const live = useLive();
  const on = live !== null;
  const [now, setNow] = useState(() => (live ? Date.parse(live.at) : 0));
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [on]);
  return now;
}

const clock = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

/** '방금' · '12초 전' · '3분 전' · '2시간 전' */
function ago(iso: string, now: number) {
  const seconds = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (seconds < 5) return "방금";
  if (seconds < 60) return `${seconds}초 전`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}분 전`;
  return `${Math.floor(minutes / 60)}시간 전`;
}

/** 값이 바뀌면 잠깐 강조 (key 로 애니메이션을 다시 시작) */
function Bump({ value, children }: { value: string | number; children: ReactNode }) {
  return (
    <span key={value} className="lv-bump">
      {children}
    </span>
  );
}

/** 실시간 확인을 누가 하는지 — 하람 자체 구축 서버 · IDC 의 에이전트 */
function LiveSource({ what, extra }: { what: string; extra?: string }) {
  return (
    <p className="lv-source">
      <IconServer />
      <span>
        하람 자체 구축 서버 · IDC의 에이전트가 {what} 실시간으로 확인하고 있습니다.
        {extra ? <span className="lv-source-extra"> {extra}</span> : null}
      </span>
    </p>
  );
}

/** ● 실시간 · 22:52:08 */
export function LiveBadge({ label = "실시간" }: { label?: string }) {
  const now = useNow();
  return (
    <span className="lv-badge">
      <i className="lv-dot" aria-hidden="true" />
      {label}
      <time className="lv-clock">{clock.format(now)}</time>
    </span>
  );
}

/** 개요 맨 위 한 줄 — 지금 방문 중 · 오늘 방문 · 오늘 페이지뷰 · 순위 확인 (켜진 부분만) */
export function LiveStrip() {
  const live = useLive();
  const now = useNow();
  if (!live) return null;
  const last = live.checks[0];
  const visits = live.parts.visits;
  return (
    <section className="lv-strip" aria-label="실시간 현황">
      <LiveBadge />
      {visits ? (
        <>
          <p className="lv-strip-item">
            <span>지금 방문 중</span>
            <strong>
              <Bump value={live.online}>{num(live.online)}</Bump>
              <small>명</small>
            </strong>
          </p>
          <p className="lv-strip-item">
            <span>오늘 방문</span>
            <strong>
              <Bump value={live.todayVisits}>{num(live.todayVisits)}</Bump>
              <small>회</small>
            </strong>
          </p>
          <p className="lv-strip-item">
            <span>오늘 페이지뷰</span>
            <strong>
              <Bump value={live.todayPageviews}>{num(live.todayPageviews)}</Bump>
            </strong>
          </p>
        </>
      ) : null}
      {live.checking ? (
        <p className="lv-strip-item is-check">
          <span>순위 확인</span>
          <strong className="lv-strip-check">
            {live.checking.keyword} 확인 중{last ? <small> · 직전 확인 {ago(last.at, now)}</small> : null}
          </strong>
        </p>
      ) : null}
      <LiveSource what={visits && live.parts.ranks ? "방문과 검색 순위를" : visits ? "홈페이지 방문을" : "검색 순위를"} />
    </section>
  );
}

/** 최근 30분 분당 방문 막대 — 맨 오른쪽이 지금 분(아직 채워지는 중) */
function MinuteBars({ minutes }: { minutes: number[] }) {
  const max = Math.max(3, ...minutes);
  const width = 300;
  const height = 72;
  const gap = 2;
  const bar = (width - gap * (minutes.length - 1)) / minutes.length;
  const total = minutes.reduce((sum, value) => sum + value, 0);
  return (
    <figure className="lv-bars">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={`최근 30분 방문 ${total}회, 분당 최대 ${Math.max(...minutes)}회`}>
        <line x1="0" x2={width} y1={height - 0.5} y2={height - 0.5} className="lv-bars-base" />
        {minutes.map((value, i) => {
          const h = value ? Math.max(4, (value / max) * (height - 6)) : 1.5;
          return (
            <rect key={i} x={i * (bar + gap)} y={height - h} width={bar} height={h} rx="1.5" className={i === minutes.length - 1 ? "is-now" : undefined}>
              <title>{`${minutes.length - 1 - i === 0 ? "지금" : `${minutes.length - 1 - i}분 전`} ${value}회`}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption>
        <span>30분 전</span>
        <span>지금</span>
      </figcaption>
    </figure>
  );
}

/** 방문 분석 맨 위 — 지금 방문 중 · 오늘 방문 · 분당 방문 막대 · 최근 방문 기록 */
export function RealtimePanel({ site }: { site: string }) {
  const live = useLive();
  const now = useNow();
  if (!live?.parts.visits) return null;
  return (
    <section className="lv-panel" aria-labelledby="lv-panel-title">
      <div className="lv-panel-head">
        <h2 id="lv-panel-title">
          <LiveBadge />
          <span className="lv-panel-site">{site}</span>
        </h2>
      </div>
      <LiveSource what="홈페이지 방문을" extra="화면은 5초마다 새로 읽습니다." />
      <div className="lv-panel-body">
        <div className="lv-now">
          <p className="lv-now-label">지금 방문 중</p>
          <p className="lv-now-value">
            <Bump value={live.online}>{num(live.online)}</Bump>
            <small>명</small>
          </p>
          <p className="lv-now-devices">
            {live.devices.map((device) => (
              <span key={device.label}>
                {device.label} <b>{device.value}</b>
              </span>
            ))}
          </p>
        </div>
        <dl className="lv-today">
          <div>
            <dt>오늘 방문</dt>
            <dd>
              <Bump value={live.todayVisits}>{num(live.todayVisits)}</Bump>
              <small>회</small>
            </dd>
          </div>
          <div>
            <dt>오늘 페이지뷰</dt>
            <dd>
              <Bump value={live.todayPageviews}>{num(live.todayPageviews)}</Bump>
              <small>회</small>
            </dd>
          </div>
          <div>
            <dt>최근 30분 방문</dt>
            <dd>
              <Bump value={live.minutes.reduce((sum, value) => sum + value, 0)}>{num(live.minutes.reduce((sum, value) => sum + value, 0))}</Bump>
              <small>회</small>
            </dd>
          </div>
        </dl>
        <MinuteBars minutes={live.minutes} />
      </div>
      <div className="lv-feed">
        <h3>최근 방문</h3>
        {live.visits.length ? (
          <ol>
            {live.visits.map((visit) => (
              <li key={visit.id}>
                <time>{clock.format(Date.parse(visit.at))}</time>
                <span className="lv-feed-path">
                  {visit.source}
                  <i aria-hidden="true">→</i>
                  <span className="sr-only">에서 </span>
                  {visit.page}
                </span>
                <span className="lv-feed-meta">
                  {visit.device} · {visit.pages}페이지
                </span>
                <span className="lv-feed-ago">{ago(visit.at, now)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="lv-feed-empty">최근 30분 동안 들어온 방문이 없습니다.</p>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        지금 방문 중 {live.online}명, 오늘 방문 {live.todayVisits}회
      </p>
    </section>
  );
}

/** 키워드 순위 맨 위 — 지금 확인 중인 키워드 · 진행 막대 · 최근 확인 결과 */
export function RankChecker() {
  const live = useLive();
  const now = useNow();
  if (!live?.checking) return null;
  const started = Date.parse(live.checking.startedAt);
  const progress = Math.min(1, Math.max(0, (now - started) / (live.checking.seconds * 1000)));
  return (
    <section className="lv-checker" aria-labelledby="lv-checker-title">
      <div className="lv-checker-now">
        <h2 id="lv-checker-title">
          <LiveBadge label="순위 자동 확인 중" />
        </h2>
        <LiveSource what="검색 순위를" />
        <p className="lv-checker-target">
          <span>지금 확인</span>
          <strong>{live.checking.keyword}</strong>
          <em>{SURFACE_LABEL[live.checking.surface]}</em>
        </p>
        <div
          className="lv-progress"
          role="progressbar"
          aria-label={`${live.checking.keyword} 확인 진행`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          {/* 키워드가 바뀌면 막대를 새로 그려 거꾸로 줄어드는 움직임이 없게 */}
          <i key={live.checking.startedAt} style={{ width: `${progress * 100}%` }} />
        </div>
        {live.checking.next ? (
          <p className="lv-checker-next">
            다음 확인 <strong>{live.checking.next}</strong>
            <span>{Math.max(0, Math.ceil(live.checking.seconds - (now - started) / 1000))}초 뒤</span>
          </p>
        ) : null}
      </div>
      <ol className="lv-checks" aria-label="최근 확인한 키워드">
        {live.checks.map((check) => (
          <li key={`${check.keywordId}-${check.at}`}>
            <span className="lv-checks-word">{check.keyword}</span>
            <span className="lv-checks-rank">
              {SURFACE_LABEL[check.surface]} {check.rank === null ? "순위 밖" : `${check.rank}위`}
            </span>
            <span className="lv-checks-ago">{ago(check.at, now)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** 표의 '마지막 확인' 칸 — 지금 확인 중이면 '확인 중' */
export function CheckedAgo({ keywordId }: { keywordId: string }) {
  const live = useLive();
  const now = useNow();
  if (!live) return <span className="lv-cell">—</span>;
  if (live.checking?.keywordId === keywordId) {
    return (
      <span className="lv-cell is-checking">
        <i className="lv-dot" aria-hidden="true" />
        확인 중
      </span>
    );
  }
  const at = live.checkedAt[keywordId];
  return <span className="lv-cell">{at ? ago(at, now) : "—"}</span>;
}

/** 머리 옆 작은 글씨 — '순위 확인 12초 전' 처럼 계속 바뀜 */
export function LastCheck() {
  const live = useLive();
  const now = useNow();
  const last = live?.checks[0];
  return last ? <span className="lv-last">마지막 확인 {ago(last.at, now)}</span> : null;
}
