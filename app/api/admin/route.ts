import { NextResponse } from "next/server";
import { readInquiries, deleteInquiry } from "@/lib/inquiries";
import { adminPasswordRight } from "@/lib/platform/accounts";
import { readPlatformData } from "@/lib/platform/store";
import {
  clearLoginFailures,
  clientIp,
  loginBlockedFor,
  loginBlockedMessage,
  recordLoginFailure,
} from "@/lib/login-rate-limit";

export const dynamic = "force-dynamic";

/* 문의 관리(/admin) — 비밀번호는 웨딩홀 플랫폼 하람 계정과 같습니다
   (관리 화면 '설정'에서 바꾼 값, 바꾸기 전에는 서버 환경변수 ADMIN_PASSWORD · 없으면 1234) */
export async function POST(req: Request) {
  const ip = clientIp(req.headers);
  const blocked = loginBlockedFor(ip);
  if (blocked) {
    return NextResponse.json({ ok: false, error: loginBlockedMessage(blocked) }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const { admin } = await readPlatformData();

  if (!(await adminPasswordRight(admin, String(body.password ?? "")))) {
    recordLoginFailure(ip);
    return NextResponse.json(
      { ok: false, error: "비밀번호가 올바르지 않습니다." },
      { status: 401 },
    );
  }
  clearLoginFailures(ip);

  if (body.action === "delete") {
    const id = String(body.id ?? "");
    if (id) await deleteInquiry(id);
    const inquiries = await readInquiries();
    return NextResponse.json({ ok: true, inquiries });
  }

  const inquiries = await readInquiries();
  return NextResponse.json({ ok: true, inquiries });
}
