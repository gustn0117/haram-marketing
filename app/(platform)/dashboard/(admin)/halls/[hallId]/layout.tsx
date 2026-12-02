import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import HallTabs from "@/components/admin/HallTabs";
import { HallAvatar, HallStatus } from "@/components/admin/ui";
import { IconEye } from "@/components/hall/icons";
import { startPreview } from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
import { timeAgo } from "@/lib/platform/format";
import { readPlatformData } from "@/lib/platform/store";

/* 웨딩홀 한 곳 관리 — 머리(로고 · 이름 · 로그인 상태 · 고객 화면으로 보기) + 탭. 탭마다 페이지가 권한을 다시 확인합니다 */
export default async function HallWorkspaceLayout({ params, children }: { params: Promise<{ hallId: string }>; children: ReactNode }) {
  await requireAdmin();
  const { hallId } = await params;
  const data = await readPlatformData();
  const hall = data.halls.find((item) => item.id === hallId);
  if (!hall) notFound();
  const counts = {
    channels: data.channels.filter((item) => item.hallId === hallId).length,
    keywords: data.keywords.filter((item) => item.hallId === hallId).length,
    reports: data.reports.filter((item) => item.hallId === hallId).length,
  };

  return (
    <>
      <nav className="hp-crumbs ad-crumbs" aria-label="현재 위치">
        <ol>
          <li>
            <Link href="/dashboard/halls">관리</Link>
          </li>
          <li>
            <Link href="/dashboard/halls">웨딩홀</Link>
          </li>
          <li aria-current="page">{hall.name}</li>
        </ol>
      </nav>
      <header className="ad-hall-head">
        <div className="ad-hall-id">
          <HallAvatar hall={hall} size={64} />
          <div>
            <h1>{hall.name}</h1>
            <p className="hp-meta">
              {hall.region ? (
                <>
                  {hall.region}
                  <i aria-hidden="true" />
                </>
              ) : null}
              아이디 {hall.loginId}
              <i aria-hidden="true" />
              {hall.lastLoginAt ? `마지막 로그인 ${timeAgo(hall.lastLoginAt)}` : "로그인 기록 없음"}
            </p>
          </div>
          <HallStatus status={hall.status} />
        </div>
        <form action={startPreview} className="ad-hall-preview">
          <input type="hidden" name="id" value={hall.id} />
          <button type="submit" className="hp-btn is-dark">
            <IconEye />
            고객 화면으로 보기
          </button>
        </form>
      </header>
      <HallTabs hallId={hall.id} counts={counts} />
      {children}
    </>
  );
}
