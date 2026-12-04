import type { ReactNode } from "react";

/* 가운데 정렬 폭 상자 — 홈페이지 문의 관리(/admin)에서 씀.
   홈페이지 다른 화면은 웨딩홀 플랫폼식 조각(components/site/parts.tsx · app/(site)/site.css 의 .hs-wrap)을 씁니다. */
export function Container({
  children,
  className = "",
  size = "default",
}: {
  children: ReactNode;
  className?: string;
  size?: "default" | "narrow" | "wide";
}) {
  const max =
    size === "narrow"
      ? "max-w-[760px]"
      : size === "wide"
        ? "max-w-[1320px]"
        : "max-w-[1200px]";
  return (
    <div className={`mx-auto w-full ${max} px-5 sm:px-8 ${className}`}>
      {children}
    </div>
  );
}
