"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { RANK_BUCKETS } from "@/lib/platform/keyword-stats";

/* 순위 분포 추이 — 날마다 키워드가 어느 순위 구간에 있었는지 쌓은 막대 (아래가 1~3위).
   구간은 순서가 있는 값이라 한 색의 진하기로 구분하고(진할수록 상위), 위에 범례를 둡니다.
   마우스 · 키보드(← →, Home · End, Esc)로 날짜를 옮기면 그날 개수가 뜨고, 같은 값은 '표로 보기'에도 있습니다. */

type Day = { day: string; counts: number[] };

const dayLabel = (day: string) => `${Number(day.slice(5, 7))}.${Number(day.slice(8, 10))}`;

export default function RankDistribution({ days, total, height = 248 }: { days: Day[]; total: number; height?: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const legend = (
    <ul className="rd-legend">
      {RANK_BUCKETS.map((label, i) => (
        <li key={label}>
          <i className={`rd-swatch rd-b${i}`} aria-hidden="true" />
          {label}
        </li>
      ))}
    </ul>
  );

  const table = (
    <details className="hp-table-toggle">
      <summary>표로 보기</summary>
      <div className="hp-table-wrap">
        <table className="hp-table is-compact">
          <caption className="sr-only">날짜별 순위 구간 키워드 수</caption>
          <thead>
            <tr>
              <th scope="col">날짜</th>
              {RANK_BUCKETS.map((label) => (
                <th key={label} scope="col" className="is-num">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((item) => (
              <tr key={item.day}>
                <td>{dayLabel(item.day)}</td>
                {item.counts.map((count, i) => (
                  <td key={i} className="is-num">
                    {count}개
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );

  if (days.length === 0 || total === 0) return <p className="hp-chart-empty">순위 자료가 없습니다.</p>;

  if (width === null) {
    return (
      <figure className="hp-figure">
        {legend}
        <div ref={boxRef} className="hp-chart" style={{ height }} />
        {table}
      </figure>
    );
  }

  const pad = { top: 12, right: 8, bottom: 30, left: 30 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const band = plotW / days.length;
  const barW = Math.max(3, band * 0.66);
  const unit = plotH / total;
  const step = total <= 6 ? 1 : total <= 12 ? 2 : Math.ceil(total / 5);
  const ticks: number[] = [];
  for (let value = 0; value <= total; value += step) ticks.push(value);
  if (ticks[ticks.length - 1] !== total) ticks.push(total);
  const y = (value: number) => pad.top + plotH - value * unit;
  const labelEvery = Math.ceil(days.length / (width < 520 ? 3 : 6));
  const last = days.length - 1;

  const pick = (event: PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
    if (!rect) return;
    setActive(Math.min(last, Math.max(0, Math.floor((event.clientX - rect.left - pad.left) / band))));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const now = active ?? last;
    const moves: Record<string, number | null> = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: last, Escape: null };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = moves[event.key];
    setActive(next === null ? null : Math.min(last, Math.max(0, next)));
  };

  const shown = active === null ? null : days[active];
  const tipLeft = active === null ? 0 : Math.min(width - 84, Math.max(84, pad.left + active * band + band / 2));
  const end = days[last];

  return (
    <figure className="hp-figure">
      {legend}
      <div
        ref={boxRef}
        className="hp-chart"
        style={{ height }}
        tabIndex={0}
        role="group"
        aria-label={`순위 분포 추이, 최근 ${days.length}일. 오늘 1~3위 ${end.counts[0]}개, 4~10위 ${end.counts[1]}개, 11~20위 ${end.counts[2]}개, 그 아래 ${end.counts[3]}개. 화살표 키로 날짜를 옮길 수 있습니다.`}
        onKeyDown={onKeyDown}
        onFocus={() => setActive((current) => current ?? last)}
        onBlur={() => setActive(null)}
      >
        <svg width={width} height={height} aria-hidden="true">
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} className={tick === 0 ? "hp-baseline" : "hp-grid"} />
              <text x={pad.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="hp-axis">
                {tick}
              </text>
            </g>
          ))}
          {active !== null ? <rect x={pad.left + active * band} y={pad.top} width={band} height={plotH} className="rd-focus" /> : null}
          {days.map((item, i) => {
            let base = 0;
            return (
              <g key={item.day} className={active !== null && active !== i ? "is-dim" : undefined}>
                {item.counts.map((count, b) => {
                  if (!count) return null;
                  const top = y(base + count);
                  const h = count * unit;
                  base += count;
                  // 구간 사이 2px 틈 (바탕색)
                  return <rect key={b} x={pad.left + i * band + (band - barW) / 2} y={top + 1} width={barW} height={Math.max(1, h - 2)} rx={b === 0 ? 0 : 1.5} className={`rd-b${b}`} />;
                })}
              </g>
            );
          })}
          {days.map((item, i) =>
            i % labelEvery === 0 || i === last ? (
              <text key={item.day} x={pad.left + i * band + band / 2} y={height - 8} textAnchor={i === last ? "end" : "middle"} className="hp-axis">
                {dayLabel(item.day)}
              </text>
            ) : null,
          )}
          <rect x={pad.left} y={pad.top} width={plotW} height={plotH} className="hp-hit" onPointerDown={pick} onPointerMove={pick} onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)} />
        </svg>
        {shown ? (
          <div className="hp-tip rd-tip" style={{ left: tipLeft, top: pad.top }} aria-hidden="true">
            <span>{dayLabel(shown.day)}</span>
            {RANK_BUCKETS.map((label, b) => (
              <span key={label} className="rd-tip-row">
                <i className={`rd-swatch rd-b${b}`} />
                {label}
                <strong>{shown.counts[b]}개</strong>
              </span>
            ))}
          </div>
        ) : null}
        <p className="sr-only" aria-live="polite">
          {shown ? `${dayLabel(shown.day)} ${RANK_BUCKETS.map((label, b) => `${label} ${shown.counts[b]}개`).join(", ")}` : ""}
        </p>
      </div>
      {table}
    </figure>
  );
}
