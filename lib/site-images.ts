/* ─────────────────────────────────────────────────────────────
   홈페이지 이미지 목록 — 홈 · 회사소개 · 서비스 상세가 함께 사용

   화면에서는 components/site/SiteImage.tsx 가 그립니다.
     · src 가 비어 있으면 → 빗금 칸 + 왼쪽 위 이름표(label). 칸의 비율(ratio)은 지금도 그대로 잡혀 있음
     · src 를 채우면    → 그 이미지를 칸에 꽉 채워 보여 줌(object-fit: cover, 네모 칸 · 머리카락 선은 칸이 처리)

   이미지를 교체하는 순서 (화면 코드 page.tsx 는 고치지 않아도 됩니다)
     1) 아래 칸마다 적힌 where(어느 화면 어디) · brief(무엇을 담을지) · ratio(가로:세로) · size(만들 크기)를 확인
     2) public/images/site/ 에 file 이름 그대로 저장 — webp, size 의 2배 해상도 권장, 한 장 300KB 안쪽
        (첫 화면 home-hero 만 화면 폭 가득이라 1.5배(2880×1200) · 500KB 안쪽)
     3) 그 칸의 src 에 "/images/site/<file>" 을 적고, alt 에 그림 내용을 한 문장으로 적음
        (꾸밈용이면 alt 는 "" 그대로)
     4) ratio 를 바꾸고 싶으면 이 파일의 ratio 만 바꾸면 칸 모양이 함께 바뀜

   공통 톤 — 사이트 전체 규칙 (app/(site)/site.css · app/globals.css)
     · 흰 바탕 미니멀 사이트(가는 글씨 · 넓은 여백 · 색 거의 없음). 사진도 같은 분위기로:
       밝은 자연광, 흰색 · 옅은 그레이지(#f6f5f2) · 쿨 차콜(#16161a) 위주, 채도 낮게, 빈 공간 넉넉히
     · 골드 · 금박 · 샴페인 광택 · 어두운 갈색 조명(예전 다크 사이트 사진 톤) 쓰지 않음
     · 이미지 바깥에 제목 · 설명을 더하지 않음 (화면 글자로 이미 있음). 기기 화면의 글자는 짧은 기능명으로
     · 인물 · 얼굴 · 손 · 뒷모습 · 실루엣은 이미지와 기기 화면 속 사진 모두에 넣지 않음
     · 사진은 자연광 · 현실적인 소재를 사용. 서비스 화면의 글자 · 폼 · 지도는 HTML/CSS로 구성
     · 순위 · 방문 수 · 매출 같은 숫자나 성과 그래프를 지어내서 넣지 않음
     · 견적서 · 고객 전용의 색 3D 그림(/images/service-art)은 홈페이지에 쓰지 않음 — 이 목록은 사진 · 화면 예시 자리
   ───────────────────────────────────────────────────────────── */

export type SiteImageSlot = {
  /** 빗금 칸 왼쪽 위에 보이는 이름 */
  label: string;
  /** 어느 화면 · 어느 자리 */
  where: string;
  /** 무엇을 담을지 */
  brief: string;
  /** 가로:세로 — 칸 모양 (CSS aspect-ratio) */
  ratio: `${number}:${number}`;
  /** 만들 크기(px, 1배) — 저장은 2배 권장 */
  size: string;
  /** public/images/site/ 아래 파일 이름 */
  file: string;
  /** 채우면 빗금 대신 이 이미지 ("/images/site/<file>") */
  src?: string;
  /** 이미지 설명 한 문장 (꾸밈용이면 "") */
  alt?: string;
};

