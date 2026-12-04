"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType, type ReactNode, type SVGProps } from "react";
import HaramMark from "@/components/hall/HaramMark";
import { ButtonCta, CtaRow, TextCta } from "@/components/LineCta";
import { IconCalendar, IconChevron, IconHalls, IconNotice, IconSliders } from "@/components/hall/icons";
import { logout, openClientArea } from "@/lib/platform/actions";

/* 하람 관리 화면 틀 — 웨딩홀 화면(components/hall/HallShell.tsx)과 같은 흰 바탕 · 같은 머리 · 같은 메뉴 줄.
   메뉴: 웨딩홀(목록 · 웨딩홀마다 계정 · 화면 구성 · 채널 · 키워드 · 리포트 · 일정) · 전체 일정 · 공지 · 설정.
   좁은 화면(767px 이하)은 아래 탭바. 스타일: app/(platform)/hall.css + admin.css
   '고객 전용'(견적서)은 여기서만 들어감 — 맨 위 작은 줄, 휴대폰은 계정 메뉴(맨 위 줄이 숨으므로). 누르면 lib/platform/actions.ts openClientArea */

type NavItem = { href: string; label: string; short: string; icon: ComponentType<SVGProps<SVGSVGElement>> };

const NAV: NavItem[] = [
  { href: "/dashboard/halls", label: "웨딩홀", short: "웨딩홀", icon: IconHalls },
  { href: "/dashboard/calendar", label: "전체 일정", short: "일정", icon: IconCalendar },
  { href: "/dashboard/notices", label: "공지", short: "공지", icon: IconNotice },
  { href: "/dashboard/settings", label: "설정", short: "설정", icon: IconSliders },
];

export default function AdminShell({ footer, children }: { footer: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const menuOpen = menuAt === pathname;
  const accountRef = useRef<HTMLDivElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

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
    <div className="hp hp-shell ad">
      <a href="#hp-main" className="hp-skip">
        본문으로 건너뛰기
      </a>
      <div className="hp-util">
        <div className="hp-wrap">
          <Link href="/" className="hp-util-item">
            하람마케팅 홈페이지
          </Link>
          <Link href="/admin" className="hp-util-item">
            문의 관리
          </Link>
          <form action={openClientArea} className="hp-util-item">
            <button type="submit">고객 전용</button>
          </form>
          <form action={logout} className="hp-util-item">
            <button type="submit">로그아웃</button>
          </form>
        </div>
      </div>

      <header className="hp-header">
        <div className="hp-wrap hp-header-row">
          <Link href="/dashboard/halls" className="hp-logo" aria-label="하람마케팅 관리 화면 첫 화면">
            <HaramMark className="hp-mark" eager />
            <span className="hp-logo-name">하람마케팅</span>
            <span className="hp-logo-tag">웨딩홀 플랫폼 관리</span>
          </Link>
          <div className="hp-header-end">
            <div className="hp-account" ref={accountRef}>
              <button
                ref={accountButton}
                type="button"
                className="hp-account-btn"
                aria-expanded={menuOpen}
                aria-controls="ad-account-menu"
                onClick={() => setMenuAt(menuOpen ? null : pathname)}
              >
                <span className="hp-avatar ad-avatar" aria-hidden="true">
                  H
                </span>
                <span className="hp-account-name">하람 관리자</span>
                <span className="sr-only">계정 메뉴</span>
                <IconChevron className="hp-caret" />
              </button>
              {menuOpen ? (
                <div id="ad-account-menu" className="hp-account-menu" role="region" aria-label="하람 계정">
                  <div className="hp-account-head">
                    <span className="hp-avatar ad-avatar is-lg" aria-hidden="true">
                      H
                    </span>
                    <div>
                      <strong>하람마케팅</strong>
                      <span>관리자 계정 haram</span>
                    </div>
                  </div>
                  <form action={openClientArea} className="ad-account-open">
                    <ButtonCta type="submit" kind="secondary">
                      고객 전용
                    </ButtonCta>
                  </form>
                  <CtaRow stack={false} className="hp-account-actions">
                    <TextCta href="/dashboard/settings" kind="secondary">
                      비밀번호 · 기본값 설정
                    </TextCta>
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
        <nav className="hp-nav" aria-label="관리 메뉴">
          <ul className="hp-wrap">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} data-label={item.label} aria-current={isActive(item.href) ? "page" : undefined}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main id="hp-main" className="hp-main">
        <div className="hp-wrap">{children}</div>
      </main>

      {footer}

      <nav className="hp-tabbar" aria-label="관리 메뉴">
        {NAV.map((item) => {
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
