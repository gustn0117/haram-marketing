"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { services } from "@/lib/content";
import { ServiceIcon } from "@/components/ServiceIcons";
import { ButtonCta } from "@/components/LineCta";

/* 무료 진단 신청 양식 (스타일: app/(site)/site.css .hs-form · .hs-choice · .hs-chip)
   보내면 /api/inquiries 에 저장되고 홈페이지 문의 관리(/admin)에서 봅니다.

   고르는 칸도 상자 없이 — 하온(haonlabs.com) 문의 양식과 같은 방식
   · 관심 서비스(여러 개 중 하나): 가는 선으로 나눈 줄. 고른 줄은 왼쪽 대표색 3px 막대 + 오른쪽 16px 동그라미 점
     (3px 막대는 「지금 고른 것」 표시라서 남김 — 누르는 것의 밑줄은 1.5px 까지, components/LineCta 주석)
   · 예상 예산(짧은 선택지): 글자 앞 동그라미 점. 고르면 점이 차고 글자가 대표색. 글자 굵기는 그대로(폭이 흔들리지 않게)
   · 둘 다 고르지 않아도 됨 — 한 번 더 누르면 풀림. 고른 상태는 aria-pressed 로도 알림
   · 보내기 · 새 문의 작성은 상자 없는 버튼(ButtonCta). 보내는 중에는 회색으로 가라앉고 화살표가 멈춤
   글자를 쓰는 칸(이름 · 연락처 · 내용)은 하온처럼 테두리 칸 그대로 */

const budgets = ["1천만원 이하", "1천–3천만원", "3천–1억원", "1억원 이상", "미정"];

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const [type, setType] = useState("");
  const [budget, setBudget] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    const form = e.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "전송에 실패했습니다.");
      }
      form.reset();
      setType("");
      setBudget("");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "전송 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="hs-sent" role="status">
        <span className="hs-sent-mark">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h2>문의가 접수되었습니다</h2>
        <p>영업일 기준 1일 안에 남겨 주신 연락처로 연락드립니다.</p>
        <div className="hs-sent-actions">
          <ButtonCta kind="secondary" onClick={() => setSent(false)}>
            새 문의 작성
          </ButtonCta>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="hs-form">
      <h2>무료 진단 신청</h2>
      <div className="hs-form-row">
        <Field label="담당자명" htmlFor="name" required>
          <input id="name" name="name" required placeholder="홍길동" className="hs-input" autoComplete="name" />
        </Field>
        <Field label="예식장 · 업체명" htmlFor="company">
          <input id="company" name="company" placeholder="선택" className="hs-input" autoComplete="organization" />
        </Field>
        <Field label="연락처" htmlFor="phone" required>
          <input id="phone" name="phone" required placeholder="010-0000-0000" className="hs-input" type="tel" autoComplete="tel" />
        </Field>
      </div>

      <div className="hs-field" role="group" aria-labelledby="type-label">
        <span id="type-label">관심 서비스</span>
        <div className="hs-choice-list">
          {services.map((s) => {
            const on = type === s.title;
            return (
              <button key={s.id} type="button" className="hs-choice" aria-pressed={on} onClick={() => setType(on ? "" : s.title)}>
                <ServiceIcon id={s.id} variant="static" className="hs-choice-icon" />
                <span className="hs-choice-label">{s.title}</span>
                <RadioDot />
              </button>
            );
          })}
        </div>
        <input type="hidden" name="type" value={type} />
      </div>

      <div className="hs-field" role="group" aria-labelledby="budget-label">
        <span id="budget-label">예상 예산</span>
        <div className="hs-chips">
          {budgets.map((b) => {
            const on = budget === b;
            return (
              <button key={b} type="button" className="hs-chip" aria-pressed={on} onClick={() => setBudget(on ? "" : b)}>
                <RadioDot />
                {b}
              </button>
            );
          })}
        </div>
        <input type="hidden" name="budget" value={budget} />
      </div>

      <Field label="문의 내용" htmlFor="message" required>
        <textarea
          id="message"
          name="message"
          rows={6}
          required
          placeholder="예식장 위치 · 규모, 지금 마케팅 상황, 원하시는 방향을 적어 주세요."
          className="hs-input"
        />
      </Field>

      {error ? (
        <p className="hs-form-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="hs-form-submit">
        <ButtonCta type="submit" size="lg" disabled={submitting}>
          {submitting ? "보내는 중" : "문의 보내기"}
        </ButtonCta>
      </div>
    </form>
  );
}

/** 고름 표시 — 지름 16px 동그라미. 고르면(부모 aria-pressed) 대표색 점이 참 */
function RadioDot() {
  return <span className="hs-dot" aria-hidden="true" />;
}

function Field({ label, htmlFor, required = false, children }: { label: string; htmlFor: string; required?: boolean; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="hs-field">
      <span>
        {label}
        {required ? <i aria-hidden="true">*</i> : null}
      </span>
      {children}
    </label>
  );
}
