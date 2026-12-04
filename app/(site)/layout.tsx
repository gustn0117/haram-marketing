import "./site.css";
import "@/components/client/service-backgrounds.css";
import { SiteHeader } from "@/components/Header";
import { Footer } from "@/components/Footer";

// 홈페이지 틀 — 웨딩홀 플랫폼과 같은 흰 화면: 위에 붙는 머리말 · 본문 · 꼬리말 (스타일: ./site.css)
export default function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="hs">
      <a href="#hs-main" className="hs-skip">
        본문으로 건너뛰기
      </a>
      <SiteHeader />
      <main id="hs-main" className="hs-main">
        {children}
      </main>
      <Footer />
    </div>
  );
}
