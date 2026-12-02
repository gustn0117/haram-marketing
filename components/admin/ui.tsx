import Link from "next/link";
import type { ReactNode } from "react";
import { HallLogo } from "@/components/hall/art";
import { IconChevron } from "@/components/hall/icons";
import { DATA_MODE_LABEL } from "@/lib/platform/format";
import { NOTICE } from "@/lib/platform/notices";
import type { DataMode, HallRecord } from "@/lib/platform/types";

/* 하람 관리 화면 조각 — 서버에서 그립니다. 스타일: app/(platform)/admin.css (웨딩홀 화면 hall.css 위에 얹음) */



export const firstParam = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export function AdminNotice({ code }: { code: string | string[] | undefined }) {
  const notice = NOTICE[firstParam(code) ?? ""];
  if (!notice) return null;
  return (
    <p role="status" className={`ad-notice is-${notice[1]}`}>
      {notice[0]}
    </p>
  );
}

/** 페이지 머리 — 위치(관리 > …) · 제목 · 보조 글 · 오른쪽 버튼 */
export function AdminTitle({
  title,
  crumbs = [],
  lead,
  actions,
}: {
  title: string;
  crumbs?: { href: string; label: string }[];
  lead?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="ad-title">
      <nav className="hp-crumbs" aria-label="현재 위치">
        <ol>
          <li>
            <Link href="/dashboard/halls">관리</Link>
          </li>
          {crumbs.map((crumb) => (
            <li key={crumb.href}>
              <Link href={crumb.href}>{crumb.label}</Link>
            </li>
          ))}
          <li aria-current="page">{title}</li>
        </ol>
      </nav>
      <div className="ad-title-row">
        <div>
          <h1>{title}</h1>
          {lead ? <p className="ad-lead">{lead}</p> : null}
        </div>
        {actions ? <div className="ad-title-actions">{actions}</div> : null}
      </div>
    </header>
  );
}

/** 구역 — 제목 · 보조 글 · 오른쪽 끝, 아래 흰 카드 */
export function Panel({
  title,
  note,
  end,
  id,
  tone,
  flush = false,
  wide = false,
  children,
}: {
  title: string;
  note?: ReactNode;
  end?: ReactNode;
  id?: string;
  /** private = 하람만 보는 칸 · danger = 되돌릴 수 없는 처리 */
  tone?: "private" | "danger";
  flush?: boolean;
  /** 요약 칸 묶음(.ad-cards) 안에서 가로 전체를 씀 */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={`ad-panel${tone ? ` is-${tone}` : ""}${wide ? " is-wide" : ""}`}
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
    >
      <div className="ad-panel-head">
        <div>
          <h2 id={id ? `${id}-title` : undefined}>{title}</h2>
          {note ? <p>{note}</p> : null}
        </div>
        {end}
      </div>
      <div className={flush ? "ad-panel-body is-flush" : "ad-panel-body"}>{children}</div>
    </section>
  );
}

/** 입력 칸 하나 — 이름표 · 칸 · 도움말 */
export function Field({
  label,
  hint,
  wide = false,
  htmlFor,
  required = false,
  children,
}: {
  label: string;
  hint?: ReactNode;
  wide?: boolean;
  htmlFor?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={wide ? "ad-field is-wide" : "ad-field"}>
      <label className="ad-label" htmlFor={htmlFor}>
        {label}
        {required ? (
          <span className="hp-req" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint ? <p className="ad-hint">{hint}</p> : null}
    </div>
  );
}

/** 켜기 · 끄기 */
export function Switch({ name, label, hint, defaultChecked }: { name: string; label: string; hint?: ReactNode; defaultChecked: boolean }) {
  return (
    <label className="ad-switch">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} role="switch" />
      <span className="ad-switch-track" aria-hidden="true" />
      <span className="ad-switch-text">
        <strong>{label}</strong>
        {hint ? <small>{hint}</small> : null}
      </span>
    </label>
  );
}

/** 하나 고르기 (버튼 모양 라디오) */
export function Seg({
  name,
  legend,
  options,
  defaultValue,
}: {
  name: string;
  legend: string;
  options: { value: string; label: string; hint?: string }[];
  defaultValue: string;
}) {
  return (
    <fieldset className="ad-seg">
      <legend className="ad-label">{legend}</legend>
      <div className="ad-seg-list">
        {options.map((option) => (
          <label key={option.value}>
            <input type="radio" name={name} value={option.value} defaultChecked={option.value === defaultValue} />
            <span>
              <strong>{option.label}</strong>
              {option.hint ? <small>{option.hint}</small> : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** 숫자 자료 상태 칩 */
export function DataChip({ label, mode }: { label: string; mode: DataMode }) {
  return (
    <span className={mode === "sample" ? "ad-chip is-sample" : "ad-chip"}>
      {label} {DATA_MODE_LABEL[mode]}
    </span>
  );
}

/** 웨딩홀 로그인 상태 칩 */
export function HallStatus({ status }: { status: HallRecord["status"] }) {
  return (
    <span className={status === "active" ? "hp-status is-collecting" : "hp-status"}>
      <i aria-hidden="true" />
      {status === "active" ? "로그인 사용" : "로그인 중지"}
    </span>
  );
}

/** 웨딩홀 동그란 그림 — 로고가 없으면 이름 첫 글자 */
export function HallAvatar({ hall, size }: { hall: Pick<HallRecord, "name" | "logo">; size: 32 | 48 | 64 }) {
  const sizeClass = size === 64 ? " is-xl" : size === 48 ? " is-lg" : "";
  return hall.logo ? (
    <HallLogo base={hall.logo} size={size} className={`hp-avatar is-logo${sizeClass}`} />
  ) : (
    <span className={`hp-avatar${sizeClass}`} aria-hidden="true">
      {hall.name.slice(0, 1)}
    </span>
  );
}

/** 오른쪽 화살표 링크 */
export function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="hp-more">
      {children}
      <IconChevron />
    </Link>
  );
}
