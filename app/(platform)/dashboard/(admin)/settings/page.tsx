import type { Metadata } from "next";
import AdminForm from "@/components/admin/AdminForm";
import { SettingsFields } from "@/components/admin/fields";
import { AdminNotice, AdminTitle, Field, Panel } from "@/components/admin/ui";
import { saveAdminAccount, saveAdminDefaults } from "@/lib/platform/admin-actions";
import { company } from "@/lib/content";
import { requireAdmin } from "@/lib/platform/dal";
import { stampLabel } from "@/lib/platform/format";
import { readPlatformData } from "@/lib/platform/store";

export const metadata: Metadata = { title: "설정" };

/* 하람 계정 · 기본값 — 하람 아이디 · 비밀번호 바꾸기(지금 비밀번호 확인), 웨딩홀 화면 '담당자에게 전화하기' 기본 번호, 새 웨딩홀의 기본 화면 구성 */
export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ notice?: string | string[] }> }) {
  await requireAdmin();
  const [query, data] = await Promise.all([searchParams, readPlatformData()]);
  const { admin } = data;

  return (
    <>
      <AdminTitle title="설정" />
      <AdminNotice code={query.notice} />

      <Panel title="하람 계정" note={admin.lastLoginAt ? `마지막 로그인 ${stampLabel(admin.lastLoginAt)}` : "로그인 기록 없음"}>
        <AdminForm action={saveAdminAccount} submit="계정 저장">
          <div className="ad-grid">
            <Field label="아이디" htmlFor="p-login" required>
              <input
                id="p-login"
                className="hp-input"
                name="loginId"
                defaultValue={admin.loginId}
                required
                minLength={3}
                maxLength={20}
                autoCapitalize="none"
                spellCheck={false}
                autoComplete="username"
              />
            </Field>
            <Field label="지금 비밀번호" htmlFor="p-current" required>
              <input id="p-current" className="hp-input" name="current" type="password" autoComplete="current-password" required />
            </Field>
            <Field label="새 비밀번호" htmlFor="p-next">
              <input id="p-next" className="hp-input" name="next" type="password" autoComplete="new-password" minLength={4} maxLength={64} placeholder="바꿀 때만" />
            </Field>
            <Field label="새 비밀번호 한 번 더" htmlFor="p-again">
              <input id="p-again" className="hp-input" name="again" type="password" autoComplete="new-password" minLength={4} maxLength={64} placeholder="바꿀 때만" />
            </Field>
          </div>
        </AdminForm>
      </Panel>

      <Panel title="기본값">
        <AdminForm action={saveAdminDefaults} submit="기본값 저장">
          <div className="ad-grid">
            <Field label="담당자 전화 기본 번호" htmlFor="d-phone">
              <input id="d-phone" className="hp-input" name="phone" type="tel" defaultValue={admin.phone} maxLength={20} placeholder={company.phone} />
            </Field>
          </div>
          <h3 className="ad-subhead">새 웨딩홀의 화면 구성</h3>
          <SettingsFields settings={admin.defaults} numbers={false} />
        </AdminForm>
      </Panel>
    </>
  );
}
