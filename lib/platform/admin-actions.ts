"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_ACCOUNT, adminPasswordRight } from "./accounts";
import { isDay, isMonth, todayKst } from "./calendar";
import { requireAdmin } from "./dal";
import { LOGO_MAX_BYTES, REPORT_MAX_BYTES, isPdf, removeLogo, removeStored, saveLogo, savePhoto, saveReportFile } from "./files";
import { CHANNEL_DEFAULT_NAME, CHANNEL_KINDS, CHANNEL_METRICS, CHANNEL_STATUSES, HALL_MENUS, RANK_SURFACES, TARGET_KINDS, rankFeedTokens } from "./format";
import { LOGIN_ID, LOGIN_ID_RULE, hashPassword, passwordProblem } from "./password";
import { removeHallSchedule } from "./schedule-store";
import { createSession } from "./session";
import { newHallSettings } from "./settings";
import { HALL_PAGE, PREVIEW_COOKIE } from "./shared";
import { mutate, newId, readPlatformData } from "./store";
import type { ChannelKind, ChannelStatus, DataMode, HallRecord, HallSettings, PlatformData, RankSurface } from "./types";

/* 하람 관리 화면의 저장 처리 (Server Actions) — 처리마다 requireAdmin 으로 다시 확인합니다.
   저장하면 /dashboard 아래 화면을 새로 그리고, 돌아갈 화면 주소에 ?notice= 를 붙여 결과를 알립니다(components/admin/ui.tsx 의 NOTICE).
   입력 칸이 많은 폼은 useActionState 로 틀린 이유를 돌려주고(입력한 값은 그대로), 버튼 하나짜리 처리는 바로 돌아갑니다. */

export type FormState = { error: string };

const field = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();
const lines = (value: string) => value.replace(/\r/g, "").replace(/[ \t]+/g, " ");
const fail = (error: string): FormState => ({ error });

/** 처리 뒤 화면 — 폼이 보낸 back 이 플랫폼 주소면 그리로(고객 화면 미리보기의 편집 팝업 · 웨딩홀 목록 등), 아니면 path.
   고객 화면으로 돌아갈 때는 t(시각)를 붙여서 같은 안내가 연달아 나와도 팝업이 닫히게 합니다(components/edit/EditDialog) */
function finish(path: string, notice: string, formData?: FormData): never {
  revalidatePath("/dashboard", "layout");
  const back = formData ? field(formData, "back") : "";
  const target = /^\/dashboard(\/[a-z0-9-]+){0,4}$/.test(back) ? back : path;
  const stamp = HALL_PAGE.test(target) ? `&t=${Date.now().toString(36)}` : "";
  redirect(`${target}${target.includes("?") ? "&" : "?"}notice=${notice}${stamp}`);
}

const now = () => new Date().toISOString();

/** 저장이 실패했을 때 (파일을 읽지 못함 등) */
async function guarded<T>(work: () => Promise<T>): Promise<T | "failed"> {
  try {
    return await work();
  } catch (error) {
    console.error("[platform] 저장하지 못했습니다", error);
    return "failed";
  }
}

const findHall = (data: PlatformData, id: string) => data.halls.find((hall) => hall.id === id);

/* ── 값 확인 ── */

function loginIdProblem(data: PlatformData, loginId: string, selfId?: string) {
  if (!LOGIN_ID.test(loginId)) return LOGIN_ID_RULE;
  if (loginId === data.admin.loginId) return "그 아이디는 하람 계정이 쓰고 있습니다.";
  if (data.halls.some((hall) => hall.id !== selfId && hall.loginId.toLowerCase() === loginId)) return "다른 웨딩홀이 쓰고 있는 아이디입니다.";
  return "";
}

/** 주소 — http(s)로 시작하고 점이 있는 주소 */
function urlProblem(url: string) {
  if (!url) return "주소를 입력해 주세요.";
  if (url.length > 300) return "주소가 너무 깁니다.";
  try {
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol) || !parsed.hostname.includes(".")) throw new Error("bad");
  } catch {
    return "주소는 https:// 로 시작하는 전체 주소로 넣어 주세요.";
  }
  return "";
}

