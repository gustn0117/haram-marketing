"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { services } from "@/lib/content";

/* 무료 진단 신청 양식 — 웨딩홀 플랫폼식 입력 칸 · 둥근 선택 단추 (스타일: app/(site)/site.css .hs-form)
   보내면 /api/inquiries 에 저장되고 홈페이지 문의 관리(/admin)에서 봅니다. */

const budgets = ["1천만원 이하", "1천–3천만원", "3천–1억원", "1억원 이상", "미정"];

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const [type, setType] = useState(services[0].title);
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
            <path d="m5 12.5 4.5 4.5L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h2>문의가 접수되었습니다</h2>
        <p>영업일 기준 1일 안에 남겨 주신 연락처로 연락드립니다.</p>
        <button type="button" onClick={() => setSent(false)} className="hs-btn is-line">
          새 문의 작성
        </button>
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
        <Field label="예상 예산" htmlFor="budget">
          <select id="budget" name="budget" className="hs-input">
            {budgets.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="hs-field" role="group" aria-labelledby="type-label">
        <span id="type-label">관심 서비스</span>
        <div className="hs-pills">
          {services.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => setType(s.title)}
              aria-pressed={type === s.title}
              className="hs-pill"
            >
              {s.title}
            </button>
          ))}
        </div>
        <input type="hidden" name="type" value={type} />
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

      <button type="submit" disabled={submitting} className="hs-btn is-dark is-lg is-block">
        {submitting ? "보내는 중…" : "문의 보내기"}
      </button>
    </form>
  );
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
