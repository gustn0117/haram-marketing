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
import { CHANNEL_KINDS, CHANNEL_LABEL, CHANNEL_METRICS, CHANNEL_STATUSES, STATUS_HELP, STATUS_LABEL, displayUrl, num, timeAgo } from "@/lib/platform/format";
import { readPlatformData } from "@/lib/platform/store";
import type { ChannelRecord } from "@/lib/platform/types";

export const metadata: Metadata = { title: "채널" };

const statusClass = (status: ChannelRecord["status"]) =>
  status === "collecting" ? "hp-status is-collecting" : status === "pending" ? "hp-status is-pending" : "hp-status";

/* 웨딩홀 채널 — 넣기 · 고치기(?edit=) · 순서 · 확인 완료 · 지우기. 블로그 · 플레이스 · 인스타그램 숫자는 여기서 직접 넣고,
   홈페이지 숫자는 방문 자료(화면 구성의 '홈페이지 방문')에서 계산합니다 */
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
        note={editing ? displayUrl(editing.url) : "웨딩홀 화면의 ‘내 채널’과 바로가기에 보입니다."}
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
            <Field label="이름" htmlFor="c-label" hint="비우면 종류 이름(예: 네이버 블로그)">
              <input id="c-label" className="hp-input" name="label" defaultValue={editing?.label ?? ""} maxLength={40} />
            </Field>
            <Field label="상태" htmlFor="c-status" hint="웨딩홀 화면 카드 오른쪽 위에 보입니다.">
              <select id="c-status" className="hp-input" name="status" defaultValue={editing?.status ?? "collecting"}>
                {CHANNEL_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABEL[status]} · {STATUS_HELP[status]}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {editing && editing.kind !== "homepage" ? (
            <fieldset className="ad-group">
              <legend>숫자</legend>
              <p className="ad-group-note">비운 칸은 웨딩홀 화면에 ‘{editing.status === "planned" ? "연동 후" : editing.status === "pending" ? "확인 중" : "입력 전"}’으로 보입니다. 숫자를 바꾸면 갱신 시각이 지금으로 바뀝니다.</p>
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
          ) : editing ? (
            <p className="ad-hint">홈페이지 숫자(최근 30일 방문 · 페이지뷰)는 방문 자료에서 계산합니다. 화면 구성의 ‘홈페이지 방문’에서 샘플 · 연결 전을 고릅니다.</p>
          ) : (
            <p className="ad-hint">넣은 뒤 ‘고치기’에서 블로그 · 플레이스 · 인스타그램 숫자를 넣을 수 있습니다.</p>
          )}
        </AdminForm>
      </Panel>

      <Panel title={`채널 ${channels.length}개`} note="위에 있는 채널부터 웨딩홀 화면에 보입니다." flush>
        {channels.length ? (
          <ul className="ad-rows">
            {channels.map((channel, i) => (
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
                    <span className={statusClass(channel.status)}>
                      <i aria-hidden="true" />
                      {STATUS_LABEL[channel.status]}
                    </span>
                  </p>
                  <a href={channel.url} target="_blank" rel="noopener noreferrer" className="ad-row-link">
                    <span className="ad-row-url">{displayUrl(channel.url)}</span>
                    <IconOut />
                    <span className="sr-only">(새 창)</span>
                  </a>
                  <p className="ad-row-meta">
                    {channel.kind === "homepage"
                      ? "숫자는 방문 자료에서 계산"
                      : CHANNEL_METRICS[channel.kind]
                          .map((metric) => {
                            const value = channel.values[metric.key];
                            return `${metric.label} ${value === null || value === undefined ? "—" : `${num(value)}${metric.unit}`}`;
                          })
                          .join(" · ")}
                    {channel.kind !== "homepage" ? ` · ${channel.updatedAt ? `갱신 ${timeAgo(channel.updatedAt)}` : "아직 숫자 없음"}` : ""}
                  </p>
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
            ))}
          </ul>
        ) : (
          <p className="ad-empty-line is-pad">아직 넣은 채널이 없습니다. 위에서 넣어 주세요.</p>
        )}
      </Panel>
    </>
  );
}
