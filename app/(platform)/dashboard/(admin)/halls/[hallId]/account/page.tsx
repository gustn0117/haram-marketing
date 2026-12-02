import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminForm from "@/components/admin/AdminForm";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ServiceChecks } from "@/components/admin/fields";
import { AdminNotice, Field, HallAvatar, HallStatus, Panel } from "@/components/admin/ui";
import { HallLogo } from "@/components/hall/art";
import {
  changeLoginId,
  deleteHall,
  removeHallLogo,
  removeManagerPhoto,
  setHallPassword,
  setHallStatus,
  signOutHall,
  updateHallInfo,
  updateHallInternal,
  updateHallManager,
  uploadHallLogo,
  uploadManagerPhoto,
} from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
import { stampLabel } from "@/lib/platform/format";
import { makePassword } from "@/lib/platform/password";
import { readPlatformData } from "@/lib/platform/store";

export const metadata: Metadata = { title: "계정 · 계약" };

/* 웨딩홀 계정 · 계약 — 기본 정보(CRM · ERP 주소 포함) · 담당 매니저(웨딩홀 화면 카드, 사진 포함) · 로고 ·
   로그인(아이디 · 비밀번호 · 사용/중지 · 모든 기기 로그아웃) · 하람만 보는 칸 · 웨딩홀 지우기 */
export default async function HallAccountPage({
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
          </div>
        </AdminForm>
      </Panel>

      <Panel title="담당 매니저">
        <AdminForm action={updateHallManager} submit="담당 매니저 저장">
          {id}
          <div className="ad-grid is-3">
            <Field label="이름" htmlFor="m-name">
              <input id="m-name" className="hp-input" name="manager" defaultValue={hall.manager} maxLength={20} />
            </Field>
            <Field label="직함" htmlFor="m-title">
              <input id="m-title" className="hp-input" name="managerTitle" defaultValue={hall.managerTitle} maxLength={30} />
            </Field>
            <Field label="전화" htmlFor="m-phone">
              <input id="m-phone" className="hp-input" name="managerPhone" type="tel" defaultValue={hall.managerPhone ?? ""} maxLength={20} />
            </Field>
            <Field label="이메일" htmlFor="m-email">
              <input id="m-email" className="hp-input" name="managerEmail" type="email" defaultValue={hall.managerEmail} maxLength={80} autoComplete="off" />
            </Field>
            <Field label="카카오톡 주소" htmlFor="m-kakao">
              <input
                id="m-kakao"
                className="hp-input"
                name="managerKakao"
                defaultValue={hall.managerKakao}
                maxLength={300}
                placeholder="https://"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
              />
            </Field>
          </div>
        </AdminForm>
        <div className="ad-logo ad-photo">
          {hall.managerPhoto ? (
            <HallLogo base={hall.managerPhoto} size={64} className="hp-avatar is-xl is-photo" />
          ) : (
            <span className="hp-avatar is-xl" aria-hidden="true">
              {(hall.manager || "하").slice(0, 1)}
            </span>
          )}
          <AdminForm action={uploadManagerPhoto} submit="사진 올리기" pendingLabel="올리는 중…" className="is-inline">
            {id}
            <Field label="사진 파일" htmlFor="m-photo">
              <input id="m-photo" className="ad-file" name="photo" type="file" accept="image/png,image/jpeg,image/webp" required />
            </Field>
          </AdminForm>
          {hall.managerPhoto ? (
            <form action={removeManagerPhoto}>
              {id}
              <ConfirmSubmit className="hp-btn is-line is-sm" message="사진을 지울까요?">
                사진 지우기
              </ConfirmSubmit>
            </form>
          ) : null}
        </div>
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
              <ConfirmSubmit className="hp-btn is-line is-sm" message="로고를 지울까요?">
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
        <div className="ad-actions-row">
          <form action={setHallStatus}>
            {id}
            <input type="hidden" name="status" value={active ? "paused" : "active"} />
            {active ? (
              <ConfirmSubmit className="hp-btn is-line" message={`${hall.name} 로그인을 막을까요?`}>
                로그인 중지
              </ConfirmSubmit>
            ) : (
              <button type="submit" className="hp-btn is-dark">
                로그인 다시 열기
              </button>
            )}
          </form>
          <form action={signOutHall}>
            {id}
            <ConfirmSubmit className="hp-btn is-line" message="이 웨딩홀이 로그인한 모든 기기에서 로그아웃시킬까요?">
              모든 기기에서 로그아웃
            </ConfirmSubmit>
          </form>
        </div>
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
          <ConfirmSubmit className="hp-btn is-danger" message={`${hall.name}의 계정과 모든 자료를 지울까요?`}>
            {hall.name} 지우기
          </ConfirmSubmit>
        </form>
      </Panel>
    </>
  );
}
