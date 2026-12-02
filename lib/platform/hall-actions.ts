"use server";

import { revalidatePath } from "next/cache";
import { requireHall } from "./dal";
import { CHANNEL_DEFAULT_NAME, CHANNEL_KINDS } from "./format";
import { mutate, newId } from "./store";
import type { ChannelKind } from "./types";

/* 웨딩홀 화면의 저장 처리 — 채널 관리의 '링크 등록'. 등록한 주소는 '확인 중'으로 들어가고 하람이 확인한 뒤 숫자를 모읍니다.
   하람이 화면 구성에서 링크 등록을 꺼 두었거나, 하람의 '고객 화면으로 보기' 중이면 저장하지 않습니다. */

/** seq — 등록할 때마다 바뀌는 번호 (화면이 주소 칸을 비우는 데 씀) */
export type LinkState = { error: string; done: string; seq: number };

export async function requestLink(_previous: LinkState, formData: FormData): Promise<LinkState> {
  const { hallId, preview } = await requireHall("channels");
  if (preview) return { error: "고객 화면 미리보기에서는 등록하지 않습니다.", done: "", seq: 0 };
  const kind = String(formData.get("kind") ?? "") as ChannelKind;
  let url = String(formData.get("url") ?? "").trim();
  if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
  if (!CHANNEL_KINDS.includes(kind)) return { error: "종류를 골라 주세요.", done: "", seq: 0 };
  try {
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol) || !parsed.hostname.includes(".") || url.length > 300) throw new Error("bad");
  } catch {
    return { error: "주소를 확인해 주세요. 예: https://blog.naver.com/아이디", done: "", seq: 0 };
  }

  let result: string | undefined;
  try {
    result = await mutate((data) => {
      const hall = data.halls.find((item) => item.id === hallId);
      if (!hall?.settings.linkRequests) return "closed";
      const mine = data.channels.filter((item) => item.hallId === hallId);
      const same = (value: string) => value.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "").toLowerCase();
      if (mine.some((item) => same(item.url) === same(url))) return "duplicate";
      data.channels.push({
        id: newId("ch", data.channels),
        hallId,
        kind,
        label: CHANNEL_DEFAULT_NAME[kind],
        url,
        status: "pending",
        values: {},
        updatedAt: null,
        from: "hall",
        order: Math.max(-1, ...mine.map((item) => item.order)) + 1,
        createdAt: new Date().toISOString(),
      });
      return "added";
    });
  } catch (error) {
    console.error("[platform] 링크를 저장하지 못했습니다", error);
    return { error: "저장하지 못했습니다. 잠시 뒤 다시 해 주세요.", done: "", seq: 0 };
  }
  if (result === "closed") return { error: "지금은 링크 등록을 받지 않습니다. 하람 담당자에게 알려 주세요.", done: "", seq: 0 };
  if (result === "duplicate") return { error: "이미 등록한 주소입니다.", done: "", seq: 0 };
  revalidatePath("/dashboard", "layout");
  return { error: "", done: "등록했습니다. 하람 담당자가 확인한 뒤 숫자를 모읍니다.", seq: Date.now() };
}
