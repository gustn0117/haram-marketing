import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdminForm from "@/components/admin/AdminForm";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { AdminNotice, Field, Panel, firstParam } from "@/components/admin/ui";
import { ChannelIcon } from "@/components/hall/art";
import { IconDown, IconOut, IconUp } from "@/components/hall/icons";
import { approveChannel, deleteChannel, moveChannel, saveChannel } from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
import { CHANNEL_KINDS, CHANNEL_LABEL, CHANNEL_METRICS, CHANNEL_STATUSES, STATUS_LABEL, displayUrl, num, timeAgo } from "@/lib/platform/format";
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
              <Link href={base} className="hp-btn is-line" scroll={false}>
                고치기 취소
              </Link>
            ) : undefined
          }
        >
          <input type="hidden" name="id" value={editing?.id ?? ""} />
          <input type="hidden" name="hallId" value={hall.id} />
          {editing ? null : (
            <fieldset className="hp-choice ad-field is-wide">
              <legend className="ad-label">종류</legend>
              <div className="hp-choice-list">
                {CHANNEL_KINDS.map((kind, i) => (
                  <label key={kind} className="hp-choice-item">
                    <input type="radio" name="kind" value={kind} defaultChecked={i === 0} />
                    <span>
                      <ChannelIcon kind={kind} size={32} />
                      {CHANNEL_LABEL[kind]}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div className="ad-grid">
            <Field label="주소" htmlFor="c-url" required wide>
              <input id="c-url" className="hp-input" name="url" defaultValue={editing?.url ?? ""} placeholder="https://" required inputMode="url" autoComplete="off" />
            </Field>
            <Field label="이름" htmlFor="c-label">
              <input id="c-label" className="hp-input" name="label" defaultValue={editing?.label ?? ""} maxLength={40} />
            </Field>
            {editing && editNumbers ? (
              <Field label="상태" htmlFor="c-status">
                <select id="c-status" className="hp-input" name="status" defaultValue={editing.status}>
                  {CHANNEL_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABEL[status]}
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <input type="hidden" name="status" value={editing?.status ?? "planned"} />
            )}
          </div>
          {editing && editNumbers && editing.kind !== "homepage" ? (
            <fieldset className="ad-group">
              <legend>숫자</legend>
              <div className="ad-grid is-3">
                {CHANNEL_METRICS[editing.kind].map((metric) => (
                  <Field key={metric.key} label={`${metric.label} (${metric.unit})`} htmlFor={`m-${metric.key}`}>
                    <input
                      id={`m-${metric.key}`}
                      className="hp-input"
                      name={`m_${metric.key}`}
                      inputMode="numeric"
                      defaultValue={editing.values[metric.key] ?? ""}
                      autoComplete="off"
                    />
                  </Field>
                ))}
              </div>
            </fieldset>
          ) : null}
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
                <div className="ad-row-actions">
                  {channel.status === "pending" ? (
                    <form action={approveChannel}>
                      {keep(channel)}
                      <button type="submit" className="hp-btn is-dark is-sm">
                        확인 완료
                      </button>
                    </form>
                  ) : null}
                  <Link href={`${base}?edit=${channel.id}#channel-form`} className="hp-btn is-line is-sm">
                    고치기
                  </Link>
                  <form action={deleteChannel}>
                    {keep(channel)}
                    <ConfirmSubmit className="hp-btn is-ghost is-sm" message={`${channel.label} (${displayUrl(channel.url)}) 채널을 지울까요?`}>
                      지우기
                    </ConfirmSubmit>
                  </form>
                </div>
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
