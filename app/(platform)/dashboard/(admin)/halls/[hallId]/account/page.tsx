import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminForm from "@/components/admin/AdminForm";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ButtonCta, CtaRow } from "@/components/LineCta";
import { ServiceChecks } from "@/components/admin/fields";
import { ManagerFields, ManagerPhoto } from "@/components/admin/forms";
import { AdminNotice, Field, HallAvatar, HallStatus, Panel } from "@/components/admin/ui";
import {
  changeLoginId,
  deleteHall,
  removeHallLogo,
  setHallPassword,
  setHallStatus,
  signOutHall,
  updateHallInfo,
  updateHallInternal,
  updateHallManager,
  uploadHallLogo,
} from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
import { getTopResults } from "@/lib/platform/data";
import { SURFACE_LABEL, keywordKey, stampLabel, timeAgo } from "@/lib/platform/format";
import { makePassword } from "@/lib/platform/password";
import { readPlatformData } from "@/lib/platform/store";
import { listTrackerClients, trackerFeedStates, type FeedChannel } from "@/lib/platform/tracker";

export const metadata: Metadata = { title: "계정 · 계약" };

/** 실시간 순위의 대표 채널 이름 */
const channelName = (channel: FeedChannel) => (channel === "web" ? "웹사이트" : SURFACE_LABEL[channel]);

/* 웨딩홀 계정 · 계약 — 기본 정보(CRM · ERP 주소 · 마케팅 프로그램 광고주 · 실시간 순위 주소 포함) · 담당 매니저(웨딩홀 화면 카드, 사진 포함) · 로고 ·
   로그인(아이디 · 비밀번호 · 사용/중지 · 모든 기기 로그아웃) · 하람만 보는 칸 · 웨딩홀 지우기 */
