import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminForm from "@/components/admin/AdminForm";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ButtonCta, CtaRow, TextCta } from "@/components/LineCta";
import { ChannelFields } from "@/components/admin/forms";
import { AdminNotice, Panel, firstParam } from "@/components/admin/ui";
import { ChannelIcon } from "@/components/hall/art";
import { IconDown, IconOut, IconUp } from "@/components/hall/icons";
import { approveChannel, deleteChannel, moveChannel, saveChannel } from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
import { CHANNEL_LABEL, CHANNEL_METRICS, STATUS_LABEL, displayUrl, num, timeAgo } from "@/lib/platform/format";
import { channelNumbersOn, shownStatus } from "@/lib/platform/settings";
import { readPlatformData } from "@/lib/platform/store";
import type { ChannelRecord, ChannelStatus } from "@/lib/platform/types";

export const metadata: Metadata = { title: "채널" };

const statusClass = (status: ChannelStatus) =>
  status === "collecting" ? "hp-status is-collecting" : status === "pending" ? "hp-status is-pending" : "hp-status";

/* 웨딩홀 채널 — 넣기 · 고치기(?edit=) · 순서 · 확인 완료 · 지우기.
   상태 고르기와 블로그 · 플레이스 · 인스타그램 숫자 칸은 그 숫자 자료가 '샘플 숫자'일 때만 (연동 전이면 웨딩홀 화면에 숫자가 나가지 않으므로).
   홈페이지 숫자는 방문 자료(화면 구성의 '홈페이지 방문')에서 계산합니다. 상태 칩은 웨딩홀 화면에 보이는 그대로 */
export default async function HallChannelsPage({
  params,
  searchParams,
}: {
  params: Promise<{ hallId: string }>;
  searchParams: Promise<{ notice?: string | string[]; edit?: string | string[] }>;
}) {
  await requireAdmin();
  const [{ hallId }, query, data] = await Promise.all([params, searchParams, readPlatformData()]);
  const hall = data.halls.find((item) => item.id === hallId);
  if (!hall) notFound();
  const channels = data.channels.filter((item) => item.hallId === hall.id).sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
  const editing = channels.find((item) => item.id === firstParam(query.edit)) ?? null;
  const editNumbers = editing ? channelNumbersOn(hall.settings, editing.kind) : false;
  const base = `/dashboard/halls/${hall.id}/channels`;
  const keep = (channel: ChannelRecord) => (
    <>
      <input type="hidden" name="id" value={channel.id} />
      <input type="hidden" name="hallId" value={hall.id} />
    </>
  );

  return (
    <>
      <AdminNotice code={query.notice} />

      <Panel
        id="channel-form"
        title={editing ? `${CHANNEL_LABEL[editing.kind]} 고치기` : "채널 넣기"}
        note={editing ? displayUrl(editing.url) : undefined}
      >
        <AdminForm
          key={editing?.id ?? "new"}
          action={saveChannel}
          submit={editing ? "채널 저장" : "채널 넣기"}
          extra={
            editing ? (
              <TextCta href={base} scroll={false} kind="secondary">
                고치기 취소
              </TextCta>
            ) : undefined
          }
        >
          <ChannelFields hallId={hall.id} channel={editing} numbers={editNumbers} />
        </AdminForm>
      </Panel>

      <Panel title={`채널 ${channels.length}개`} flush>
        {channels.length ? (
          <ul className="ad-rows">
            {channels.map((channel, i) => {
              const status = shownStatus(hall.settings, channel);
              const numbers = channel.kind !== "homepage" && channelNumbersOn(hall.settings, channel.kind) && status !== "pending" && status !== "planned";
              return (
              <li key={channel.id} className={channel.id === editing?.id ? "ad-row is-editing" : "ad-row"}>
                <div className="ad-order">
                  <form action={moveChannel}>
                    {keep(channel)}
                    <input type="hidden" name="dir" value="up" />
                    <button type="submit" className="ad-icon-btn" aria-label={`${channel.label} 위로`} disabled={i === 0}>
                      <IconUp />
                    </button>
                  </form>
                  <form action={moveChannel}>
                    {keep(channel)}
                    <input type="hidden" name="dir" value="down" />
                    <button type="submit" className="ad-icon-btn" aria-label={`${channel.label} 아래로`} disabled={i === channels.length - 1}>
                      <IconDown />
                    </button>
                  </form>
                </div>
                <span className="ad-row-icon">
                  <ChannelIcon kind={channel.kind} size={48} />
                </span>
                <div className="ad-row-main">
                  <p className="ad-row-title">
                    <span className="hp-tag is-dark">{CHANNEL_LABEL[channel.kind]}</span>
                    <strong>{channel.label}</strong>
                    {channel.from === "hall" ? <span className="hp-tag is-line">웨딩홀 등록</span> : null}
                    <span className={statusClass(status)}>
                      <i aria-hidden="true" />
                      {STATUS_LABEL[status]}
                    </span>
                  </p>
                  <a href={channel.url} target="_blank" rel="noopener noreferrer" className="ad-row-link">
                    <span className="ad-row-url">{displayUrl(channel.url)}</span>
                    <IconOut />
                    <span className="sr-only">(새 창)</span>
                  </a>
                  {numbers ? (
                    <p className="ad-row-meta">
                      {CHANNEL_METRICS[channel.kind]
                        .map((metric) => {
                          const value = channel.values[metric.key];
                          return `${metric.label} ${value === null || value === undefined ? "—" : `${num(value)}${metric.unit}`}`;
                        })
                        .join(" · ")}
                      {channel.updatedAt ? ` · 갱신 ${timeAgo(channel.updatedAt)}` : ""}
                    </p>
                  ) : null}
                </div>
                <CtaRow stack={false} className="ad-row-actions">
                  {channel.status === "pending" ? (
                    <form action={approveChannel}>
                      {keep(channel)}
                      <ButtonCta type="submit" size="sm">
                        확인 완료
                      </ButtonCta>
                    </form>
                  ) : null}
                  <TextCta href={`${base}?edit=${channel.id}#channel-form`} kind="secondary" size="sm">
                    고치기
                  </TextCta>
                  <form action={deleteChannel}>
                    {keep(channel)}
                    <ConfirmSubmit look={{ kind: "secondary", size: "sm" }} message={`${channel.label} (${displayUrl(channel.url)}) 채널을 지울까요?`}>
                      지우기
                    </ConfirmSubmit>
                  </form>
                </CtaRow>
              </li>
              );
            })}
          </ul>
        ) : (
          <p className="ad-empty-line is-pad">아직 넣은 채널이 없습니다.</p>
        )}
      </Panel>
    </>
  );
}
