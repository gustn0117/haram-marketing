import type { Metadata } from "next";
import Link from "next/link";
import AdminForm from "@/components/admin/AdminForm";
import { ServiceChecks } from "@/components/admin/fields";
import { AdminTitle, Field, Panel } from "@/components/admin/ui";
import { todayKst } from "@/lib/platform/calendar";
import { createHall } from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
import { makePassword } from "@/lib/platform/password";

export const metadata: Metadata = { title: "웨딩홀 추가" };

/* 웨딩홀 계정 만들기 — 아이디 · 임시 비밀번호(새로 고칠 때마다 새로 제안) · 계약 정보.
   비밀번호는 해시로만 저장해서 만든 뒤에는 다시 볼 수 없으니, 저장하기 전에 웨딩홀에 전달할 값을 적어 둡니다.
   화면 구성은 설정의 '새 웨딩홀 기본값'으로 시작합니다 */
export default async function NewHallPage() {
  await requireAdmin();
  const suggested = makePassword();

  return (
    <>
      <AdminTitle title="웨딩홀 추가" crumbs={[{ href: "/dashboard/halls", label: "웨딩홀" }]} lead="계정을 만들면 웨딩홀은 아이디와 비밀번호로 바로 로그인할 수 있습니다." />
      <AdminForm
        action={createHall}
        submit="계정 만들기"
        pendingLabel="만드는 중…"
        extra={
          <Link href="/dashboard/halls" className="hp-btn is-line">
            취소
          </Link>
        }
      >
        <Panel title="웨딩홀">
          <div className="ad-grid">
            <Field label="웨딩홀 이름" htmlFor="h-name" required>
              <input id="h-name" className="hp-input" name="name" maxLength={40} required autoComplete="off" />
            </Field>
            <Field label="지역" htmlFor="h-region" hint="예: 동탄 · 수원">
              <input id="h-region" className="hp-input" name="region" maxLength={20} autoComplete="off" />
            </Field>
          </div>
        </Panel>

        <Panel title="로그인 계정" note="웨딩홀에 전달할 아이디와 비밀번호입니다.">
          <div className="ad-grid">
            <Field label="아이디" htmlFor="h-login" required hint="영어 소문자 · 숫자 · - · _ 로 3 ~ 20자">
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
            <Field label="비밀번호" htmlFor="h-password" required hint="제안한 값을 그대로 써도 됩니다. 저장한 뒤에는 다시 볼 수 없으니 먼저 적어 두세요.">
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
            <Field label="계약 종료일" htmlFor="h-end" hint="비워 두면 ‘시작일부터’로 보입니다.">
              <input id="h-end" className="hp-input" name="contractEnd" type="date" />
            </Field>
            <Field label="담당자" htmlFor="h-manager" hint="웨딩홀 화면 계정 창에 보입니다.">
              <input id="h-manager" className="hp-input" name="manager" maxLength={20} defaultValue="하람 담당자" />
            </Field>
            <Field label="담당자 전화" htmlFor="h-phone" hint="‘담당자에게 전화하기’ 번호. 비우면 설정의 기본 번호">
              <input id="h-phone" className="hp-input" name="managerPhone" type="tel" maxLength={20} placeholder="010-0000-0000" />
            </Field>
          </div>
        </Panel>

        <Panel title="하람만 보는 칸" note="웨딩홀 화면에는 보이지 않습니다." tone="private">
          <div className="ad-grid">
            <Field label="계약 금액" htmlFor="h-fee" hint="예: 월 150만 원 (부가세 별도)">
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
