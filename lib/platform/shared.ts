/* 웨딩홀 플랫폼 — proxy.ts · 서버 · 화면이 함께 쓰는 값만 둡니다 (비밀 값은 두지 않음). */

import type { Role } from "./types";

/** 로그인 쿠키 — httpOnly, 값은 서버가 서명한 세션 (lib/platform/session.ts) */
export const PLATFORM_COOKIE = "hm_platform";

/** 하람 계정의 '고객 화면으로 보기' — 값은 웨딩홀 번호. 하람 계정일 때만 쓰고(lib/platform/dal.ts), 웨딩홀 계정에는 아무 뜻이 없음 */
export const PREVIEW_COOKIE = "hm_view";

/** 로그인 뒤 첫 화면 — 웨딩홀은 개요, 하람은 웨딩홀 계정 목록 */
export const homeOf = (role: Role) => (role === "admin" ? "/dashboard/halls" : "/dashboard");

/** 로그인 뒤 돌아갈 주소 — 플랫폼 화면만 허용 (외부 주소로 넘기지 않음) */
export const safeDashboardPath = (value: unknown) =>
  typeof value === "string" && /^\/dashboard(\/[a-z0-9-]+){0,3}$/.test(value) ? value : null;

/** 웨딩홀(고객) 화면 주소 — 하람이 '고객 화면으로 보기'에서 팝업으로 고친 뒤 돌아갈 곳 */
export const HALL_PAGE = /^\/dashboard(\/(schedule|keywords|traffic|channels|reports))?$/;
