"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isDay, isMonth, isTime, monthOf, todayKst } from "./calendar";
import { requireAdmin } from "./dal";
import { listHalls } from "./data";
import { SCHEDULE_KINDS } from "./format";
import { HALL_PAGE } from "./shared";
import { addScheduleItem, removeScheduleItem, setScheduleStatus, updateScheduleItem, type ScheduleInput } from "./schedule-store";
import type { ScheduleKind, ScheduleStatus } from "./types";

/* 마케팅 일정 저장 · 완료 표시 · 지우기 — 하람 계정만 (처리마다 requireAdmin 으로 다시 확인).
   저장하면 /dashboard 아래 화면을 새로 그리고 일정 화면으로 돌아갑니다. JS 없이 폼만으로도 동작합니다. */

export type ScheduleFormValues = {
  id: string;
  hallId: string;
  date: string;
  time: string;
  kind: string;
  title: string;
  note: string;
  link: string;
  status: string;
};

export type ScheduleFormState = { error: string; values: ScheduleFormValues | null };

const field = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();

/** 결과 링크 — http(s)로 시작하고 점이 있는 300자 안 주소 */
function webLink(url: string) {
  if (url.length > 300) return false;
  try {
    const parsed = new URL(url);
    return /^https?:$/.test(parsed.protocol) && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

/** 처리 뒤 돌아갈 화면 — 전체 일정(/dashboard/calendar) · 웨딩홀 한 곳의 일정 탭 · 고객 화면 미리보기(개요 · 마케팅 일정).
   보던 달과 웨딩홀 거르기를 그대로, 고객 화면이면 t(시각)를 붙여 편집 팝업이 닫히게 */
function backTo(formData: FormData, month: string, notice: string) {
  const base = field(formData, "back");
  const path = /^\/dashboard(\/[a-z0-9-]+){0,3}$/.test(base) ? base : "/dashboard/calendar";
  const params = new URLSearchParams(path === "/dashboard" ? {} : { m: month });
  const hall = field(formData, "viewHall");
  if (/^[a-z0-9-]{1,40}$/.test(hall)) params.set("hall", hall);
  params.set("notice", notice);
  if (HALL_PAGE.test(path)) params.set("t", Date.now().toString(36));
  return `${path}?${params}`;
}

const viewMonth = (formData: FormData) => {
  const month = field(formData, "viewMonth");
  return isMonth(month) ? month : monthOf(todayKst());
};

export async function saveSchedule(_previous: ScheduleFormState, formData: FormData): Promise<ScheduleFormState> {
  await requireAdmin();
  const values: ScheduleFormValues = {
    id: field(formData, "id"),
    hallId: field(formData, "hallId"),
    date: field(formData, "date"),
    time: field(formData, "time"),
    kind: field(formData, "kind"),
    title: field(formData, "title").replace(/\s+/g, " "),
    note: field(formData, "note"),
    link: field(formData, "link"),
    status: field(formData, "status") || "planned",
  };
  // 'https://' 를 빼고 넣어도 받아 줌
  const link = values.link && !/^https?:\/\//i.test(values.link) ? `https://${values.link}` : values.link;
  const fail = (error: string): ScheduleFormState => ({ error, values });

  const halls = await listHalls();
  if (!halls.some((hall) => hall.id === values.hallId)) return fail("웨딩홀을 골라 주세요.");
  if (!isDay(values.date)) return fail("날짜를 확인해 주세요.");
  if (values.time && !isTime(values.time)) return fail("시간을 확인해 주세요.");
  if (!SCHEDULE_KINDS.includes(values.kind as ScheduleKind)) return fail("종류를 골라 주세요.");
  if (!values.title) return fail("제목을 입력해 주세요.");
  if (values.title.length > 60) return fail("제목은 60자까지 쓸 수 있습니다.");
  if (values.note.length > 300) return fail("설명은 300자까지 쓸 수 있습니다.");
  if (values.status !== "planned" && values.status !== "done") return fail("상태를 골라 주세요.");
  if (link && !webLink(link)) return fail("결과 링크를 확인해 주세요.");

  const input: ScheduleInput = {
    hallId: values.hallId,
    date: values.date,
    time: values.time || null,
    kind: values.kind as ScheduleKind,
    title: values.title,
    note: values.note,
    link,
    status: values.status as ScheduleStatus,
  };
  try {
    if (values.id) {
      const updated = await updateScheduleItem(values.id, input);
      if (!updated) return fail("고칠 일정을 찾지 못했습니다. 이미 지워졌을 수 있습니다.");
    } else {
      await addScheduleItem(input);
    }
  } catch (error) {
    console.error("[schedule] 저장하지 못했습니다", error);
    return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  }

  revalidatePath("/dashboard", "layout");
  redirect(backTo(formData, monthOf(values.date), values.id ? "updated" : "added"));
}

/** 예정 ↔ 완료 (status = 바꿀 상태) */
export async function toggleScheduleDone(formData: FormData) {
  await requireAdmin();
  const status: ScheduleStatus = field(formData, "status") === "done" ? "done" : "planned";
  let notice = status === "done" ? "done" : "reopened";
  try {
    if (!(await setScheduleStatus(field(formData, "id"), status))) notice = "missing";
  } catch (error) {
    console.error("[schedule] 상태를 바꾸지 못했습니다", error);
    notice = "failed";
  }
  revalidatePath("/dashboard", "layout");
  redirect(backTo(formData, viewMonth(formData), notice));
}

export async function deleteSchedule(formData: FormData) {
  await requireAdmin();
  let notice = "deleted";
  try {
    if (!(await removeScheduleItem(field(formData, "id")))) notice = "missing";
  } catch (error) {
    console.error("[schedule] 지우지 못했습니다", error);
    notice = "failed";
  }
  revalidatePath("/dashboard", "layout");
  redirect(backTo(formData, viewMonth(formData), notice));
}
