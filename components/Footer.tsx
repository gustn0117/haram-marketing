import Link from "next/link";
import { company, services } from "@/lib/content";
import { tel } from "@/components/site/parts";

/* 홈페이지 꼬리말 — 배치는 하온(haonlabs.com) 꼬리말, 겉모양은 예전 흰 톤 그대로 (스타일: app/(site)/site.css .hs-footer)
   왼쪽: 글자 로고 · 한 줄 소개 · 회사 정보 표(대표 · 연락처 · 운영 · 주소)
   오른쪽: 서비스 · 회사 · 고객 세 줄 목록, 아래 © 한 줄 ('고객 전용' 링크는 두지 않음 — 하람 관리 화면에서만 들어감)
   이용약관 · 개인정보처리방침 페이지는 아직 없어 링크를 두지 않음 */
const COMPANY_LINKS = [
  { href: "/about", label: "회사소개" },
  { href: "/services", label: "서비스 전체" },
  { href: "/services#process", label: "진행 방식" },
  { href: "/about#faq", label: "자주 묻는 질문" },
];

const CLIENT_LINKS = [
  { href: "/contact", label: "무료 진단 신청" },
  { href: "/login", label: "웨딩홀 로그인" },
];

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
            <p>{company.tagline}</p>
            <dl className="hs-footer-info">
              <dt>대표</dt>
              <dd>{company.ceo}</dd>
              <dt>연락처</dt>
              <dd>
                <a href={tel} className="hs-footer-tel">
                  {company.phone}
                </a>
              </dd>
              <dt>운영</dt>
              <dd>{company.hours}</dd>
              <dt>주소</dt>
              <dd>{company.address}</dd>
            </dl>
          </div>
          <FooterCol title="서비스" links={services.map((service) => ({ href: `/services/${service.id}`, label: service.short }))} />
          <FooterCol title="회사" links={COMPANY_LINKS} />
          <FooterCol title="고객" links={CLIENT_LINKS} />
        </div>
        <div className="hs-footer-legal">
          <p>© 2026 {company.nameKo}</p>
          <p aria-hidden="true">{company.nameEn}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <nav className="hs-footer-col" aria-label={`${title} 메뉴`}>
      <h2>{title}</h2>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href}>{link.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
