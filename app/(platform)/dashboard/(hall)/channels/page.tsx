import type { Metadata } from "next";
import { ChannelAdd, ChannelTools, EditBar } from "@/components/edit/tools";
import { ChannelCard, EmptyState, PageTitle, Section } from "@/components/hall/ui";
import { requireHall } from "@/lib/platform/dal";
import { getChannels, getHallRecord, getSettings, listChannelRecords } from "@/lib/platform/data";
import LinkForm from "./LinkForm";

export const metadata: Metadata = { title: "채널 관리" };

/* 채널 관리 — 등록한 홈페이지 · 블로그 · 플레이스 · 인스타그램 주소와 채널별 숫자, 링크 등록(하람이 켜 둔 경우) */
export default async function ChannelsPage() {
  const { hallId, preview } = await requireHall("channels");
  const [channels, settings] = await Promise.all([getChannels(hallId), getSettings(hallId)]);
  // 하람 계정의 '고객 화면으로 보기'일 때만 편집 버튼
  const [record, records] = preview ? await Promise.all([getHallRecord(hallId), listChannelRecords(hallId)]) : [null, []];
  const pending = channels.filter((item) => item.status === "pending").length;

  return (
    <>
      <PageTitle
        title="채널 관리"
        count={`등록한 채널 ${channels.length}개`}
        aside={pending ? `확인 중 ${pending}개` : undefined}
      />
      {record ? (
        <EditBar>
          <ChannelAdd hall={record} back="/dashboard/channels" />
        </EditBar>
      ) : null}
      {channels.length ? (
        <ul className="hp-ch-grid">
          {channels.map((channel) => (
            <li key={channel.id}>
              <ChannelCard
                channel={channel}
                tools={(() => {
                  const found = records.find((item) => item.id === channel.id);
                  return record && found ? <ChannelTools hall={record} channel={found} back="/dashboard/channels" /> : undefined;
                })()}
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>등록한 채널이 없습니다.</EmptyState>
      )}
      {settings.linkRequests ? (
        <Section id="channel-form" title="링크 등록">
          <LinkForm />
        </Section>
      ) : null}
    </>
  );
}
