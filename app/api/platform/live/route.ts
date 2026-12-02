import { NextResponse } from "next/server";
import { getHallContext } from "@/lib/platform/dal";
import { getLive } from "@/lib/platform/data";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store, max-age=0" };

/* 웨딩홀 화면의 실시간 값 — 화면이 5초마다 다시 읽습니다 (components/hall/live.tsx).
   로그인한 웨딩홀 자기 자료(하람 계정은 '고객 화면으로 보기'로 고른 웨딩홀)만 돌려주고, 아니면 401.
   하람이 실시간을 꺼 두었으면 null */
export async function GET() {
  const context = await getHallContext();
  if (!context) {
    return NextResponse.json({ error: "웨딩홀 계정으로 로그인해 주세요." }, { status: 401, headers: NO_STORE });
  }
  return NextResponse.json(await getLive(context.hallId), { headers: NO_STORE });
}
