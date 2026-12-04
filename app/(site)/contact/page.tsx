import type { Metadata } from "next";
import { company, contactFlow, faqs, pageHeroImages } from "@/lib/content";
import { ContactForm } from "@/components/ContactForm";
import { FaqList } from "@/components/FaqList";
import { PageTitle, SectionHead, Steps } from "@/components/site/parts";
import { PhoneCta } from "@/components/LineCta";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "문의",
  description:
    "웨딩홀, 스드메 업체, 스튜디오 마케팅 문의를 받습니다. 전화나 문의 폼으로 남겨 주시면 1영업일 이내에 담당 마케터가 연락드려 무료로 진단해 드립니다.",
  path: "/contact",
  image: pageHeroImages.contact,
});

/* 문의 — 페이지 제목 · 왼쪽 무료 진단 신청 양식 · 오른쪽 전화 상담 칸(TEL 번호 · 운영 시간 · 주소) · 진행 절차 6단계 · 자주 묻는 질문
   버튼은 모두 상자 없는 버튼(components/LineCta) */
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
              <PhoneCta size="lg" className="hs-call-phone" />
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
