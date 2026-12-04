import Image from "next/image";
import { SITE_IMAGES } from "@/lib/site-images";

/* 이미지 자리 하나 — lib/site-images.ts 의 칸(slot)을 그립니다.
   · src 가 비어 있으면 빗금 칸 + 왼쪽 위 이름표 (읽기 프로그램에서는 건너뜀)
   · src 를 채우면 그 이미지를 칸 비율 그대로 꽉 채움
   칸 비율은 slot 의 ratio, 모서리 · 빗금 모양은 app/(site)/site.css 의 .hs-img */
export function SiteImage({
  slot,
  className = "",
  sizes = "(max-width: 1023px) 100vw, 50vw",
  priority = false,
}: {
  slot: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const item = SITE_IMAGES[slot];
  if (!item) return null;
  const style = { aspectRatio: item.ratio.replace(":", " / ") };

  if (item.src) {
    return (
      <div className={`hs-img ${className}`} style={style}>
        <Image src={item.src} alt={item.alt ?? ""} fill sizes={sizes} priority={priority} />
      </div>
    );
  }
  return (
    <div className={`hs-img is-ph ${className}`} style={style} aria-hidden="true" data-slot={slot}>
      <span>이미지 · {item.label}</span>
    </div>
  );
}
