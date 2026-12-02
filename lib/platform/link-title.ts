import "server-only";

/* 결과 글 제목 — 결과 링크가 네이버 블로그 글이면 그 글의 제목(og:title)을 가져옵니다.
   개요의 '상단 노출' 카드에 글 제목을 보여 주려고, 하람 계정이 상단 노출을 넣어 일정을 저장할 때만 부릅니다.
   부르는 곳은 m.blog.naver.com 의 글 주소 하나뿐이고(아이디 · 글 번호 모양을 확인), 4초 안에 못 받으면 빈 글자입니다. */

const UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

/** 네이버 블로그 글 주소 → 아이디 · 글 번호 (blog.naver.com/아이디/번호 · m.blog… · PostView.naver?blogId=…&logNo=…) */
export function blogPostOf(url: string): { id: string; no: string } | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (!/^(m\.)?blog\.naver\.com$/i.test(parsed.hostname)) return null;
  const [first, second] = parsed.pathname.split("/").filter(Boolean);
  const id = parsed.searchParams.get("blogId") ?? first ?? "";
  const no = parsed.searchParams.get("logNo") ?? second ?? "";
  return /^[A-Za-z0-9_-]{2,40}$/.test(id) && /^\d{5,20}$/.test(no) ? { id, no } : null;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decode(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, code: string) => {
    if (code[0] === "#") {
      const value = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(value) && value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : all;
    }
    return ENTITIES[code.toLowerCase()] ?? all;
  });
}

/** 네이버 블로그 글 제목 — 블로그 글 주소가 아니거나 가져오지 못하면 빈 글자 */
export async function blogPostTitle(url: string): Promise<string> {
  const post = blogPostOf(url);
  if (!post) return "";
  try {
    const response = await fetch(`https://m.blog.naver.com/${post.id}/${post.no}`, {
      headers: { "user-agent": UA, "accept-language": "ko-KR,ko;q=0.9" },
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!response.ok) return "";
    const html = (await response.text()).slice(0, 400_000);
    const found = html.match(/<meta\s+property="og:title"\s+content="([^"]*)"/i);
    return found ? decode(found[1]).replace(/\s+/g, " ").trim().slice(0, 120) : "";
  } catch {
    return "";
  }
}
