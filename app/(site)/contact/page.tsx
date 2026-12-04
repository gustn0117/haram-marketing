import type { Metadata } from "next";
import { company, contactFlow, faqs, pageHeroImages } from "@/lib/content";
import { ContactForm } from "@/components/ContactForm";
import { FaqList } from "@/components/FaqList";
import { IconCall, PageTitle, SectionHead, Steps, tel } from "@/components/site/parts";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "문의",
  description:
    "하람마케팅에 웨딩홀 마케팅을 문의하세요. 전화 또는 문의 폼으로 남겨주시면 영업일 기준 1일 이내에 담당 마케터가 무료 진단과 함께 회신드립니다.",
  path: "/contact",
  image: pageHeroImages.contact,
});

/* 문의 — 웨딩홀 플랫폼식: 페이지 제목 · 왼쪽 무료 진단 신청 양식 · 오른쪽 전화 상담 카드 · 진행 절차 6단계 · 자주 묻는 질문 */
export default function ContactPage() {
  return (
    <div className="hs-wrap">
      <PageTitle title="문의" />

      <section className="hs-section is-first" aria-label="무료 진단 신청">
        <div className="hs-contact">
          <ContactForm />
          <aside className="hs-aside" aria-label="전화 상담">
            <div className="hs-call">
              <h2>전화 상담</h2>
              <p className="hs-call-phone">{company.phone}</p>
              <dl>
                <div>
                  <dt>운영 시간</dt>
                  <dd>{company.hours}</dd>
                </div>
                <div>
                  <dt>주소</dt>
                  <dd>{company.address}</dd>
                </div>
              </dl>
              <a href={tel} className="hs-btn is-dark is-lg is-block">
                <IconCall />
                전화 걸기
              </a>
            </div>
          </aside>
        </div>
      </section>

      <section className="hs-section" aria-labelledby="hs-flow">
        <SectionHead id="hs-flow" title="진행 절차" />
        <Steps steps={contactFlow} cols={3} />
      </section>

      <section className="hs-section" aria-labelledby="hs-faq">
        <SectionHead id="hs-faq" title="자주 묻는 질문" />
        <FaqList items={faqs} />
      </section>
    </div>
  );
}