/** 'https://' 를 빼고 넣어도 받아 줌 */
const withScheme = (url: string) => (url && !/^https?:\/\//i.test(url) ? `https://${url}` : url);

/** CRM · ERP 주소 — 비우면 없음 */
function crmOf(formData: FormData): { url: string; error: string } {
  const url = withScheme(field(formData, "crmUrl"));
  if (!url) return { url: "", error: "" };
  return urlProblem(url) ? { url: "", error: "CRM · ERP 주소를 확인해 주세요." } : { url, error: "" };
}

/** 숫자 칸 — 쉼표 허용, 빈칸은 null, 틀리면 NaN */
function numberOf(value: string) {
  if (!value) return null;
  const cleaned = value.replace(/[,\s]/g, "");
  return /^\d{1,10}$/.test(cleaned) ? Number(cleaned) : Number.NaN;
}

function servicesOf(formData: FormData) {
  const picked = formData.getAll("services").map((item) => String(item).trim());
  const extra = field(formData, "servicesExtra")
    .split(/[,\n]/)
    .map((item) => item.trim());
  return [...new Set([...picked, ...extra].filter((item) => item && item.length <= 40))].slice(0, 16);
}

/** 계약 기간 칸 확인 — 틀리면 이유 */
function contractProblem(start: string, end: string) {
  if (!isDay(start)) return "계약 시작일을 확인해 주세요.";
  if (end && !isDay(end)) return "계약 종료일을 확인해 주세요.";
  if (end && end < start) return "계약 종료일이 시작일보다 앞입니다.";
  return "";
}

/** 화면 구성 폼 — 숫자 자료 칸이 없으면(설정의 새 웨딩홀 기본 구성) 연동 전 */
function settingsOf(formData: FormData): HallSettings {
  const mode = (name: string): DataMode => (field(formData, name) === "sample" ? "sample" : "pending");
  const on = (name: string) => formData.get(name) === "on";
  return {
    menus: Object.fromEntries(HALL_MENUS.map((menu) => [menu, on(`menu_${menu}`)])) as HallSettings["menus"],
    rankData: mode("rankData"),
    trafficData: mode("trafficData"),
    channelData: mode("channelData"),
    live: on("live"),
    searchVolume: on("searchVolume"),
    linkRequests: on("linkRequests"),
  };
}

/* ── 웨딩홀 계정 ── */

export async function createHall(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const name = lines(field(formData, "name"));
  const loginId = field(formData, "loginId").toLowerCase();
  const password = field(formData, "password");
  const contractStart = field(formData, "contractStart");
  const contractEnd = field(formData, "contractEnd");
  const crm = crmOf(formData);
  if (!name || name.length > 40) return fail("웨딩홀 이름을 40자 안으로 입력해 주세요.");
  const problem = passwordProblem(password) || contractProblem(contractStart, contractEnd) || crm.error;
  if (problem) return fail(problem);
  const passwordHash = await hashPassword(password);

  const result = await guarded(() =>
    mutate((data) => {
      const idProblem = loginIdProblem(data, loginId);
      if (idProblem) return { error: idProblem, id: "" };
      const stamp = now();
      const hall: HallRecord = {
        id: newId("hall", data.halls),
        name,
        region: lines(field(formData, "region")).slice(0, 20),
        loginId,
        services: servicesOf(formData),
        contractStart,
        contractEnd: contractEnd || null,
        manager: lines(field(formData, "manager")).slice(0, 20),
        managerPhone: field(formData, "managerPhone").slice(0, 20),
        managerTitle: "",
        managerEmail: "",
        managerKakao: "",
        targets: {},
        crmUrl: crm.url,
        status: "active",
        trackerClientId: null,
        rankFeeds: [],
        passwordHash,
        sessionVersion: 0,
        fee: lines(field(formData, "fee")).slice(0, 60),
        memo: field(formData, "memo").slice(0, 1000),
        settings: newHallSettings(data.admin.defaults),
        createdAt: stamp,
        updatedAt: stamp,
        lastLoginAt: null,
      };
      data.halls.push(hall);
      return { error: "", id: hall.id };
    }),
  );
  if (result === "failed" || !result) return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  if (result.error) return fail(result.error);
  finish(`/dashboard/halls/${result.id}`, "created");
}

/** 기본 정보 — 이름 · 지역 · 계약 서비스 · 기간 · CRM · ERP 주소 · 마케팅 프로그램 광고주 번호 · 실시간 순위 주소 (담당자는 updateHallManager) */
export async function updateHallInfo(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const name = lines(field(formData, "name"));
  const contractStart = field(formData, "contractStart");
  const contractEnd = field(formData, "contractEnd");
  const tracker = numberOf(field(formData, "trackerClientId"));
  const feedText = field(formData, "rankFeeds");
  const rankFeeds = rankFeedTokens(feedText);
  const crm = crmOf(formData);
  if (!name || name.length > 40) return fail("웨딩홀 이름을 40자 안으로 입력해 주세요.");
  const problem = contractProblem(contractStart, contractEnd) || crm.error;
  if (problem) return fail(problem);
  if (Number.isNaN(tracker)) return fail("광고주 번호는 숫자로 넣어 주세요.");
  if (feedText && !rankFeeds.length) return fail("실시간 순위 주소를 찾지 못했습니다. PC 프로그램에서 복사한 코드를 그대로 붙여 넣어 주세요.");

  const result = await guarded(() =>
    mutate((data) => {
      const hall = findHall(data, id);
      if (!hall) return undefined;
      Object.assign(hall, {
        name,
        region: lines(field(formData, "region")).slice(0, 20),
        services: servicesOf(formData),
        contractStart,
        contractEnd: contractEnd || null,
        crmUrl: crm.url,
        trackerClientId: tracker,
        rankFeeds,
        updatedAt: now(),
      });
      return true;
    }),
  );
  if (result === "failed") return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  if (!result) return fail("웨딩홀을 찾지 못했습니다. 이미 지워졌을 수 있습니다.");
  finish(`/dashboard/halls/${id}/account`, "saved");
}

/** 하람만 보는 칸 — 계약 금액 · 내부 메모 */
export async function updateHallInternal(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const result = await guarded(() =>
    mutate((data) => {
      const hall = findHall(data, id);
      if (!hall) return undefined;
      hall.fee = lines(field(formData, "fee")).slice(0, 60);
      hall.memo = field(formData, "memo").slice(0, 1000);
      hall.updatedAt = now();
      return true;
    }),
  );
  if (result === "failed") return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  if (!result) return fail("웨딩홀을 찾지 못했습니다.");
  finish(`/dashboard/halls/${id}/account`, "memo");
}

export async function changeLoginId(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const loginId = field(formData, "loginId").toLowerCase();
  const result = await guarded(() =>
    mutate((data) => {
      const hall = findHall(data, id);
      if (!hall) return undefined;
      const problem = loginIdProblem(data, loginId, id);
      if (problem) return { error: problem };
      hall.loginId = loginId;
      hall.updatedAt = now();
      return { error: "" };
    }),
  );
  if (result === "failed") return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  if (!result) return fail("웨딩홀을 찾지 못했습니다.");
  if (result.error) return fail(result.error);
  finish(`/dashboard/halls/${id}/account`, "login-id");
}

/** 비밀번호 바꾸기 — 그 전에 로그인한 기기는 모두 로그아웃 */
export async function setHallPassword(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const password = field(formData, "password");
  const problem = passwordProblem(password);
  if (problem) return fail(problem);
  const passwordHash = await hashPassword(password);
  const result = await guarded(() =>
    mutate((data) => {
      const hall = findHall(data, id);
      if (!hall) return undefined;
      hall.passwordHash = passwordHash;
      hall.sessionVersion += 1;
      hall.updatedAt = now();
      return true;
    }),
  );
  if (result === "failed") return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  if (!result) return fail("웨딩홀을 찾지 못했습니다.");
  finish(`/dashboard/halls/${id}/account`, "password");
}

/** 로그인 사용 · 중지 */
export async function setHallStatus(formData: FormData) {
  await requireAdmin();
  const id = field(formData, "id");
  const status = field(formData, "status") === "paused" ? "paused" : "active";
  const result = await guarded(() =>
    mutate((data) => {
      const hall = findHall(data, id);
      if (!hall) return undefined;
      hall.status = status;
      hall.updatedAt = now();
      return true;
    }),
  );
  finish(`/dashboard/halls/${id}/account`, result === "failed" ? "failed" : !result ? "missing" : status, formData);
}

/** 모든 기기에서 로그아웃 — 세션 번호를 올림 */
export async function signOutHall(formData: FormData) {
  await requireAdmin();
  const id = field(formData, "id");
  const result = await guarded(() =>
    mutate((data) => {
      const hall = findHall(data, id);
      if (!hall) return undefined;
      hall.sessionVersion += 1;
      return true;
    }),
  );
  finish(`/dashboard/halls/${id}/account`, result === "failed" ? "failed" : !result ? "missing" : "signed-out");
}

const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];