const SERVICE_EXAMPLES: Record<string, { label: string; brief: string; alt: string }> = {
  instagram: {
    label: "인스타그램 운영 예시",
    alt: "웨딩홀 공간과 꽃 장식 사진으로 구성한 인스타그램 피드와 릴스 화면",
    brief:
      "예식장 인스타그램 계정 운영 화면. 휴대폰 두 대 — 한 대는 피드 격자(인물 없는 홀 전경 · 꽃 장식 사진 9칸), 한 대는 홀 공간 릴스. 계정 이름은 일반적인 예시 이름.",
  },
  blog: {
    label: "블로그 운영 예시",
    alt: "웨딩홀 공간 소개 글을 보여주는 블로그와 모바일 화면",
    brief:
      "예식장 공식 블로그 화면. 브라우저에 블로그 홈(상단 대표 이미지 · 카테고리), 휴대폰에 홀 소개 글(인물 없는 사진 + 짧은 글). 글자와 화면은 코드로 구성.",
  },
  posting: {
    label: "블로그·카페 포스팅 예시",
    alt: "웨딩홀 소개 블로그 글과 웨딩 준비 카페 게시글 화면",
    brief:
      "네이버 블로그 방문 후기 글(홀 사진 + 글 줄)과 웨딩 카페 게시글 목록을 휴대폰 두 대에 나란히. 검색어 · 순위 숫자는 넣지 않음.",
  },
  place: {
    label: "플레이스 예시",
    alt: "웨딩홀 사진과 상담 예약, 지도 위치를 보여주는 모바일 플레이스 화면",
    brief:
      "네이버 플레이스 화면. 휴대폰에 지도 위 웨딩홀 위치 핀과 플레이스 상세(대표 사진 · 영업 정보 · 예약 · 문의 버튼). 별점 · 리뷰 수 같은 숫자는 넣지 않음.",
  },
  crm: {
    label: "CRM·ERP 화면 예시",
    alt: "상담과 계약 업무, 예식 일정을 관리하는 CRM 달력 화면",
    brief:
      "웨딩홀 관리 프로그램 화면. 브라우저에 상담 · 계약 · 예식 준비 메뉴와 일정 달력. 실제 고객 정보 · 금액 · 성과 수치는 넣지 않음.",
  },
  homepage: {
    label: "홈페이지 제작 예시",
    alt: "웨딩홀 홈페이지를 PC와 모바일에 맞춰 구성한 반응형 화면",
    brief:
      "예식장 홈페이지 첫 화면(밝은 홀 사진 · 메뉴 · 상담 버튼)을 모니터와 휴대폰에 띄운 반응형 모습. 홀 이름은 지어낸 이름.",
  },
  landing: {
    label: "랜딩페이지 예시",
    alt: "웨딩홀 방문 상담 안내와 신청 양식을 담은 모바일 랜딩페이지",
    brief:
      "웨딩홀 방문 상담 안내 페이지와 신청 양식(성함 · 연락처 · 방문 희망일 · 신청 버튼)을 휴대폰 두 대에. 글자와 양식은 코드로 구성.",
  },
  fair: {
    label: "박람회 플랫폼 예시",
    alt: "웨딩박람회 사전 등록 페이지와 모바일 입장권 화면",
    brief:
      "웨딩박람회 플랫폼 화면. 휴대폰 한 대에 박람회 안내 · 사전 등록, 다른 한 대에 모바일 입장권(QR 모양). 노트북에 현장 접수 목록을 더해도 좋음.",
  },
  membership: {
    label: "멤버십 화면 예시",
    alt: "디지털 회원증과 회원 전용 혜택을 담은 웨딩 멤버십 화면",
    brief:
      "멤버십 프로그램 화면. 휴대폰에 디지털 회원증(등급 표시) · 혜택 쿠폰 · 이용 내역. 회원증 디자인은 흰 · 그레이지 톤(골드 카드 금지).",
  },
};

