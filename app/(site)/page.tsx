import Link from "next/link";
import { services, serviceGroups, processSteps, company } from "@/lib/content";
import { CtaBox, SERVICE_SHORT, SectionHead, ServiceCard, Steps, isWideBuild } from "@/components/site/parts";
import { SiteImage } from "@/components/site/SiteImage";

/* 홈 — 웨딩홀 플랫폼식 첫 화면
   1) 옅은 그레이지 판: 제목 · 소개 · 버튼 · 서비스 바로가기 / 오른쪽 대표 이미지 자리(lib/site-images.ts 'home-hero')
   2) 서비스 9가지 — 마케팅 대행 4 · 제작·개발 5 카드 (그림 칸은 서비스 색 그라데이션 + 3D 그림)
   3) 마케팅 진행 방식 4단계  4) 상담 상자
   메타데이터(canonical "/" · OG · RSS)는 루트 레이아웃 기본값을 그대로 씁니다. */
export default function HomePage() {
  return (
    <div className="hs-wrap">
      <section className="hs-hero" aria-labelledby="hs-hero-title">
        <div className="hs-hero-copy">
          <h1 id="hs-hero-title">웨딩홀·예식장 전문 마케팅</h1>
          <p className="hs-hero-lead">{company.intro}</p>
          <div className="hs-hero-actions">
            <Link href="/contact" className="hs-btn is-dark is-lg">
              무료 진단 신청
            </Link>
            <Link href="/services" className="hs-btn is-line is-lg">
              서비스 보기
            </Link>
          </div>
          <nav className="hs-quick" aria-label="서비스 바로가기">
            {services.map((service) => (
              <Link key={service.id} href={`/services/${service.id}`}>
                {SERVICE_SHORT[service.id]}
              </Link>
            ))}
          </nav>
        </div>
        {/* 대표 이미지 자리 — 무엇을 넣을지는 lib/site-images.ts 의 'home-hero' */}
        <SiteImage slot="home-hero" className="hs-hero-visual" priority sizes="(max-width: 1023px) 100vw, 560px" />
      </section>

      <section className="hs-section" aria-labelledby="hs-services">
        <SectionHead id="hs-services" title="서비스" count="9" more={{ href: "/services", label: "전체 보기" }} />
        {serviceGroups.map((group) => {
          const list = services.filter((service) => service.group === group.id);
          return (
            <div key={group.id} className="hs-group">
              <h3 className="hs-group-head">
                {group.label}
                <small>{list.length}</small>
              </h3>
              <div className="hs-cards">
                {list.map((service) => (
                  <ServiceCard key={service.id} service={service} wide={group.id === "build" && isWideBuild(service.id)} />
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section className="hs-section" aria-labelledby="hs-process">
        <SectionHead id="hs-process" title="마케팅 진행 방식" more={{ href: "/services#process", label: "제작·개발 진행 방식" }} />
        <Steps steps={processSteps.marketing} />
      </section>

      <CtaBox />
    </div>
  );
}
