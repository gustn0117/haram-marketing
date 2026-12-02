import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { findAccount } from "./accounts";
import { readSession } from "./session";
import { PREVIEW_COOKIE, homeOf } from "./shared";
import { readPlatformData } from "./store";
import type { HallMenu } from "./types";

/* 권한 확인 — 화면 · 자료 함수 앞에서 부릅니다.
   proxy.ts 는 로그인 쿠키가 있는지만 보고, 쿠키가 진짜인지와 누구인지는 여기서 확인합니다(Next 권장 방식).
   레이아웃은 화면을 옮길 때 다시 그려지지 않으므로, 각 페이지에서도 requireHall · requireAdmin 을 부릅니다.

   하람 계정의 '고객 화면으로 보기': PREVIEW_COOKIE 에 웨딩홀 번호를 넣으면 웨딩홀 화면(/dashboard, 키워드 순위 …)을
   그 웨딩홀로 그립니다(preview = true). 웨딩홀 계정은 이 쿠키와 상관없이 늘 자기 웨딩홀입니다. */

/** 로그인한 사람 — 없으면 null */
export const getViewer = cache(async () => {
  const session = await readSession();
  if (!session) return null;
  const viewer = await findAccount(session.sub, session.v);
  return viewer && viewer.role === session.role ? viewer : null;
});

export async function requireViewer() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  return viewer;
}

/** 웨딩홀 화면을 보는 자리 — 웨딩홀 계정이면 자기 웨딩홀, 하람 계정이면 '고객 화면으로 보기'로 고른 웨딩홀 (없으면 null) */
export const getHallContext = cache(async () => {
  const viewer = await getViewer();
  if (!viewer) return null;
  if (viewer.role === "hall") return viewer.hallId ? { viewer, hallId: viewer.hallId, preview: false } : null;
  const picked = (await cookies()).get(PREVIEW_COOKIE)?.value;
  if (!picked) return null;
  const hall = (await readPlatformData()).halls.find((item) => item.id === picked);
  return hall ? { viewer, hallId: hall.id, preview: true } : null;
});

/** 웨딩홀 화면 — menu 를 주면 그 메뉴를 하람이 꺼 둔 경우 개요로. 하람 계정이 미리보기 중이 아니면 웨딩홀 목록으로 */
export async function requireHall(menu?: HallMenu) {
  const viewer = await requireViewer();
  const context = await getHallContext();
  if (!context) redirect(homeOf(viewer.role));
  if (menu) {
    const hall = (await readPlatformData()).halls.find((item) => item.id === context.hallId);
    if (hall && !hall.settings.menus[menu]) redirect("/dashboard");
  }
  return { ...viewer, hallId: context.hallId, preview: context.preview };
}

/** 하람 화면 — 웨딩홀 계정이면 개요로 */
export async function requireAdmin() {
  const viewer = await requireViewer();
  if (viewer.role !== "admin") redirect(homeOf(viewer.role));
  return viewer;
}
