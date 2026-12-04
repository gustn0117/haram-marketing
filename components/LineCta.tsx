import Link from "next/link";
import { Children, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from "react";
import { company } from "@/lib/content";

/*
 * 상자 없는 버튼 — 이 저장소의 누르는 것(홈페이지 · 웨딩홀 플랫폼 · 하람 관리 · 고객 전용 · 견적서)은 모두 이 부품을 씁니다.
 * 스타일: components/LineCta.css (루트 레이아웃 app/layout.tsx 에서 불러옴)
 *
 * 왜 상자가 없나
 *   2026-12-04 사용자가 바탕색이나 테두리로 글자를 감싼 둥근 네모 단추는 "흔하고 뻔해 보여서 싫다"며
 *   상자 버튼을 전부 상자 없는 버튼으로 바꾸라고 했다(공개 페이지 먼저, 같은 날 관리 · 로그인 · 고객 전용 화면까지).
 *   자매 사이트 하온(haonlabs.com, hs-web/src/components/ui/LineCta.tsx)에 먼저 바꿔 둔 방식을 그대로 옮겨 왔다.
 *   상자(바탕색 · 테두리 · 둥근 모서리)를 다시 씌우지 말 것. 선과 글자로 「누르는 곳」을 알린다.
 *
 * 선 굵기를 줄인 이야기
 *   하온에서 처음엔 밑줄을 3px 로 그었는데 너무 굵어 보여서 1.5px 로 줄였다. 2px 도 막대처럼 보였다.
 *   글자 획보다 가늘어야 막대가 아니라 밑줄로 읽힌다. 누르는 것의 선은 어떤 경우에도 1.5px 를 넘기지 말 것.
 *   3px 막대는 「지금 고른 것 · 지금 있는 곳」 표시에만 쓴다(문의 양식에서 고른 줄의 왼쪽 막대 같은 것).
 *
 * 모양
 *   주 행동   TextCta · ButtonCta          굵은 글자 + 오른쪽 화살표 + 대표색 1.5px 밑줄.
 *                                           마우스를 올리면 0.2초 동안 글자가 대표색으로, 화살표가 오른쪽으로 4px.
 *   보조 행동 kind="secondary"              한 단계 덜 굵은 진한 회색 글자 + 1px 연회색 밑줄, 올리면 대표색 1.5px.
 *   지우기    kind="danger"                 보조와 같은 모양, 빨간 글자 + 옅은 빨간 1px 밑줄(올리면 1.5px). 되돌리기 어려운 것에만.
 *   전화      PhoneCta                      자간을 벌린 작은 TEL(대표색) + 굵은 번호. 번호는 lib/content 의 company.phone
 *                                           (다른 사이트 번호를 넣지 말 것 · 담당 매니저처럼 다른 번호는 number 로).
 *                                           화면 읽기 프로그램에는 "전화"로 읽힘. 번호가 없으면 그리지 않음.
 *   둘 사이   CtaRow                        버튼 사이에 1px × 24px 연한 세로선, 좌우 간격 26px.
 *                                           좁은 화면(767px 이하)에서 위아래로 쌓으면 세로선을 숨기고 간격 4px(stack={false} 면 그대로 한 줄).
 *   크기      sm 13.5px · md 15px · lg 17px (TEL 10 · 11 · 12px) — 하온과 같은 세 단계.
 *   굵기      주 행동 600 · 보조 500 (하온은 700 · 600 — 하람 홈페이지의 가는 글씨에 맞춰 한 단계씩 낮춤).
 *
 * 대표색 — 화면마다 CSS 변수로 정함 (components/LineCta.css 맨 위 설명)
 *   홈페이지 · 고객 전용 · 견적서 · 문의 관리: 그레이지 #746c60 / 웨딩홀 플랫폼 · 하람 관리: 검정 #111
 *   (플랫폼은 글자도 검정이라 주 행동에 올렸을 때 글자색은 그대로고 화살표만 움직임)
 *
 * 지키는 것
 *   · 누르는 높이는 최소 44px. 꾸밈이 얇아도 손가락 크기는 지킨다.
 *   · 밑줄은 44px 바깥 상자 밑이 아니라 글자 줄(.lc-in: 줄높이 1 + 위아래 4px) 아래 끝에 붙인다.
 *     바깥 상자에 붙이면 글자 크기마다 글자와 선 사이가 달라진다.
 *   · 버튼 글자는 줄바꿈하지 않는다. 마우스 올림 효과는 마우스가 있는 기기에서만. 키보드 초점 표시는 지우지 않는다.
 *   · tone="dark" 는 검정 · 진한 띠 위: 글자와 주 밑줄은 흰색, 보조 밑줄 흰색 35%, 세로선 20%, TEL 55%.
 *     거기서는 올려도 대표색으로 바꾸지 않는다(흰색 그대로).
 *     사진 · 계절 그림 위처럼 색이 있는 바탕은 모양과 굵기는 그대로 두고 그 바탕에 맞는 색을 변수로 준다.
 *   · 아직 누를 수 없는 버튼(disabled · 보내는 중)은 글자와 밑줄이 회색, 화살표도 움직이지 않는다.
 *   · 3D 아이콘처럼 큰 그림은 lead 로 넘긴다(글자 줄 밖, 밑줄 밖). 글자 줄 안에 두면 줄이 그림 높이만큼 커져서
 *     밑줄이 글자에서 멀어진다. 플랫폼 3D 아이콘은 크기별로 미리 줄인 파일이라 CSS 로 줄이지 말고 그 크기 그대로.
 *   · className 으로 display(none 등)를 바꾸지 말 것 — 부품의 inline-flex 와 부딪혀 숨겨지지 않을 수 있다.
 *     화면 폭에 따라 숨기려면 <span> 으로 감싸고 그 span 에 표시 방식을 준다(보일 때는 display: contents).
 *   · 아이콘만 있는 동그란 단추(닫기 · 넘기기 · 위아래로)와 내용을 담은 카드는 이 부품 대상이 아니다.
 */

export type CtaKind = "primary" | "secondary" | "danger";
export type CtaSize = "sm" | "md" | "lg";
export type CtaTone = "light" | "dark";

export type CtaLook = { kind?: CtaKind; size?: CtaSize; tone?: CtaTone };

const join = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** 바깥 클래스 — 다른 부품(한 번 더 묻는 버튼 · 편집 팝업 버튼)이 이 모양을 빌려 쓸 때 */
export function ctaClass({ kind = "primary", size = "md", tone = "light" }: CtaLook = {}, extra?: string) {
  return join("lc", `is-${kind}`, `is-${size}`, tone === "dark" && "is-dark", extra);
}

export function CtaArrow() {
  return (
    <svg className="lc-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13.5 4.5 21 12l-7.5 7.5M21 12H3" />
    </svg>
  );
}

/** 글자 줄 — 줄높이 1 + 위아래 4px, 이 줄의 아래 끝에 밑줄을 붙임 (ctaClass 와 함께 씀) */
export function CtaBody({ children, arrow = false }: { children: ReactNode; arrow?: boolean }) {
  return (
    <span className="lc-in">
      {children}
      {arrow ? <CtaArrow /> : null}
      <span className="lc-line" aria-hidden="true" />
    </span>
  );
}

/** 주 행동에만 화살표 (arrow 로 바꿀 수 있음) */
const wantsArrow = (kind: CtaKind, arrow?: boolean) => arrow ?? kind === "primary";

type AnchorRest = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "className" | "children">;

/** 링크 버튼 — 다른 사이트 · 새 창 · 내려받기(download) · 전화 · 메일 · 같은 페이지 안(#)은 <a>, 사이트 안은 next/link */
export function TextCta({
  href,
  children,
  kind = "primary",
  size = "md",
  tone = "light",
  arrow,
  lead,
  className,
  scroll,
  prefetch,
  ...rest
}: CtaLook &
  AnchorRest & {
    href: string;
    children: ReactNode;
    arrow?: boolean;
    /** 글자 앞 그림(3D 아이콘 등) — 누르는 곳에는 들어가지만 밑줄은 글자에만 */
    lead?: ReactNode;
    className?: string;
    /** next/link 에만 넘김 */
    scroll?: boolean;
    prefetch?: boolean;
  }) {
  const cls = ctaClass({ kind, size, tone }, className);
  const body = (
    <>
      {lead ? (
        <span className="lc-lead" aria-hidden="true">
          {lead}
        </span>
      ) : null}
      <CtaBody arrow={wantsArrow(kind, arrow)}>{children}</CtaBody>
    </>
  );
  if (/^(#|tel:|mailto:|https?:|\/api\/)/.test(href) || rest.target === "_blank" || rest.download !== undefined) {
    return (
      <a href={href} className={cls} {...rest}>
        {body}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} scroll={scroll} prefetch={prefetch} {...rest}>
      {body}
    </Link>
  );
}

/** 폼 안의 버튼 — TextCta 와 같은 모양 (name · value · formAction · aria-pressed 같은 속성은 그대로 넘김) */
export function ButtonCta({
  children,
  type = "button",
  kind = "primary",
  size = "md",
  tone = "light",
  arrow,
  className,
  ...rest
}: CtaLook &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children" | "type"> & {
    children: ReactNode;
    type?: "button" | "submit" | "reset";
    arrow?: boolean;
    className?: string;
  }) {
  return (
    <button type={type} className={ctaClass({ kind, size, tone }, className)} {...rest}>
      <CtaBody arrow={wantsArrow(kind, arrow)}>{children}</CtaBody>
    </button>
  );
}

/** 전화 — 「TEL 010-7930-1332」. 기본은 하람마케팅 번호(company.phone), 번호가 없으면 그리지 않음 */
export function PhoneCta({
  number = company.phone,
  size = "md",
  tone = "light",
  className,
}: {
  number?: string | null;
  size?: CtaSize;
  tone?: CtaTone;
  className?: string;
}) {
  const digits = number?.replace(/[^\d+]/g, "") ?? "";
  if (!number || !digits) return null;
  return (
    <a href={`tel:${digits}`} className={join("lc-tel", `is-${size}`, tone === "dark" && "is-dark", className)}>
      <span className="lc-tel-label" aria-hidden="true">
        TEL
      </span>
      <span className="lc-sr">전화 </span>
      <span className="lc-tel-num">{number}</span>
    </a>
  );
}

/** 이전 · 다음 링크 — 작은 이름표(이전 서비스) 아래 제목 한 줄 + 화살표 + 1px 밑줄(올리면 대표색 1.5px).
    상자 없이, 이전은 왼쪽 화살표 · 다음은 오른쪽 화살표. 제목이 길면 말줄임 */
export function PagerCta({
  href,
  dir,
  label,
  children,
  className,
}: {
  href: string;
  dir: "prev" | "next";
  label: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={join("lc-pager", `is-${dir}`, className)}>
      <span className="lc-pager-label">{label}</span>
      <span className="lc-in">
        {dir === "prev" ? <CtaArrow /> : null}
        <span className="lc-pager-title">{children}</span>
        {dir === "next" ? <CtaArrow /> : null}
        <span className="lc-line" aria-hidden="true" />
      </span>
    </Link>
  );
}

/** 나란히 놓이는 버튼 묶음 — 사이에 가는 세로선. 좁은 화면에서는 위아래로 쌓고 선을 숨김(stack={false} 면 한 줄 그대로) */
export function CtaRow({
  children,
  align = "start",
  tone = "light",
  stack = true,
  className,
}: {
  children: ReactNode;
  align?: "start" | "center" | "end";
  tone?: CtaTone;
  stack?: boolean;
  className?: string;
}) {
  const items = Children.toArray(children).filter(Boolean);
  return (
    <div className={join("lc-row", align !== "start" && `is-${align}`, !stack && "is-inline", tone === "dark" && "is-dark", className)}>
      {items.flatMap((item, index) => (index === 0 ? [item] : [<span key={`lc-divider-${index}`} className="lc-divider" aria-hidden="true" />, item]))}
    </div>
  );
}
