/* 관리자 로그인 시도 제한
   - 방문자 IP(Cloudflare가 넣어 주는 CF-Connecting-IP)마다 15분 안에 10번 틀리면 15분 동안 로그인을 막습니다.
   - 사이트가 Cloudflare 터널 뒤에 있어 소켓 IP·x-forwarded-for 는 모든 방문자가 같거나 위조될 수 있어 쓰지 않습니다.
   - 서버 메모리에만 저장합니다(재시작하면 초기화). 비밀번호 확인 방식은 바꾸지 않습니다. */

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;

type Entry = { failures: number; resetAt: number };
type HeaderReader = { get(name: string): string | null };

const store = globalThis as typeof globalThis & { __adminLoginAttempts?: Map<string, Entry> };
const attempts = (store.__adminLoginAttempts ??= new Map<string, Entry>());

/** 실제 방문자 IP (없으면 "unknown" 하나로 묶음) */
export function clientIp(headers: HeaderReader): string {
  return headers.get("cf-connecting-ip")?.trim() || "unknown";
}

/** 막혀 있으면 남은 초, 아니면 0 */
export function loginBlockedFor(ip: string): number {
  const entry = attempts.get(ip);
  if (!entry) return 0;
  const now = Date.now();
  if (entry.resetAt <= now) {
    attempts.delete(ip);
    return 0;
  }
  return entry.failures >= MAX_FAILURES ? Math.ceil((entry.resetAt - now) / 1000) : 0;
}

export function recordLoginFailure(ip: string): void {
  const now = Date.now();
  if (attempts.size > 5000) {
    attempts.forEach((value, key) => {
      if (value.resetAt <= now) attempts.delete(key);
    });
  }
  const entry = attempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    attempts.set(ip, { failures: 1, resetAt: now + WINDOW_MS });
    return;
  }
  entry.failures += 1;
  if (entry.failures >= MAX_FAILURES) entry.resetAt = now + WINDOW_MS;
}

export function clearLoginFailures(ip: string): void {
  attempts.delete(ip);
}

export function loginBlockedMessage(seconds: number): string {
  return `로그인 시도가 너무 많습니다. ${Math.max(1, Math.ceil(seconds / 60))}분 후 다시 시도해 주세요.`;
}
