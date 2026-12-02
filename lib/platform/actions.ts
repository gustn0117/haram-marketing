"use server";

import { redirect } from "next/navigation";
import { checkLogin } from "./accounts";
import { createSession, deleteSession } from "./session";
import { homeOf, safeDashboardPath } from "./shared";

/* 로그인 · 로그아웃 (Server Actions) */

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
