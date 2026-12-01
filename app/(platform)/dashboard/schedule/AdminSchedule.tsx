import Link from "next/link";
import ConfirmSubmit from "@/components/platform/ConfirmSubmit";
import { PageHead, Panel } from "@/components/platform/ui";
import { MonthCalendar, MonthNav, ScheduleAgenda } from "@/components/schedule/Calendar";
import { isDay, isMonth, monthOf, monthTitle, todayKst } from "@/lib/platform/calendar";
import { requireAdmin } from "@/lib/platform/dal";
import { getScheduleItem, listHalls, listMonthSchedule } from "@/lib/platform/data";
import { deleteSchedule, toggleScheduleDone } from "@/lib/platform/schedule-actions";
import type { ScheduleItem } from "@/lib/platform/types";
import AdminScheduleForm from "./AdminScheduleForm";
import { first, type ScheduleQuery } from "./HallSchedule";

/** 처리 뒤 위에 잠깐 보이는 안내 (?notice=) */
const NOTICE: Record<string, string> = {
  added: "일정을 넣었습니다. 웨딩홀 화면에 바로 보입니다.",
  updated: "일정을 고쳤습니다.",
  done: "완료로 표시했습니다.",
  reopened: "예정으로 되돌렸습니다.",
  deleted: "일정을 지웠습니다.",
  missing: "그 일정을 찾지 못했습니다. 이미 지워졌을 수 있습니다.",
  failed: "처리하지 못했습니다. 잠시 뒤 다시 해 주세요.",
};

/* 하람 화면 — 모든 웨딩홀의 마케팅 일정 넣기 · 고치기 · 완료 표시 · 지우기
   ?m= 달 · ?hall= 웨딩홀 거르기 · ?d= 달력에서 누른 날(추가 칸에 채움) · ?edit= 고칠 일정 */
export default async function AdminSchedule({ query }: { query: ScheduleQuery }) {
  await requireAdmin();
  const halls = await listHalls();
  const today = todayKst();
  const thisMonth = monthOf(today);
  const asked = first(query.m);
  const month = isMonth(asked) ? asked : thisMonth;
  const hall = halls.find((item) => item.id === first(query.hall)) ?? null;
  const editId = first(query.edit);
  const editing = editId ? await getScheduleItem(editId) : null;
  const picked = first(query.d);
  const items = await listMonthSchedule(month, hall?.id);
  const notice = NOTICE[first(query.notice) ?? ""];
  const nameOf = (item: ScheduleItem) => halls.find((row) => row.id === item.hallId)?.name ?? item.hallId;
  const defaultHall = hall?.status === "active" ? hall.id : (halls.find((row) => row.status === "active")?.id ?? "");
  const defaultDate = isDay(picked) && monthOf(picked) === month ? picked : month === thisMonth ? today : `${month}-01`;

  /** 지금 보는 달 · 웨딩홀에서 몇 개만 바꾼 주소 */
  const href = (patch: { m?: string; hall?: string | null; d?: string | null; edit?: string | null }) => {
    const next = { m: month, hall: hall?.id ?? null, d: null, edit: null, ...patch };
    const params = new URLSearchParams();
    if (next.m !== thisMonth) params.set("m", next.m);
    if (next.hall) params.set("hall", next.hall);
    if (next.d) params.set("d", next.d);
    if (next.edit) params.set("edit", next.edit);
    const text = params.toString();
    return text ? `/dashboard/schedule?${text}` : "/dashboard/schedule";
  };

  /** 완료 표시 · 지우기 폼이 같이 보내는 값 — 처리 뒤 같은 달 · 같은 웨딩홀로 돌아옴 */
  const keep = (item: ScheduleItem) => (
    <>
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="viewMonth" value={month} />
      <input type="hidden" name="viewHall" value={hall?.id ?? ""} />
    </>
  );

  return (
    <>
      <PageHead
        title="마케팅 일정"
        lead="웨딩홀마다 일정을 넣으면 그 웨딩홀이 로그인해서 달력으로 봅니다. 설명까지 웨딩홀 화면에 그대로 보입니다."
        aside={
          notice ? (
            <span role="status" className="pf-notice">
              {notice}
            </span>
          ) : null
        }
      />

      <nav className="pf-tabs" aria-label="웨딩홀 거르기">
        <Link href={href({ hall: null })} aria-current={hall ? undefined : "page"}>
          전체
        </Link>
        {halls.map((item) => (
          <Link key={item.id} href={href({ hall: item.id })} aria-current={hall?.id === item.id ? "page" : undefined}>
            {item.name}
            {item.status === "paused" ? <small>계약 종료</small> : null}
          </Link>
        ))}
      </nav>

      <Panel
        id="schedule-form"
        title={editing ? "일정 고치기" : "일정 넣기"}
        note={editing ? `${nameOf(editing)} · ${editing.date}` : "아래 달력에서 날짜를 누르면 그 날짜로 채워집니다."}
      >
        <AdminScheduleForm
          key={editing?.id ?? `new-${defaultDate}-${defaultHall}`}
          halls={halls.map((item) => ({ id: item.id, name: item.name, active: item.status === "active" }))}
          item={editing}
          defaults={{ hallId: defaultHall, date: defaultDate }}
          view={{ month, hall: hall?.id ?? "" }}
          cancelHref={href({})}
        />
      </Panel>

      <Panel title={`${monthTitle(month)} 달력`} note={hall ? hall.name : "모든 웨딩홀 · 일정 앞은 웨딩홀 이름"}>
        <MonthNav month={month} thisMonth={thisMonth} href={(target) => href({ m: target })} />
        <MonthCalendar
          month={month}
          today={today}
          items={items}
          dayHref={(day) => `${href({ d: day })}#schedule-form`}
          itemHref={(item) => `${href({ edit: item.id })}#schedule-form`}
          prefix={hall ? undefined : nameOf}
        />
      </Panel>

      <Panel title={`${Number(month.slice(5, 7))}월 일정 ${items.length}개`} note="고치기 · 완료 표시 · 지우기">
        {items.length ? (
          <ScheduleAgenda
            items={items}
            today={today}
            prefix={hall ? undefined : nameOf}
            actions={(item) => (
              <>
                <Link href={`${href({ edit: item.id })}#schedule-form`} className="pf-btn is-sm">
                  고치기
                </Link>
                <form action={toggleScheduleDone}>
                  {keep(item)}
                  <input type="hidden" name="status" value={item.status === "done" ? "planned" : "done"} />
                  <button type="submit" className="pf-btn is-sm">
                    {item.status === "done" ? "예정으로" : "완료 표시"}
                  </button>
                </form>
                <form action={deleteSchedule}>
                  {keep(item)}
                  <ConfirmSubmit className="pf-btn is-sm is-danger" message={`‘${item.title}’ 일정을 지울까요?`}>
                    지우기
                  </ConfirmSubmit>
                </form>
              </>
            )}
          />
        ) : (
          <p className="pf-empty">이 달에는 일정이 없습니다. 위에서 넣어 주세요.</p>
        )}
      </Panel>
    </>
  );
}
