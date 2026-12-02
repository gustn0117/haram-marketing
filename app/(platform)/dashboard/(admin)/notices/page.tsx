import type { Metadata } from "next";
import Link from "next/link";
import AdminForm from "@/components/admin/AdminForm";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { AdminNotice, AdminTitle, Field, Panel, firstParam } from "@/components/admin/ui";
import { todayKst } from "@/lib/platform/calendar";
import { deleteNotice, endNotice, saveNotice } from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
import { noticeState } from "@/lib/platform/data";
import { dayMonthLabel } from "@/lib/platform/format";
import { readPlatformData } from "@/lib/platform/store";
import type { NoticeRecord } from "@/lib/platform/types";

export const metadata: Metadata = { title: "공지" };

const STATE = {
  active: { label: "보이는 중", className: "hp-status is-collecting" },
  scheduled: { label: "예정", className: "hp-status is-pending" },
  ended: { label: "내림", className: "hp-status" },
} as const;

/* 웨딩홀 화면 공지 — 모든 웨딩홀 또는 한 곳에, 기간을 정해 첫 화면 맨 위에 보입니다 (?edit= 고치기 · ?hall= 넣기 칸의 대상 미리 고르기) */
export default async function NoticesPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[]; edit?: string | string[]; hall?: string | string[] }>;
}) {
  await requireAdmin();
  const [query, data] = await Promise.all([searchParams, readPlatformData()]);
  const today = todayKst();
  const notices = [...data.notices].sort((a, b) => b.from.localeCompare(a.from) || b.createdAt.localeCompare(a.createdAt));
  const editing = notices.find((item) => item.id === firstParam(query.edit)) ?? null;
  const pickedHall = data.halls.find((hall) => hall.id === firstParam(query.hall))?.id ?? "all";
  const nameOf = (notice: NoticeRecord) => (notice.hallId ? (data.halls.find((hall) => hall.id === notice.hallId)?.name ?? "지운 웨딩홀") : "모든 웨딩홀");
  const keep = (notice: NoticeRecord) => (
    <>
      <input type="hidden" name="id" value={notice.id} />
      <input type="hidden" name="back" value="/dashboard/notices" />
    </>
  );

  return (
    <>
      <AdminTitle title="공지" lead="웨딩홀이 로그인하면 첫 화면 맨 위에 보이는 알림입니다. 기간이 끝나면 저절로 내려갑니다." />
      <AdminNotice code={query.notice} />

      <Panel id="notice-form" title={editing ? "공지 고치기" : "공지 올리기"}>
        <AdminForm
          key={editing?.id ?? "new"}
          action={saveNotice}
          submit={editing ? "공지 저장" : "공지 올리기"}
          extra={
            editing ? (
              <Link href="/dashboard/notices" className="hp-btn is-line" scroll={false}>
                고치기 취소
              </Link>
            ) : undefined
          }
        >
          <input type="hidden" name="id" value={editing?.id ?? ""} />
          <input type="hidden" name="back" value="/dashboard/notices" />
          <div className="ad-grid is-3">
            <Field label="보일 곳" htmlFor="n-target">
              <select id="n-target" className="hp-input" name="target" defaultValue={editing ? (editing.hallId ?? "all") : pickedHall}>
                <option value="all">모든 웨딩홀</option>
                {data.halls.map((hall) => (
                  <option key={hall.id} value={hall.id}>
                    {hall.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="보이기 시작" htmlFor="n-from" required>
              <input id="n-from" className="hp-input" name="from" type="date" defaultValue={editing?.from ?? today} required />
            </Field>
            <Field label="내리는 날" htmlFor="n-until" hint="비우면 직접 내릴 때까지">
              <input id="n-until" className="hp-input" name="until" type="date" defaultValue={editing?.until ?? ""} />
            </Field>
            <Field label="내용" htmlFor="n-text" wide required hint="200자까지. 웨딩홀 화면에 그대로 보입니다.">
              <textarea
                id="n-text"
                className="hp-input"
                name="text"
                rows={3}
                maxLength={200}
                required
                defaultValue={editing?.text ?? ""}
                placeholder="예: 12월 리포트는 1월 5일에 올립니다."
              />
            </Field>
          </div>
        </AdminForm>
      </Panel>

      <Panel title={`공지 ${notices.length}개`} flush>
        {notices.length ? (
          <ul className="ad-rows">
            {notices.map((notice) => {
              const state = noticeState(notice, today);
              return (
                <li key={notice.id} className={notice.id === editing?.id ? "ad-row is-editing" : "ad-row"}>
                  <div className="ad-row-main">
                    <p className="ad-row-title">
                      <span className="hp-tag is-dark">{nameOf(notice)}</span>
                      <span className={STATE[state].className}>
                        <i aria-hidden="true" />
                        {STATE[state].label}
                      </span>
                    </p>
                    <p className="ad-row-text">{notice.text}</p>
                    <p className="ad-row-meta">
                      {dayMonthLabel(notice.from)}부터 {notice.until ? `${dayMonthLabel(notice.until)}까지` : "직접 내릴 때까지"}
                    </p>
                  </div>
                  <div className="ad-row-actions">
                    <Link href={`/dashboard/notices?edit=${notice.id}#notice-form`} className="hp-btn is-line is-sm">
                      고치기
                    </Link>
                    {state !== "ended" ? (
                      <form action={endNotice}>
                        {keep(notice)}
                        <button type="submit" className="hp-btn is-line is-sm">
                          지금 내리기
                        </button>
                      </form>
                    ) : null}
                    <form action={deleteNotice}>
                      {keep(notice)}
                      <ConfirmSubmit className="hp-btn is-ghost is-sm" message="이 공지를 지울까요?">
                        지우기
                      </ConfirmSubmit>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="ad-empty-line is-pad">아직 올린 공지가 없습니다.</p>
        )}
      </Panel>
    </>
  );
}
