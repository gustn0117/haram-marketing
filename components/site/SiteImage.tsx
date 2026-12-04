import Image from "next/image";
import { SITE_IMAGES, type SiteImageSlot } from "@/lib/site-images";

/* 이미지 자리 하나 — lib/site-images.ts 의 칸(slot)을 그립니다.
   · src 가 비어 있으면 빗금 칸 + 왼쪽 위 이름표 (읽기 프로그램에서는 건너뜀)
   · src 를 채우면 그 이미지를 칸 비율 그대로 꽉 채움
   칸 비율은 slot 의 ratio(ratio 를 주면 그 비율로 — 이미지는 가운데 기준으로 잘림), 모서리 · 빗금 모양은 app/(site)/site.css 의 .hs-img
   fill 이면 비율 없이 부모(position: relative)를 가득 덮음 — 첫 화면 바탕처럼 글자 뒤에 깔 때
   decorative 면 이미지를 넣어도 alt 를 비움 — 링크 안이라 옆 제목이 이미 그림을 설명할 때 */
export function SiteImage({
  slot,
  className = "",
  sizes = "(max-width: 1023px) 100vw, 50vw",
  priority = false,
  fill = false,
  decorative = false,
  ratio,
}: {
  slot: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  fill?: boolean;
  decorative?: boolean;
  ratio?: SiteImageSlot["ratio"];
}) {
  const item = SITE_IMAGES[slot];
  if (!item) return null;
  const style = fill ? undefined : { aspectRatio: (ratio ?? item.ratio).replace(":", " / ") };
  const base = `hs-img${fill ? " is-fill" : ""}`;

  if (item.src) {
    return (
      <div className={`${base} ${className}`} style={style} data-slot={slot}>
        <Image src={item.src} alt={decorative ? "" : (item.alt ?? "")} fill sizes={sizes} preload={priority} />
      </div>
    );
  }
  return (
    <div className={`${base} is-ph ${className}`} style={style} aria-hidden="true" data-slot={slot}>
      <span>이미지 · {item.label}</span>
    </div>
  );
}
