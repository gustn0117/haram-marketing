"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import { todayKst } from "@/lib/platform/calendar";
import { SCHEDULE_KINDS, SCHEDULE_KIND_LABEL, SCHEDULE_STATUS_LABEL, SURFACE_LABEL, TOP_ROWS, TOP_SURFACES, dayMonthLabel } from "@/lib/platform/format";
import { saveSchedule, type ScheduleFormState, type ScheduleFormValues } from "@/lib/platform/schedule-actions";
import type { ScheduleItem } from "@/lib/platform/types";

const initialState: ScheduleFormState = { error: "", values: null };

/** 상단 노출 줄 — 저장된 검색어 뒤에 빈 줄을 채워 늘 3줄 */
const topRows = (item: ScheduleItem | null): ScheduleFormValues["top"] =>
  Array.from({ length: TOP_ROWS }, (_, i) => {
    const row = item?.top[i];
    return row ? { keyword: row.keyword, surface: row.surface, rank: row.rank === null ? "" : String(row.rank) } : { keyword: "", surface: "integrated", rank: "" };
  });

/* 하람 화면 — 일정 넣기 · 고치기 칸. 확인과 저장은 서버(lib/platform/schedule-actions.ts)가 하고,
   틀린 값이 있으면 입력한 값을 그대로 두고 이유를 보여 줍니다. 웨딩홀 한 곳의 일정 탭이면(fixedHall) 웨딩홀 고르는 칸이 없습니다 */
export default function AdminScheduleForm({
  halls,
  fixedHall,
  item,
  defaults,
  view,
  cancelHref,
}: {
  halls: { id: string; name: string; active: boolean }[];
  fixedHall: string | null;
  item: ScheduleItem | null;
  defaults: { hallId: string; date: string };
  view: { month: string; hall: string; back: string };
  /** 고치기 취소 링크 (팝업에서는 없음) */
  cancelHref?: string;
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
          link: item.link,
          status: item.status,
          top: topRows(item),
        }
      : { id: "", hallId: defaults.hallId, date: defaults.date, time: "", kind: "blog", title: "", note: "", link: "", status: "planned", top: topRows(null) });
  // 로그인을 막은 웨딩홀은 고르는 칸에서 빼되, 고치는 일정이 그 웨딩홀 것이면 남겨 둠 (다른 웨딩홀로 옮겨지지 않게)
  const choices = halls.filter((hall) => hall.active || hall.id === values.hallId);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
      className="ad-form"
    >
      <input type="hidden" name="id" value={values.id} />
      <input type="hidden" name="viewMonth" value={view.month} />
      <input type="hidden" name="viewHall" value={view.hall} />
      <input type="hidden" name="back" value={view.back} />
      {fixedHall ? <input type="hidden" name="hallId" value={fixedHall} /> : null}
      <div className="ad-grid is-3">
        {fixedHall ? null : (
          <div className="ad-field">
            <label className="ad-label" htmlFor="s-hall">
              웨딩홀
            </label>
            <select id="s-hall" className="hp-input" name="hallId" defaultValue={values.hallId} required>
              {choices.map((hall) => (
                <option key={hall.id} value={hall.id}>
                  {hall.name}
                  {hall.active ? "" : " (로그인 중지)"}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="ad-field">
          <label className="ad-label" htmlFor="s-date">
            날짜
          </label>
          <input id="s-date" className="hp-input" name="date" type="date" defaultValue={values.date} required />
        </div>
        <div className="ad-field">
          <label className="ad-label" htmlFor="s-time">
            시간 (선택)
          </label>
          <input id="s-time" className="hp-input" name="time" type="time" defaultValue={values.time} />
        </div>
        <div className="ad-field">
          <label className="ad-label" htmlFor="s-kind">
            종류
          </label>
          <select id="s-kind" className="hp-input" name="kind" defaultValue={values.kind}>
            {SCHEDULE_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {SCHEDULE_KIND_LABEL[kind]}
              </option>
            ))}
          </select>
        </div>
        <div className="ad-field">
          <label className="ad-label" htmlFor="s-status">
            상태
          </label>
          <select id="s-status" className="hp-input" name="status" defaultValue={values.status}>
            <option value="planned">{SCHEDULE_STATUS_LABEL.planned}</option>
            <option value="done">{SCHEDULE_STATUS_LABEL.done}</option>
          </select>
        </div>
        <div className="ad-field is-wide">
          <label className="ad-label" htmlFor="s-title">
            제목
          </label>
          <input id="s-title" className="hp-input" name="title" defaultValue={values.title} maxLength={60} required />
        </div>
        <div className="ad-field is-wide">
          <label className="ad-label" htmlFor="s-note">
            웨딩홀에 보이는 설명 (선택)
          </label>
          <textarea id="s-note" className="hp-input" name="note" defaultValue={values.note} maxLength={300} rows={3} />
        </div>
        <div className="ad-field is-wide">
          <label className="ad-label" htmlFor="s-link">
            결과 링크 (선택)
          </label>
          <input
            id="s-link"
            className="hp-input"
            name="link"
            defaultValue={values.link}
            maxLength={300}
            placeholder="https://"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <fieldset className="ad-field is-wide ad-top">
          <legend className="ad-label">상단 노출 (선택)</legend>
          <div className="ad-top-head" aria-hidden="true">
            <span>검색어</span>
            <span>영역</span>
            <span>순위</span>
          </div>
          {values.top.map((row, i) => (
            <div key={i} className="ad-top-row">
              <input
                className="hp-input"
                name={`top_kw_${i}`}
                defaultValue={row.keyword}
                maxLength={30}
                autoComplete="off"
                aria-label={`상단 노출 검색어 ${i + 1}`}
              />
              <select className="hp-input" name={`top_sf_${i}`} defaultValue={row.surface} aria-label={`상단 노출 영역 ${i + 1}`}>
                {TOP_SURFACES.map((surface) => (
                  <option key={surface} value={surface}>
                    {SURFACE_LABEL[surface]}
                  </option>
                ))}
              </select>
              <input
                className="hp-input"
                name={`top_rk_${i}`}
                defaultValue={row.rank}
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={2}
                autoComplete="off"
                aria-label={`상단 노출 순위 ${i + 1}`}
              />
            </div>
          ))}
          {item?.topAt ? (
            <label className="ad-check-line">
              <input type="checkbox" name="top_recheck" value="1" />
              오늘 다시 확인 (마지막 확인 {dayMonthLabel(todayKst(Date.parse(item.topAt)))})
            </label>
          ) : null}
        </fieldset>
      </div>
      <p className="ad-error" role="alert" aria-live="assertive">
        {state.error}
      </p>
      <div className="ad-form-foot">
        <button type="submit" className="hp-btn is-dark" disabled={pending}>
          {pending ? "저장하는 중…" : item ? "고친 내용 저장" : "일정 넣기"}
        </button>
        {item && cancelHref ? (
          <Link href={cancelHref} className="hp-btn is-line" scroll={false}>
            고치기 취소
          </Link>
        ) : null}
      </div>
    </form>
  );
}
