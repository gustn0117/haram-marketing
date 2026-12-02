import { EditBar, ScheduleAdd, ScheduleItemTools, TargetsEdit } from "@/components/edit/tools";
import { EmptyState, FilterRow, PageTitle, ProgressGrid, Section } from "@/components/hall/ui";
import { MonthCalendar, MonthNav, ScheduleAgenda } from "@/components/schedule/Calendar";
import { isMonth, monthOf, monthTitle, todayKst } from "@/lib/platform/calendar";
import { getHallRecord, getMonthProgress, getMonthSchedule } from "@/lib/platform/data";
import { progressTotal } from "@/lib/platform/progress";
import { SCHEDULE_KINDS, SCHEDULE_KIND_LABEL } from "@/lib/platform/format";

export type ScheduleQuery = {
  m?: string | string[];
  kind?: string | string[];
  hall?: string | string[];
  d?: string | string[];
  edit?: string | string[];
  notice?: string | string[];
};

export const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/* 웨딩홀 화면 — 하람이 넣은 자기 웨딩홀 마케팅 일정 (?m=YYYY-MM 달 · ?kind= 종류). 보기만 합니다 */
export default async function HallSchedule({ hallId, query, preview = false }: { hallId: string; query: ScheduleQuery; preview?: boolean }) {
  const today = todayKst();
  const thisMonth = monthOf(today);
  const asked = first(query.m);
  const month = isMonth(asked) ? asked : thisMonth;
  const kind = SCHEDULE_KINDS.find((item) => item === first(query.kind)) ?? null;
  const [items, progress] = await Promise.all([getMonthSchedule(hallId, month), getMonthProgress(hallId, month)]);
  const progressSum = progressTotal(progress);
  // 하람 계정의 '고객 화면으로 보기'일 때만 편집 버튼
  const record = preview ? await getHallRecord(hallId) : null;
  const ref = record ? { id: record.id, name: record.name } : null;
  const shown = kind ? items.filter((item) => item.kind === kind) : items;
  const kinds = SCHEDULE_KINDS.filter((item) => items.some((row) => row.kind === item));
  const done = shown.filter((item) => item.status === "done").length;

  /** 지금 고른 값에서 몇 개만 바꾼 주소 — 이번 달 · 전체는 주소에서 뺌 */
  const href = (patch: { m?: string; kind?: string | null }) => {
    const params = new URLSearchParams();
    const nextMonth = patch.m ?? month;
    const nextKind = patch.kind === undefined ? kind : patch.kind;
    if (nextMonth !== thisMonth) params.set("m", nextMonth);
    if (nextKind) params.set("kind", nextKind);
    const text = params.toString();
    return text ? `/dashboard/schedule?${text}` : "/dashboard/schedule";
  };

  return (
    <>
      <PageTitle title="마케팅 일정" count={`${monthTitle(month)} ${items.length}개`} />
      {record && ref ? (
        <EditBar>
          <ScheduleAdd hall={ref} back="/dashboard/schedule" date={month === thisMonth ? today : `${month}-01`} />
          <TargetsEdit hall={record} back="/dashboard/schedule" />
        </EditBar>
      ) : null}

      {progress.length ? (
        <Section title={`${Number(month.slice(5, 7))}월 진행`} note={`완료 ${progressSum.done} / ${progressSum.target}건`} className="is-tight">
          <ProgressGrid rows={progress} />
        </Section>
      ) : null}

      {kinds.length > 1 ? (
        <div className="hp-filter">
          <FilterRow
            label="종류"
            options={[
              {
                href: href({ kind: null }),
                label: (
                  <>
                    전체<small>{items.length}</small>
                  </>
                ),
                current: !kind,
              },
              ...kinds.map((item) => ({
                href: href({ kind: item }),
                label: (
                  <>
                    <i className={`sc-dot sc-k-${item}`} aria-hidden="true" />
                    {SCHEDULE_KIND_LABEL[item]}
                    <small>{items.filter((row) => row.kind === item).length}</small>
                  </>
                ),
                current: kind === item,
              })),
            ]}
          />
        </div>
      ) : null}

      <div className="hp-cal">
        <MonthNav month={month} thisMonth={thisMonth} href={(target) => href({ m: target })} />
        <MonthCalendar
          month={month}
          today={today}
          items={shown}
          dayHref={(day, count) => (count ? `#d-${day}` : null)}
          itemHref={(item) => `#s-${item.id}`}
        />
      </div>

      <section className="hp-section is-tight" aria-labelledby="sc-list-title">
        <div className="hp-section-head">
          <div>
            <h2 id="sc-list-title">{Number(month.slice(5, 7))}월 일정</h2>
            <p>
              {shown.length}개{done ? ` · 완료 ${done}개` : ""}
            </p>
          </div>
        </div>
        {shown.length ? (
          <ScheduleAgenda items={shown} today={today} actions={ref ? (item) => <ScheduleItemTools hall={ref} item={item} back="/dashboard/schedule" /> : undefined} />
        ) : (
          <EmptyState>
            {kind ? `이 달에는 ${SCHEDULE_KIND_LABEL[kind]} 일정이 없습니다.` : "이 달에는 일정이 없습니다."}
          </EmptyState>
        )}
      </section>
    </>
  );
}
