"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SCHEDULE_KINDS, SCHEDULE_KIND_LABEL, SCHEDULE_STATUS_LABEL } from "@/lib/platform/format";
import { saveSchedule, type ScheduleFormState, type ScheduleFormValues } from "@/lib/platform/schedule-actions";
import type { ScheduleItem } from "@/lib/platform/types";

const initialState: ScheduleFormState = { error: "", values: null };

/* 하람 화면 — 일정 넣기 · 고치기 칸. 확인과 저장은 서버(lib/platform/schedule-actions.ts)가 하고,
   틀린 값이 있으면 입력한 값을 그대로 두고 이유를 보여 줍니다 */
export default function AdminScheduleForm({
  halls,
  item,
  defaults,
  view,
  cancelHref,
}: {
  halls: { id: string; name: string; active: boolean }[];
  item: ScheduleItem | null;
  defaults: { hallId: string; date: string };
  view: { month: string; hall: string };
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState(saveSchedule, initialState);
  const values: ScheduleFormValues =
    state.values ??
    (item
      ? {
          id: item.id,
          hallId: item.hallId,
          date: item.date,
          time: item.time ?? "",
          kind: item.kind,
          title: item.title,
          note: item.note,
          status: item.status,
        }
      : { id: "", hallId: defaults.hallId, date: defaults.date, time: "", kind: "blog", title: "", note: "", status: "planned" });
  // 계약이 끝난 웨딩홀은 고르는 칸에서 빼되, 고치는 일정이 그 웨딩홀 것이면 남겨 둠 (다른 웨딩홀로 옮겨지지 않게)
  const choices = halls.filter((hall) => hall.active || hall.id === values.hallId);

  return (
    <form action={formAction} className="pf-form pf-schedule-form">
      <input type="hidden" name="id" value={values.id} />
      <input type="hidden" name="viewMonth" value={view.month} />
      <input type="hidden" name="viewHall" value={view.hall} />
      <div className="pf-form-grid">
        <label className="pf-field">
          <span>웨딩홀</span>
          <select name="hallId" defaultValue={values.hallId} required>
            {choices.map((hall) => (
              <option key={hall.id} value={hall.id}>
                {hall.name}
                {hall.active ? "" : " (계약 종료)"}
              </option>
            ))}
          </select>
        </label>
        <label className="pf-field">
          <span>날짜</span>
          <input name="date" type="date" defaultValue={values.date} required />
        </label>
        <label className="pf-field">
          <span>시간 (선택)</span>
          <input name="time" type="time" defaultValue={values.time} />
        </label>
        <label className="pf-field">
          <span>종류</span>
          <select name="kind" defaultValue={values.kind}>
            {SCHEDULE_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {SCHEDULE_KIND_LABEL[kind]}
              </option>
            ))}
          </select>
        </label>
        <label className="pf-field">
          <span>상태</span>
          <select name="status" defaultValue={values.status}>
            <option value="planned">{SCHEDULE_STATUS_LABEL.planned}</option>
            <option value="done">{SCHEDULE_STATUS_LABEL.done}</option>
          </select>
        </label>
        <label className="pf-field is-wide">
          <span>제목</span>
          <input name="title" defaultValue={values.title} maxLength={60} required placeholder="예: 홀 투어 후기 글" />
        </label>
        <label className="pf-field is-wide">
          <span>웨딩홀에 보이는 설명 (선택)</span>
          <textarea name="note" defaultValue={values.note} maxLength={300} rows={3} placeholder="예: 그랜드홀 · 채플홀, 3시간 정도 걸립니다." />
        </label>
      </div>
      <p className="pf-form-error" aria-live="polite">
        {state.error}
      </p>
      <div className="pf-form-actions">
        <button type="submit" className="pf-btn is-solid" disabled={pending}>
          {pending ? "저장하는 중…" : item ? "고친 내용 저장" : "일정 넣기"}
        </button>
        {item ? (
          <Link href={cancelHref} className="pf-btn">
            고치기 취소
          </Link>
        ) : null}
      </div>
    </form>
  );
}
