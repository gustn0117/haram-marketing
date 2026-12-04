import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { services, processSteps, faqs, siteUrl, company, serviceHeroImages, type Service } from "@/lib/content";
import { FaqList } from "@/components/FaqList";
import { JsonLd } from "@/components/JsonLd";
import {
  CtaBox,
  GROUP_LABEL,
  IconCall,
  IconCheck,
  SectionHead,
  ServiceStage,
  Steps,
  tel,
} from "@/components/site/parts";
import { SiteImage } from "@/components/site/SiteImage";
import { pageMetadata } from "@/lib/metadata";

type Params = { slug: string };

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const service = services.find((s) => s.id === slug);
  if (!service) return { title: "서비스" };
  return pageMetadata({
    title: service.title,
    description: service.description,
    path: `/services/${service.id}`,
    image: serviceHeroImages[service.id],
  });
}

/* 서비스 상세 — 웨딩홀 플랫폼식 상품 화면
   위: 위치 표시 · 번호 · 묶음 · 제목 · 설명 · 버튼 / 오른쪽 서비스 그림 칸(서비스 색 그라데이션 + 3D 그림)
   구역 바로가기 줄(소개 · 프로그램 · 작업 범위 · 추천 대상 · 진행 방식 · 자주 묻는 질문) 아래로 구역마다 카드
   '소개' 오른쪽은 작업 예시 이미지 자리 — lib/site-images.ts 'service-<서비스 id>' */
export default async function OfferingDetailPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const service = services.find((s) => s.id === slug);
  if (!service) notFound();

  const { title, description } = service;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "홈", item: `${siteUrl}/` },
      { "@type": "ListItem", position: 2, name: "서비스", item: `${siteUrl}/services` },
      { "@type": "ListItem", position: 3, name: title, item: `${siteUrl}/services/${service.id}` },
    ],
  };

  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: title,
    serviceType: title,
    description,
    provider: { "@type": "Organization", name: company.nameKo, url: siteUrl },
    areaServed: "KR",
    url: `${siteUrl}/services/${service.id}`,
  };

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={serviceJsonLd} />
      <div className="hs-wrap">
        <DetailHead service={service} />
      </div>
      <nav className="hs-tabs" aria-label="서비스 안내 바로가기">
        <div className="hs-wrap hs-tabs-track">
          <a href="#overview">소개</a>
          <a href="#program">프로그램</a>
          <a href="#scope">작업 범위</a>
          <a href="#fit">추천 대상</a>
          <a href="#process">진행 방식</a>
          <a href="#faq">자주 묻는 질문</a>
        </div>
      </nav>
      <div className="hs-wrap">
        <ServiceBody service={service} />
        <CtaBox title={`${title} 상담`} label="견적·상담 신청" />
      </div>
    </>
  );
}

function DetailHead({ service }: { service: Service }) {
  const { id, no, group, title, tagline, description } = service;
  return (
    <header className="hs-title">
      <nav className="hs-crumbs" aria-label="현재 위치">
        <ol>
          <li>
            <Link href="/">홈</Link>
          </li>
          <li>
            <Link href="/services">서비스</Link>
          </li>
          <li aria-current="page">{title}</li>
        </ol>
      </nav>
      <div className="hs-detail-head">
        <div>
          <p className="hs-detail-chips">
            <span className="hs-tag is-dark">{no}</span>
            <span className="hs-tag">{GROUP_LABEL[group]}</span>
          </p>
          <h1>{title}</h1>
          <p className="hs-detail-en">{tagline}</p>
          <p className="hs-detail-desc">{description}</p>
          <div className="hs-detail-actions">
            <Link href="/contact" className="hs-btn is-dark is-lg">
              견적·상담 신청
            </Link>
            <a href={tel} className="hs-btn is-line is-lg">
              <IconCall />
              전화 상담
            </a>
          </div>
        </div>
        <ServiceStage id={id} className="hs-detail-stage" priority />
      </div>
    </header>
  );
}

function ServiceBody({ service }: { service: Service }) {
  const index = services.findIndex((item) => item.id === service.id);
  const prev = services[(index + services.length - 1) % services.length];
  const next = services[(index + 1) % services.length];

  return (
    <>
      <section id="overview" className="hs-section is-first" aria-labelledby="hs-overview">
        <SectionHead id="hs-overview" title="소개" />
        <div className="hs-overview">
          <div className="hs-prose">
            {service.overview.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          {/* 작업 예시 이미지 자리 — lib/site-images.ts 'service-<서비스 id>' (서비스마다 무엇을 넣을지 적혀 있음) */}
          <SiteImage slot={`service-${service.id}`} sizes="(max-width: 1023px) 100vw, 600px" />
        </div>
      </section>

      <section id="program" className="hs-section" aria-labelledby="hs-program">
        <SectionHead id="hs-program" title="프로그램" count={service.items.length} />
        <ol className="hs-items">
          {service.items.map((item, i) => (
            <li key={item}>
              <span>{i + 1}</span>
              {item}
            </li>
          ))}
        </ol>
        {service.priceNote ? <p className="hs-note">비용 · {service.priceNote}</p> : null}
      </section>

      <section id="scope" className="hs-section" aria-labelledby="hs-scope">
        <SectionHead id="hs-scope" title="작업 범위" count={service.scope.length} />
        <ul className="hs-checks">
          {service.scope.map((item) => (
            <li key={item}>
              <IconCheck />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section id="fit" className="hs-section" aria-labelledby="hs-fit">
        <SectionHead id="hs-fit" title="추천 대상" />
        <ul className="hs-checks is-1">
          {service.recommendedFor.map((item) => (
            <li key={item}>
              <IconCheck />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section id="process" className="hs-section" aria-labelledby="hs-process">
        <SectionHead id="hs-process" title="진행 방식" />
        <Steps steps={processSteps[service.group]} />
      </section>

      <section id="faq" className="hs-section" aria-labelledby="hs-faq">
        <SectionHead id="hs-faq" title="자주 묻는 질문" />
        <FaqList items={faqs} />
      </section>

      <section className="hs-section" aria-labelledby="hs-other">
        <SectionHead id="hs-other" title="다른 서비스" more={{ href: "/services", label: "서비스 전체" }} />
        <div className="hs-pager">
          {[
            { label: "이전 서비스", item: prev },
            { label: "다음 서비스", item: next },
          ].map(({ label, item }) => (
            <Link key={label} href={`/services/${item.id}`}>
              <ServiceStage id={item.id} />
              <span>
                <small>
                  {label} · {item.no}
                </small>
                <strong>{item.title}</strong>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
