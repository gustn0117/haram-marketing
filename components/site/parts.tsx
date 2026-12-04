import Link from "next/link";
import type { ReactNode } from "react";
import { company, type ProcessStep, type Service } from "@/lib/content";
import { ServiceIcon } from "@/components/ServiceIcons";
import { CtaRow, PhoneCta, TextCta } from "@/components/LineCta";

/* 홈페이지 공용 조각 (스타일: app/(site)/site.css 의 .hs-)
   분위기는 예전 흰 톤 홈페이지 그대로 — 가는 제목 · 넓은 여백 · 머리카락 선 · 네모 카드 · 그레이지 선 아이콘.
   색 그라데이션 그림 · 채운 판 · 굵은 검은 제목은 쓰지 않음 (견적서 · 고객 전용 화면에만 있음) */

export const tel = `tel:${company.phone.replace(/\D/g, "")}`;

export const GROUP_LABEL = { marketing: "마케팅 대행", build: "제작·개발" } as const;

export function IconChevron() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

/** 페이지 제목 — 위치 표시 · 가는 큰 제목(건수) · 아래 머리카락 선 */
export function PageTitle({ title, count, trail = [] }: { title: string; count?: ReactNode; trail?: { href: string; label: string }[] }) {
  return (
    <header className="hs-title">
      <Crumbs title={title} trail={trail} />
      <div className="hs-title-row">
        <h1>{title}</h1>
        {count ? <p className="hs-title-count">{count}</p> : null}
      </div>
    </header>
  );
}

export function Crumbs({ title, trail = [] }: { title: string; trail?: { href: string; label: string }[] }) {
  return (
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
  );
}

/** 구역 머리 — 가는 제목(건수) · 오른쪽 '전체 보기'. id 는 제목(h2)에 붙음 (구역의 aria-labelledby 용) */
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

/** 서비스 카드 — 예전 카드 그대로: 흰 바탕 + 선, 그레이지 선 아이콘 · 번호 · 제목 · 영문 · 설명 · 비용 · 자세히 보기 */
export function ServiceCard({ service, wide = false }: { service: Service; wide?: boolean }) {
  const { id, no, title, tagline, description, priceNote } = service;
  return (
    <Link href={`/services/${id}`} className={`hs-card${wide ? " is-wide" : ""}`}>
      <span className="hs-card-top">
        <ServiceIcon id={id} variant="static" className="hs-card-icon" />
        <span className="hs-card-no">{no}</span>
      </span>
      <h3 className="hs-card-title">{title}</h3>
      <p className="hs-card-en">{tagline}</p>
      <p className="hs-card-desc">{description}</p>
      {priceNote ? <p className="hs-card-price">비용 · {priceNote}</p> : null}
      <span className="hs-card-go">
        자세히 보기
        <IconChevron />
      </span>
    </Link>
  );
}

/** 제작·개발 5개 — 4칸 두 줄을 빈칸 없이: CRM 넓게 + 2, 박람회 · 멤버십 넓게 */
export const isWideBuild = (id: string) => id === "crm" || id === "fair" || id === "membership";

/** 진행 단계 — 가는 그레이지 번호 · 제목 · 설명 (상자 없음, 위에 머리카락 선) */
export function Steps({ steps, cols = 4 }: { steps: ProcessStep[]; cols?: 3 | 4 }) {
  return (
    <ol className={`hs-steps${cols === 3 ? " is-3" : ""}`}>
      {steps.map((step) => (
        <li key={step.no} className="hs-step">
          <span className="hs-step-no">{step.no}</span>
          <h3>{step.title}</h3>
          <p>{step.description}</p>
        </li>
      ))}
    </ol>
  );
}

/** 마무리 상담 — 화면 폭 가득 옅은 그레이지 띠(하온 'GET IN TOUCH' 배치): 왼쪽 가는 제목 · 운영 시간, 오른쪽 상자 없는 버튼(신청 | TEL 번호)
    페이지의 .hs-wrap 밖, 페이지 맨 끝에 둘 것 — 그러면 꼬리말이 띠에 바로 붙음(site.css .hs-cta) */
export function CtaBox({ title = "진단과 상담은 무료입니다", label = "무료 진단 신청" }: { title?: string; label?: string }) {
  return (
    <section className="hs-cta" aria-label="상담 문의">
      <div className="hs-wrap hs-cta-row">
        <div className="hs-cta-copy">
          <h2>{title}</h2>
          <p className="hs-cta-meta">{company.hours}</p>
        </div>
        <CtaRow className="hs-cta-actions">
          <TextCta href="/contact" size="lg">
            {label}
          </TextCta>
          <PhoneCta size="lg" />
        </CtaRow>
      </div>
    </section>
  );
}
