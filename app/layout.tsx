import type { Metadata, Viewport } from "next";
import "./globals.css";
import "@/components/LineCta.css";
import { company, siteUrl, regions } from "@/lib/content";
import { ogImage, rssFeed } from "@/lib/metadata";

const orgId = `${siteUrl}/#organization`;
// 서비스 9종(인스타그램·블로그 관리 대행, 블로그·카페 포스팅, 플레이스 / 홈페이지·랜딩, CRM·ERP, 박람회 플랫폼, 멤버십)만 언급한다.
const description =
  "웨딩홀, 스드메 업체, 스튜디오 마케팅을 하는 하람마케팅입니다. 인스타그램·블로그 관리 대행, 네이버 블로그·카페 포스팅, 네이버 플레이스 마케팅과 홈페이지·랜딩페이지, 웨딩홀 CRM·ERP, 웨딩박람회 플랫폼, 멤버십 프로그램 제작을 합니다.";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": orgId,
      name: company.nameKo,
      alternateName: [company.nameEn, "웨딩홀 마케팅 하람마케팅", "예식장 마케팅"],
      url: siteUrl,
      logo: `${siteUrl}/icon.svg`,
      image: `${siteUrl}/icon.svg`,
      description,
      founder: { "@type": "Person", name: company.ceo },
      address: {
        "@type": "PostalAddress",
        addressRegion: "경기",
        addressLocality: "수원시 영통구",
        addressCountry: "KR",
      },
      contactPoint: {
        "@type": "ContactPoint",
        telephone: company.phone,
        contactType: "customer service",
        areaServed: "KR",
        availableLanguage: "Korean",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: company.nameKo,
      alternateName: [company.nameEn, "하람마케팅 웨딩홀 마케팅"],
      inLanguage: "ko-KR",
      publisher: { "@id": orgId },
    },
    {
      "@type": "ProfessionalService",
      "@id": `${siteUrl}/#service`,
      name: company.nameKo,
      url: siteUrl,
      description,
      telephone: company.phone,
      parentOrganization: { "@id": orgId },
      address: {
        "@type": "PostalAddress",
        addressRegion: "경기",
        addressLocality: "수원시 영통구",
        addressCountry: "KR",
      },
      areaServed: regions.map((r) => ({ "@type": "AdministrativeArea", name: r })),
      knowsAbout: [
        "웨딩홀 마케팅",
        "웨딩업계 마케팅",
        "스드메 마케팅",
        "예식장 마케팅",
        "예식장 홍보",
        "인스타그램 관리 대행",
        "블로그 관리 대행",
        "블로그·카페 포스팅",
        "네이버 플레이스 마케팅",
        "예식장 홈페이지 제작",
        "랜딩페이지 제작",
        "웨딩홀 CRM·ERP",
        "웨딩박람회 플랫폼",
        "웨딩홀 멤버십 프로그램",
      ],
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "하람마케팅 | 웨딩홀·웨딩업계 마케팅 전문",
    template: `%s | ${company.nameKo}`,
  },
  description,
  keywords: [
    "웨딩홀 마케팅",
    "웨딩업계 마케팅",
    "스드메 마케팅",
    "웨딩 스튜디오 마케팅",
    "하람마케팅",
    "예식장 마케팅",
    "예식장 홍보",
    "예식장 네이버 플레이스",
    "웨딩홀 블로그",
    "예식장 인스타그램",
    "웨딩홀 홈페이지 제작",
    "웨딩홀 CRM",
    "웨딩박람회 플랫폼",
    "웨딩 마케팅 대행",
  ],
  applicationName: company.nameKo,
  alternates: { canonical: "/", types: rssFeed },
  robots: { index: true, follow: true },
  verification: {
    other: {
      "naver-site-verification": "ea184f0859bab367dce0a99791a5fdedba53006f",
    },
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: siteUrl,
    siteName: company.nameKo,
    title: "하람마케팅 | 웨딩홀·웨딩업계 마케팅 전문",
    description:
      "웨딩홀, 스드메 업체, 스튜디오 마케팅을 하는 하람마케팅입니다. 홈페이지와 관리 프로그램도 만듭니다.",
    images: [
      {
        url: ogImage,
        width: 1200,
        height: 630,
        alt: "하람마케팅 웨딩홀·웨딩업계 마케팅",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "하람마케팅 | 웨딩홀·웨딩업계 마케팅 전문",
    description: "웨딩홀, 스드메 업체, 스튜디오 마케팅을 하는 하람마케팅입니다.",
    images: [ogImage],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-ink text-paper">
        <link
          rel="preconnect"
          href="https://cdn.jsdelivr.net"
          crossOrigin="anonymous"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
