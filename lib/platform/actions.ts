"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CLIENT_COOKIE, CLIENT_HINT_COOKIE, CLIENT_MAX_AGE } from "@/lib/client-access-shared";
import { clientToken } from "@/lib/client-access";
import { checkLogin } from "./accounts";
import { requireAdmin } from "./dal";
import { createSession, deleteSession } from "./session";
import { homeOf, safeDashboardPath } from "./shared";

/* 로그인 · 로그아웃 · 고객 전용 열기 (Server Actions) */

export type LoginState = { error: string; loginId: string };

const REASON = {
  wrong: "아이디 또는 비밀번호가 맞지 않습니다.",
  blocked: "여러 번 틀려서 10분 동안 로그인을 막았습니다. 잠시 뒤 다시 해 주세요.",
  paused: "로그인이 중지된 계정입니다. 하람 담당자에게 연락해 주세요.",
} as const;

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const loginId = String(formData.get("loginId") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!loginId || !password) return { error: "아이디와 비밀번호를 입력해 주세요.", loginId };

  const result = await checkLogin(loginId, password);
  if (!result.ok) return { error: REASON[result.reason], loginId };

  await createSession(result.viewer.accountId, result.viewer.role, result.version);
  redirect(safeDashboardPath(formData.get("next")) ?? homeOf(result.viewer.role));
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

/** 고객 전용(견적서 /quote · 서비스 상세 /client) 열기 — 하람 관리 화면에서만 (components/admin/AdminShell.tsx)
    홈페이지에는 들어가는 버튼을 두지 않음(2026-12-04 사용자 지시). 하람 관리자 로그인을 서버에서 확인했으니
    고객 전용 비밀번호는 다시 묻지 않고, 비밀번호를 넣었을 때와 같은 열람 쿠키(app/api/client-access)를 주고 /quote 로 보냄 */
export async function openClientArea() {
  await requireAdmin();
  const store = await cookies();
  const options = { sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: CLIENT_MAX_AGE };
  store.set(CLIENT_COOKIE, await clientToken(), { ...options, httpOnly: true });
  store.set(CLIENT_HINT_COOKIE, "1", { ...options, httpOnly: false });
  redirect("/quote");
}
