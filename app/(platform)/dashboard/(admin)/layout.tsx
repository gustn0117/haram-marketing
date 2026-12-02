import type { ReactNode } from "react";
import AdminShell from "@/components/admin/AdminShell";
import HallFooter from "@/components/hall/HallFooter";
import { requireAdmin } from "@/lib/platform/dal";
import { readPlatformState } from "@/lib/platform/store";

/* 하람 관리 화면 틀 — 하람 계정만 (웨딩홀 계정은 개요로). 웨딩홀 화면과 같은 흰 바탕 플랫폼.
   레이아웃은 화면을 옮길 때 다시 그려지지 않으므로 권한 확인은 각 페이지에서도 합니다. */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const state = await readPlatformState();
  return (
    <AdminShell footer={<HallFooter admin />}>
      {state.ok ? null : (
        <p role="alert" className="ad-notice is-fail">
          자료 파일(platform-data.json)을 읽지 못해 저장을 막았습니다. 서버의 파일을 확인해 주세요.
        </p>
      )}
      {children}
    </AdminShell>
  );
}
