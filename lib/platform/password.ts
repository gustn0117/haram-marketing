import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/* 비밀번호 — scrypt 해시로만 보관합니다('scrypt' · 소금 · 해시를 $로 이음). 화면 · 로그 어디에도 원래 글자를 남기지 않습니다.
   아이디 규칙도 여기 둡니다(웨딩홀 · 하람 계정 같은 규칙). */

/** 아이디 — 영어 소문자 · 숫자 · - · _ 로 3 ~ 20자 */
export const LOGIN_ID = /^[a-z0-9][a-z0-9_-]{2,19}$/;
export const LOGIN_ID_RULE = "아이디는 영어 소문자 · 숫자 · - · _ 로 3 ~ 20자입니다.";

/** 하람 계정 처음 아이디 — 관리 화면 '설정'에서 바꾸면 platform-data.json 의 admin.loginId 를 씀 */
export const DEFAULT_ADMIN_LOGIN_ID = "haram";

const KEY_LENGTH = 32;

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, KEY_LENGTH, (error, key) => (error ? reject(error) : resolve(key))),
  );
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return ["scrypt", salt.toString("base64url"), key.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, stored: string) {
  const [kind, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const key = await derive(password, Buffer.from(salt, "base64url"));
  return expected.length === key.length && timingSafeEqual(key, expected);
}

/** 글자 그대로 비교 (해시가 없는 샘플 · 환경변수 비밀번호) */
export function samePlain(password: string, expected: string) {
  const a = Buffer.from(password.normalize("NFKC"));
  const b = Buffer.from(expected.normalize("NFKC"));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** 임시 비밀번호 — 헷갈리는 글자(0 · o · 1 · l · i)를 뺀 8자리 */
export function makePassword() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(randomBytes(8), (byte) => chars[byte % chars.length]).join("");
}

/** 비밀번호 규칙 — 틀리면 이유, 맞으면 빈 글자 */
export function passwordProblem(password: string) {
  if (password.length < 4) return "비밀번호는 4자 이상이어야 합니다.";
  if (password.length > 64) return "비밀번호는 64자까지 쓸 수 있습니다.";
  if (/\s/.test(password)) return "비밀번호에는 띄어쓰기를 넣을 수 없습니다.";
  return "";
}
