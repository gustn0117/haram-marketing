import type { MetadataRoute } from "next";
import { company } from "@/lib/content";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${company.nameKo} | 웨딩홀·웨딩업계 마케팅 전문`,
    short_name: company.nameKo,
    description:
      "웨딩홀, 스드메 업체, 스튜디오 마케팅을 하는 하람마케팅입니다.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "ko",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
