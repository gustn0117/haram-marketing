import type { ReactNode } from "react";
import { num } from "@/lib/platform/format";

/* 분석 화면 조각 (키워드 순위 · 방문 분석) — 서버에서 그립니다. 스타일: app/(platform)/analytics.css */

/** 작은 추이선 — 숫자 옆 그림. invert = 작을수록 위(순위). 값은 옆 글자로 함께 보이므로 읽기 프로그램은 건너뜀 */
export function MiniTrend({
  values,
  invert = false,
  width = 96,
  height = 28,
  label,
}: {
  values: (number | null)[];
  invert?: boolean;
  width?: number;
  height?: number;
  /** 마우스를 올리면 보이는 설명 */
  label?: string;
}) {
  const nums = values.filter((value): value is number => value !== null);
  if (nums.length < 2) return <span className="an-trend is-empty" aria-hidden="true" />;
  const pad = 3;
  let low = Math.min(...nums);
  let high = Math.max(...nums);
  if (high - low < 1) {
    low -= 1;
    high += 1;
  }
  const last = values.length - 1;
  const x = (i: number) => pad + (i / last) * (width - pad * 2);
  const y = (value: number) => {
    const t = (value - low) / (high - low);
    return invert ? pad + t * (height - pad * 2) : height - pad - t * (height - pad * 2);
  };
  let d = "";
  values.forEach((value, i) => {
    if (value === null) return;
    d += `${d && values[i - 1] !== null ? "L" : "M"}${x(i).toFixed(1)},${y(value).toFixed(1)}`;
  });
  const end = values.length - 1 - [...values].reverse().findIndex((value) => value !== null);
  return (
    <svg className="an-trend" viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true" focusable="false">
      {label ? <title>{label}</title> : null}
      <path d={d} />
      <circle cx={x(end)} cy={y(values[end]!)} r={2.4} />
    </svg>
  );
}

/** 핵심 숫자 칸 — 이름 · 큰 숫자 · 변동 · 보조 글 · 작은 추이선. <dl className="an-kpis"> 안에 둡니다 */
export function Kpi({
  label,
  value,
  unit,
  delta,
  note,
  trend,
  invert,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  delta?: ReactNode;
  note?: ReactNode;
  trend?: (number | null)[];
  invert?: boolean;
}) {
  return (
    <div className="an-kpi">
      <dt>{label}</dt>
      <dd className="an-kpi-value">
        {typeof value === "number" ? num(value) : value}
        {unit ? <small>{unit}</small> : null}
      </dd>
      {delta ? <dd className="an-kpi-delta">{delta}</dd> : null}
      {note ? <dd className="an-kpi-note">{note}</dd> : null}
      {trend ? (
        <dd className="an-kpi-trend">
          <MiniTrend values={trend} invert={invert} width={112} height={34} label={`${label} 최근 30일`} />
        </dd>
      ) : null}
    </div>
  );
}

/** 분석 카드 — 제목 · 보조 글 · 오른쪽 끝(기간 고르기 등) */
export function AnalyticsCard({
  title,
  note,
  end,
  id,
  className = "",
  children,
}: {
  title: string;
  note?: ReactNode;
  end?: ReactNode;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`an-card ${className}`.trim()} id={id}>
      <div className="an-card-head">
        <div>
          <h2>{title}</h2>
          {note ? <p>{note}</p> : null}
        </div>
        {end}
      </div>
      {children}
    </section>
  );
}

/** 비율 막대가 붙은 순위 표 — 유입 경로 · 많이 본 페이지 (이전 기간 대비 %) */
export function ShareTable({
  caption,
  head,
  rows,
  unit,
}: {
  caption: string;
  head: [string, string];
  rows: { key: string; label: ReactNode; value: number; previous: number }[];
  unit: string;
}) {
  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1;
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <div className="an-table-wrap">
      <table className="an-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{head[0]}</th>
            <th scope="col" className="is-num">
              {head[1]}
            </th>
            <th scope="col" className="an-col-share">
              비율
            </th>
            <th scope="col" className="is-num">
              이전 대비
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const change = row.previous > 0 ? Math.round(((row.value - row.previous) / row.previous) * 1000) / 10 : null;
            const share = Math.round((row.value / total) * 1000) / 10;
            return (
              <tr key={row.key}>
                <th scope="row">{row.label}</th>
                <td className="is-num">
                  {num(row.value)}
                  <small>{unit}</small>
                </td>
                <td className="an-col-share">
                  <span className="an-share">
                    <i style={{ width: `${(row.value / max) * 100}%` }} aria-hidden="true" />
                    <b>{share}%</b>
                  </span>
                </td>
                <td className="is-num">
                  {change === null ? (
                    "—"
                  ) : (
                    <span className={change > 0 ? "an-delta is-up" : change < 0 ? "an-delta is-down" : "an-delta"}>
                      <span aria-hidden="true">{change > 0 ? "▲" : change < 0 ? "▼" : ""}</span>
                      {Math.abs(change)}%<span className="sr-only">{change > 0 ? " 늘어남" : change < 0 ? " 줄어듦" : " 같음"}</span>
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
const WEEK_LABEL = ["일", "월", "화", "수", "목", "금", "토"];

/** 요일 · 시간대별 방문 — 칸이 진할수록 많음 (월요일부터). 숫자는 칸마다 읽기용 글자와 마우스 설명으로 */
export function HourHeat({ heat }: { heat: number[][] }) {
  const max = Math.max(0.1, ...heat.flat());
  const level = (value: number) => (value <= 0 ? 0 : Math.min(5, Math.ceil((value / max) * 5)));
  return (
    <div className="an-table-wrap" role="region" aria-label="요일 시간대별 방문 표" tabIndex={0}>
      <table className="an-hours">
        <caption className="sr-only">요일 · 시간대별 평균 방문 (회)</caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">요일</span>
            </th>
            {Array.from({ length: 24 }, (_, hour) => (
              <th key={hour} scope="col">
                {hour % 3 === 0 ? hour : <span className="sr-only">{hour}</span>}
                <span className="sr-only">시</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {WEEK_ORDER.map((weekday) => (
            <tr key={weekday}>
              <th scope="row">{WEEK_LABEL[weekday]}</th>
              {heat[weekday].map((value, hour) => (
                <td key={hour} className={`an-h${level(value)}`} title={`${WEEK_LABEL[weekday]}요일 ${hour}시 평균 ${value}회`}>
                  <span className="sr-only">{value}회</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="an-hours-scale" aria-hidden="true">
        <span>적음</span>
        {[1, 2, 3, 4, 5].map((step) => (
          <i key={step} className={`an-h${step}`} />
        ))}
        <span>많음</span>
      </p>
    </div>
  );
}

/** 기기 비율 — 100% 막대 + 이름 · 비율 · 방문 수 */
export function DeviceSplit({ devices }: { devices: { label: string; value: number }[] }) {
  const total = devices.reduce((sum, device) => sum + device.value, 0) || 1;
  const share = (value: number) => Math.round((value / total) * 1000) / 10;
  return (
    <div className="an-devices">
      <div className="an-devices-bar" aria-hidden="true">
        {devices.map((device, i) => (
          <i key={device.label} className={`an-dev-${i}`} style={{ width: `${(device.value / total) * 100}%` }} />
        ))}
      </div>
      <ul>
        {devices.map((device, i) => (
          <li key={device.label}>
            <i className={`an-dev-${i}`} aria-hidden="true" />
            <span>{device.label}</span>
            <strong>{share(device.value)}%</strong>
            <small>{num(device.value)}회</small>
          </li>
        ))}
      </ul>
    </div>
  );
}
