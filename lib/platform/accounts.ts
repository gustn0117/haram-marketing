import "server-only";
import { samePlain, verifyPassword } from "./password";
import { mutate, readPlatformData } from "./store";
import type { AdminRecord, Viewer } from "./types";

/* 로그인 계정 — 하람이 관리 화면에서 웨딩홀마다 발급합니다(lib/platform/store.ts 에 해시로 저장).
   - 웨딩홀 계정: 아이디는 Hall.loginId. 비밀번호를 한 번도 정하지 않은 웨딩홀(passwordHash null)은 1234
   - 하람 계정: 아이디 · 비밀번호는 관리 화면 '설정'에서 바꿈(admin.loginId · passwordHash). 바꾸기 전에는
     아이디 haram, 비밀번호는 서버 환경변수 ADMIN_PASSWORD (없으면 1234)
   로그인을 여러 번 틀리면 그 아이디는 10분 동안 막습니다(서버 메모리 — 다시 시작하면 풀림). */

const SAMPLE_PASSWORD = "1234";
/** 세션에 넣는 하람 계정 번호 — 아이디를 바꿔도 그대로 */
export const ADMIN_ACCOUNT = "acc-haram";

/** 하람 계정 비밀번호 확인 — 설정에서 정한 해시, 없으면 환경변수(없으면 1234) */
export async function adminPasswordRight(admin: AdminRecord, password: string) {
  return admin.passwordHash
    ? verifyPassword(password, admin.passwordHash)
    : samePlain(password, process.env.ADMIN_PASSWORD || SAMPLE_PASSWORD);
}

export const hallAccountId = (hallId: string) => `acc-${hallId}`;

/* ── 틀린 횟수 제한 ── */

const LIMIT = 8;
const WINDOW = 10 * 60_000;
const failures = new Map<string, { count: number; until: number }>();

function blocked(loginId: string) {
  const entry = failures.get(loginId);
  if (!entry) return false;
  if (entry.until < Date.now()) {
    failures.delete(loginId);
    return false;
  }
  return entry.count >= LIMIT;
}

function fail(loginId: string) {
  const entry = failures.get(loginId);
  const fresh = !entry || entry.until < Date.now();
  failures.set(loginId, { count: fresh ? 1 : entry.count + 1, until: fresh ? Date.now() + WINDOW : entry.until });
}

export type LoginResult =
  | { ok: true; viewer: Viewer; version: number }
  | { ok: false; reason: "wrong" | "blocked" | "paused" };

/** 아이디 · 비밀번호 확인 — 맞으면 화면에 내려도 되는 값과 세션 번호 */
export async function checkLogin(rawLoginId: string, password: string): Promise<LoginResult> {
  const loginId = rawLoginId.trim().toLowerCase();
  if (blocked(loginId)) return { ok: false, reason: "blocked" };
  const data = await readPlatformData();

  if (loginId === data.admin.loginId) {
    const right = await adminPasswordRight(data.admin, password);
    if (!right) {
      fail(loginId);
      return { ok: false, reason: "wrong" };
    }
    failures.delete(loginId);
    await mutate((next) => {
      next.admin.lastLoginAt = new Date().toISOString();
      return true;
    }).catch(() => undefined);
    return {
      ok: true,
      viewer: { accountId: ADMIN_ACCOUNT, role: "admin", name: "하람마케팅", hallId: null },
      version: data.admin.sessionVersion,
    };
  }

  const hall = data.halls.find((item) => item.loginId.toLowerCase() === loginId);
  const right = hall
    ? hall.passwordHash
      ? await verifyPassword(password, hall.passwordHash)
      : samePlain(password, SAMPLE_PASSWORD)
    : false;
  if (!hall || !right) {
    fail(loginId);
    return { ok: false, reason: "wrong" };
  }
  if (hall.status !== "active") return { ok: false, reason: "paused" };
  failures.delete(loginId);
  await mutate((next) => {
    const found = next.halls.find((item) => item.id === hall.id);
    if (!found) return undefined;
    found.lastLoginAt = new Date().toISOString();
    return true;
  }).catch(() => undefined);
  return {
    ok: true,
    viewer: { accountId: hallAccountId(hall.id), role: "hall", name: hall.name, hallId: hall.id },
    version: hall.sessionVersion,
  };
}

/** 세션의 계정 번호 · 세션 번호로 다시 찾기 — 로그인을 막았거나 비밀번호를 바꿔 번호가 달라졌으면 null */
export async function findAccount(accountId: string, version: number): Promise<Viewer | null> {
  const data = await readPlatformData();
  if (accountId === ADMIN_ACCOUNT) {
    return data.admin.sessionVersion === version
      ? { accountId: ADMIN_ACCOUNT, role: "admin", name: "하람마케팅", hallId: null }
      : null;
  }
  const hall = data.halls.find((item) => hallAccountId(item.id) === accountId);
  if (!hall || hall.status !== "active" || hall.sessionVersion !== version) return null;
  return { accountId, role: "hall", name: hall.name, hallId: hall.id };
}

/** 하람 계정 세션 번호 (비밀번호를 바꾼 뒤 지금 쓰는 사람만 다시 로그인시키지 않을 때) */
export async function adminVersion() {
  return (await readPlatformData()).admin.sessionVersion;
}
