import { NextResponse } from "next/server";
import { getViewer } from "@/lib/platform/dal";
import { getLive } from "@/lib/platform/data";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store, max-age=0" };

/* 웨딩홀 화면의 실시간 값 — 화면이 5초마다 다시 읽습니다 (components/hall/live.tsx).
   로그인한 웨딩홀 자기 자료만 돌려주고, 웨딩홀이 아니면 401 */
export async function GET() {
  const viewer = await getViewer();
  if (!viewer || viewer.role !== "hall" || !viewer.hallId) {
    return NextResponse.json({ error: "웨딩홀 계정으로 로그인해 주세요." }, { status: 401, headers: NO_STORE });
  }
  return NextResponse.json(await getLive(viewer.hallId), { headers: NO_STORE });
}
