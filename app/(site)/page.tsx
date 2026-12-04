import Link from "next/link";
import { services, serviceGroups, processSteps, company, type Service } from "@/lib/content";
import { CtaBox, GROUP_LABEL, IconChevron, SectionHead } from "@/components/site/parts";
import { SiteImage } from "@/components/site/SiteImage";
import type { SiteImageSlot } from "@/lib/site-images";
import { ServiceIcon } from "@/components/ServiceIcons";
import { CtaRow, TextCta } from "@/components/LineCta";

/* 홈 — 배치는 하온(haonlabs.com) 홈, 겉모양은 예전 흰 톤 미니멀 그대로(가는 제목 · 머리카락 선 · 그레이지)
   1) 첫 화면: 화면 폭 가득 대표 이미지 자리(lib/site-images.ts 'home-hero') 위에 가운데 큰 HARAM MARKETING · 그 밑 작은 한 줄(company.tagline) · 버튼
      소개 문장은 두지 않음(2026-12-04 사용자 지시)
   2) 가운데 한 줄 + 영문 한 줄, 아래 서비스 9가지 동그라미 바로가기
   3) 서비스 그림 칸 — 마케팅 대행 4칸 한 줄, 제작·개발은 큰 칸 1 + 작은 칸 4(하온 '최근 작업물' 모자이크)
      그림은 서비스 상세와 같은 이미지 자리(service-<id>)
   4) 마케팅 진행 방식 — 왼쪽 제목(따라 내려옴) · 오른쪽 번호 줄(하온 '자주 묻는 질문' 두 칸)
   5) 상담 띠(CtaBox — 화면 폭 가득, 꼬리말에 붙음)
   메타데이터(canonical "/" · OG · RSS)는 루트 레이아웃 기본값을 그대로 씁니다. */
export default function HomePage() {
  const marketing = services.filter((service) => service.group === "marketing");
  const [lead, ...builds] = services.filter((service) => service.group === "build");

  return (
    <>
      <section className="hs-hero" aria-labelledby="hs-hero-title">
        {/* 대표 이미지 자리 — 무엇을 넣을지는 lib/site-images.ts 의 'home-hero' */}
        <SiteImage slot="home-hero" fill className="hs-hero-bg" priority sizes="100vw" />
        <div className="hs-wrap">
          <div className="hs-hero-copy">
            {/* 큰 영문 이름 + 밑에 작은 한 줄 — 둘 다 h1 안이라 검색엔진은 '웨딩홀·웨딩업계 전문 마케팅'도 제목으로 읽음 */}
            <h1 id="hs-hero-title" className="hs-hero-title">
              <span className="hs-hero-brand" lang="en">
                {company.nameEn}
              </span>
              <span className="hs-hero-tagline">{company.tagline}</span>
            </h1>
            <CtaRow align="center" className="hs-hero-actions">
              <TextCta href="/contact" size="lg">
                무료 진단 신청
              </TextCta>
              <TextCta href="/services" kind="secondary" size="lg">
                서비스 보기
              </TextCta>
            </CtaRow>
          </div>
        </div>
      </section>

      <div className="hs-wrap">
        <section className="hs-lineup" aria-labelledby="hs-lineup">
          <h2 id="hs-lineup">
            마케팅 대행과 <span className="hs-nowrap">제작·개발을</span> 함께 맡습니다
          </h2>
          <p className="hs-eyebrow" lang="en">
            {serviceGroups.map((group) => group.tagline).join(" · ")}
          </p>
          <ul className="hs-quick">
            {services.map((service) => (
              <li key={service.id}>
                <Link href={`/services/${service.id}`}>
                  <span className="hs-quick-icon" aria-hidden="true">
                    <ServiceIcon id={service.id} variant="static" />
                  </span>
                  <span className="hs-quick-label">{service.short}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="hs-section" aria-labelledby="hs-services">
          <SectionHead id="hs-services" title="서비스" count={services.length} more={{ href: "/services", label: "전체 보기" }} />
          <div className="hs-group">
            <h3 className="hs-group-head">
              {GROUP_LABEL.marketing}
              <small>{marketing.length}</small>
            </h3>
            <ul className="hs-works">
              {marketing.map((service) => (
                <li key={service.id}>
                  <WorkTile service={service} sizes="(max-width: 1023px) 50vw, 310px" />
                </li>
              ))}
            </ul>
          </div>
          <div className="hs-group">
            <h3 className="hs-group-head">
              {GROUP_LABEL.build}
              <small>{builds.length + 1}</small>
            </h3>
            <div className="hs-works-mosaic">
              <WorkTile service={lead} lead sizes="(max-width: 1023px) 100vw, 720px" />
              <ul className="hs-works is-sub">
                {builds.map((service) => (
                  <li key={service.id}>
                    <WorkTile service={service} ratio="4:3" sizes="(max-width: 1023px) 50vw, 260px" />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="hs-section hs-split" aria-labelledby="hs-process">
          <div className="hs-split-head">
            <h2 id="hs-process">마케팅 진행 방식</h2>
            <Link href="/services#process" className="hs-more">
              제작·개발 진행 방식
              <IconChevron />
            </Link>
          </div>
          <ol className="hs-rows">
            {processSteps.marketing.map((step) => (
              <li key={step.no}>
                <span className="hs-rows-no">{step.no}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <CtaBox />
    </>
  );
}

/** 서비스 그림 칸 — 이미지 자리(서비스 상세와 같은 service-<id>) · 제목 · 영문. 큰 칸(lead)은 설명 한 줄을 더함. 상자 없음 */
function WorkTile({ service, lead = false, ratio, sizes }: { service: Service; lead?: boolean; ratio?: SiteImageSlot["ratio"]; sizes: string }) {
  const { id, title, tagline, description } = service;
  return (
    <Link href={`/services/${id}`} className={`hs-work${lead ? " is-lead" : ""}`}>
      <SiteImage slot={`service-${id}`} decorative ratio={ratio} sizes={sizes} />
      <h4 className="hs-work-title">{title}</h4>
      <p className="hs-work-en">{tagline}</p>
      {lead ? <p className="hs-work-desc">{description}</p> : null}
    </Link>
  );
}
