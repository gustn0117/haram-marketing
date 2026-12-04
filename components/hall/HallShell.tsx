"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode, type SVGProps } from "react";
import { logout } from "@/lib/platform/actions";
import { endPreview } from "@/lib/platform/admin-actions";
import { NOTICE } from "@/lib/platform/notices";
import type { HallMenu } from "@/lib/platform/types";
import { HallLogo } from "./art";
import HaramMark from "./HaramMark";
import { ButtonCta, CtaRow, PhoneCta, TextCta } from "@/components/LineCta";
import { IconApps, IconCalendar, IconChevron, IconDoc, IconHome, IconLink, IconOut, IconRank, IconVisit } from "./icons";

/* 웨딩홀 화면 틀 — 흰 바탕 플랫폼 (참고: wedipedia.co.kr)
   넓은 화면: 샘플 안내 띠 · 작은 링크 줄 · 로고 + CRM · ERP + 계정 · 가운데 메뉴
   좁은 화면(767px 이하): 위 로고 · 계정 + 아래 탭바.
   메뉴는 하람이 화면 구성에서 켠 것만(menus), 샘플 안내 띠는 샘플 숫자가 보일 때만(sample).
   하람 계정의 '고객 화면으로 보기'(preview)면 맨 위에 미리보기 띠(화면 구성 · 계정 · 계약 · 편집 버튼 숨기기 · 관리 화면으로)와
   화면 곳곳의 편집 버튼(components/edit), 저장 뒤 안내(?notice=). 편집 버튼 숨기기는 이 브라우저에 기억합니다.
   하람 관리 화면은 components/admin/AdminShell.tsx. 스타일: app/(platform)/hall.css */

export type HallSummary = {
  name: string;
  region: string;
  loginId: string;
  services: string[];
  /** '2026.6.1부터' · '2026.9.1 ~ 2027.8.31' */
  contract: string;
  manager: string;
  /** 웨딩홀 로고(동그란 그림) — 없으면 이름 첫 글자 */
  logo?: string;
  /** 웨딩홀 CRM · ERP 주소 — 있으면 머리에 'CRM · ERP' 버튼 */
  crmUrl?: string;
};

type NavItem = { href: string; label: string; short: string; icon: ComponentType<SVGProps<SVGSVGElement>>; menu?: HallMenu };

const NAV: NavItem[] = [
  { href: "/dashboard", label: "개요", short: "홈", icon: IconHome },
  { href: "/dashboard/schedule", label: "마케팅 일정", short: "일정", icon: IconCalendar, menu: "schedule" },
  { href: "/dashboard/keywords", label: "키워드 순위", short: "키워드", icon: IconRank, menu: "keywords" },
  { href: "/dashboard/traffic", label: "방문 분석", short: "방문", icon: IconVisit, menu: "traffic" },
  { href: "/dashboard/channels", label: "채널 관리", short: "채널", icon: IconLink, menu: "channels" },
  { href: "/dashboard/reports", label: "월간 리포트", short: "리포트", icon: IconDoc, menu: "reports" },
];

/* 미리보기의 편집 버튼 보이기 · 숨기기 — 이 브라우저에 기억 (서버에서는 늘 보임으로 그림) */
const EDIT_KEY = "hm-edit";
function readEditPref() {
  try {
    return localStorage.getItem(EDIT_KEY) === "off" ? "off" : "on";
  } catch {
    return "on";
  }
}
function subscribeEditPref(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EDIT_KEY, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EDIT_KEY, callback);
  };
}

/** 웨딩홀 로고가 있으면 로고, 없으면 이름 첫 글자 */
function Avatar({ hall, large = false }: { hall: HallSummary; large?: boolean }) {
  return hall.logo ? (
    <HallLogo base={hall.logo} size={large ? 48 : 32} className={`hp-avatar is-logo${large ? " is-lg" : ""}`} eager />
  ) : (
    <span className={`hp-avatar${large ? " is-lg" : ""}`} aria-hidden="true">
      {hall.name.slice(0, 1)}
    </span>
  );
}

