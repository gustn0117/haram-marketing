import type { ReactNode } from "react";
import { SCHEDULE_KIND_LABEL, SURFACE_LABEL, TOP_RANK_SURFACE, dayMonthLabel, naverSearchUrl, topRankKey } from "@/lib/platform/format";
import type { ScheduleItem } from "@/lib/platform/types";
import { TextCta } from "@/components/LineCta";
import { IconOut, IconSearch } from "./icons";
import { TopRankCell, TopState } from "./top-live";
import { StatusChip } from "./ui";

/* 상단 노출 — 결과 글이 네이버 검색 위쪽에 나오는 검색어.
   개요 맨 위 옅은 그레이지 카드. 왼쪽은 검색 화면 그림(첫 검색어가 든 검색창 · 맨 위에 이 글 · 아래 흐린 줄, 누르면 실제 네이버 검색 결과),
   오른쪽은 '상단 노출' · 순위 확인 시각 · 검색어마다 순위와 네이버 검색 결과 링크 · 결과 보기.
   순위는 마케팅 프로그램 자료(getTopRanks)에서 결과 글 종류에 맞는 영역으로 붙입니다 — 블로그 글이면 '블로그 1위'.
   순위 · 확인 시각은 TopRanksProvider(components/hall/top-live.tsx) 안에서 1분마다 새로 받고,
   PC 의 실시간 추적이 지금 확인 중인 순위면 오른쪽 위에 '● 실시간'.
   순위가 하나도 없으면(연결 전 · 프로그램이 확인하지 않는 검색어) 오른쪽 위는 '연동 전'.
   좁은 화면은 제목 → 검색 화면 그림 → 검색어 → 결과 보기 차례(479px 이하는 '네이버 통합검색'을 검색어 아래 줄로).
   스타일: app/(platform)/hall.css (.hp-top) */

export function TopCard({ item, tools }: { item: ScheduleItem; tools?: ReactNode }) {
  const [first] = item.top;
  const surface = TOP_RANK_SURFACE[item.kind];
  const keys = surface ? item.top.map((row) => topRankKey(row.keyword, surface)) : [];
  return (
    <article className="hp-top">
      <div className="hp-top-head">
        <h2>상단 노출</h2>
        <TopState
          keys={keys}
          fallback={
            <p className="hp-top-state">
              순위
              <StatusChip status="planned" />
            </p>
          }
        />
      </div>
      <a href={naverSearchUrl(first.keyword, first.surface)} target="_blank" rel="noopener noreferrer" className="hp-top-shot">
        <span className="hp-top-bar">
          <IconSearch />
          {first.keyword}
        </span>
        <span className="hp-top-row is-ours">
          <strong>{item.linkTitle || item.title}</strong>
          <small>
            {SCHEDULE_KIND_LABEL[item.kind]} · {dayMonthLabel(item.date)}
          </small>
        </span>
        <span className="hp-top-row is-ghost" aria-hidden="true">
          <i />
          <i />
        </span>
        <span className="hp-top-row is-ghost" aria-hidden="true">
          <i />
          <i />
        </span>
        <span className="sr-only">
          네이버 {SURFACE_LABEL[first.surface]}에서 {first.keyword} 검색 결과 보기 (새 창)
        </span>
      </a>
      <ul className="hp-top-keys" aria-label="상단 노출 검색어">
        {item.top.map((row) => (
          <li key={`${row.surface}-${row.keyword}`}>
            <a href={naverSearchUrl(row.keyword, row.surface)} target="_blank" rel="noopener noreferrer">
              <IconSearch className="hp-top-key-icon" />
              <strong>{row.keyword}</strong>
              {surface ? <TopRankCell rankKey={topRankKey(row.keyword, surface)} surface={surface} /> : <span className="hp-top-rank" />}
              <span className="hp-top-where">네이버 {SURFACE_LABEL[row.surface]}</span>
              <IconOut className="hp-top-out" />
              <span className="sr-only">(새 창)</span>
            </a>
          </li>
        ))}
      </ul>
      <TextCta href={item.link} target="_blank" rel="noopener noreferrer" className="hp-top-go">
        결과 보기
        <span className="sr-only">(새 창)</span>
      </TextCta>
      {tools}
    </article>
  );
}
