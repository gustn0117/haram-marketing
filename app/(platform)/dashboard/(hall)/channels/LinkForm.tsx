"use client";

import { useActionState, useRef, startTransition } from "react";
import { ChannelIcon } from "@/components/hall/art";
import { ButtonCta } from "@/components/LineCta";
import { CHANNEL_KINDS, CHANNEL_LABEL } from "@/lib/platform/format";
import { requestLink, type LinkState } from "@/lib/platform/hall-actions";

const initialState: LinkState = { error: "", done: "", seq: 0 };

/* 링크 등록 — 종류와 주소를 보내면 '확인 중'으로 들어가고, 하람이 확인한 뒤 숫자를 모읍니다.
   틀린 값이면 입력한 값을 그대로 두고 이유를 보여 주고(폼을 비우지 않음), 등록하면 주소 칸을 비웁니다. */
export default function LinkForm() {
  const [state, formAction, pending] = useActionState(requestLink, initialState);
  const form = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={form}
      action={formAction}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
      className="hp-card hp-form"
    >
      <fieldset className="hp-choice">
        <legend className="hp-form-label">종류</legend>
        <div className="hp-choice-list">
          {CHANNEL_KINDS.map((kind, i) => (
            <label key={kind} className="hp-choice-item">
              <input type="radio" name="kind" value={kind} defaultChecked={i === 0} />
              <span>
                <ChannelIcon kind={kind} size={32} />
                {CHANNEL_LABEL[kind]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="hp-form-field">
        <label htmlFor="channel-url" className="hp-form-label">
          주소
        </label>
        <div className="hp-form-inline">
          <input
            key={state.seq}
            id="channel-url"
            className="hp-input"
            name="url"
            type="text"
            inputMode="url"
            placeholder="https://"
            autoComplete="off"
            required
            aria-invalid={state.error ? true : undefined}
            aria-describedby="channel-form-msg"
          />
          <ButtonCta type="submit" disabled={pending}>
            {pending ? "등록하는 중…" : "링크 등록"}
          </ButtonCta>
        </div>
      </div>
      <p id="channel-form-msg" className={state.error ? "hp-form-error" : "hp-form-done"} aria-live="polite">
        {state.error || state.done}
      </p>
    </form>
  );
}
