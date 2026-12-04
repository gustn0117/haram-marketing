"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { company, navLinks, dropdownMenus } from "@/lib/content";
import { Menu, Close } from "@/components/icons";
import { ClientGate } from "@/components/client/ClientGate";
import { TextCta } from "@/components/LineCta";

/* 홈페이지 머리말 — 예전 흰 톤 머리말 분위기 (스타일: app/(site)/site.css .hs-header · .hs-mbar · .hs-drawer)
   PC(1024px 이상): 글자 로고(하람마케팅 | HARAM MARKETING) · 가는 메뉴(마우스를 올리면 하위 목록) · 고객 전용 · 로그인 · 상자 없는 버튼 '무료 진단'(components/LineCta)
   좁은 화면: 위 막대(로고 · 고객 전용 · 메뉴 버튼) + 전체 메뉴 */

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Logo({ small = false }: { small?: boolean }) {
  return (
    <Link href="/" className={`hs-logo${small ? " is-sm" : ""}`} aria-label={`${company.nameKo} 홈`}>
      <span className="hs-logo-name">{company.nameKo}</span>
      <span className="hs-logo-tag" aria-hidden="true">
        {company.nameEn}
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  // 전체 메뉴는 연 화면에서만 열린 상태 — 다른 화면으로 가면 저절로 닫힘
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const setOpen = (value: boolean | ((current: boolean) => boolean)) =>
    setOpenPath((current) => {
      const next = typeof value === "function" ? value(current === pathname) : value;
      return next ? pathname : null;
    });

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenPath(null);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <header className="hs-header">
        <div className="hs-wrap hs-header-row">
          <Logo />
          <nav className="hs-nav" aria-label="하람마케팅 메뉴">
            {navLinks.map((link) => {
              const menu = dropdownMenus[link.href];
              const current = isActive(pathname, link.href) ? "page" : undefined;
              return (
                <div key={link.href} className="hs-nav-item">
                  <Link href={link.href} className="hs-nav-link" aria-current={current}>
                    {link.label}
                  </Link>
                  {menu ? (
                    <div className="hs-nav-menu">
                      <div>
                        {menu.map((item) => (
                          <Link key={item.href} href={item.href}>
                            {item.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </nav>
          <div className="hs-header-end">
            <ClientGate />
            {/* 계약한 웨딩홀 로그인 — 웨딩홀 플랫폼(app/(platform)) */}
            <Link href="/login" className="hs-header-link">
              로그인
            </Link>
            <TextCta href="/contact" size="sm">
              무료 진단
            </TextCta>
          </div>
        </div>
      </header>

      <div className="hs-mbar">
        <Logo small />
        <ClientGate variant="icon" />
        <button
          type="button"
          className="hs-icon-btn"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={open}
          aria-controls="hs-drawer"
        >
          {open ? <Close /> : <Menu />}
        </button>
      </div>
      <div id="hs-drawer" className={`hs-drawer${open ? " is-open" : ""}`} inert={!open}>
        <nav aria-label="하람마케팅 전체 메뉴">
          {navLinks.map((link) => {
            const menu = dropdownMenus[link.href];
            return (
              <div key={link.href} className="hs-drawer-group">
                <Link href={link.href} className="hs-drawer-top" onClick={() => setOpen(false)}>
                  {link.label}
                </Link>
                {menu ? (
                  <div className="hs-drawer-sub">
                    {menu.map((item) => (
                      <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                        {item.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
          <div className="hs-drawer-actions">
            <TextCta href="/contact" size="lg" onClick={() => setOpen(false)}>
              무료 진단 신청
            </TextCta>
            <TextCta href="/login" kind="secondary" size="lg" onClick={() => setOpen(false)}>
              웨딩홀 로그인
            </TextCta>
          </div>
        </nav>
      </div>
    </>
  );
}
