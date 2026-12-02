import Link from "next/link";
import type { ReactNode } from "react";
import { CHANNEL_LABEL, STATUS_LABEL, displayUrl, num, timeAgo } from "@/lib/platform/format";
import type { ProgressRow } from "@/lib/platform/progress";
import type { Channel, ChannelStatus, Freshness, KeywordRow, RankSurface } from "@/lib/platform/types";
import { ChannelIcon, HallLogo } from "./art";
import { IconChevron, IconOut, IconPhone } from "./icons";

/* 웨딩홀 플랫폼(웨딩홀 화면) 조각 — 서버에서 그립니다. 스타일: app/(platform)/hall.css */

export { ChannelIcon, HallLogo, ReportArt } from "./art";

/** 순위를 보여 주는 검색 영역 (카페는 자료를 붙일 때 추가) */
export const SURFACES = ["integrated", "blog", "place"] as const satisfies readonly RankSurface[];

/** 대표 영역 순위로 줄 세울 때의 값 — 순위 밖 · 확인 안 함은 뒤로 */
export const rankKey = (row: KeywordRow) => {
  const rank = row.ranks[row.primary];
  return typeof rank === "number" ? rank : rank === null ? 900 : 1000;
};

/** 순위를 글로 — '4위' · '순위 밖' · '—' */
export const rankWords = (rank: number | null | undefined) => (rank === undefined ? "—" : rank === null ? "순위 밖" : `${rank}위`);

/** 페이지 머리 — 위치(홈 > 이 화면) · 제목 · 개수 · 오른쪽 보조 글, 아래 굵은 선 */
export function PageTitle({
  title,
  count,
  aside,
  home = { href: "/dashboard", label: "홈" },
}: {
  title: string;
  count?: ReactNode;
  aside?: ReactNode;
  home?: { href: string; label: string };
}) {
  return (
    <header className="hp-title">
      <nav className="hp-crumbs" aria-label="현재 위치">
        <ol>
          <li>
            <Link href={home.href}>{home.label}</Link>
          </li>
          <li aria-current="page">{title}</li>
        </ol>
      </nav>
      <div className="hp-title-row">
        <h1>{title}</h1>
        {count ? <p className="hp-title-count">{count}</p> : null}
        {aside ? <p className="hp-title-aside">{aside}</p> : null}
      </div>
    </header>
  );
}

