"use client";

import type { ReactNode } from "react";

/** 한 번 더 묻고 보내는 버튼 — 지우기처럼 되돌리기 어려운 처리에 씀 (JS 가 없으면 묻지 않고 보냄) */
export default function ConfirmSubmit({ message, className, children }: { message: string; className?: string; children: ReactNode }) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
