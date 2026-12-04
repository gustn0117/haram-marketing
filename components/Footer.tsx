import Link from "next/link";
import { company, navLinks } from "@/lib/content";
import { tel } from "@/components/site/parts";

/* 홈페이지 꼬리말 — 예전 흰 톤 꼬리말 구성: 글자 로고 · 메뉴 · 연락처 세 칸, 아래 회사 정보 한 줄
   (스타일: app/(site)/site.css .hs-footer) */
export function Footer() {
  return (
    <footer className="hs-footer">
      <div className="hs-wrap">
        <div className="hs-footer-grid">
          <div className="hs-footer-brand">
            <p className="hs-logo">
              <span className="hs-logo-name">{company.nameKo}</span>
              <span className="hs-logo-tag" aria-hidden="true">
                {company.nameEn}
              </span>
            </p>
            <p>웨딩홀·예식장 전문 마케팅</p>
          </div>
          <nav className="hs-footer-col" aria-label="하람마케팅 메뉴">
            <h2>메뉴</h2>
            <ul>
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
              <li>
                <Link href="/login">웨딩홀 로그인</Link>
              </li>
            </ul>
          </nav>
          <div className="hs-footer-col">
            <h2>연락처</h2>
            <ul>
              <li>
                <a href={tel} className="hs-footer-phone">
                  {company.phone}
                </a>
              </li>
              <li>{company.address}</li>
              <li>{company.hours}</li>
            </ul>
          </div>
        </div>
        <div className="hs-footer-legal">
          <p>
            © 2026 {company.nameKo}
            <i aria-hidden="true" />
            대표 {company.ceo}
          </p>
          <p aria-hidden="true">{company.nameEn}</p>
        </div>
      </div>
    </footer>
  );
}
