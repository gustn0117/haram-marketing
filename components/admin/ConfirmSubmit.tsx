"use client";

import type { ReactNode } from "react";

/** 한 번 더 묻고 보내는 버튼 — 지우기처럼 되돌리기 어려운 처리에 씀 (JS 가 없으면 묻지 않고 보냄).
    formAction 을 주면 같은 폼 안에서 이 버튼만 다른 처리로 보냄 */
export default function ConfirmSubmit({
  message,
  className,
  formAction,
  children,
}: {
  message: string;
  className?: string;
  formAction?: (formData: FormData) => void | Promise<void>;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      className={className}
      formAction={formAction}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
