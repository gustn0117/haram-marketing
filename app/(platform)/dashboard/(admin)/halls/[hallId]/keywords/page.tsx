import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdminForm from "@/components/admin/AdminForm";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { AdminNotice, DataChip, Field, Panel } from "@/components/admin/ui";
import { IconDown, IconUp } from "@/components/hall/icons";
import { addKeywords, deleteKeyword, moveKeyword, setAllKeywordsVisible, updateKeyword } from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
import { RANK_SURFACES, SURFACE_LABEL, num } from "@/lib/platform/format";
import { sampleKeywordRows } from "@/lib/platform/sample";
import { readPlatformData } from "@/lib/platform/store";

export const metadata: Metadata = { title: "키워드" };

/* 웨딩홀 키워드 — 여러 개 한 번에 넣기 · 줄마다 이름 · 확인 영역 · 대표 영역 · 월 검색량 · 웨딩홀 화면에 보이기 · 순서 · 지우기.
   순위 숫자가 '샘플 숫자'면 줄마다 지금 웨딩홀 화면에 보이는 샘플 순위를 함께 보여 줍니다 */
export default async function HallKeywordsPage({
  params,
  searchParams,
}: {
  params: Promise<{ hallId: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  await requireAdmin();
  const [{ hallId }, query, data] = await Promise.all([params, searchParams, readPlatformData()]);
  const hall = data.halls.find((item) => item.id === hallId);
  if (!hall) notFound();
  const keywords = data.keywords.filter((item) => item.hallId === hall.id).sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
  const sample = hall.settings.rankData === "sample";
  const ranks = new Map(sample ? sampleKeywordRows(hall.id, keywords).map((row) => [row.id, row.ranks[row.primary]]) : []);
  const visible = keywords.filter((item) => item.visible).length;

  return (
    <>
      <AdminNotice code={query.notice} />

      <Panel
        title="키워드 넣기"
        note="한 줄에 하나씩 (쉼표로 나눠도 됨). 이미 있는 키워드는 건너뜁니다."
        end={
          <p className="ad-chip-row">
            <DataChip label="순위" mode={hall.settings.rankData} />
            <Link href={`/dashboard/halls/${hall.id}/screen`} className="ad-link">
              숫자 자료 바꾸기
            </Link>
          </p>
        }
      >
        <AdminForm action={addKeywords} submit="키워드 넣기">
          <input type="hidden" name="hallId" value={hall.id} />
          <div className="ad-grid">
            <Field label="키워드" htmlFor="k-words" wide required>
              <textarea id="k-words" className="hp-input" name="keywords" rows={4} required placeholder={"동탄 웨딩홀\n동탄 결혼식장\n동탄 스몰웨딩"} />
            </Field>
            <fieldset className="ad-field">
              <legend className="ad-label">확인할 검색 영역</legend>
              <div className="ad-checks">
                {RANK_SURFACES.map((surface) => (
                  <label key={surface}>
                    <input type="checkbox" name="surfaces" value={surface} defaultChecked />
                    <span>{SURFACE_LABEL[surface]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="대표 영역" htmlFor="k-primary" hint="웨딩홀 화면의 순위 · 추이 · 7일 변동 기준">
              <select id="k-primary" className="hp-input" name="primary" defaultValue="integrated">
                {RANK_SURFACES.map((surface) => (
                  <option key={surface} value={surface}>
                    {SURFACE_LABEL[surface]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="월 검색량" htmlFor="k-searches" hint="키워드를 하나만 넣을 때 씁니다. 여러 개면 넣은 뒤 줄마다 고칩니다.">
              <input id="k-searches" className="hp-input" name="monthlySearches" inputMode="numeric" placeholder="예: 7400" autoComplete="off" />
            </Field>
          </div>
        </AdminForm>
      </Panel>

      <Panel
        title={`키워드 ${keywords.length}개`}
        note={`웨딩홀 화면에 보이는 키워드 ${visible}개 · 위에 있는 키워드부터 순서대로 보입니다.`}
        end={
          keywords.length ? (
            <div className="ad-inline-actions">
              <form action={setAllKeywordsVisible}>
                <input type="hidden" name="hallId" value={hall.id} />
                <input type="hidden" name="visible" value="on" />
                <button type="submit" className="hp-btn is-line is-sm" disabled={visible === keywords.length}>
                  모두 보이기
                </button>
              </form>
              <form action={setAllKeywordsVisible}>
                <input type="hidden" name="hallId" value={hall.id} />
                <input type="hidden" name="visible" value="off" />
                <button type="submit" className="hp-btn is-line is-sm" disabled={visible === 0}>
                  모두 숨기기
                </button>
              </form>
            </div>
          ) : null
        }
        flush
      >
        {keywords.length ? (
          <>
            <div className="ad-kw-head" aria-hidden="true">
              <span>순서</span>
              <span>키워드</span>
              <span>확인 영역</span>
              <span>대표 영역</span>
              <span>월 검색량</span>
              <span>보이기</span>
              <span />
            </div>
            <ul className="ad-kw-list">
              {keywords.map((keyword, i) => {
                const rank = ranks.get(keyword.id);
                return (
                  <li key={keyword.id} className={keyword.visible ? "ad-kw" : "ad-kw is-hidden"}>
                    <form action={updateKeyword} className="ad-kw-form">
                      <input type="hidden" name="id" value={keyword.id} />
                      <input type="hidden" name="hallId" value={hall.id} />
                      <div className="ad-order">
                        <button type="submit" formAction={moveKeyword} name="dir" value="up" className="ad-icon-btn" aria-label={`${keyword.keyword} 위로`} disabled={i === 0}>
                          <IconUp />
                        </button>
                        <button
                          type="submit"
                          formAction={moveKeyword}
                          name="dir"
                          value="down"
                          className="ad-icon-btn"
                          aria-label={`${keyword.keyword} 아래로`}
                          disabled={i === keywords.length - 1}
                        >
                          <IconDown />
                        </button>
                      </div>
                      <div className="ad-kw-name">
                        <label className="sr-only" htmlFor={`kw-${keyword.id}`}>
                          키워드
                        </label>
                        <input id={`kw-${keyword.id}`} className="hp-input" name="keyword" defaultValue={keyword.keyword} maxLength={40} required />
                        {sample ? <small>샘플 순위 {rank === undefined ? "—" : rank === null ? "순위 밖" : `${rank}위`}</small> : null}
                      </div>
                      <fieldset className="ad-kw-surfaces">
                        <legend className="sr-only">{keyword.keyword} 확인 영역</legend>
                        {RANK_SURFACES.map((surface) => (
                          <label key={surface}>
                            <input type="checkbox" name="surfaces" value={surface} defaultChecked={keyword.surfaces.includes(surface)} />
                            <span>{SURFACE_LABEL[surface]}</span>
                          </label>
                        ))}
                      </fieldset>
                      <div>
                        <label className="sr-only" htmlFor={`kp-${keyword.id}`}>
                          {keyword.keyword} 대표 영역
                        </label>
                        <select id={`kp-${keyword.id}`} className="hp-input" name="primary" defaultValue={keyword.primary}>
                          {RANK_SURFACES.map((surface) => (
                            <option key={surface} value={surface}>
                              {SURFACE_LABEL[surface]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="sr-only" htmlFor={`ks-${keyword.id}`}>
                          {keyword.keyword} 월 검색량
                        </label>
                        <input
                          id={`ks-${keyword.id}`}
                          className="hp-input"
                          name="monthlySearches"
                          inputMode="numeric"
                          defaultValue={keyword.monthlySearches === null ? "" : num(keyword.monthlySearches)}
                          placeholder="—"
                          autoComplete="off"
                        />
                      </div>
                      <label className="ad-switch is-compact">
                        <input type="checkbox" name="visible" defaultChecked={keyword.visible} role="switch" aria-label={`${keyword.keyword} 웨딩홀 화면에 보이기`} />
                        <span className="ad-switch-track" aria-hidden="true" />
                      </label>
                      <div className="ad-kw-actions">
                        <button type="submit" className="hp-btn is-dark is-sm">
                          저장
                        </button>
                        <ConfirmSubmit formAction={deleteKeyword} className="hp-btn is-ghost is-sm" message={`‘${keyword.keyword}’ 키워드를 지울까요?`}>
                          지우기
                        </ConfirmSubmit>
                      </div>
                    </form>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="ad-empty-line is-pad">아직 넣은 키워드가 없습니다. 위에서 넣어 주세요.</p>
        )}
      </Panel>
    </>
  );
}
