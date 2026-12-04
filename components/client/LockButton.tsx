"use client";

import { useState, type ReactNode } from "react";
import { CtaBody, ctaClass, type CtaLook } from "@/components/LineCta";

/** 잠그기 — 고객 전용 열람 쿠키를 지우고 홈으로. 내용은 children(없으면 '잠그기')
    look 을 주면 상자 없는 버튼(components/LineCta) 모양, 없으면 className 모양(견적서 머리말의 글자 · 아이콘 버튼) */
export default function ClientLockButton({
  className = "cl-lock",
  look,
  title,
  children,
}: {
  className?: string;
  look?: CtaLook;
  title?: string;
  children?: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const content = children ?? "잠그기";
  return (
    <button
      type="button"
      className={look ? ctaClass(look, className) : className}
      title={title}
      aria-label="잠그기"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/client-access", { method: "DELETE" }).catch(() => null);
        window.location.assign("/");
      }}
    >
      {look ? <CtaBody>{content}</CtaBody> : content}
    </button>
  );
}
