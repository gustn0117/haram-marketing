import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminForm from "@/components/admin/AdminForm";
import { SettingsFields } from "@/components/admin/fields";
import { AdminNotice, Panel } from "@/components/admin/ui";
import { ButtonCta } from "@/components/LineCta";
import { IconEye } from "@/components/hall/icons";
import { startPreview, updateHallSettings } from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
import { readPlatformData } from "@/lib/platform/store";

export const metadata: Metadata = { title: "화면 구성" };

/* 웨딩홀 화면 구성 — 이 웨딩홀이 로그인하면 무엇을 보는지: 메뉴 · 숫자 자료(샘플 · 연동 전) · 실시간 · 월 검색량 · 링크 등록 */
export default async function HallScreenPage({
  params,
  searchParams,
}: {
  params: Promise<{ hallId: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  await requireAdmin();
  const [{ hallId }, query, data] = await Promise.all([params, searchParams, readPlatformData()]);
  const hall = data.halls.find((item) => item.id === hallId);
  if (!hall) notFound();

  return (
    <>
      <AdminNotice code={query.notice} />
      <Panel
        title="화면 구성"
        end={
          <form action={startPreview}>
            <input type="hidden" name="id" value={hall.id} />
            <ButtonCta type="submit" kind="secondary" size="sm">
              <IconEye />
              고객 화면으로 확인
            </ButtonCta>
          </form>
        }
      >
        <AdminForm action={updateHallSettings} submit="화면 구성 저장">
          <input type="hidden" name="id" value={hall.id} />
          <SettingsFields settings={hall.settings} />
        </AdminForm>
      </Panel>
    </>
  );
}
