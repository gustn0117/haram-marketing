"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isDay, isMonth, isTime, monthOf, todayKst } from "./calendar";
import { requireAdmin } from "./dal";
import { listHalls } from "./data";
import { SCHEDULE_KINDS, TOP_ROWS, TOP_SURFACES } from "./format";
import { blogPostTitle } from "./link-title";
import { HALL_PAGE } from "./shared";
import { addScheduleItem, readSchedule, removeScheduleItem, setScheduleStatus, updateScheduleItem, type ScheduleInput } from "./schedule-store";
import type { RankSurface, ScheduleKind, ScheduleStatus, TopRank } from "./types";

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
  /** 상단 노출 줄 (늘 3줄, 빈 줄은 저장하지 않음) */
  top: { keyword: string; surface: string; rank: string }[];
};

export type ScheduleFormState = { error: string; values: ScheduleFormValues | null };

const field = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();

/** 상단 노출 줄 — 검색어가 있는 줄만. 틀린 줄이 있으면 안내 글 */
function topsFrom(rows: ScheduleFormValues["top"]): { tops: TopRank[]; error: string } {
  const tops: TopRank[] = [];
  for (const row of rows) {
    if (!row.keyword) {
      if (row.rank) return { tops, error: "상단 노출 검색어를 입력해 주세요." };
      continue;
    }
    if (row.keyword.length > 30) return { tops, error: "상단 노출 검색어는 30자까지 쓸 수 있습니다." };
    if (!TOP_SURFACES.includes(row.surface as RankSurface)) return { tops, error: "상단 노출 영역을 골라 주세요." };
    const rank = row.rank ? Number(row.rank) : null;
    if (rank !== null && !(Number.isInteger(rank) && rank >= 1 && rank <= 99)) return { tops, error: "상단 노출 순위는 1 ~ 99 사이 숫자로 넣어 주세요." };
    // 같은 검색어 · 영역을 두 번 넣으면 처음 것만
    if (!tops.some((item) => item.keyword === row.keyword && item.surface === row.surface)) {
      tops.push({ keyword: row.keyword, surface: row.surface as RankSurface, rank });
    }
  }
  return { tops, error: "" };
}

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
    top: Array.from({ length: TOP_ROWS }, (_, i) => ({
      keyword: field(formData, `top_kw_${i}`).replace(/\s+/g, " "),
      surface: field(formData, `top_sf_${i}`) || "integrated",
      rank: field(formData, `top_rk_${i}`).replace(/위$/, "").trim(),
    })),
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
  const { tops, error: topError } = topsFrom(values.top);
  if (topError) return fail(topError);
  if (tops.length && !link) return fail("상단 노출은 결과 링크와 함께 넣어 주세요.");

  // 결과 글 제목 — 같은 링크면 전에 가져온 제목 그대로, 상단 노출을 넣었는데 제목이 없으면 네이버 블로그 글에서 가져옴
  const previous = values.id ? (await readSchedule()).find((item) => item.id === values.id) : undefined;
  let linkTitle = previous && previous.link === link ? previous.linkTitle : "";
  if (tops.length && link && !linkTitle) linkTitle = await blogPostTitle(link);

  const input: ScheduleInput = {
    hallId: values.hallId,
    date: values.date,
    time: values.time || null,
    kind: values.kind as ScheduleKind,
    title: values.title,
    note: values.note,
    link,
    linkTitle: link ? linkTitle : "",
    top: tops,
    status: values.status as ScheduleStatus,
  };
  try {
    if (values.id) {
      const updated = await updateScheduleItem(values.id, input, field(formData, "top_recheck") === "1");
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