/** 구역 — 제목 · 보조 글 · 오른쪽 끝(전체보기 링크나 탭) */
export function Section({
  title,
  note,
  more,
  end,
  id,
  className = "",
  children,
}: {
  title: string;
  note?: ReactNode;
  more?: { href: string; label: string };
  end?: ReactNode;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`hp-section ${className}`.trim()} id={id}>
      <div className="hp-section-head">
        <div>
          <h2>{title}</h2>
          {note ? <p>{note}</p> : null}
        </div>
        {end}
        {more ? (
          <Link href={more.href} className="hp-more">
            {more.label}
            <IconChevron />
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export type FilterOption = { href: string; label: ReactNode; current: boolean };

/** 거르기 한 줄 — 왼쪽 이름, 오른쪽 고르는 링크 (주소의 ?값으로 고르므로 새로고침 · 공유해도 그대로) */
export function FilterRow({ label, options, children }: { label: string; options?: FilterOption[]; children?: ReactNode }) {
  return (
    <div className="hp-filter-row">
      <p className="hp-filter-label">{label}</p>
      {options ? (
        <nav className="hp-filter-opts" aria-label={label}>
          {options.map((option) => (
            <Link key={option.href} href={option.href} scroll={false} aria-current={option.current ? "true" : undefined}>
              {option.label}
            </Link>
          ))}
        </nav>
      ) : (
        <div className="hp-filter-opts">{children}</div>
      )}
    </div>
  );
}

/** 숫자 카드 하나 — <dl className="hp-stats"> 안에 둡니다 */
export function StatCard({
  label,
  value,
  unit,
  delta,
  note,
}: {
  label: string;
  value: number | null;
  unit?: string;
  delta?: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="hp-stat">
      <dt>{label}</dt>
      <dd className="hp-stat-value">
        {value === null ? <span className="hp-none">—</span> : num(value)}
        {value !== null && unit ? <small>{unit}</small> : null}
      </dd>
      {delta ? <dd className="hp-stat-delta">{delta}</dd> : null}
      {note ? <dd className="hp-stat-note">{note}</dd> : null}
    </div>
  );
}

/** 변동 — 오르면 빨간 ▲, 내리면 파란 ▼ (한국식). 색만으로 뜻을 전하지 않도록 화살표와 읽기용 글자를 함께 둡니다 */
export function Change({ value, kind, against }: { value: number | null; kind: "rank" | "percent" | "count"; against?: string }) {
  const suffix = against ? <span className="hp-change-against">{against} 대비</span> : null;
  if (value === null) return <span className="hp-change is-flat">—</span>;
  if (value === 0) {
    return (
      <span className="hp-change is-flat">
        변동 없음{suffix}
      </span>
    );
  }
  const up = value > 0;
  const size = Math.abs(value);
  const amount = kind === "percent" ? `${size}%` : `${size}`;
  const words =
    kind === "rank" ? `${size}계단 ${up ? "오름" : "내림"}` : kind === "count" ? `${size}개 ${up ? "늘어남" : "줄어듦"}` : `${amount} ${up ? "늘어남" : "줄어듦"}`;
  return (
    <span className={`hp-change ${up ? "is-up" : "is-down"}`}>
      <span aria-hidden="true">
        {up ? "▲" : "▼"}
        {amount}
      </span>
      <span className="sr-only">{words}</span>
      {suffix}
    </span>
  );
}

/** 순위 칸 — undefined = 확인하지 않는 영역, null = 확인한 범위 안에 없음 */
export function RankText({ rank }: { rank: number | null | undefined }) {
  if (rank === undefined) {
    return (
      <span className="hp-none" title="확인하지 않는 영역">
        —
      </span>
    );
  }
  if (rank === null) return <span className="hp-rank-out">순위 밖</span>;
  return (
    <span className={rank <= 10 ? "hp-rank is-top" : "hp-rank"}>
      {rank}
      <small>위</small>
    </span>
  );
}

export function StatusChip({ status }: { status: ChannelStatus }) {
  return (
    <span className={`hp-status is-${status}`}>
      <i aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}

/** 새 창 링크 — 등록한 채널 주소 */
function OutLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      <span className="hp-out-text">{children}</span>
      <IconOut />
      <span className="sr-only">(새 창)</span>
    </a>
  );
}

/** 채널 카드 — 채널 관리 화면: 아이콘 · 종류 · 이름 · 주소 · 상태 · 숫자 전부 */
export function ChannelCard({ channel, tools }: { channel: Channel; tools?: ReactNode }) {
  return (
    <article className="hp-ch">
      <div className="hp-ch-head">
        <span className="hp-ch-icon">
          <ChannelIcon kind={channel.kind} size={64} />
        </span>
        <div className="hp-ch-name">
          <span className="hp-tag is-dark">{CHANNEL_LABEL[channel.kind]}</span>
          <h3>{channel.label}</h3>
          <OutLink href={channel.url} className="hp-ch-url">
            {displayUrl(channel.url)}
          </OutLink>
        </div>
        <StatusChip status={channel.status} />
      </div>
      <dl className="hp-ch-metrics">
        {channel.metrics.map((metric) => (
          <div key={metric.label}>
            <dt>{metric.label}</dt>
            <dd>
              {metric.value === null ? (
                <span className="hp-none">{metric.note ?? "—"}</span>
              ) : (
                <>
                  {num(metric.value)}
                  {metric.unit ? <small>{metric.unit}</small> : null}
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {channel.updatedAt ? <p className="hp-ch-time">갱신 {timeAgo(channel.updatedAt)}</p> : null}
      {tools}
    </article>
  );
}

/** 채널 작은 카드 — 개요 화면: 아이콘 · 종류 · 주소 · 상태 · 대표 숫자 하나 */
export function ChannelTile({ channel, tools }: { channel: Channel; tools?: ReactNode }) {
  const metric = channel.metrics[0];
  return (
    <article className="hp-tile">
      <div className="hp-tile-top">
        <span className="hp-ch-icon is-sm">
          <ChannelIcon kind={channel.kind} size={48} />
        </span>
        <StatusChip status={channel.status} />
      </div>
      <h3>{CHANNEL_LABEL[channel.kind]}</h3>
      <OutLink href={channel.url} className="hp-tile-url">
        {displayUrl(channel.url)}
      </OutLink>
      {metric ? (
        <p className="hp-tile-metric">
          <span>{metric.label}</span>
          {metric.value === null ? (
            <span className="hp-none">{metric.note ?? "—"}</span>
          ) : (
            <strong>
              {num(metric.value)}
              {metric.unit ? <small>{metric.unit}</small> : null}
            </strong>
          )}
        </p>
      ) : null}
      {tools}
    </article>
  );
}

/** 배너 뒤 추이 선 (개요의 홈페이지 방문 배너). 값이 없는 날은 선을 끊음. invert = 작을수록 위(순위)
   숫자는 배너 글자로 함께 보여 주므로 그림은 읽기 프로그램에서 건너뜁니다 */
export function Sparkline({ values, invert = false, className }: { values: (number | null)[]; invert?: boolean; className: string }) {
  const nums = values.filter((value): value is number => value !== null);
  if (nums.length === 0) return null;
  const W = 320;
  const H = 200;
  const left = 24;
  const right = 26;
  const top = 66;
  const bottom = 54;
  let low = Math.min(...nums);
  let high = Math.max(...nums);
  if (high - low < 4) {
    const middle = (high + low) / 2;
    low = middle - 2;
    high = middle + 2;
  }
  const last = values.length - 1;
  const x = (i: number) => left + (last === 0 ? (W - left - right) / 2 : (i / last) * (W - left - right));
  const y = (value: number) => {
    const t = (value - low) / (high - low);
    return invert ? top + t * (H - top - bottom) : H - bottom - t * (H - top - bottom);
  };
  const segments: string[] = [];
  let path = "";
  values.forEach((value, i) => {
    if (value === null) {
      if (path) segments.push(path);
      path = "";
      return;
    }
    path += `${path ? "L" : "M"}${x(i).toFixed(1)},${y(value).toFixed(1)}`;
  });
  if (path) segments.push(path);
  const endIndex = values.length - 1 - [...values].reverse().findIndex((value) => value !== null);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden="true" focusable="false">
      {segments.map((d) => (
        <path key={d} d={d} />
      ))}
      <circle cx={x(endIndex)} cy={y(values[endIndex]!)} r={6} />
    </svg>
  );
}

/** 순서대로 놓은 가로 막대 — 이름 · 막대 · 숫자 · 비율 (값이 모두 글자로 보이므로 따로 마우스 안내는 두지 않음) */
export function BarList({ rows, unit = "" }: { rows: { label: string; value: number }[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1;
  return (
    <ul className="hp-bars">
      {rows.map((row) => (
        <li key={row.label}>
          <span className="hp-bars-label">{row.label}</span>
          <span className="hp-bars-track" aria-hidden="true">
            <i style={{ width: `${(row.value / max) * 100}%` }} />
          </span>
          <span className="hp-bars-value">
            {num(row.value)}
            {unit}
            <small>{Math.round((row.value / total) * 100)}%</small>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** 번호 붙은 목록 — 많이 본 페이지 (1 ~ 3위는 검은 번호) */
export function RankedPages({ pages }: { pages: { path: string; title: string; views: number }[] }) {
  return (
    <ol className="hp-ranked">
      {pages.map((page, i) => (
        <li key={page.path}>
          <span className="hp-ranked-no" aria-hidden="true">
            {i + 1}
          </span>
          <span className="hp-ranked-title">
            {page.title}
            <span className="hp-ranked-path">{page.path}</span>
          </span>
          <span className="hp-ranked-value">
            {num(page.views)}
            <small>회</small>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** 자료마다 가져오는 곳과 마지막 시각 */
export function FreshnessList({ items }: { items: Freshness[] }) {
  return (
    <ul className="hp-fresh">
      {items.map((item) => (
        <li key={item.label}>
          <span className="hp-fresh-label">{item.label}</span>
          <span className="hp-fresh-source">{item.source}</span>
          <span className="hp-fresh-at">{item.at ? timeAgo(item.at) : "연동 전"}</span>
        </li>
      ))}
    </ul>
  );
}

/** 이번 달 진행 — 일정 종류마다 월 목표 대비 완료(검정) · 남은 예정(회색) 막대 */
export function ProgressGrid({ rows }: { rows: ProgressRow[] }) {
  return (
    <ul className="hp-progress">
      {rows.map((row) => {
        const done = Math.min(100, Math.round((row.done / row.target) * 100));
        const planned = Math.min(100 - done, Math.round((row.planned / row.target) * 100));
        const reached = row.done >= row.target;
        return (
          <li key={row.kind} className={`sc-k-${row.kind}${reached ? " is-reached" : ""}`}>
            <p className="hp-progress-head">
              <span className="sc-kind">
                <i className="sc-dot" aria-hidden="true" />
                {row.label}
              </span>
              <span className="hp-progress-rate">{reached ? "달성" : `${done}%`}</span>
            </p>
            <p className="hp-progress-value">
              <strong>{row.done}</strong>
              <small> / {row.target}건</small>
            </p>
            <span className="hp-progress-bar" aria-hidden="true">
              <i className="is-done" style={{ width: `${done}%` }} />
              <i className="is-planned" style={{ width: `${planned}%` }} />
            </span>
            <p className="hp-progress-meta">예정 {row.planned}건</p>
          </li>
        );
      })}
    </ul>
  );
}

export type ManagerInfo = {
  name: string;
  title: string;
  phone: string;
  email: string;
  kakao: string;
  photo?: string;
  hours: string;
};

/** 담당 매니저 — 사진(없으면 이름 첫 글자) · 이름 · 직함 · 전화 · 카카오톡 · 이메일 · 응대 시간 */
export function ManagerCard({ manager }: { manager: ManagerInfo }) {
  const tel = `tel:${manager.phone.replace(/\D/g, "")}`;
  return (
    <div className="hp-manager">
      {manager.photo ? (
        <HallLogo base={manager.photo} size={64} className="hp-avatar is-xl is-photo" />
      ) : (
        <span className="hp-avatar is-xl" aria-hidden="true">
          {manager.name.slice(0, 1)}
        </span>
      )}
      <div className="hp-manager-id">
        <p className="hp-manager-name">
          <strong>{manager.name}</strong>
          {manager.title ? <span>{manager.title}</span> : null}
        </p>
        <p className="hp-manager-meta">
          <a href={tel}>{manager.phone}</a>
          {manager.email ? (
            <>
              <i aria-hidden="true" />
              <a href={`mailto:${manager.email}`}>{manager.email}</a>
            </>
          ) : null}
          <i aria-hidden="true" />
          {manager.hours}
        </p>
      </div>
      <div className="hp-manager-actions">
        <a href={tel} className="hp-btn is-dark">
          <IconPhone />
          전화
        </a>
        {manager.kakao ? (
          <a href={manager.kakao} target="_blank" rel="noopener noreferrer" className="hp-btn is-line">
            카카오톡
            <span className="sr-only">(새 창)</span>
          </a>
        ) : null}
        {manager.email ? (
          <a href={`mailto:${manager.email}`} className="hp-btn is-line">
            이메일
          </a>
        ) : null}
      </div>
    </div>
  );
}

/** 비었을 때 — 지금 상태 한 줄 */
export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="hp-empty">
      <p>{children}</p>
      {action}
    </div>
  );
}

/** 아직 연결하지 않은 기능 안내 */
export function Pending({ children }: { children: ReactNode }) {
  return <p className="hp-pending">{children}</p>;
}
