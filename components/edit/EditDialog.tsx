"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { IconClose } from "@/components/hall/icons";
import { CtaBody, ctaClass, type CtaLook } from "@/components/LineCta";

/* 고객 화면 미리보기의 편집 팝업 — 버튼을 누르면 가운데 창(<dialog>)이 뜨고, 안에 하람 입력 폼이 들어갑니다.
   저장하면 서버가 같은 화면으로 돌려보내며 주소에 t(시각)를 붙이는데, t 가 바뀌면 팝업을 닫고 폼을 새로 그립니다.
   폼은 처음 열 때 그립니다(화면에 팝업이 많아도 무겁지 않게). Esc · 바깥 누르기 · 닫기 버튼으로 닫힘
   여는 버튼: className 에 is-icon 이 있으면 아이콘만 있는 동그란 단추(ed-btn), 아니면 상자 없는 글자 버튼(LineCta)
   — 편집 도구는 고객 화면 버튼과 구분되게 점선 밑줄(ed-cta, edit.css) */
export default function EditDialog({
  label,
  title,
  icon,
  className = "ed-cta",
  look = { kind: "secondary", size: "sm" },
  wide = false,
  children,
}: {
  /** 여는 버튼 글자 (아이콘만 쓰는 버튼이면 읽기 프로그램용으로 씀) */
  label: string;
  title: string;
  icon?: ReactNode;
  className?: string;
  /** 글자 버튼 모양 (기본 보조 · 작게) — 검정 미리보기 띠 위에서는 tone: "dark" */
  look?: CtaLook;
  wide?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [opened, setOpened] = useState(false);
  const stamp = useSearchParams().get("t") ?? "";

  // 저장 뒤 같은 화면으로 돌아오면(t 바뀜) 닫기
  useEffect(() => {
    ref.current?.close();
  }, [stamp]);

  const iconOnly = className.includes("is-icon");
  return (
    <>
      <button
        type="button"
        className={iconOnly ? className : ctaClass(look, className)}
        aria-label={iconOnly ? label : undefined}
        title={iconOnly ? label : undefined}
        onClick={() => {
          setOpened(true);
          ref.current?.showModal();
        }}
      >
        {iconOnly ? (
          icon
        ) : (
          <CtaBody arrow={false}>
            {icon}
            {label}
          </CtaBody>
        )}
      </button>
      <dialog
        ref={ref}
        className={wide ? "ed-dialog is-wide" : "ed-dialog"}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === ref.current) ref.current?.close();
        }}
      >
        <div className="ed-dialog-box">
          <div className="ed-dialog-head">
            <h2 id={titleId}>{title}</h2>
            <button type="button" className="ed-dialog-close" aria-label="닫기" onClick={() => ref.current?.close()}>
              <IconClose />
            </button>
          </div>
          <div className="ed-dialog-body" key={stamp}>
            {opened ? children : null}
          </div>
        </div>
      </dialog>
    </>
  );
}
