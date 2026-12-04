import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { company, type ProcessStep, type Service } from "@/lib/content";

/* 홈페이지 공용 조각 — 웨딩홀 플랫폼과 같은 모양 (스타일: app/(site)/site.css 의 .hs-) */

export const tel = `tel:${company.phone.replace(/\D/g, "")}`;

/** 서비스 3D 그림 — 견적서 · 고객 전용과 같은 그림 */
export const SERVICE_ART: Record<string, string> = {
  instagram: "/images/service-art/instagram-wedding-3d-lossless.webp",
  blog: "/images/service-art/blog-wedding-3d-lossless.webp",
  posting: "/images/service-art/posting-wedding-3d-lossless.webp",
  place: "/images/service-art/place-wedding-3d-lossless.webp",
  crm: "/images/service-art/crm-refined-3d-lossless.webp",
  homepage: "/images/service-art/homepage-pearl-3d-lossless.webp",
  landing: "/images/service-art/landing-refined-3d-lossless.webp",
  fair: "/images/service-art/fair-silver-3d-lossless.webp",
  membership: "/images/service-art/membership-refined-3d-lossless.webp",
};

/** 짧은 이름 — 첫 화면 바로가기 · 휴대폰 메뉴 */
export const SERVICE_SHORT: Record<string, string> = {
  instagram: "인스타그램",
  blog: "블로그 관리",
  posting: "블로그·카페 포스팅",
  place: "플레이스",
  crm: "CRM·ERP",
  homepage: "홈페이지",
  landing: "랜딩페이지",
  fair: "박람회 플랫폼",
  membership: "멤버십",
};

export const GROUP_LABEL = { marketing: "마케팅 대행", build: "제작·개발" } as const;

export function IconChevron() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function IconCall() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.5 3.5h3l1.5 4-2 1.3a11 11 0 0 0 7.2 7.2l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 3.5 5.7a2 2 0 0 1 2-2.2Z" />
    </svg>
  );
}

/** 페이지 제목 — 위치 표시(오른쪽 위) · 제목 · 아래 2px 검은 선 */
export function PageTitle({ title, count, trail = [] }: { title: string; count?: ReactNode; trail?: { href: string; label: string }[] }) {
  return (
    <header className="hs-title">
      <nav className="hs-crumbs" aria-label="현재 위치">
        <ol>
          <li>
            <Link href="/">홈</Link>
          </li>
          {trail.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>{item.label}</Link>
            </li>
          ))}
          <li aria-current="page">{title}</li>
        </ol>
      </nav>
      <div className="hs-title-row">
        <h1>{title}</h1>
        {count ? <p className="hs-title-count">{count}</p> : null}
      </div>
    </header>
  );
}

/** 구역 머리 — 제목(건수) · 오른쪽 '전체 보기'. id 는 제목(h2)에 붙음 (구역의 aria-labelledby 용) */
export function SectionHead({ id, title, count, more }: { id?: string; title: string; count?: ReactNode; more?: { href: string; label: string } }) {
  return (
    <div className="hs-sec-head">
      <h2 id={id}>
        {title}
        {count ? <small>{count}</small> : null}
      </h2>
      {more ? (
        <Link href={more.href} className="hs-more">
          {more.label}
          <IconChevron />
        </Link>
      ) : null}
    </div>
  );
}

/** 서비스 그림 칸 — 서비스 색 그라데이션(data-service) 위에 3D 그림 */
export function ServiceStage({ id, className = "", priority = false }: { id: string; className?: string; priority?: boolean }) {
  return (
    <div className={`hs-stage ${className}`} data-service={id}>
      <Image src={SERVICE_ART[id]} alt="" width={1254} height={1254} sizes="260px" priority={priority} />
    </div>
  );
}

/** 서비스 카드 — 그림 칸 · 번호 · 묶음 · 제목 · 영문 · 설명 · 자세히 보기 */
export function ServiceCard({ service, wide = false }: { service: Service; wide?: boolean }) {
  const { id, no, group, title, tagline, description, priceNote } = service;
  return (
    <Link href={`/services/${id}`} className={`hs-card${wide ? " is-wide" : ""}`}>
      <ServiceStage id={id} />
      <div className="hs-card-body">
        <p className="hs-card-meta">
          <span>
            {no} · {GROUP_LABEL[group]}
          </span>
          {priceNote ? <span className="hs-tag">비용 {priceNote}</span> : null}
        </p>
        <h3 className="hs-card-title">{title}</h3>
        <p className="hs-card-en">{tagline}</p>
        <p className="hs-card-desc">{description}</p>
        <span className="hs-card-go">
          자세히 보기
          <IconChevron />
        </span>
      </div>
    </Link>
  );
}

/** 제작·개발 5개 — 4칸 두 줄을 빈칸 없이: CRM 넓게 + 2, 박람회 · 멤버십 넓게 (고객 전용 카드와 같은 배치) */
export const isWideBuild = (id: string) => id === "crm" || id === "fair" || id === "membership";

/** 진행 단계 — 회색 둥근 상자 */
export function Steps({ steps, cols = 4 }: { steps: ProcessStep[]; cols?: 3 | 4 }) {
  return (
    <ol className={`hs-steps${cols === 3 ? " is-3" : ""}`}>
      {steps.map((step) => (
        <li key={step.no} className="hs-step">
          <span className="hs-step-no">STEP {step.no}</span>
          <h3>{step.title}</h3>
          <p>{step.description}</p>
        </li>
      ))}
    </ol>
  );
}

/** 마무리 상담 상자 — 제목 · 운영 시간 · 전화 · 버튼 둘 */
export function CtaBox({ title = "진단과 상담은 무료입니다", label = "무료 진단 신청" }: { title?: string; label?: string }) {
  return (
    <section className="hs-cta" aria-label="상담 문의">
      <div>
        <h2>{title}</h2>
        <p className="hs-cta-meta">
          {company.hours}
          <i aria-hidden="true" />
          {company.phone}
        </p>
      </div>
      <div className="hs-cta-actions">
        <Link href="/contact" className="hs-btn is-dark is-lg">
          {label}
        </Link>
        <a href={tel} className="hs-btn is-line is-lg">
          <IconCall />
          전화 상담
        </a>
      </div>
    </section>
  );
}
