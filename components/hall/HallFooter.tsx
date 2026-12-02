import Link from "next/link";
import { company } from "@/lib/content";
import HaramMark from "./HaramMark";
import { IconPhone } from "./icons";

/* 웨딩홀 화면 · 로그인 아래 — 회색 링크 줄 · 상담 안내 · 회사 정보.
   하람 관리 화면(admin)은 상담 안내 없이 회사 정보만 */
export default function HallFooter({ admin = false }: { admin?: boolean }) {
  const tel = `tel:${company.phone.replace(/\D/g, "")}`;
  return (
    <footer className="hp-footer">
      {admin ? null : (
        <>
          <nav className="hp-footer-links" aria-label="하람마케팅">
            <div className="hp-wrap">
              <Link href="/">하람마케팅 홈페이지</Link>
              <Link href="/services">서비스 안내</Link>
              <Link href="/contact">문의하기</Link>
            </div>
          </nav>
          <div className="hp-wrap hp-footer-help">
            <div>
              <h2>하람마케팅 상담 안내</h2>
              <p>{company.hours}</p>
            </div>
            <div className="hp-footer-cta">
              <IconPhone />
              <p>전화 상담</p>
              <a href={tel} className="hp-btn is-line">
                {company.phone}
              </a>
            </div>
          </div>
        </>
      )}
      <div className="hp-footer-legal">
        <div className="hp-wrap">
          <p className="hp-footer-brand">
            <HaramMark className="hp-mark is-sm" />
            {company.nameKo}
          </p>
          <p>
            대표 {company.ceo}
            <i aria-hidden="true" />
            {company.address}
            <i aria-hidden="true" />
            {company.phone}
          </p>
          <p>© {company.nameEn}</p>
        </div>
      </div>
    </footer>
  );
}
