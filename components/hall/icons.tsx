import type { SVGProps } from "react";

/* 웨딩홀 플랫폼 선 아이콘 — 24 격자, 선 굵기 1.7, 색은 글자색(currentColor)을 따름 */

type IconProps = SVGProps<SVGSVGElement>;

function Base({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconHome = (props: IconProps) => (
  <Base {...props}>
    <path d="M4 10.4 12 4l8 6.4V19a1 1 0 0 1-1 1h-4.6v-5.6H9.6V20H5a1 1 0 0 1-1-1z" />
  </Base>
);

/** 키워드 순위 — 시상대 */
export const IconRank = (props: IconProps) => (
  <Base {...props}>
    <path d="M9 20V9.5h6V20M3.5 20v-6h5.5M15 14h5.5v6M2.5 20h19" />
    <path d="M11.2 6.6 12 4.5l.8 2.1" />
  </Base>
);

/** 방문 분석 — 오르는 선 */
export const IconVisit = (props: IconProps) => (
  <Base {...props}>
    <path d="M3.5 19.5h17" />
    <path d="m4.5 15 4.6-4.6 3.4 3.4 6.5-6.6" />
    <path d="M14.8 7.2h4.2v4.2" />
  </Base>
);

/** 채널 관리 — 고리 */
export const IconLink = (props: IconProps) => (
  <Base {...props}>
    <path d="M10.2 13.8a3.9 3.9 0 0 0 5.5 0l3.1-3.1a3.9 3.9 0 0 0-5.5-5.5l-1.2 1.2" />
    <path d="M13.8 10.2a3.9 3.9 0 0 0-5.5 0l-3.1 3.1a3.9 3.9 0 0 0 5.5 5.5l1.2-1.2" />
  </Base>
);

/** 서버 — 실시간 확인 에이전트 */
export const IconServer = (props: IconProps) => (
  <Base {...props}>
    <rect x="3.75" y="4" width="16.5" height="7" rx="1.75" />
    <rect x="3.75" y="13" width="16.5" height="7" rx="1.75" />
    <path d="M7.5 7.5h.01M7.5 16.5h.01" strokeWidth="2.4" />
    <path d="M11.5 7.5h5M11.5 16.5h5" />
  </Base>
);

/** 마케팅 일정 — 달력 */
export const IconCalendar = (props: IconProps) => (
  <Base {...props}>
    <rect x="3.75" y="5" width="16.5" height="15.25" rx="2" />
    <path d="M3.75 9.75h16.5M8 3v4M16 3v4" />
    <path d="M8 13.25h.01M12 13.25h.01M16 13.25h.01M8 16.75h.01M12 16.75h.01" strokeWidth="2.2" />
  </Base>
);

/** 월간 리포트 — 문서 */
export const IconDoc = (props: IconProps) => (
  <Base {...props}>
    <path d="M14 3.5H7a1.5 1.5 0 0 0-1.5 1.5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z" />
    <path d="M14 3.5V8h4.5M9 12.5h6M9 16h4" />
  </Base>
);

export const IconSearch = (props: IconProps) => (
  <Base {...props}>
    <circle cx="10.8" cy="10.8" r="6.3" />
    <path d="m15.5 15.5 4.6 4.6" />
  </Base>
);

export const IconPhone = (props: IconProps) => (
  <Base {...props}>
    <path d="M8.3 3.8 6 4.2a2 2 0 0 0-1.6 2.2 15.4 15.4 0 0 0 13.2 13.2 2 2 0 0 0 2.2-1.6l.4-2.3a1.2 1.2 0 0 0-.8-1.3l-2.8-1a1.2 1.2 0 0 0-1.3.3l-1.2 1.3a10.6 10.6 0 0 1-4.9-4.9l1.3-1.2a1.2 1.2 0 0 0 .3-1.3l-1-2.8a1.2 1.2 0 0 0-1.3-.8z" />
  </Base>
);

/** 새 창으로 열림 */
export const IconOut = (props: IconProps) => (
  <Base {...props}>
    <path d="M9.5 5.5H6A1.5 1.5 0 0 0 4.5 7v11A1.5 1.5 0 0 0 6 19.5h11a1.5 1.5 0 0 0 1.5-1.5v-3.5" />
    <path d="M13.5 4.5h6v6M19.5 4.5 11 13" />
  </Base>
);

/** CRM · ERP — 업무 프로그램 (네 칸) */
export const IconApps = (props: IconProps) => (
  <Base {...props}>
    <rect x="4.5" y="4.5" width="6" height="6" rx="1.5" />
    <rect x="13.5" y="4.5" width="6" height="6" rx="1.5" />
    <rect x="4.5" y="13.5" width="6" height="6" rx="1.5" />
    <rect x="13.5" y="13.5" width="6" height="6" rx="1.5" />
  </Base>
);

/** 고치기 (연필) */
export const IconPencil = (props: IconProps) => (
  <Base {...props}>
    <path d="M14.5 5.5 18.5 9.5M5 19l1-4.5L15.8 4.7a1.4 1.4 0 0 1 2 0l1.5 1.5a1.4 1.4 0 0 1 0 2L9.5 18 5 19Z" />
  </Base>
);

/** 지우기 (휴지통) */
export const IconTrash = (props: IconProps) => (
  <Base {...props}>
    <path d="M4.5 7h15M10 11v6M14 11v6M6.5 7l.8 11.2A1.5 1.5 0 0 0 8.8 19.5h6.4a1.5 1.5 0 0 0 1.5-1.3L17.5 7M9.5 7V5.5A1 1 0 0 1 10.5 4.5h3a1 1 0 0 1 1 1V7" />
  </Base>
);

/** 완료 (체크) */
export const IconCheck = (props: IconProps) => (
  <Base {...props}>
    <path d="m5.5 12.5 4 4 9-9" />
  </Base>
);

export const IconChevron = (props: IconProps) => (
  <Base {...props}>
    <path d="m9.5 6 6 6-6 6" />
  </Base>
);

export const IconPlus = (props: IconProps) => (
  <Base {...props}>
    <path d="M12 5v14M5 12h14" />
  </Base>
);

export const IconClose = (props: IconProps) => (
  <Base {...props}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Base>
);

/** 하람 관리 — 웨딩홀 목록 (건물) */
export const IconHalls = (props: IconProps) => (
  <Base {...props}>
    <path d="M4 20V8.5L12 4l8 4.5V20M2.5 20h19M9 20v-5h6v5M8 10.5h.01M12 10.5h.01M16 10.5h.01" />
  </Base>
);

/** 공지 — 확성기 */
export const IconNotice = (props: IconProps) => (
  <Base {...props}>
    <path d="M4 10v4a1 1 0 0 0 1 1h2l6 4V5L7 9H5a1 1 0 0 0-1 1zM17 9a4 4 0 0 1 0 6M19.5 6.5a7.5 7.5 0 0 1 0 11" />
  </Base>
);

/** 설정 — 조절 막대 */
export const IconSliders = (props: IconProps) => (
  <Base {...props}>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5" />
  </Base>
);

/** 고객 화면으로 보기 — 눈 */
export const IconEye = (props: IconProps) => (
  <Base {...props}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="3" />
  </Base>
);

/** 순서 위로 · 아래로 */
export const IconUp = (props: IconProps) => (
  <Base {...props}>
    <path d="m6 14.5 6-6 6 6" />
  </Base>
);

export const IconDown = (props: IconProps) => (
  <Base {...props}>
    <path d="m6 9.5 6 6 6-6" />
  </Base>
);