export async function uploadHallLogo(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) return fail("로고 파일을 골라 주세요.");
  if (!LOGO_TYPES.includes(file.type)) return fail("PNG · JPG · WebP · SVG 파일만 올릴 수 있습니다.");
  if (file.size > LOGO_MAX_BYTES) return fail("로고 파일은 5MB까지 올릴 수 있습니다.");
  const hall = (await readPlatformData()).halls.find((item) => item.id === id);
  if (!hall) return fail("웨딩홀을 찾지 못했습니다.");

  let logo: string;
  try {
    logo = await saveLogo(hall.id, file);
  } catch (error) {
    console.error("[platform] 로고를 줄이지 못했습니다", error);
    return fail("그림을 읽지 못했습니다. 다른 파일로 해 주세요.");
  }
  let previous: string | undefined;
  const result = await guarded(() =>
    mutate((data) => {
      const found = findHall(data, id);
      if (!found) return undefined;
      previous = found.logo;
      found.logo = logo;
      found.updatedAt = now();
      return true;
    }),
  );
  if (result !== true) {
    await removeLogo(logo);
    return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  }
  await removeLogo(previous);
  finish(`/dashboard/halls/${id}/account`, "logo");
}

export async function removeHallLogo(formData: FormData) {
  await requireAdmin();
  const id = field(formData, "id");
  let previous: string | undefined;
  const result = await guarded(() =>
    mutate((data) => {
      const hall = findHall(data, id);
      if (!hall) return undefined;
      previous = hall.logo;
      hall.logo = undefined;
      hall.updatedAt = now();
      return true;
    }),
  );
  if (result === true) await removeLogo(previous);
  finish(`/dashboard/halls/${id}/account`, result === "failed" ? "failed" : !result ? "missing" : "logo-removed");
}

/* ── 담당 매니저 ── */