export const SITE_IMAGES = {
  /* ── 첫 화면 (app/(site)/page.tsx) ── 칸 모양은 화면이 정함(SiteImage fill) — ratio · size 는 만들 크기 참고용 */
  "home-hero": {
    label: "첫 화면 대표 이미지",
    where:
      "홈 첫 화면 — 화면 폭 가득 깔리는 바탕. 그 위 가운데에 제목 · 소개 두 줄 · 버튼 두 개가 올라감(하온식 첫 화면). PC 에서 높이 620px 안팎, 휴대폰에서는 세로로 긴 칸",
    brief:
      "자연광이 드는 현실적인 규모의 웨딩홀. 큰 창 · 흰 꽃 장식 · 밝은 버진로드와 회색 의자, 과한 대칭이나 광택 없이 자연스러운 사진 질감. 가운데에 가는 차콜 제목이 올라감. PC에서는 위아래, 휴대폰에서는 양옆이 잘리므로 가운데에도 홀 공간이 보이게. 인물 · 휴대폰 · 합성 글자는 넣지 않음. 제목 뒤 흰 안개는 site.css .hs-hero::before가 처리.",
    ratio: "12:5",
    size: "1920×800",
    file: "home-hero.webp",
    src: "/images/site/home-hero.webp",
    alt: "큰 창과 흰 꽃 장식, 버진로드가 있는 인물 없는 웨딩홀",
  },

  /* ── 회사소개 (app/(site)/about/page.tsx) ── */
  "about-intro": {
    label: "회사 소개 이미지",
    where: "회사소개 맨 위 — 대표 문구 오른쪽",
    brief:
      "밝은 콘텐츠 제작 책상. 노트북의 웨딩홀 사진과 카메라, 출력한 홀 공간 사진들. 인물 · 손 · 얼굴 없이 작업 도구와 공간만 표현.",
    ratio: "4:3",
    size: "1200×900",
    file: "about-intro.webp",
    src: "/images/site/about-intro.webp",
    alt: "노트북과 카메라, 웨딩홀 사진을 놓은 밝은 콘텐츠 제작 책상",
  },
  "about-channel-search": {
    label: "검색·플레이스 채널 이미지",
    where: "회사소개 '운영 채널' — 첫 번째 카드 위",
    brief:
      "네이버 검색 결과와 지도(플레이스) 화면을 휴대폰에 띄운 이미지. 검색창 글자는 '웨딩홀'처럼 일반 단어, 실제 업체명 · 순위 숫자 없이.",
    ratio: "16:10",
    size: "960×600",
    file: "about-channel-search.webp",
    src: "/images/site/about-channel-search.webp",
    alt: "웨딩홀 검색 결과와 지도 위치를 보여주는 스마트폰 화면",
  },
  "about-channel-social": {
    label: "SNS·콘텐츠 채널 이미지",
    where: "회사소개 '운영 채널' — 두 번째 카드 위",
    brief:
      "인스타그램 피드(웨딩홀 사진 격자)와 블로그 글 화면을 휴대폰 · 태블릿에 띄운 이미지. 숏폼 한 장면을 더해도 좋음.",
    ratio: "16:10",
    size: "960×600",
    file: "about-channel-social.webp",
    src: "/images/site/about-channel-social.webp",
    alt: "웨딩홀 공식 블로그와 사진 피드 화면",
  },

  /* ── 서비스 상세 9종 (app/(site)/services/[slug]/page.tsx 맨 위 제목 오른쪽) ── */
  ...Object.fromEntries(
    Object.entries(SERVICE_EXAMPLES).map(([id, item]) => [
      `service-${id}`,
      {
        label: item.label,
        where: `서비스 상세 /services/${id} — 맨 위 제목 · 설명 · 버튼 오른쪽. 홈 '서비스' 구역의 그림 칸에도 같은 이미지가 들어감(제작·개발의 작은 칸 4개는 4:3 으로 양옆이 조금 잘림 — 주인공은 가운데에)`,
        brief: item.brief,
        ratio: "16:10",
        size: "1280×800",
        file: `service-${id}.webp`,
        src: `/images/site/service-${id}.webp`,
        alt: item.alt,
      },
    ]),
  ),
} satisfies Record<string, SiteImageSlot> as Record<string, SiteImageSlot>;

export type SiteImageKey = keyof typeof SITE_IMAGES;
