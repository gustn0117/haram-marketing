"use client";

import { startTransition, useActionState, type ReactNode } from "react";
import { ButtonCta, CtaRow } from "@/components/LineCta";
import type { FormState } from "@/lib/platform/admin-actions";

const initialState: FormState = { error: "" };

/* 하람 관리 화면의 입력 폼 — 확인 · 저장은 서버(lib/platform/admin-actions.ts)가 하고, 맞으면 서버가 화면을 옮깁니다.
   틀린 값이 있으면 입력한 값을 그대로 둔 채(폼을 비우지 않음) 이유를 아래에 보여 줍니다. JS 가 없어도 그냥 폼으로 보내집니다. */
export default function AdminForm({
  action,
  submit,
  pendingLabel = "저장하는 중…",
  className = "",
  extra,
  children,
}: {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  submit: string;
  pendingLabel?: string;
  className?: string;
  /** 저장 버튼 옆 (취소 링크 등) */
  extra?: ReactNode;
  children: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
      className={`ad-form ${className}`.trim()}
    >
      {children}
      <p className="ad-error" role="alert" aria-live="assertive">
        {state.error}
      </p>
      <CtaRow stack={false} className="ad-form-foot">
        <ButtonCta type="submit" disabled={pending}>
          {pending ? pendingLabel : submit}
        </ButtonCta>
        {extra}
      </CtaRow>
    </form>
  );
}
