import { NextResponse } from "next/server";
import { getHallContext } from "@/lib/platform/dal";
import { getTopRanks } from "@/lib/platform/data";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store, max-age=0" };

/* 개요 상단 노출 카드의 순위 — 화면이 1분마다 다시 읽습니다 (components/hall/top-live.tsx).
   로그인한 웨딩홀 자기 자료(하람 계정은 '고객 화면으로 보기'로 고른 웨딩홀)만 돌려주고, 아니면 401.
   카드에 보이는 검색어의 순위 · 확인 시각 · 실시간 여부뿐 (토큰 · 광고주 번호는 넣지 않음) */
export async function GET() {
  const context = await getHallContext();
  if (!context) {
    return NextResponse.json({ error: "웨딩홀 계정으로 로그인해 주세요." }, { status: 401, headers: NO_STORE });
  }
  return NextResponse.json({ ranks: await getTopRanks(context.hallId) }, { headers: NO_STORE });
}
