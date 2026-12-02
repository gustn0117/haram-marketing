import Link from "next/link";
import type { ReactNode } from "react";
import { WEEKDAYS, dayTitle, groupByDay, monthTitle, monthWeeks, shiftMonth, weekdayOf } from "@/lib/platform/calendar";
import { SCHEDULE_KIND_LABEL, SCHEDULE_STATUS_LABEL, SURFACE_LABEL, topRankLabel } from "@/lib/platform/format";
import type { ScheduleItem } from "@/lib/platform/types";
import { IconOut } from "@/components/hall/icons";

/* 마케팅 일정 달력 · 날짜별 목록 — 웨딩홀 화면(흰 바탕)과 하람 화면(어두운 바탕)이 함께 씁니다.
   색은 app/(platform)/schedule.css 가 바탕에 맞춰 정합니다. 종류마다 색 점이 있지만 이름도 늘 함께 둡니다. */

const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** 달 옮기기 — 이전 달 · 2026.12 · 다음 달 · 이번 달 */
export function MonthNav({ month, thisMonth, href }: { month: string; thisMonth: string; href: (month: string) => string }) {
  return (
    <nav className="sc-month" aria-label="달 옮기기">
      <Link href={href(shiftMonth(month, -1))} scroll={false} className="sc-month-btn" aria-label="이전 달">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m14.5 6-6 6 6 6" />
        </svg>
      </Link>
      <h2 className="sc-month-title">
        {month.slice(0, 4)}.{month.slice(5, 7)}
        <span className="sr-only"> ({monthTitle(month)})</span>
      </h2>
      <Link href={href(shiftMonth(month, 1))} scroll={false} className="sc-month-btn" aria-label="다음 달">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m9.5 6 6 6-6 6" />
        </svg>
      </Link>
      {month !== thisMonth ? (
        <Link href={href(thisMonth)} scroll={false} className="sc-month-today">
          이번 달
        </Link>
      ) : null}
    </nav>
  );
}