const PHONE = /^[0-9-+() ]{7,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 담당 매니저 — 이름 · 직함 · 전화 · 이메일 · 카카오톡 주소 (웨딩홀 화면 '담당 매니저' 카드) */
export async function updateHallManager(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const manager = lines(field(formData, "manager"));
  const managerTitle = lines(field(formData, "managerTitle"));
  const managerPhone = field(formData, "managerPhone");
  const managerEmail = field(formData, "managerEmail");
  const managerKakao = withScheme(field(formData, "managerKakao"));
  if (manager.length > 20) return fail("이름은 20자까지 쓸 수 있습니다.");
  if (managerTitle.length > 30) return fail("직함은 30자까지 쓸 수 있습니다.");
  if (managerPhone && !PHONE.test(managerPhone)) return fail("전화번호를 확인해 주세요.");
  if (managerEmail && (managerEmail.length > 80 || !EMAIL.test(managerEmail))) return fail("이메일을 확인해 주세요.");
  if (managerKakao && urlProblem(managerKakao)) return fail("카카오톡 주소를 확인해 주세요.");

  const result = await guarded(() =>
    mutate((data) => {
      const hall = findHall(data, id);
      if (!hall) return undefined;
      Object.assign(hall, { manager, managerTitle, managerPhone, managerEmail, managerKakao, updatedAt: now() });
      return true;
    }),
  );
  if (result === "failed") return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  if (!result) return fail("웨딩홀을 찾지 못했습니다.");
  finish(`/dashboard/halls/${id}/account`, "manager", formData);
}

export async function uploadManagerPhoto(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return fail("사진 파일을 골라 주세요.");
  if (!LOGO_TYPES.includes(file.type) || file.type === "image/svg+xml") return fail("PNG · JPG · WebP 파일만 올릴 수 있습니다.");
  if (file.size > LOGO_MAX_BYTES) return fail("사진 파일은 5MB까지 올릴 수 있습니다.");
  const hall = (await readPlatformData()).halls.find((item) => item.id === id);
  if (!hall) return fail("웨딩홀을 찾지 못했습니다.");

  let photo: string;
  try {
    photo = await savePhoto(hall.id, file);
  } catch (error) {
    console.error("[platform] 사진을 줄이지 못했습니다", error);
    return fail("사진을 읽지 못했습니다. 다른 파일로 해 주세요.");
  }
  let previous: string | undefined;
  const result = await guarded(() =>
    mutate((data) => {
      const found = findHall(data, id);
      if (!found) return undefined;
      previous = found.managerPhoto;
      found.managerPhoto = photo;
      found.updatedAt = now();
      return true;
    }),
  );
  if (result !== true) {
    await removeLogo(photo);
    return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  }
  await removeLogo(previous);
  finish(`/dashboard/halls/${id}/account`, "manager-photo", formData);
}

export async function removeManagerPhoto(formData: FormData) {
  await requireAdmin();
  const id = field(formData, "id");
  let previous: string | undefined;
  const result = await guarded(() =>
    mutate((data) => {
      const hall = findHall(data, id);
      if (!hall) return undefined;
      previous = hall.managerPhoto;
      hall.managerPhoto = undefined;
      hall.updatedAt = now();
      return true;
    }),
  );
  if (result === true) await removeLogo(previous);
  finish(`/dashboard/halls/${id}/account`, result === "failed" ? "failed" : !result ? "missing" : "manager-photo-removed", formData);
}

/** 웨딩홀 지우기 — 채널 · 키워드 · 리포트(파일 포함) · 공지 · 마케팅 일정까지 */
export async function deleteHall(formData: FormData) {
  await requireAdmin();
  const id = field(formData, "id");
  const removed = await guarded(() =>
    mutate((data) => {
      const hall = findHall(data, id);
      if (!hall) return undefined;
      const files = data.reports.filter((item) => item.hallId === id).map((item) => item.file?.stored ?? null);
      data.halls = data.halls.filter((item) => item.id !== id);
      data.channels = data.channels.filter((item) => item.hallId !== id);
      data.keywords = data.keywords.filter((item) => item.hallId !== id);
      data.reports = data.reports.filter((item) => item.hallId !== id);
      data.notices = data.notices.filter((item) => item.hallId !== id);
      return { logo: hall.logo, photo: hall.managerPhoto, files };
    }),
  );
  if (removed === "failed" || !removed) finish(`/dashboard/halls/${id}/account`, removed === "failed" ? "failed" : "missing");
  await Promise.all([removeLogo(removed.logo), removeLogo(removed.photo), ...removed.files.map((name) => removeStored("reports", name))]);
  await removeHallSchedule(id).catch((error) => console.error("[platform] 일정을 지우지 못했습니다", error));
  const store = await cookies();
  if (store.get(PREVIEW_COOKIE)?.value === id) store.delete(PREVIEW_COOKIE);
  finish("/dashboard/halls", "hall-deleted");
}

/* ── 화면 구성 ── */

export async function updateHallSettings(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const settings = settingsOf(formData);
  const result = await guarded(() =>
    mutate((data) => {
      const hall = findHall(data, id);
      if (!hall) return undefined;
      hall.settings = settings;
      hall.updatedAt = now();
      return true;
    }),
  );
  if (result === "failed") return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  if (!result) return fail("웨딩홀을 찾지 못했습니다.");
  finish(`/dashboard/halls/${id}/screen`, "screen", formData);
}

/* ── 월 목표 ── */

/** 일정 종류별 월 목표 건수 — 비우거나 0 이면 그 종류는 목표 없음 */
export async function saveTargets(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const targets: HallRecord["targets"] = {};
  for (const kind of TARGET_KINDS) {
    const value = field(formData, `t_${kind}`);
    if (!value) continue;
    if (!/^\d{1,2}$/.test(value)) return fail("월 목표는 0 ~ 99 사이 숫자로 넣어 주세요.");
    if (Number(value) > 0) targets[kind] = Number(value);
  }
  const result = await guarded(() =>
    mutate((data) => {
      const hall = findHall(data, id);
      if (!hall) return undefined;
      hall.targets = targets;
      hall.updatedAt = now();
      return true;
    }),
  );
  if (result === "failed") return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  if (!result) return fail("웨딩홀을 찾지 못했습니다.");
  finish(`/dashboard/halls/${id}/schedule`, "targets", formData);
}

/* ── 채널 ── */

export async function saveChannel(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const hallId = field(formData, "hallId");
  const url = withScheme(field(formData, "url"));
  const label = lines(field(formData, "label"));
  const status = (field(formData, "status") || "planned") as ChannelStatus;
  const urlError = urlProblem(url);
  if (urlError) return fail(urlError);
  if (label.length > 40) return fail("이름은 40자까지 쓸 수 있습니다.");
  if (!CHANNEL_STATUSES.includes(status)) return fail("상태를 골라 주세요.");

  const result = await guarded(() =>
    mutate((data) => {
      if (!findHall(data, hallId)) return { error: "웨딩홀을 찾지 못했습니다." };
      if (!id) {
        const kind = field(formData, "kind") as ChannelKind;
        if (!CHANNEL_KINDS.includes(kind)) return { error: "종류를 골라 주세요." };
        const mine = data.channels.filter((item) => item.hallId === hallId);
        data.channels.push({
          id: newId("ch", data.channels),
          hallId,
          kind,
          label: label || CHANNEL_DEFAULT_NAME[kind],
          url,
          status,
          values: {},
          updatedAt: null,
          from: "admin",
          order: Math.max(-1, ...mine.map((item) => item.order)) + 1,
          createdAt: now(),
        });
        return { error: "", notice: "channel-added" };
      }
      const channel = data.channels.find((item) => item.id === id && item.hallId === hallId);
      if (!channel) return { error: "고칠 채널을 찾지 못했습니다. 이미 지워졌을 수 있습니다." };
      const values: Record<string, number | null> = {};
      for (const metric of CHANNEL_METRICS[channel.kind]) {
        if (channel.kind === "homepage") break;
        const value = numberOf(field(formData, `m_${metric.key}`));
        if (Number.isNaN(value)) return { error: `${metric.label} 칸에는 숫자만 넣어 주세요.` };
        values[metric.key] = value;
      }
      const changed = Object.entries(values).some(([key, value]) => (channel.values[key] ?? null) !== value);
      Object.assign(channel, { label: label || channel.label, url, status, values: channel.kind === "homepage" ? {} : values });
      if (changed) channel.updatedAt = now();
      return { error: "", notice: "channel-saved" };
    }),
  );
  if (result === "failed" || !result) return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  if (result.error) return fail(result.error);
  finish(`/dashboard/halls/${hallId}/channels`, result.notice ?? "channel-saved", formData);
}

/** 위 · 아래로 — 같은 웨딩홀 안에서 옆 칸과 순서를 바꿈 */
function swapOrder<T extends { id: string; hallId: string; order: number; createdAt: string }>(items: T[], id: string, dir: string) {
  const item = items.find((row) => row.id === id);
  if (!item) return undefined;
  const mine = items
    .filter((row) => row.hallId === item.hallId)
    .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
  mine.forEach((row, i) => (row.order = i));
  const index = mine.indexOf(item);
  const other = mine[dir === "up" ? index - 1 : index + 1];
  if (!other) return false;
  [item.order, other.order] = [other.order, item.order];
  return true;
}

export async function moveChannel(formData: FormData) {
  await requireAdmin();
  const hallId = field(formData, "hallId");
  const result = await guarded(() => mutate((data) => swapOrder(data.channels, field(formData, "id"), field(formData, "dir"))));
  finish(`/dashboard/halls/${hallId}/channels`, result === "failed" ? "failed" : result === undefined ? "missing" : "moved", formData);
}

export async function approveChannel(formData: FormData) {
  await requireAdmin();
  const hallId = field(formData, "hallId");
  const result = await guarded(() =>
    mutate((data) => {
      const channel = data.channels.find((item) => item.id === field(formData, "id"));
      if (!channel) return undefined;
      channel.status = "planned";
      return true;
    }),
  );
  finish(`/dashboard/halls/${hallId}/channels`, result === "failed" ? "failed" : !result ? "missing" : "channel-approved", formData);
}

export async function deleteChannel(formData: FormData) {
  await requireAdmin();
  const hallId = field(formData, "hallId");
  const id = field(formData, "id");
  const result = await guarded(() =>
    mutate((data) => {
      if (!data.channels.some((item) => item.id === id)) return undefined;
      data.channels = data.channels.filter((item) => item.id !== id);
      return true;
    }),
  );
  finish(`/dashboard/halls/${hallId}/channels`, result === "failed" ? "failed" : !result ? "missing" : "channel-deleted", formData);
}

/* ── 키워드 ── */

const squash = (text: string) => text.replace(/\s+/g, "").toLowerCase();

function surfacesOf(formData: FormData) {
  return RANK_SURFACES.filter((surface) => formData.getAll("surfaces").includes(surface));
}

/** 여러 줄(또는 쉼표)로 한 번에 넣기 — 이미 있는 키워드는 건너뜀 */
export async function addKeywords(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const hallId = field(formData, "hallId");
  const words = [
    ...new Set(
      field(formData, "keywords")
        .split(/[\n,]/)
        .map((item) => item.replace(/\s+/g, " ").trim())
        .filter(Boolean),
    ),
  ];
  const surfaces = surfacesOf(formData);
  const primary = field(formData, "primary") as RankSurface;
  const searches = numberOf(field(formData, "monthlySearches"));
  if (!words.length) return fail("키워드를 입력해 주세요.");
  if (words.some((word) => word.length > 40)) return fail("키워드는 하나에 40자까지 쓸 수 있습니다.");
  if (words.length > 50) return fail("한 번에 50개까지 넣을 수 있습니다.");
  if (!surfaces.length) return fail("순위를 확인할 영역을 하나 이상 골라 주세요.");
  if (Number.isNaN(searches)) return fail("월 검색량은 숫자로 넣어 주세요.");

  const result = await guarded(() =>
    mutate((data) => {
      if (!findHall(data, hallId)) return { error: "웨딩홀을 찾지 못했습니다.", added: 0 };
      const mine = data.keywords.filter((item) => item.hallId === hallId);
      const taken = new Set(mine.map((item) => squash(item.keyword)));
      let order = Math.max(-1, ...mine.map((item) => item.order)) + 1;
      let added = 0;
      for (const word of words) {
        if (taken.has(squash(word))) continue;
        taken.add(squash(word));
        data.keywords.push({
          id: newId("kw", data.keywords),
          hallId,
          keyword: word,
          surfaces,
          primary: surfaces.includes(primary) ? primary : surfaces[0],
          monthlySearches: words.length === 1 ? searches : null,
          visible: true,
          order: order++,
          createdAt: now(),
        });
        added += 1;
      }
      return added ? { error: "", added } : { error: "모두 이미 있는 키워드입니다.", added: 0 };
    }),
  );
  if (result === "failed" || !result) return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  if (result.error) return fail(result.error);
  finish(`/dashboard/halls/${hallId}/keywords`, "keywords-added", formData);
}

/** 키워드 한 줄 저장 (이름 · 영역 · 대표 영역 · 월 검색량 · 보이기) */
export async function updateKeyword(formData: FormData) {
  await requireAdmin();
  const hallId = field(formData, "hallId");
  const id = field(formData, "id");
  const keyword = field(formData, "keyword").replace(/\s+/g, " ");
  const surfaces = surfacesOf(formData);
  const primary = field(formData, "primary") as RankSurface;
  const searches = numberOf(field(formData, "monthlySearches"));
  const back = `/dashboard/halls/${hallId}/keywords`;
  if (!keyword || keyword.length > 40) finish(back, "keyword-empty", formData);
  if (!surfaces.length) finish(back, "keyword-surface", formData);
  if (Number.isNaN(searches)) finish(back, "keyword-number", formData);

  const result = await guarded(() =>
    mutate((data) => {
      const row = data.keywords.find((item) => item.id === id && item.hallId === hallId);
      if (!row) return "missing";
      if (data.keywords.some((item) => item.hallId === hallId && item.id !== id && squash(item.keyword) === squash(keyword))) return "keyword-duplicate";
      Object.assign(row, {
        keyword,
        surfaces,
        primary: surfaces.includes(primary) ? primary : surfaces[0],
        monthlySearches: searches,
        visible: formData.get("visible") === "on",
      });
      return "keyword-saved";
    }),
  );
  finish(back, result === "failed" || !result ? "failed" : result, formData);
}

export async function moveKeyword(formData: FormData) {
  await requireAdmin();
  const hallId = field(formData, "hallId");
  const result = await guarded(() => mutate((data) => swapOrder(data.keywords, field(formData, "id"), field(formData, "dir"))));
  finish(`/dashboard/halls/${hallId}/keywords`, result === "failed" ? "failed" : result === undefined ? "missing" : "moved", formData);
}

export async function deleteKeyword(formData: FormData) {
  await requireAdmin();
  const hallId = field(formData, "hallId");
  const id = field(formData, "id");
  const result = await guarded(() =>
    mutate((data) => {
      if (!data.keywords.some((item) => item.id === id)) return undefined;
      data.keywords = data.keywords.filter((item) => item.id !== id);
      return true;
    }),
  );
  finish(`/dashboard/halls/${hallId}/keywords`, result === "failed" ? "failed" : !result ? "missing" : "keyword-deleted", formData);
}

/** 보이기 · 숨기기를 한 번에 (전부) */
export async function setAllKeywordsVisible(formData: FormData) {
  await requireAdmin();
  const hallId = field(formData, "hallId");
  const visible = field(formData, "visible") === "on";
  const result = await guarded(() =>
    mutate((data) => {
      data.keywords.filter((item) => item.hallId === hallId).forEach((item) => (item.visible = visible));
      return true;
    }),
  );
  finish(`/dashboard/halls/${hallId}/keywords`, result === "failed" ? "failed" : visible ? "keywords-shown" : "keywords-hidden");
}

/* ── 월간 리포트 ── */

export async function saveReport(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const hallId = field(formData, "hallId");
  const month = field(formData, "month");
  const publishAt = field(formData, "publishAt");
  const summary = field(formData, "summary");
  const link = withScheme(field(formData, "link"));
  const highlights = [0, 1, 2, 3]
    .map((i) => ({ label: lines(field(formData, `hl_label_${i}`)).slice(0, 20), value: lines(field(formData, `hl_value_${i}`)).slice(0, 20) }))
    .filter((item) => item.label && item.value);
  const file = formData.get("file");
  const upload = file instanceof File && file.size > 0 ? file : null;
  if (!isMonth(month)) return fail("리포트 달을 골라 주세요.");
  if (!isDay(publishAt)) return fail("공개일을 골라 주세요.");
  if (summary.length > 400) return fail("요약은 400자까지 쓸 수 있습니다.");
  if (link && urlProblem(link)) return fail("링크는 https:// 로 시작하는 전체 주소로 넣어 주세요.");
  if (upload) {
    if (upload.size > REPORT_MAX_BYTES) return fail("PDF는 25MB까지 올릴 수 있습니다.");
    if (!(await isPdf(upload))) return fail("PDF 파일만 올릴 수 있습니다.");
  }

  const stored = upload ? await saveReportFile(upload) : null;
  let dropped: string | null = null;
  const result = await guarded(() =>
    mutate((data) => {
      if (!findHall(data, hallId)) return { error: "웨딩홀을 찾지 못했습니다." };
      const stamp = now();
      const fileInfo = upload && stored ? { name: upload.name.slice(-120) || "리포트.pdf", size: upload.size, stored } : null;
      if (!id) {
        data.reports.push({
          id: newId("rp", data.reports),
          hallId,
          month,
          publishAt,
          showBefore: formData.get("showBefore") === "on",
          summary,
          highlights,
          file: fileInfo,
          link,
          createdAt: stamp,
          updatedAt: stamp,
        });
        return { error: "", notice: "report-added" };
      }
      const report = data.reports.find((item) => item.id === id && item.hallId === hallId);
      if (!report) return { error: "고칠 리포트를 찾지 못했습니다. 이미 지워졌을 수 있습니다." };
      const removeFile = formData.get("removeFile") === "on";
      if ((fileInfo || removeFile) && report.file) dropped = report.file.stored;
      Object.assign(report, {
        month,
        publishAt,
        showBefore: formData.get("showBefore") === "on",
        summary,
        highlights,
        link,
        file: fileInfo ?? (removeFile ? null : report.file),
        updatedAt: stamp,
      });
      return { error: "", notice: "report-saved" };
    }),
  );
  if (result === "failed" || !result || result.error) {
    await removeStored("reports", stored);
    return fail(result === "failed" || !result ? "저장하지 못했습니다. 잠시 뒤 다시 해 주세요." : result.error);
  }
  await removeStored("reports", dropped);
  finish(`/dashboard/halls/${hallId}/reports`, result.notice ?? "report-saved", formData);
}

/** 지금 공개 — 공개일을 오늘로 */
export async function publishReportNow(formData: FormData) {
  await requireAdmin();
  const hallId = field(formData, "hallId");
  const result = await guarded(() =>
    mutate((data) => {
      const report = data.reports.find((item) => item.id === field(formData, "id"));
      if (!report) return undefined;
      report.publishAt = todayKst();
      report.updatedAt = now();
      return true;
    }),
  );
  finish(`/dashboard/halls/${hallId}/reports`, result === "failed" ? "failed" : !result ? "missing" : "report-published", formData);
}

export async function deleteReport(formData: FormData) {
  await requireAdmin();
  const hallId = field(formData, "hallId");
  const id = field(formData, "id");
  const result = await guarded(() =>
    mutate((data) => {
      const report = data.reports.find((item) => item.id === id);
      if (!report) return undefined;
      data.reports = data.reports.filter((item) => item.id !== id);
      return { stored: report.file?.stored ?? null };
    }),
  );
  if (result && result !== "failed") await removeStored("reports", result.stored);
  finish(`/dashboard/halls/${hallId}/reports`, result === "failed" ? "failed" : !result ? "missing" : "report-deleted", formData);
}

/* ── 공지 ── */

export async function saveNotice(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = field(formData, "id");
  const target = field(formData, "target");
  const text = lines(field(formData, "text"));
  const from = field(formData, "from");
  const until = field(formData, "until");
  if (!text) return fail("공지 내용을 입력해 주세요.");
  if (text.length > 200) return fail("공지는 200자까지 쓸 수 있습니다.");
  if (!isDay(from)) return fail("보이기 시작하는 날을 골라 주세요.");
  if (until && (!isDay(until) || until < from)) return fail("내리는 날을 확인해 주세요.");

  const result = await guarded(() =>
    mutate((data) => {
      const hallId = target === "all" ? null : target;
      if (hallId && !findHall(data, hallId)) return { error: "웨딩홀을 골라 주세요." };
      const stamp = now();
      if (!id) {
        data.notices.push({ id: newId("nt", data.notices), hallId, text, from, until: until || null, createdAt: stamp, updatedAt: stamp });
        return { error: "", notice: "notice-added" };
      }
      const notice = data.notices.find((item) => item.id === id);
      if (!notice) return { error: "고칠 공지를 찾지 못했습니다." };
      Object.assign(notice, { hallId, text, from, until: until || null, updatedAt: stamp });
      return { error: "", notice: "notice-saved" };
    }),
  );
  if (result === "failed" || !result) return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  if (result.error) return fail(result.error);
  finish("/dashboard/notices", result.notice ?? "notice-saved", formData);
}

/** 지금 내리기 — 내리는 날을 어제로 */
export async function endNotice(formData: FormData) {
  await requireAdmin();
  const yesterday = new Date(Date.parse(`${todayKst()}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const result = await guarded(() =>
    mutate((data) => {
      const notice = data.notices.find((item) => item.id === field(formData, "id"));
      if (!notice) return undefined;
      // 내리는 날을 어제로 — 오늘 시작한 공지면 시작일도 어제로 맞춰 기간이 거꾸로 되지 않게
      if (notice.from > yesterday) notice.from = yesterday;
      notice.until = yesterday;
      notice.updatedAt = now();
      return true;
    }),
  );
  finish("/dashboard/notices", result === "failed" ? "failed" : !result ? "missing" : "notice-ended", formData);
}

export async function deleteNotice(formData: FormData) {
  await requireAdmin();
  const id = field(formData, "id");
  const result = await guarded(() =>
    mutate((data) => {
      if (!data.notices.some((item) => item.id === id)) return undefined;
      data.notices = data.notices.filter((item) => item.id !== id);
      return true;
    }),
  );
  finish("/dashboard/notices", result === "failed" ? "failed" : !result ? "missing" : "notice-deleted", formData);
}

/* ── 하람 계정 · 기본값 ── */

/** 하람 계정 — 아이디 · 비밀번호(새 비밀번호 칸이 비면 그대로). 지금 비밀번호가 맞아야 저장 */
export async function saveAdminAccount(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const loginId = field(formData, "loginId").toLowerCase();
  const current = field(formData, "current");
  const next = field(formData, "next");
  const again = field(formData, "again");
  const data = await readPlatformData();
  if (!(await adminPasswordRight(data.admin, current))) return fail("지금 비밀번호가 맞지 않습니다.");
  if (!LOGIN_ID.test(loginId)) return fail(LOGIN_ID_RULE);
  if (next || again) {
    const problem = passwordProblem(next);
    if (problem) return fail(problem);
    if (next !== again) return fail("새 비밀번호 두 칸이 서로 다릅니다.");
  }
  if (loginId === data.admin.loginId && !next) return fail("바뀐 내용이 없습니다.");
  const passwordHash = next ? await hashPassword(next) : null;
  const result = await guarded(() =>
    mutate((store) => {
      if (store.halls.some((hall) => hall.loginId.toLowerCase() === loginId)) return { error: "웨딩홀이 쓰고 있는 아이디입니다.", version: 0 };
      store.admin.loginId = loginId;
      if (passwordHash) store.admin.passwordHash = passwordHash;
      store.admin.sessionVersion += 1;
      return { error: "", version: store.admin.sessionVersion };
    }),
  );
  if (result === "failed" || !result) return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  if (result.error) return fail(result.error);
  // 다른 기기는 로그아웃, 지금 쓰는 사람은 새 번호로 다시 로그인한 상태로
  await createSession(ADMIN_ACCOUNT, "admin", result.version);
  finish("/dashboard/settings", "admin-account");
}

export async function saveAdminDefaults(_previous: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const phone = field(formData, "phone").slice(0, 20);
  if (phone && !/^[0-9-+() ]{7,20}$/.test(phone)) return fail("전화번호를 확인해 주세요.");
  const defaults = settingsOf(formData);
  const result = await guarded(() =>
    mutate((data) => {
      data.admin.phone = phone;
      data.admin.defaults = defaults;
      return true;
    }),
  );
  if (result !== true) return fail("저장하지 못했습니다. 잠시 뒤 다시 해 주세요.");
  finish("/dashboard/settings", "defaults");
}

/* ── 고객 화면으로 보기 ── */

export async function startPreview(formData: FormData) {
  await requireAdmin();
  const id = field(formData, "id");
  const hall = (await readPlatformData()).halls.find((item) => item.id === id);
  if (!hall) finish("/dashboard/halls", "missing");
  (await cookies()).set(PREVIEW_COOKIE, hall.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  redirect("/dashboard");
}

export async function endPreview() {
  await requireAdmin();
  const store = await cookies();
  const id = store.get(PREVIEW_COOKIE)?.value;
  store.delete(PREVIEW_COOKIE);
  const known = id && (await readPlatformData()).halls.some((hall) => hall.id === id);
  redirect(known ? `/dashboard/halls/${id}` : "/dashboard/halls");
}
