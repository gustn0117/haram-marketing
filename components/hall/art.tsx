import type { ChannelKind } from "@/lib/platform/types";

/* 플랫폼 3D 아이콘 — scripts/platform-art.py 가 표시 크기별로 미리 줄여 둔 파일(public/images/platform/art)을 씁니다.
   작은 3D 그림은 이미지 최적화기나 브라우저가 줄이면 뭉개져서, 크기마다 선명하게 줄인 1x · 2x · 3x 파일을 직접 고릅니다.
   크기를 새로 쓰려면 스크립트의 크기 목록에 넣고 다시 만드세요. */

function Art({ name, size, className, eager = false }: { name: string; size: number; className?: string; eager?: boolean }) {
  const file = (width: number) => `/images/platform/art/${name}-${width}.webp`;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 크기별로 미리 줄인 파일을 화면 밀도에 맞춰 직접 고릅니다(최적화기를 거치면 다시 흐려짐)
    <img
      src={file(size * 2)}
      srcSet={`${file(size)} 1x, ${file(size * 2)} 2x, ${file(size * 3)} 3x`}
      width={size}
      height={size}
      alt=""
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}

/** 채널 종류별 3D 아이콘 (32 · 48 · 64px) */
export function ChannelIcon({ kind, size }: { kind: ChannelKind; size: 32 | 48 | 64 }) {
  return <Art name={`channel-${kind}`} size={size} />;
}

/** 리포트 3D 그림 (64 · 128px) */
export function ReportArt({ size, className }: { size: 64 | 128; className?: string }) {
  return <Art name="report" size={size} className={className} />;
}

/** 웨딩홀 로고 — base 는 크기별 파일 이름 앞부분(…-32.webp ~ …-192.webp, 올릴 때 lib/platform/files.ts 가 만듦) */
export function HallLogo({ base, size, className, eager = false }: { base: string; size: 32 | 48 | 64; className?: string; eager?: boolean }) {
  const file = (width: number) => `${base}-${width}.webp`;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 올릴 때 크기별로 줄여 둔 파일을 화면 밀도에 맞춰 직접 고릅니다
    <img
      src={file(size * 2)}
      srcSet={`${file(size)} 1x, ${file(size * 2)} 2x, ${file(size * 3)} 3x`}
      width={size}
      height={size}
      alt=""
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}
