"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/* 웨딩홀 관리 탭 — 요약 · 계정 · 화면 구성 · 채널 · 키워드 · 리포트 · 일정. 좁은 화면에서는 옆으로 밀어서 봅니다 */
export default function HallTabs({ hallId, counts }: { hallId: string; counts: Partial<Record<string, number>> }) {
  const pathname = usePathname();
  const base = `/dashboard/halls/${hallId}`;
  const tabs = [
    { href: base, label: "요약" },
    { href: `${base}/account`, label: "계정 · 계약" },
    { href: `${base}/screen`, label: "화면 구성" },
    { href: `${base}/channels`, label: "채널", count: counts.channels },
    { href: `${base}/keywords`, label: "키워드", count: counts.keywords },
    { href: `${base}/reports`, label: "리포트", count: counts.reports },
    { href: `${base}/schedule`, label: "일정" },
  ];
  return (
    <nav className="ad-tabs" aria-label="웨딩홀 관리">
      <ul>
        {tabs.map((tab) => (
          <li key={tab.href}>
            <Link href={tab.href} aria-current={pathname === tab.href ? "page" : undefined} scroll={false}>
              {tab.label}
              {tab.count !== undefined ? <small>{tab.count}</small> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
