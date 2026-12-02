import type { ReactNode } from "react";
import { todayKst } from "@/lib/platform/calendar";
import { SCHEDULE_KIND_LABEL, SURFACE_LABEL, dayMonthLabel, naverSearchUrl } from "@/lib/platform/format";
import type { ScheduleItem } from "@/lib/platform/types";
import { IconOut } from "./icons";

/* 상단 노출 — 결과 글이 네이버 검색 위쪽에 나오는 검색어 · 순위.
   개요 맨 위 검은 카드: 왼쪽 글(제목 · 종류 · 날짜 · 결과 보기), 오른쪽 검색어마다 큰 순위(누르면 그 검색 결과를 새 창으로).
   좁은 화면은 제목 → 순위 → 결과 보기 차례로 쌓임.
   스타일: app/(platform)/hall.css (.hp-top) */

/** ISO 시각 → 한국 날짜 '12월 2일' */
const checkedDay = (iso: string) => dayMonthLabel(todayKst(Date.parse(iso)));

export function TopCard({ item, tools }: { item: ScheduleItem; tools?: ReactNode }) {
  return (
    <article className="hp-top">
      <div className="hp-top-main">
        <p className="hp-top-label">
          <span className="hp-top-badge">
            <i aria-hidden="true" />
            상단 노출
          </span>
          {item.topAt ? <span>{checkedDay(item.topAt)} 확인</span> : null}
        </p>
        <h2 className="hp-top-title">{item.linkTitle || item.title}</h2>
        <p className="hp-top-meta">
          {SCHEDULE_KIND_LABEL[item.kind]}
          <i aria-hidden="true" />
          {dayMonthLabel(item.date)}
        </p>
      </div>
      <ul className={`hp-top-ranks is-${item.top.length}`} aria-label="상단 노출 검색어">
        {item.top.map((row) => (
          <li key={`${row.surface}-${row.keyword}`}>
            <a href={naverSearchUrl(row.keyword, row.surface)} target="_blank" rel="noopener noreferrer">
              <span className="hp-top-kw">{row.keyword}</span>
              <strong className="hp-top-rank">
                {row.rank === null ? (
                  "상단"
                ) : (
                  <>
                    {row.rank}
                    <small>위</small>
                  </>
                )}
              </strong>
              <span className="hp-top-sf">
                네이버 {SURFACE_LABEL[row.surface]}
                <IconOut />
              </span>
              <span className="sr-only">(새 창에서 검색 결과 보기)</span>
            </a>
          </li>
        ))}
      </ul>
      <a href={item.link} target="_blank" rel="noopener noreferrer" className="hp-top-go">
        결과 보기
        <IconOut />
        <span className="sr-only">(새 창)</span>
      </a>
      {tools}
    </article>
  );
}