export default async function HallAccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ hallId: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  await requireAdmin();
  const [{ hallId }, query, data, trackerClients] = await Promise.all([params, searchParams, readPlatformData(), listTrackerClients()]);
  const hall = data.halls.find((item) => item.id === hallId);
  if (!hall) notFound();
  const [feeds, tops] = await Promise.all([trackerFeedStates(hall.rankFeeds), getTopResults(hall.id)]);
  // 개요 상단 노출 카드에 쓰이는 검색어 — 실시간 순위 주소의 키워드 이름이 이 중 하나와 같아야 카드에 순위가 붙음
  const topWords = new Set(tops.flatMap((item) => item.top.map((row) => keywordKey(row.keyword))));
  const active = hall.status === "active";
  const id = <input type="hidden" name="id" value={hall.id} />;

  return (
    <>
      <AdminNotice code={query.notice} />

      <Panel title="기본 정보">
        <AdminForm action={updateHallInfo} submit="기본 정보 저장">
          {id}
          <div className="ad-grid">
            <Field label="웨딩홀 이름" htmlFor="a-name" required>
              <input id="a-name" className="hp-input" name="name" defaultValue={hall.name} maxLength={40} required />
            </Field>
            <Field label="지역" htmlFor="a-region">
              <input id="a-region" className="hp-input" name="region" defaultValue={hall.region} maxLength={20} />
            </Field>
            <ServiceChecks selected={hall.services} />
            <Field label="계약 시작일" htmlFor="a-start" required>
              <input id="a-start" className="hp-input" name="contractStart" type="date" defaultValue={hall.contractStart} required />
            </Field>
            <Field label="계약 종료일" htmlFor="a-end">
              <input id="a-end" className="hp-input" name="contractEnd" type="date" defaultValue={hall.contractEnd ?? ""} />
            </Field>
            <Field label="CRM · ERP 주소" htmlFor="a-crm">
              <input
                id="a-crm"
                className="hp-input"
                name="crmUrl"
                defaultValue={hall.crmUrl}
                maxLength={300}
                placeholder="https://"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
              />
            </Field>
            {trackerClients ? (
              <Field label="마케팅 프로그램 광고주" htmlFor="a-tracker">
                <select id="a-tracker" className="hp-input" name="trackerClientId" defaultValue={hall.trackerClientId ? String(hall.trackerClientId) : ""}>
                  <option value="">연결 안 함</option>
                  {trackerClients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name} ({client.id})
                    </option>
                  ))}
                  {hall.trackerClientId && !trackerClients.some((client) => client.id === hall.trackerClientId) ? (
                    <option value={hall.trackerClientId}>{hall.trackerClientId}번 (프로그램에 없음)</option>
                  ) : null}
                </select>
              </Field>
            ) : (
              <Field label="마케팅 프로그램 광고주 번호" htmlFor="a-tracker">
                <input
                  id="a-tracker"
                  className="hp-input"
                  name="trackerClientId"
                  inputMode="numeric"
                  defaultValue={hall.trackerClientId ?? ""}
                  placeholder="연동 전"
                />
              </Field>
            )}
            <Field label="실시간 순위 주소" htmlFor="a-feeds" wide>
              <textarea
                id="a-feeds"
                className="hp-input is-mono"
                name="rankFeeds"
                rows={2}
                defaultValue={hall.rankFeeds.join("\n")}
                placeholder={'<div data-haram-rank="…"></div>'}
                autoComplete="off"
                spellCheck={false}
              />
              {feeds?.length ? (
                <ul className="ad-feeds" aria-label="붙인 실시간 순위">
                  {feeds.map((feed) => (
                    <li key={feed.token}>
                      {feed.found ? (
                        <>
                          <strong>{feed.label}</strong>
                          <span>
                            {channelName(feed.channel)} {feed.at ? (feed.rank ? `${feed.rank}위` : "순위 밖") : "확인 전"}
                          </span>
                          {feed.at ? <span>{timeAgo(feed.at)} 확인</span> : null}
                          {feed.live ? (
                            <span className="lv-badge">
                              <i className="lv-dot" aria-hidden="true" />
                              실시간
                            </span>
                          ) : null}
                          {topWords.has(keywordKey(feed.label)) ? null : <em>상단 노출 검색어에 없음</em>}
                        </>
                      ) : (
                        <>
                          <strong>{feed.token.slice(0, 8)}…</strong>
                          <em>PC 프로그램에서 공개를 껐거나 바뀐 주소</em>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
            </Field>
          </div>
        </AdminForm>
      </Panel>

      <Panel title="담당 매니저">
        <AdminForm action={updateHallManager} submit="담당 매니저 저장">
          <ManagerFields hall={hall} />
        </AdminForm>
        <ManagerPhoto hall={hall} />
      </Panel>

      <Panel title="로고">
        <div className="ad-logo">
          <HallAvatar hall={hall} size={64} />
          <AdminForm action={uploadHallLogo} submit="로고 올리기" pendingLabel="올리는 중…" className="is-inline">
            {id}
            <Field label="그림 파일" htmlFor="a-logo">
              <input id="a-logo" className="ad-file" name="logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" required />
            </Field>
          </AdminForm>
          {hall.logo ? (
            <form action={removeHallLogo}>
              {id}
              <ConfirmSubmit look={{ kind: "secondary", size: "sm" }} message="로고를 지울까요?">
                로고 지우기
              </ConfirmSubmit>
            </form>
          ) : null}
        </div>
      </Panel>

      <Panel title="로그인" note={hall.lastLoginAt ? `마지막 로그인 ${stampLabel(hall.lastLoginAt)}` : "로그인 기록 없음"} end={<HallStatus status={hall.status} />}>
        <div className="ad-grid">
          <AdminForm action={changeLoginId} submit="아이디 바꾸기">
            {id}
            <Field label="아이디" htmlFor="a-login">
              <input id="a-login" className="hp-input" name="loginId" defaultValue={hall.loginId} required autoCapitalize="none" spellCheck={false} autoComplete="off" />
            </Field>
          </AdminForm>
          <AdminForm action={setHallPassword} submit="비밀번호 바꾸기">
            {id}
            <Field label="새 비밀번호" htmlFor="a-password">
              <input id="a-password" className="hp-input is-mono" name="password" defaultValue={makePassword()} required minLength={4} autoComplete="off" spellCheck={false} />
            </Field>
          </AdminForm>
        </div>
        <CtaRow className="ad-actions-row">
          <form action={setHallStatus}>
            {id}
            <input type="hidden" name="status" value={active ? "paused" : "active"} />
            {active ? (
              <ConfirmSubmit look={{ kind: "secondary" }} message={`${hall.name} 로그인을 막을까요?`}>
                로그인 중지
              </ConfirmSubmit>
            ) : (
              <ButtonCta type="submit">로그인 다시 열기</ButtonCta>
            )}
          </form>
          <form action={signOutHall}>
            {id}
            <ConfirmSubmit look={{ kind: "secondary" }} message="이 웨딩홀이 로그인한 모든 기기에서 로그아웃시킬까요?">
              모든 기기에서 로그아웃
            </ConfirmSubmit>
          </form>
        </CtaRow>
      </Panel>

      <Panel id="memo" title="하람만 보는 칸" tone="private">
        <AdminForm action={updateHallInternal} submit="메모 저장">
          {id}
          <div className="ad-grid">
            <Field label="계약 금액" htmlFor="a-fee">
              <input id="a-fee" className="hp-input" name="fee" defaultValue={hall.fee} maxLength={60} />
            </Field>
            <Field label="내부 메모" htmlFor="a-memo" wide>
              <textarea id="a-memo" className="hp-input" name="memo" rows={4} defaultValue={hall.memo} maxLength={1000} />
            </Field>
          </div>
        </AdminForm>
      </Panel>

      <Panel title="웨딩홀 지우기" tone="danger">
        <form action={deleteHall}>
          {id}
          <ConfirmSubmit look={{ kind: "danger" }} message={`${hall.name}의 계정과 모든 자료를 지울까요?`}>
            {hall.name} 지우기
          </ConfirmSubmit>
        </form>
      </Panel>
    </>
  );
}