export default function HallShell({
  hall,
  phone,
  menus,
  sample,
  preview,
  editTools,
  footer,
  children,
}: {
  hall: HallSummary;
  phone: string;
  menus: Record<HallMenu, boolean>;
  sample: boolean;
  /** 하람 계정이 이 웨딩홀 화면을 미리 보는 중 */
  preview: boolean;
  /** 미리보기 띠의 편집 도구 (화면 구성 팝업 등) */
  editTools?: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const nav = NAV.filter((item) => !item.menu || menus[item.menu]);
  const pathname = usePathname();
  // 연 화면의 주소를 기억 — 다른 화면으로 옮기면 저절로 닫힘
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const menuOpen = menuAt === pathname;
  const accountRef = useRef<HTMLDivElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  const tel = `tel:${phone.replace(/\D/g, "")}`;

  // 미리보기: 편집 버튼 보이기 · 숨기기
  const editOn = useSyncExternalStore(subscribeEditPref, readEditPref, () => "on") === "on";
  const toggleEdit = () => {
    try {
      localStorage.setItem(EDIT_KEY, editOn ? "off" : "on");
    } catch {
      /* 저장소를 못 쓰면 바꾸지 않음 */
    }
    window.dispatchEvent(new Event(EDIT_KEY));
  };

  // 미리보기: 팝업에서 저장한 뒤 안내 — 4초 뒤 사라짐 (저장할 때마다 t 가 바뀌어 다시 보임)
  const params = useSearchParams();
  const code = params.get("notice") ?? "";
  const stamp = params.get("t") ?? "";
  const [dismissed, setDismissed] = useState("");
  useEffect(() => {
    if (!preview || !stamp || !NOTICE[code]) return;
    const timer = window.setTimeout(() => setDismissed(stamp), 4000);
    return () => window.clearTimeout(timer);
  }, [preview, code, stamp]);
  const toast = preview && stamp && dismissed !== stamp && NOTICE[code] ? NOTICE[code] : null;

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  // 계정 창: 바깥을 누르거나 Esc 로 닫기
  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setMenuAt(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuAt(null);
      accountButton.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <div className={preview && editOn ? "hp hp-shell is-edit" : "hp hp-shell"}>
      <a href="#hp-main" className="hp-skip">
        본문으로 건너뛰기
      </a>
      {preview ? (
        <div className="hp-preview" role="note">
          <p>
            <strong>고객 화면 미리보기</strong>
            {hall.name}
          </p>
          <CtaRow tone="dark" stack={false} className="hp-preview-tools">
            {editTools}
            <ButtonCta kind="secondary" size="sm" tone="dark" aria-pressed={!editOn} onClick={toggleEdit}>
              {editOn ? "편집 버튼 숨기기" : "편집 버튼 보이기"}
            </ButtonCta>
            <form action={endPreview}>
              <ButtonCta type="submit" size="sm" tone="dark">
                관리 화면으로 돌아가기
              </ButtonCta>
            </form>
          </CtaRow>
        </div>
      ) : null}
      {sample ? (
        <p className="hp-strip" role="note">
          <strong>샘플 화면</strong>
        </p>
      ) : null}
      <div className="hp-util">
        <div className="hp-wrap">
          <Link href="/" className="hp-util-item">
            하람마케팅 홈페이지
          </Link>
          <a href={tel} className="hp-util-item">
            전화 상담 {phone}
          </a>
          <form action={logout} className="hp-util-item">
            <button type="submit">로그아웃</button>
          </form>
        </div>
      </div>

      <header className="hp-header">
        <div className="hp-wrap hp-header-row">
          <Link href="/dashboard" className="hp-logo" aria-label="하람마케팅 웨딩홀 플랫폼 첫 화면">
            <HaramMark className="hp-mark" eager />
            <span className="hp-logo-name">하람마케팅</span>
            <span className="hp-logo-tag">웨딩홀 플랫폼</span>
          </Link>
          <div className="hp-header-end">
            {hall.crmUrl ? (
              <TextCta href={hall.crmUrl} target="_blank" rel="noopener noreferrer" kind="secondary" size="sm" className="hp-crm">
                <IconApps />
                CRM · ERP
                <IconOut className="lc-ext" />
                <span className="sr-only">(새 창)</span>
              </TextCta>
            ) : null}
            <div className="hp-account" ref={accountRef}>
              <button
                ref={accountButton}
                type="button"
                className="hp-account-btn"
                aria-expanded={menuOpen}
                aria-controls="hp-account-menu"
                onClick={() => setMenuAt(menuOpen ? null : pathname)}
              >
                <Avatar hall={hall} />
                <span className="hp-account-name">{hall.name}</span>
                <span className="sr-only">계정 정보</span>
                <IconChevron className="hp-caret" />
              </button>
              {menuOpen ? (
                <div id="hp-account-menu" className="hp-account-menu" role="region" aria-label="계정 정보">
                  <div className="hp-account-head">
                    <Avatar hall={hall} large />
                    <div>
                      <strong>{hall.name}</strong>
                      <span>
                        {hall.region ? `${hall.region} · ` : ""}웨딩홀 계정{hall.loginId ? ` ${hall.loginId}` : ""}
                      </span>
                    </div>
                  </div>
                  <dl className="hp-account-facts">
                    {hall.services.length ? (
                      <div>
                        <dt>계약 서비스</dt>
                        <dd>
                          <ul className="hp-account-services">
                            {hall.services.map((service) => (
                              <li key={service}>{service}</li>
                            ))}
                          </ul>
                        </dd>
                      </div>
                    ) : null}
                    {hall.contract ? (
                      <div>
                        <dt>계약 기간</dt>
                        <dd>{hall.contract}</dd>
                      </div>
                    ) : null}
                    {hall.manager ? (
                      <div>
                        <dt>담당</dt>
                        <dd>{hall.manager}</dd>
                      </div>
                    ) : null}
                  </dl>
                  <CtaRow stack={false} className="hp-account-actions">
                    <PhoneCta number={phone} />
                    <form action={logout}>
                      <ButtonCta type="submit" kind="secondary">
                        로그아웃
                      </ButtonCta>
                    </form>
                  </CtaRow>
                </div>
              ) : null}
            </div>
          </div>
        </div>
        <nav className="hp-nav" aria-label="플랫폼 메뉴">
          <ul className="hp-wrap">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} data-label={item.label} aria-current={isActive(item.href) ? "page" : undefined}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {toast ? (
        <p className={`ed-toast is-${toast[1]}`} role="status">
          {toast[0]}
        </p>
      ) : null}

      <main id="hp-main" className="hp-main">
        <div className="hp-wrap">{children}</div>
      </main>

      {footer}

      <nav className="hp-tabbar" aria-label="플랫폼 메뉴">
        {nav.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} aria-current={isActive(item.href) ? "page" : undefined}>
              <Icon />
              <span>{item.short}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
