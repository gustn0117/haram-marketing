"use client";

import type { ReactNode } from "react";
import { CtaBody, ctaClass, type CtaLook } from "@/components/LineCta";

/** 한 번 더 묻고 보내는 버튼 — 지우기처럼 되돌리기 어려운 처리에 씀 (JS 가 없으면 묻지 않고 보냄).
    formAction 을 주면 같은 폼 안에서 이 버튼만 다른 처리로 보냄.
    look 을 주면 상자 없는 버튼(components/LineCta) 모양, 없으면 className 모양(편집 도구의 아이콘 단추) */
export default function ConfirmSubmit({
  message,
  className,
  look,
  arrow,
  formAction,
  children,
}: {
  message: string;
  className?: string;
  look?: CtaLook;
  /** 주 행동 화살표 — 기본은 주 행동(primary)에만 */
  arrow?: boolean;
  formAction?: (formData: FormData) => void | Promise<void>;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      className={look ? ctaClass(look, className) : className}
      formAction={formAction}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {look ? <CtaBody arrow={arrow ?? (look.kind ?? "primary") === "primary"}>{children}</CtaBody> : children}
    </button>
  );
}
