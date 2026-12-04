import { services, serviceGroups, processSteps, company } from "@/lib/content";
import { CtaBox, SectionHead, ServiceCard, Steps, isWideBuild } from "@/components/site/parts";
import { SiteImage } from "@/components/site/SiteImage";
import { CtaRow, TextCta } from "@/components/LineCta";

/* 홈 — 예전 흰 톤 첫 화면의 분위기 그대로
   1) 가운데 가는 큰 제목 · 소개 · 버튼 (위→아래 옅은 그레이지 바탕), 아래 가로로 긴 대표 이미지 자리(lib/site-images.ts 'home-hero')
   2) 서비스 9가지 — 마케팅 대행 4 · 제작·개발 5, 선만 있는 네모 카드 + 그레이지 선 아이콘
   3) 마케팅 진행 방식 4단계  4) 상담 띠
   메타데이터(canonical "/" · OG · RSS)는 루트 레이아웃 기본값을 그대로 씁니다. */
export default function HomePage() {
  return (
    <>
      <section className="hs-hero" aria-labelledby="hs-hero-title">
        <div className="hs-wrap">
          <div className="hs-hero-copy">
            <h1 id="hs-hero-title">웨딩홀·예식장 전문 마케팅</h1>
            <p className="hs-hero-lead">{company.intro}</p>
            <CtaRow align="center" className="hs-hero-actions">
              <TextCta href="/contact" size="lg">
                무료 진단 신청
              </TextCta>
              <TextCta href="/services" kind="secondary" size="lg">
                서비스 보기
              </TextCta>
            </CtaRow>
          </div>
          {/* 대표 이미지 자리 — 무엇을 넣을지는 lib/site-images.ts 의 'home-hero' */}
          <SiteImage slot="home-hero" className="hs-hero-visual" priority sizes="(max-width: 1279px) 100vw, 1240px" />
        </div>
      </section>

      <div className="hs-wrap">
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
    </>
  );
}
