import type { Metadata } from "next";
import AdminForm from "@/components/admin/AdminForm";
import { SettingsFields } from "@/components/admin/fields";
import { AdminNotice, AdminTitle, Field, Panel } from "@/components/admin/ui";
import { changeAdminPassword, saveAdminDefaults } from "@/lib/platform/admin-actions";
import { company } from "@/lib/content";
import { requireAdmin } from "@/lib/platform/dal";
import { stampLabel } from "@/lib/platform/format";
import { readPlatformData } from "@/lib/platform/store";

export const metadata: Metadata = { title: "설정" };

/* 하람 계정 · 기본값 — 하람 비밀번호 바꾸기, 웨딩홀 화면 '담당자에게 전화하기' 기본 번호, 새 웨딩홀의 기본 화면 구성 */
export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ notice?: string | string[] }> }) {
  await requireAdmin();
  const [query, data] = await Promise.all([searchParams, readPlatformData()]);
  const { admin } = data;

  return (
    <>
      <AdminTitle title="설정" lead="하람 계정과, 새로 만드는 웨딩홀에 쓰는 기본값입니다." />
      <AdminNotice code={query.notice} />

      <Panel
        title="하람 계정 비밀번호"
        note={`아이디 haram · ${admin.passwordHash ? "관리 화면에서 정한 비밀번호" : "서버 환경변수 비밀번호(없으면 1234)"} · ${
          admin.lastLoginAt ? `마지막 로그인 ${stampLabel(admin.lastLoginAt)}` : "로그인 기록 없음"
        }`}
      >
        <AdminForm action={changeAdminPassword} submit="비밀번호 바꾸기">
          <div className="ad-grid is-3">
            <Field label="지금 비밀번호" htmlFor="p-current" required>
              <input id="p-current" className="hp-input" name="current" type="password" autoComplete="current-password" required />
            </Field>
            <Field label="새 비밀번호" htmlFor="p-next" required hint="4자 이상, 띄어쓰기 없이">
              <input id="p-next" className="hp-input" name="next" type="password" autoComplete="new-password" required minLength={4} />
            </Field>
            <Field label="새 비밀번호 한 번 더" htmlFor="p-again" required>
              <input id="p-again" className="hp-input" name="again" type="password" autoComplete="new-password" required minLength={4} />
            </Field>
          </div>
          <p className="ad-hint">바꾸면 이 기기는 그대로 로그인돼 있고, 다른 기기는 로그아웃됩니다.</p>
        </AdminForm>
      </Panel>

      <Panel title="기본값" note="담당자 번호는 모든 웨딩홀에 바로 적용되고, 화면 구성은 앞으로 만드는 웨딩홀부터 적용됩니다.">
        <AdminForm action={saveAdminDefaults} submit="기본값 저장">
          <div className="ad-grid">
            <Field label="‘담당자에게 전화하기’ 기본 번호" htmlFor="d-phone" hint={`웨딩홀마다 번호를 넣지 않았을 때. 비우면 회사 대표 번호 ${company.phone}`}>
              <input id="d-phone" className="hp-input" name="phone" type="tel" defaultValue={admin.phone} maxLength={20} placeholder={company.phone} />
            </Field>
          </div>
          <h3 className="ad-subhead">새 웨딩홀의 화면 구성</h3>
          <SettingsFields settings={admin.defaults} />
        </AdminForm>
      </Panel>
    </>
  );
}
