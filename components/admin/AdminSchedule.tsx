import Link from "next/link";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ButtonCta, CtaRow, TextCta } from "@/components/LineCta";
import { AdminNotice, Panel, firstParam } from "@/components/admin/ui";
import { MonthCalendar, MonthNav, ScheduleAgenda } from "@/components/schedule/Calendar";
import { isDay, isMonth, monthOf, monthTitle, todayKst } from "@/lib/platform/calendar";
import { requireAdmin } from "@/lib/platform/dal";
import { getScheduleItem, listHalls, listMonthSchedule } from "@/lib/platform/data";
import { deleteSchedule, toggleScheduleDone } from "@/lib/platform/schedule-actions";
import type { ScheduleItem } from "@/lib/platform/types";
import AdminScheduleForm from "./AdminScheduleForm";

export type ScheduleQuery = {
  m?: string | string[];
  hall?: string | string[];
  d?: string | string[];
  edit?: string | string[];
  notice?: string | string[];
};

/* 하람 화면 — 마케팅 일정 넣기 · 고치기 · 완료 표시 · 지우기.
   base 주소 하나로 두 곳에서 씁니다: 전체 일정(/dashboard/calendar, 웨딩홀 거르기 ?hall=) · 웨딩홀 한 곳의 일정 탭(fixedHall).
   ?m= 달 · ?d= 달력에서 누른 날(넣기 칸에 채움) · ?edit= 고칠 일정 */
export default async function AdminSchedule({ query, base, fixedHall = null }: { query: ScheduleQuery; base: string; fixedHall?: string | null }) {
  await requireAdmin();
  const halls = await listHalls();
  const today = todayKst();
  const thisMonth = monthOf(today);
  const asked = firstParam(query.m);
  const month = isMonth(asked) ? asked : thisMonth;
  const hall = halls.find((item) => item.id === (fixedHall ?? firstParam(query.hall))) ?? null;
  const editId = firstParam(query.edit);
  const found = editId ? await getScheduleItem(editId) : null;
  const editing = found && (!fixedHall || found.hallId === fixedHall) ? found : null;
  const picked = firstParam(query.d);
  const items = await listMonthSchedule(month, hall?.id);
  const nameOf = (item: ScheduleItem) => halls.find((row) => row.id === item.hallId)?.name ?? item.hallId;
  const defaultHall = hall?.status === "active" ? hall.id : (halls.find((row) => row.status === "active")?.id ?? "");
  const defaultDate = isDay(picked) && monthOf(picked) === month ? picked : month === thisMonth ? today : `${month}-01`;
  const prefix = fixedHall || hall ? undefined : nameOf;

  /** 지금 보는 달 · 웨딩홀에서 몇 개만 바꾼 주소 */
  const href = (patch: { m?: string; hall?: string | null; d?: string | null; edit?: string | null }) => {
    const next = { m: month, hall: fixedHall ? null : (hall?.id ?? null), d: null, edit: null, ...patch };
    const params = new URLSearchParams();
    if (next.m !== thisMonth) params.set("m", next.m);
    if (next.hall && !fixedHall) params.set("hall", next.hall);
    if (next.d) params.set("d", next.d);
    if (next.edit) params.set("edit", next.edit);
    const text = params.toString();
    return text ? `${base}?${text}` : base;
  };

  /** 완료 표시 · 지우기 폼이 같이 보내는 값 — 처리 뒤 같은 달 · 같은 웨딩홀로 돌아옴 */
  const keep = (item: ScheduleItem) => (
    <>
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="viewMonth" value={month} />
      <input type="hidden" name="viewHall" value={fixedHall ? "" : (hall?.id ?? "")} />
      <input type="hidden" name="back" value={base} />
    </>
  );

  return (
    <>
      <AdminNotice code={query.notice} />

      {fixedHall ? null : (
        <nav className="hp-tabs ad-hall-filter" aria-label="웨딩홀 거르기">
          <Link href={href({ hall: null })} aria-current={hall ? undefined : "true"} scroll={false}>
            전체
          </Link>
          {halls.map((item) => (
            <Link key={item.id} href={href({ hall: item.id })} aria-current={hall?.id === item.id ? "true" : undefined} scroll={false}>
              {item.name}
              {item.status === "paused" ? <small>중지</small> : null}
            </Link>
          ))}
        </nav>
      )}

      <Panel
        id="schedule-form"
        title={editing ? "일정 고치기" : "일정 넣기"}
        note={editing ? `${nameOf(editing)} · ${editing.date}` : undefined}
      >
        <AdminScheduleForm
          key={editing?.id ?? `new-${defaultDate}-${defaultHall}`}
          halls={halls.map((item) => ({ id: item.id, name: item.name, active: item.status === "active" }))}
          fixedHall={fixedHall}
          item={editing}
          defaults={{ hallId: fixedHall ?? defaultHall, date: defaultDate }}
          view={{ month, hall: fixedHall ? "" : (hall?.id ?? ""), back: base }}
          cancelHref={href({})}
        />
      </Panel>

      <Panel title={`${monthTitle(month)} 달력`} note={hall ? hall.name : "모든 웨딩홀"}>
        <div className="hp-cal ad-cal">
          <MonthNav month={month} thisMonth={thisMonth} href={(target) => href({ m: target })} />
          <MonthCalendar
            month={month}
            today={today}
            items={items}
            dayHref={(day) => `${href({ d: day })}#schedule-form`}
            itemHref={(item) => `${href({ edit: item.id })}#schedule-form`}
            prefix={prefix}
          />
        </div>
      </Panel>

      <Panel title={`${Number(month.slice(5, 7))}월 일정 ${items.length}개`}>
        {items.length ? (
          <ScheduleAgenda
            items={items}
            today={today}
            prefix={prefix}
            actions={(item) => (
              <CtaRow stack={false} align="end">
                <TextCta href={`${href({ edit: item.id })}#schedule-form`} scroll={false} kind="secondary" size="sm">
                  고치기
                </TextCta>
                <form action={toggleScheduleDone}>
                  {keep(item)}
                  <input type="hidden" name="status" value={item.status === "done" ? "planned" : "done"} />
                  <ButtonCta type="submit" kind="secondary" size="sm">
                    {item.status === "done" ? "예정으로" : "완료 표시"}
                  </ButtonCta>
                </form>
                <form action={deleteSchedule}>
                  {keep(item)}
                  <ConfirmSubmit look={{ kind: "secondary", size: "sm" }} message={`‘${item.title}’ 일정을 지울까요?`}>
                    지우기
                  </ConfirmSubmit>
                </form>
              </CtaRow>
            )}
          />
        ) : (
          <p className="ad-empty-line">이 달에는 일정이 없습니다.</p>
        )}
      </Panel>
    </>
  );
}
