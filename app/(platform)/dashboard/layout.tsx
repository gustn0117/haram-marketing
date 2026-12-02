import type { Viewport } from "next";
import type { ReactNode } from "react";

/* 플랫폼 화면 — 웨딩홀 화면은 (hall)/layout.tsx(흰 바탕 플랫폼 틀), 하람 관리 화면은 (admin)/layout.tsx(같은 흰 바탕의 관리 틀).
   두 묶음 모두 브라우저 위 막대를 흰색으로. 권한 확인은 각 묶음의 레이아웃과 페이지가 합니다. */
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return children;
}
