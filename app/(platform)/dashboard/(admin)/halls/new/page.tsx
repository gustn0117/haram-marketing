import type { Metadata } from "next";
import AdminForm from "@/components/admin/AdminForm";
import { ServiceChecks } from "@/components/admin/fields";
import { AdminTitle, Field, Panel } from "@/components/admin/ui";
import { TextCta } from "@/components/LineCta";
import { todayKst } from "@/lib/platform/calendar";
import { createHall } from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
import { makePassword } from "@/lib/platform/password";

export const metadata: Metadata = { title: "웨딩홀 추가" };

/* 웨딩홀 계정 만들기 — 아이디 · 임시 비밀번호(새로 고칠 때마다 새로 제안) · 계약 정보.
   비밀번호는 해시로만 저장해서 만든 뒤에는 다시 볼 수 없으니, 저장하기 전에 웨딩홀에 전달할 값을 적어 둡니다.
   화면 구성은 설정의 '새 웨딩홀 기본값'으로 시작하고, 숫자 자료는 모두 연동 전 */
export default async function NewHallPage() {
  await requireAdmin();
  const suggested = makePassword();

  return (
    <>
      <AdminTitle title="웨딩홀 추가" crumbs={[{ href: "/dashboard/halls", label: "웨딩홀" }]} />
      <AdminForm
        action={createHall}
        submit="계정 만들기"
        pendingLabel="만드는 중…"
        extra={
          <TextCta href="/dashboard/halls" kind="secondary">
            취소
          </TextCta>
        }
      >
        <Panel title="웨딩홀">
          <div className="ad-grid">
            <Field label="웨딩홀 이름" htmlFor="h-name" required>
              <input id="h-name" className="hp-input" name="name" maxLength={40} required autoComplete="off" />
            </Field>
            <Field label="지역" htmlFor="h-region">
              <input id="h-region" className="hp-input" name="region" maxLength={20} autoComplete="off" />
            </Field>
          </div>
        </Panel>

        <Panel title="로그인 계정">
          <div className="ad-grid">
            <Field label="아이디" htmlFor="h-login" required>
              <input
                id="h-login"
                className="hp-input"
                name="loginId"
                required
                autoCapitalize="none"
                spellCheck={false}
                autoComplete="off"
              />
            </Field>
            <Field label="비밀번호" htmlFor="h-password" required>
              <input id="h-password" className="hp-input is-mono" name="password" defaultValue={suggested} required minLength={4} autoComplete="off" spellCheck={false} />
            </Field>
          </div>
        </Panel>

        <Panel title="계약">
          <div className="ad-grid">
            <ServiceChecks selected={[]} />
            <Field label="계약 시작일" htmlFor="h-start" required>
              <input id="h-start" className="hp-input" name="contractStart" type="date" defaultValue={todayKst()} required />
            </Field>
            <Field label="계약 종료일" htmlFor="h-end">
              <input id="h-end" className="hp-input" name="contractEnd" type="date" />
            </Field>
            <Field label="담당자" htmlFor="h-manager">
              <input id="h-manager" className="hp-input" name="manager" maxLength={20} defaultValue="하람 담당자" />
            </Field>
            <Field label="담당자 전화" htmlFor="h-phone">
              <input id="h-phone" className="hp-input" name="managerPhone" type="tel" maxLength={20} placeholder="010-0000-0000" />
            </Field>
            <Field label="CRM · ERP 주소" htmlFor="h-crm">
              <input id="h-crm" className="hp-input" name="crmUrl" maxLength={300} placeholder="https://" inputMode="url" autoComplete="off" spellCheck={false} />
            </Field>
          </div>
        </Panel>

        <Panel title="하람만 보는 칸" tone="private">
          <div className="ad-grid">
            <Field label="계약 금액" htmlFor="h-fee">
              <input id="h-fee" className="hp-input" name="fee" maxLength={60} />
            </Field>
            <Field label="내부 메모" htmlFor="h-memo" wide>
              <textarea id="h-memo" className="hp-input" name="memo" rows={3} maxLength={1000} />
            </Field>
          </div>
        </Panel>
      </AdminForm>
    </>
  );
}
