import Link from "next/link";
import { company, navLinks } from "@/lib/content";
import HaramMark from "@/components/hall/HaramMark";
import { IconCall, tel } from "@/components/site/parts";

/* 홈페이지 꼬리말 — 웨딩홀 플랫폼 꼬리말(components/hall/HallFooter)과 같은 구성
   회색 링크 줄 · 상담 안내(운영 시간 · 전화 · 무료 진단) · 회사 정보 (스타일: app/(site)/site.css .hs-footer) */
export function Footer() {
  return (
    <footer className="hs-footer">
      <nav className="hs-footer-links" aria-label="하람마케팅">
        <div className="hs-wrap">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
          <Link href="/login">웨딩홀 로그인</Link>
        </div>
      </nav>
      <div className="hs-wrap hs-footer-help">
        <div>
          <h2>하람마케팅 상담 안내</h2>
          <p>{company.hours}</p>
        </div>
        <div className="hs-footer-cta">
          <a href={tel} className="hs-btn is-line">
            <IconCall />
            {company.phone}
          </a>
          <Link href="/contact" className="hs-btn is-dark">
            무료 진단 신청
          </Link>
        </div>
      </div>
      <div className="hs-footer-legal">
        <div className="hs-wrap">
          <p className="hs-footer-brand">
            <HaramMark className="hs-mark is-sm" />
            {company.nameKo}
          </p>
          <p>
            대표 {company.ceo}
            <i aria-hidden="true" />
            {company.address}
            <i aria-hidden="true" />
            {company.phone}
          </p>
          <p>© 2026 {company.nameEn}</p>
        </div>
      </div>
    </footer>
  );
}