/** 한 달 달력 — 칸마다 그날 일정(넓은 화면은 제목, 좁은 화면은 색 점) */
export function MonthCalendar({
  month,
  today,
  items,
  dayHref,
  itemHref,
  prefix,
  max = 3,
}: {
  month: string;
  today: string;
  items: ScheduleItem[];
  /** 날짜를 누르면 갈 곳 (일정 없는 날은 dayHref 가 null 을 주면 글자만) */
  dayHref?: (day: string, count: number) => string | null;
  /** 일정을 누르면 갈 곳 */
  itemHref?: (item: ScheduleItem) => string;
  /** 일정 앞에 붙일 글자 (하람 화면: 웨딩홀 이름) */
  prefix?: (item: ScheduleItem) => string | null;
  max?: number;
}) {
  const byDay = new Map(groupByDay(items));
  return (
    <div className="sc-cal-wrap">
      <table className="sc-cal">
        <caption className="sr-only">{monthTitle(month)} 마케팅 일정 달력</caption>
        <thead>
          <tr>
            {WEEKDAYS.map((weekday, i) => (
              <th key={weekday} scope="col" className={cx(i === 0 && "is-sun", i === 6 && "is-sat")}>
                {weekday}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthWeeks(month).map((week) => (
            <tr key={week[0].day}>
              {week.map(({ day, inMonth }, i) => {
                const list = inMonth ? (byDay.get(day) ?? []) : [];
                const href = inMonth && dayHref ? dayHref(day, list.length) : null;
                const date = Number(day.slice(8, 10));
                return (
                  <td
                    key={day}
                    className={cx("sc-day", !inMonth && "is-out", day === today && "is-today", i === 0 && "is-sun", i === 6 && "is-sat")}
                  >
                    {href ? (
                      <a href={href} className="sc-date" aria-label={`${dayTitle(day)}${list.length ? `, 일정 ${list.length}개` : ""}`}>
                        {date}
                      </a>
                    ) : (
                      <span className="sc-date">
                        {date}
                        {inMonth && list.length ? <span className="sr-only">일 일정 {list.length}개</span> : null}
                      </span>
                    )}
                    {list.length ? (
                      <>
                        <ul className="sc-chips">
                          {list.slice(0, max).map((item) => {
                            const label = (
                              <>
                                <i className="sc-dot" aria-hidden="true" />
                                <span className="sr-only">{SCHEDULE_KIND_LABEL[item.kind]} </span>
                                {item.time ? <b>{item.time}</b> : null}
                                <span className="sc-chip-text">
                                  {prefix?.(item) ? `${prefix(item)} · ` : ""}
                                  {item.title}
                                </span>
                                {item.status === "done" ? <span className="sr-only"> (완료)</span> : null}
                              </>
                            );
                            return (
                              <li key={item.id} className={cx("sc-chip", `sc-k-${item.kind}`, item.status === "done" && "is-done")}>
                                {itemHref ? (
                                  <a href={itemHref(item)} title={item.title}>
                                    {label}
                                  </a>
                                ) : (
                                  <span title={item.title}>{label}</span>
                                )}
                              </li>
                            );
                          })}
                          {list.length > max ? <li className="sc-more">+{list.length - max}개</li> : null}
                        </ul>
                        <span className="sc-dots" aria-hidden="true">
                          {list.slice(0, 4).map((item) => (
                            <i key={item.id} className={cx(`sc-k-${item.kind}`, item.status === "done" && "is-done")} />
                          ))}
                        </span>
                      </>
                    ) : null}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 날짜별 목록 — 날짜 · 종류 · 시간 · 제목 · 설명 · 상태 (actions: 하람 화면의 고치기 · 완료 · 지우기) */
export function ScheduleAgenda({
  items,
  today,
  prefix,
  actions,
}: {
  items: ScheduleItem[];
  today: string;
  prefix?: (item: ScheduleItem) => string | null;
  actions?: (item: ScheduleItem) => ReactNode;
}) {
  return (
    <ol className="sc-agenda">
      {groupByDay(items).map(([day, list]) => (
        <li key={day} id={`d-${day}`} className={cx("sc-agenda-day", day === today && "is-today")}>
          <p className={cx("sc-agenda-date", weekdayOf(day) === 0 && "is-sun", weekdayOf(day) === 6 && "is-sat")}>
            <strong>{Number(day.slice(8, 10))}</strong>
            <span>{WEEKDAYS[weekdayOf(day)]}요일</span>
            {day === today ? <em>오늘</em> : null}
            <span className="sr-only">{dayTitle(day)}</span>
          </p>
          <ul className="sc-agenda-items">
            {list.map((item) => (
              <li key={item.id} id={`s-${item.id}`} className={cx("sc-item", `sc-k-${item.kind}`, item.status === "done" && "is-done")}>
                <span className="sc-kind">
                  <i className="sc-dot" aria-hidden="true" />
                  {SCHEDULE_KIND_LABEL[item.kind]}
                </span>
                <div className="sc-item-body">
                  <p className="sc-item-title">
                    {prefix?.(item) ? <span className="sc-item-hall">{prefix(item)}</span> : null}
                    {item.title}
                  </p>
                  {item.note ? <p className="sc-item-note">{item.note}</p> : null}
                  {item.top.length ? (
                    <p className="sc-item-top">
                      <span className="sc-top-badge">상단 노출</span>
                      {item.top.map((row) => (
                        <span key={`${row.surface}-${row.keyword}`} className="sc-top-kw">
                          {row.keyword}
                          <b>
                            {SURFACE_LABEL[row.surface]} {topRankLabel(row.rank)}
                          </b>
                        </span>
                      ))}
                    </p>
                  ) : null}
                  {item.link ? (
                    <a href={item.link} target="_blank" rel="noopener noreferrer" className="sc-item-link">
                      결과 보기
                      <IconOut />
                      <span className="sr-only">(새 창)</span>
                    </a>
                  ) : null}
                </div>
                <span className="sc-item-time">{item.time ?? ""}</span>
                <span className={cx("sc-state", item.status === "done" && "is-done")}>{SCHEDULE_STATUS_LABEL[item.status]}</span>
                {actions ? <div className="sc-item-actions">{actions(item)}</div> : null}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
