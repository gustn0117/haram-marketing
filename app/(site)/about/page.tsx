import type { Metadata } from "next";
import { company, values, aboutStory, equipment, strengths, faqs, pageHeroImages } from "@/lib/content";
import { FaqList } from "@/components/FaqList";
import { StrengthIcon } from "@/components/icons";
import { CtaBox, PageTitle, SectionHead, tel } from "@/components/site/parts";
import { SiteImage } from "@/components/site/SiteImage";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "회사소개",
  description:
    "웨딩홀·웨딩업계 마케팅 전문 하람마케팅의 일하는 기준, 강점, 운영 채널을 소개합니다. 채널 운영, 콘텐츠 제작, 홈페이지·프로그램 개발을 자사 팀이 직접 합니다.",
  path: "/about",
  image: pageHeroImages.about,
});

/* 운영 채널 카드 위 이미지 자리 (lib/site-images.ts) — equipment 순서와 같음 */
const CHANNEL_IMAGES = ["about-channel-search", "about-channel-social"];

/* 회사소개 — 예전 흰 톤 분위기(가는 제목 · 선만 있는 상자): 페이지 제목 · 대표 문구 + 이미지 자리 · 회사 정보 줄 · 기준 · 강점 · 채널 · 일하는 방식 · 자주 묻는 질문
   구역 id(philosophy · strengths · equipment · values · faq)는 머리말 '회사소개' 하위 메뉴(lib/content.ts aboutMenu)가 가리킴 */
export default function AboutPage() {
  return (
    <>
      <div className="hs-wrap">
        <PageTitle title="회사소개" />

        <section className="hs-section is-first" aria-label="하람마케팅 소개">
          <div className="hs-intro">
            <div className="hs-intro-main">
              <h2>웨딩홀·웨딩업계 마케팅만 합니다.</h2>
              <p>결과는 매달 상담 문의와 예약 수로 말씀드리겠습니다.</p>
              <p className="hs-intro-by">대표 {company.ceo}</p>
            </div>
            {/* 회사 소개 이미지 자리 — lib/site-images.ts 'about-intro' */}
            <SiteImage slot="about-intro" sizes="(max-width: 1023px) 100vw, 600px" />
          </div>
          <dl className="hs-facts">
            <div>
              <dt>대표</dt>
              <dd>{company.ceo}</dd>
            </div>
            <div>
              <dt>주소</dt>
              <dd>{company.address}</dd>
            </div>
            <div>
              <dt>운영 시간</dt>
              <dd>{company.hours}</dd>
            </div>
            <div>
              <dt>전화</dt>
              <dd>
                <a href={tel}>{company.phone}</a>
              </dd>
            </div>
          </dl>
        </section>

        <section id="philosophy" className="hs-section" aria-labelledby="hs-philosophy">
          <SectionHead id="hs-philosophy" title="일하는 기준" />
          <div className="hs-grid is-3">
            {aboutStory.map((item, index) => (
              <article key={item.heading} className="hs-box">
                <p className="hs-box-no">{String(index + 1).padStart(2, "0")}</p>
                <h3>{item.heading}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="strengths" className="hs-section" aria-labelledby="hs-strengths">
          <SectionHead id="hs-strengths" title="핵심 강점" />
          <div className="hs-grid is-4">
            {strengths.map((item) => (
              <article key={item.id} className="hs-box">
                <span className="hs-icon">
                  <StrengthIcon id={item.id} aria-hidden="true" />
                </span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="equipment" className="hs-section" aria-labelledby="hs-channels">
          <SectionHead id="hs-channels" title="운영 채널" />
          <div className="hs-grid is-2">
            {equipment.map((item, index) => (
              <article key={item.name} className="hs-box has-img">
                {/* 채널 이미지 자리 — lib/site-images.ts 'about-channel-search' · 'about-channel-social' */}
                <SiteImage slot={CHANNEL_IMAGES[index]} sizes="(max-width: 767px) 100vw, 600px" />
                <h3>{item.name}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="values" className="hs-section" aria-labelledby="hs-values">
          <SectionHead id="hs-values" title="일하는 방식" />
          <div className="hs-grid is-3">
            {values.map((item, index) => (
              <article key={item.title} className="hs-box">
                <p className="hs-box-no">{String(index + 1).padStart(2, "0")}</p>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="faq" className="hs-section" aria-labelledby="hs-faq">
          <SectionHead id="hs-faq" title="자주 묻는 질문" />
          <FaqList items={faqs} />
        </section>
      </div>
      <CtaBox />
    </>
  );
}
