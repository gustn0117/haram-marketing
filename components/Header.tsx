"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { company, navLinks, dropdownMenus } from "@/lib/content";
import { Menu, Close } from "@/components/icons";
import { ClientGate } from "@/components/client/ClientGate";
import HaramMark from "@/components/hall/HaramMark";

/* 홈페이지 머리말 — 웨딩홀 플랫폼과 같은 모양 (스타일: app/(site)/site.css .hs-header · .hs-mbar · .hs-drawer)
   PC(1024px 이상): 로고(HR 모노그램 + 하람마케팅 + 웨딩홀 마케팅) · 메뉴(마우스를 올리면 하위 목록) · 고객 전용 · 로그인 · 무료 진단
   좁은 화면: 위 막대(로고 · 고객 전용 · 메뉴 버튼) + 전체 메뉴 */

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Logo({ small = false }: { small?: boolean }) {
  return (
    <Link href="/" className="hs-logo" aria-label={`${company.nameKo} 홈`}>
      <HaramMark className={small ? "hs-mark is-sm" : "hs-mark"} eager />
      <span className="hs-logo-name">{company.nameKo}</span>
      {small ? null : <span className="hs-logo-tag">웨딩홀 마케팅</span>}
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
            <Link href="/contact" className="hs-btn is-dark is-sm">
              무료 진단
            </Link>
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
            <Link href="/contact" className="hs-btn is-dark is-lg is-block" onClick={() => setOpen(false)}>
              무료 진단 신청
            </Link>
            <Link href="/login" className="hs-btn is-line is-lg is-block" onClick={() => setOpen(false)}>
              웨딩홀 로그인
            </Link>
          </div>
        </nav>
      </div>
    </>
  );
}
