import type { Metadata } from "next";
import { services, serviceGroups, processSteps, pageHeroImages } from "@/lib/content";
import { CtaBox, GROUP_LABEL, PageTitle, SectionHead, ServiceCard, isWideBuild } from "@/components/site/parts";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "서비스",
  description:
    "인스타그램·웨딩홀 블로그 관리 대행, 네이버 블로그·카페 포스팅, 네이버 플레이스 마케팅과 홈페이지·랜딩페이지 제작, 웨딩홀 CRM·ERP, 웨딩박람회 플랫폼, 멤버십 프로그램까지. 하람마케팅의 서비스 9가지를 한눈에 확인하세요.",
  path: "/services",
  image: pageHeroImages.services,
});

/* 서비스 — 웨딩홀 플랫폼식: 페이지 제목(9가지) · 구역 바로가기 줄 · 묶음별 카드 · 진행 방식 두 줄기 · 상담 상자
   제작·개발 5개는 4칸 두 줄을 빈칸 없이(CRM 넓게 + 2, 박람회 · 멤버십 넓게) — components/site/parts isWideBuild */
export default function ServicesPage() {
  return (
    <>
      <div className="hs-wrap">
        <PageTitle title="서비스" count={`${services.length}가지`} />
      </div>
      <nav className="hs-tabs" aria-label="서비스 구역 바로가기">
        <div className="hs-wrap hs-tabs-track">
          {serviceGroups.map((group) => (
            <a key={group.id} href={`#${group.id}`}>
              {group.label}
              <small>{services.filter((service) => service.group === group.id).length}</small>
            </a>
          ))}
          <a href="#process">진행 방식</a>
        </div>
      </nav>

      <div className="hs-wrap">
        {serviceGroups.map((group, index) => {
          const list = services.filter((service) => service.group === group.id);
          return (
            <section
              key={group.id}
              id={group.id}
              className={`hs-section${index === 0 ? " is-first" : ""}`}
              aria-labelledby={`hs-group-${group.id}`}
            >
              <SectionHead id={`hs-group-${group.id}`} title={group.label} count={list.length} />
              <div className="hs-cards">
                {list.map((service) => (
                  <ServiceCard key={service.id} service={service} wide={group.id === "build" && isWideBuild(service.id)} />
                ))}
              </div>
            </section>
          );
        })}

        <section id="process" className="hs-section" aria-labelledby="hs-process">
          <SectionHead id="hs-process" title="진행 방식" />
          <div className="hs-tracks">
            {serviceGroups.map((group) => (
              <div key={group.id} className="hs-track">
                <h3>
                  {GROUP_LABEL[group.id]}
                  <small>{group.id === "marketing" ? "매달 반복" : "오픈까지"}</small>
                </h3>
                <ol>
                  {processSteps[group.id].map((step) => (
                    <li key={step.no}>
                      <span>{step.no}</span>
                      <div>
                        <strong>{step.title}</strong>
                        <p>{step.description}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>

        <CtaBox />
      </div>
    </>
  );
}
