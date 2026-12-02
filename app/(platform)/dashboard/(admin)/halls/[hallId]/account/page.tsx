import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminForm from "@/components/admin/AdminForm";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ServiceChecks } from "@/components/admin/fields";
import { AdminNotice, Field, HallAvatar, Panel } from "@/components/admin/ui";
import {
  changeLoginId,
  deleteHall,
  removeHallLogo,
  setHallPassword,
  setHallStatus,
  signOutHall,
  updateHallInfo,
  updateHallInternal,
  uploadHallLogo,
} from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
import { stampLabel } from "@/lib/platform/format";
import { makePassword } from "@/lib/platform/password";
import { readPlatformData } from "@/lib/platform/store";

export const metadata: Metadata = { title: "계정 · 계약" };

/* 웨딩홀 계정 · 계약 — 기본 정보 · 로고 · 로그인(아이디 · 비밀번호 · 사용/중지 · 모든 기기 로그아웃) · 하람만 보는 칸 · 웨딩홀 지우기 */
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

      <Panel title="기본 정보" note="웨딩홀 화면의 이름 · 계정 창에 보이는 값입니다.">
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
            <Field label="계약 종료일" htmlFor="a-end" hint="비워 두면 ‘시작일부터’로 보입니다.">
              <input id="a-end" className="hp-input" name="contractEnd" type="date" defaultValue={hall.contractEnd ?? ""} />
            </Field>
            <Field label="담당자" htmlFor="a-manager">
              <input id="a-manager" className="hp-input" name="manager" defaultValue={hall.manager} maxLength={20} />
            </Field>
            <Field label="담당자 전화" htmlFor="a-phone" hint="웨딩홀 화면 ‘담당자에게 전화하기’ 번호. 비우면 설정의 기본 번호">
              <input id="a-phone" className="hp-input" name="managerPhone" type="tel" defaultValue={hall.managerPhone ?? ""} maxLength={20} />
            </Field>
            <Field label="PC 순위 프로그램 광고주 번호" htmlFor="a-tracker" hint="순위 자료를 연결할 때 씁니다. 웨딩홀 화면에는 보이지 않습니다.">
              <input
                id="a-tracker"
                className="hp-input"
                name="trackerClientId"
                inputMode="numeric"
                defaultValue={hall.trackerClientId ?? ""}
                placeholder="연결 전"
              />
            </Field>
          </div>
        </AdminForm>
      </Panel>

      <Panel title="로고" note="웨딩홀 화면 맨 위 · 첫 화면 인사에 동그랗게 보입니다. 정사각형 로고가 가장 잘 맞습니다.">
        <div className="ad-logo">
          <HallAvatar hall={hall} size={64} />
          <AdminForm action={uploadHallLogo} submit="로고 올리기" pendingLabel="올리는 중…" className="is-inline">
            {id}
            <Field label="그림 파일" htmlFor="a-logo" hint="PNG · JPG · WebP · SVG, 5MB까지. 올리면 크기별로 줄여 둡니다.">
              <input id="a-logo" className="ad-file" name="logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" required />
            </Field>
          </AdminForm>
          {hall.logo ? (
            <form action={removeHallLogo}>
              {id}
              <ConfirmSubmit className="hp-btn is-line is-sm" message="로고를 지울까요? 이름 첫 글자로 보입니다.">
                로고 지우기
              </ConfirmSubmit>
            </form>
          ) : null}
        </div>
      </Panel>

      <Panel title="로그인" note={hall.lastLoginAt ? `마지막 로그인 ${stampLabel(hall.lastLoginAt)}` : "아직 로그인한 적이 없습니다."}>
        <div className="ad-grid">
          <AdminForm action={changeLoginId} submit="아이디 바꾸기">
            {id}
            <Field label="아이디" htmlFor="a-login" hint="영어 소문자 · 숫자 · - · _ 로 3 ~ 20자">
              <input id="a-login" className="hp-input" name="loginId" defaultValue={hall.loginId} required autoCapitalize="none" spellCheck={false} autoComplete="off" />
            </Field>
          </AdminForm>
          <AdminForm action={setHallPassword} submit="비밀번호 바꾸기">
            {id}
            <Field
              label="새 비밀번호"
              htmlFor="a-password"
              hint={`${hall.passwordHash ? "지금 비밀번호는 하람이 정한 값입니다." : "지금은 샘플 비밀번호 1234입니다."} 바꾸면 그 전에 로그인한 기기는 모두 로그아웃됩니다.`}
            >
              <input id="a-password" className="hp-input is-mono" name="password" defaultValue={makePassword()} required minLength={4} autoComplete="off" spellCheck={false} />
            </Field>
          </AdminForm>
        </div>
        <div className="ad-actions-row">
          <form action={setHallStatus}>
            {id}
            <input type="hidden" name="status" value={active ? "paused" : "active"} />
            {active ? (
              <ConfirmSubmit className="hp-btn is-line" message={`${hall.name} 로그인을 막을까요? 다시 열 때까지 웨딩홀은 들어올 수 없습니다.`}>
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
          <p className="ad-hint">{active ? "지금 로그인할 수 있습니다." : "지금 로그인이 막혀 있습니다."}</p>
        </div>
      </Panel>

      <Panel id="memo" title="하람만 보는 칸" note="웨딩홀 화면에는 보이지 않습니다." tone="private">
        <AdminForm action={updateHallInternal} submit="메모 저장">
          {id}
          <div className="ad-grid">
            <Field label="계약 금액" htmlFor="a-fee" hint="예: 월 150만 원 (부가세 별도)">
              <input id="a-fee" className="hp-input" name="fee" defaultValue={hall.fee} maxLength={60} />
            </Field>
            <Field label="내부 메모" htmlFor="a-memo" wide>
              <textarea id="a-memo" className="hp-input" name="memo" rows={4} defaultValue={hall.memo} maxLength={1000} />
            </Field>
          </div>
        </AdminForm>
      </Panel>

      <Panel title="웨딩홀 지우기" note="계정 · 채널 · 키워드 · 리포트(올린 PDF 포함) · 이 웨딩홀 공지 · 마케팅 일정을 모두 지웁니다. 되돌릴 수 없습니다." tone="danger">
        <form action={deleteHall}>
          {id}
          <ConfirmSubmit className="hp-btn is-danger" message={`${hall.name}의 계정과 모든 자료를 지울까요? 되돌릴 수 없습니다.`}>
            {hall.name} 지우기
          </ConfirmSubmit>
        </form>
      </Panel>
    </>
  );
}
