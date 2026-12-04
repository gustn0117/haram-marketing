import type { ReactNode } from "react";
import { ScreenEdit } from "@/components/edit/tools";
import HallFooter from "@/components/hall/HallFooter";
import { TextCta } from "@/components/LineCta";
import HallShell, { type HallSummary } from "@/components/hall/HallShell";
import { requireHall } from "@/lib/platform/dal";
import { getContactPhone, getHall, getHallRecord, getSettings } from "@/lib/platform/data";
import { dateLabel } from "@/lib/platform/format";
import { showsSample } from "@/lib/platform/settings";

/* 웨딩홀 화면 틀 — 웨딩홀 계정, 또는 하람 계정의 '고객 화면으로 보기'.
   메뉴 · 샘플 안내 띠는 하람이 정한 화면 구성대로. 레이아웃은 화면을 옮길 때 다시 그려지지 않으므로 권한 확인은 각 페이지에서도 합니다. */
export default async function HallLayout({ children }: { children: ReactNode }) {
  const { hallId, preview } = await requireHall();
  const [hall, settings, phone, record] = await Promise.all([getHall(hallId), getSettings(hallId), getContactPhone(hallId), preview ? getHallRecord(hallId) : null]);
  const summary: HallSummary = hall
    ? {
        name: hall.name,
        region: hall.region,
        loginId: hall.loginId,
        services: hall.services,
        contract: hall.contractEnd
          ? `${dateLabel(hall.contractStart)} ~ ${dateLabel(hall.contractEnd)}`
          : hall.contractStart
            ? `${dateLabel(hall.contractStart)}부터`
            : "",
        manager: hall.managerTitle && hall.manager ? `${hall.manager} · ${hall.managerTitle}` : hall.manager,
        logo: hall.logo,
        crmUrl: hall.crmUrl,
      }
    : { name: "웨딩홀", region: "", loginId: "", services: [], contract: "", manager: "" };

  return (
    <HallShell
      hall={summary}
      phone={phone}
      menus={settings.menus}
      sample={showsSample(settings)}
      preview={preview}
      editTools={
        record
          ? [
              <ScreenEdit key="screen" hall={record} />,
              <TextCta key="account" href={`/dashboard/halls/${record.id}/account`} kind="secondary" size="sm" tone="dark">
                계정 · 계약
              </TextCta>,
            ]
          : null
      }
      footer={<HallFooter />}
    >
      {children}
    </HallShell>
  );
}
