"use client";

import { usePathname } from "next/navigation";

/** 저장 뒤 지금 보던 고객 화면으로 돌아오게 — 폼 안 숨은 값 back (레이아웃처럼 지금 주소를 모르는 곳에서 씀) */
export default function BackHere() {
  return <input type="hidden" name="back" value={usePathname()} />;
}
