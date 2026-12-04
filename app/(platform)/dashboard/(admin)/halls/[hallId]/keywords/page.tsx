import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdminForm from "@/components/admin/AdminForm";
import { KeywordAddFields, KeywordRows } from "@/components/admin/forms";
import { AdminNotice, DataChip, Panel } from "@/components/admin/ui";
import { ButtonCta, CtaRow } from "@/components/LineCta";
import { addKeywords, setAllKeywordsVisible } from "@/lib/platform/admin-actions";
import { requireAdmin } from "@/lib/platform/dal";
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
          <KeywordAddFields hallId={hall.id} />
        </AdminForm>
      </Panel>

      <Panel
        title={`키워드 ${keywords.length}개`}
        note={`보이는 키워드 ${visible}개`}
        end={
          keywords.length ? (
            <CtaRow stack={false} className="ad-inline-actions">
              <form action={setAllKeywordsVisible}>
                <input type="hidden" name="hallId" value={hall.id} />
                <input type="hidden" name="visible" value="on" />
                <ButtonCta type="submit" kind="secondary" size="sm" disabled={visible === keywords.length}>
                  모두 보이기
                </ButtonCta>
              </form>
              <form action={setAllKeywordsVisible}>
                <input type="hidden" name="hallId" value={hall.id} />
                <input type="hidden" name="visible" value="off" />
                <ButtonCta type="submit" kind="secondary" size="sm" disabled={visible === 0}>
                  모두 숨기기
                </ButtonCta>
              </form>
            </CtaRow>
          ) : null
        }
        flush
      >
        {keywords.length ? (
          <KeywordRows hallId={hall.id} keywords={keywords} ranks={sample ? ranks : undefined} />
        ) : (
          <p className="ad-empty-line is-pad">아직 넣은 키워드가 없습니다.</p>
        )}
      </Panel>
    </>
  );
}
