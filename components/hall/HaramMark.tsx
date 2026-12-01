import Image from "next/image";

/** 하람 로고(HR 모노그램 — haramevent.kr 로고와 같은 그림)를 검은색으로. 파일: public/images/platform/haram-mark.svg
   옆에 '하람마케팅' 글자를 함께 두므로 그림 자체는 읽기 프로그램에서 건너뜁니다(alt="") */
export default function HaramMark({ className, eager = false }: { className?: string; eager?: boolean }) {
  return (
    <Image
      src="/images/platform/haram-mark.svg"
      alt=""
      width={629}
      height={636}
      className={className}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
    />
  );
}
