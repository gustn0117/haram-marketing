import Link from "next/link";
import type { ReactNode } from "react";
import { HallLogo } from "@/components/hall/art";
import { IconChevron } from "@/components/hall/icons";
import { DATA_MODE_LABEL } from "@/lib/platform/format";
import type { DataMode, HallRecord } from "@/lib/platform/types";

/* 하람 관리 화면 조각 — 서버에서 그립니다. 스타일: app/(platform)/admin.css (웨딩홀 화면 hall.css 위에 얹음) */

/** 처리 뒤 위에 잠깐 보이는 안내 (?notice=) — tone: done 은 검정, fail 은 빨강 */
const NOTICE: Record<string, [string, "done" | "fail"]> = {
  created: ["웨딩홀 계정을 만들었습니다. 아이디와 비밀번호를 웨딩홀에 전달해 주세요.", "done"],
  saved: ["기본 정보를 저장했습니다.", "done"],
  memo: ["하람 메모를 저장했습니다.", "done"],
  "login-id": ["아이디를 바꿨습니다. 웨딩홀에 새 아이디를 알려 주세요.", "done"],
  password: ["비밀번호를 바꿨습니다. 그 전에 로그인한 기기는 모두 로그아웃됐습니다.", "done"],
  active: ["로그인을 다시 열었습니다.", "done"],
  paused: ["로그인을 막았습니다. 웨딩홀은 다시 열 때까지 들어올 수 없습니다.", "done"],
  "signed-out": ["모든 기기에서 로그아웃시켰습니다.", "done"],
  logo: ["로고를 바꿨습니다.", "done"],
  "logo-removed": ["로고를 지웠습니다. 이름 첫 글자로 보입니다.", "done"],
  "hall-deleted": ["웨딩홀과 그 자료를 모두 지웠습니다.", "done"],
  screen: ["화면 구성을 저장했습니다. 웨딩홀 화면에 바로 반영됩니다.", "done"],
  "channel-added": ["채널을 넣었습니다.", "done"],
  "channel-saved": ["채널을 저장했습니다.", "done"],
  "channel-approved": ["확인 완료로 바꿨습니다. 이제 ‘수집 중’으로 보입니다.", "done"],
  "channel-deleted": ["채널을 지웠습니다.", "done"],
  moved: ["순서를 바꿨습니다.", "done"],
  "keywords-added": ["키워드를 넣었습니다. 이미 있던 키워드는 건너뛰었습니다.", "done"],
  "keyword-saved": ["키워드를 저장했습니다.", "done"],
  "keyword-deleted": ["키워드를 지웠습니다.", "done"],
  "keywords-shown": ["키워드를 모두 웨딩홀 화면에 보이게 했습니다.", "done"],
  "keywords-hidden": ["키워드를 모두 웨딩홀 화면에서 숨겼습니다.", "done"],
  "keyword-empty": ["키워드 이름을 40자 안으로 입력해 주세요. 저장하지 않았습니다.", "fail"],
  "keyword-surface": ["확인할 영역을 하나 이상 골라 주세요. 저장하지 않았습니다.", "fail"],
  "keyword-number": ["월 검색량은 숫자로 넣어 주세요. 저장하지 않았습니다.", "fail"],
  "keyword-duplicate": ["같은 이름의 키워드가 이미 있습니다. 저장하지 않았습니다.", "fail"],
  "report-added": ["리포트를 넣었습니다.", "done"],
  "report-saved": ["리포트를 저장했습니다.", "done"],
  "report-published": ["오늘 날짜로 공개했습니다. 웨딩홀 화면에 바로 보입니다.", "done"],
  "report-deleted": ["리포트를 지웠습니다.", "done"],
  "notice-added": ["공지를 올렸습니다.", "done"],
  "notice-saved": ["공지를 저장했습니다.", "done"],
  "notice-ended": ["공지를 내렸습니다.", "done"],
  "notice-deleted": ["공지를 지웠습니다.", "done"],
  "admin-password": ["하람 계정 비밀번호를 바꿨습니다. 다른 기기는 로그아웃됐습니다.", "done"],
  defaults: ["기본값을 저장했습니다. 새로 만드는 웨딩홀부터 적용됩니다.", "done"],
  added: ["일정을 넣었습니다. 웨딩홀 화면에 바로 보입니다.", "done"],
  updated: ["일정을 고쳤습니다.", "done"],
  done: ["완료로 표시했습니다.", "done"],
  reopened: ["예정으로 되돌렸습니다.", "done"],
  deleted: ["일정을 지웠습니다.", "done"],
  missing: ["찾지 못했습니다. 이미 지워졌을 수 있습니다.", "fail"],
  failed: ["처리하지 못했습니다. 잠시 뒤 다시 해 주세요.", "fail"],
};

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
