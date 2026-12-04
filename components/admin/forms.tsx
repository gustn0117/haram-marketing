import AdminForm from "@/components/admin/AdminForm";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ButtonCta, CtaRow } from "@/components/LineCta";
import { Field } from "@/components/admin/ui";
import { ChannelIcon, HallLogo } from "@/components/hall/art";
import { IconDown, IconUp } from "@/components/hall/icons";
import { deleteKeyword, moveKeyword, removeManagerPhoto, updateKeyword, uploadManagerPhoto } from "@/lib/platform/admin-actions";
import {
  CHANNEL_KINDS,
  CHANNEL_LABEL,
  CHANNEL_METRICS,
  CHANNEL_STATUSES,
  RANK_SURFACES,
  SCHEDULE_KIND_LABEL,
  STATUS_LABEL,
  SURFACE_LABEL,
  TARGET_KINDS,
  num,
  sizeLabel,
} from "@/lib/platform/format";
import type { ChannelRecord, HallRecord, KeywordRecord, NoticeRecord, ReportRecord, TargetKind } from "@/lib/platform/types";

/* 하람 입력 칸 묶음 — 관리 화면과 '고객 화면으로 보기'의 편집 팝업(components/edit)이 같이 씁니다.
   uid 는 한 화면에 같은 폼이 여러 개 있을 때(팝업마다) 입력 칸 id 가 겹치지 않게 붙이는 꼬리입니다.
   back 을 주면 저장 뒤 그 화면(고객 화면)으로 돌아옵니다(lib/platform/admin-actions.ts 의 finish). */

/** 돌아갈 화면 — 없으면 아무것도 넣지 않음 */
export function Back({ to }: { to?: string }) {
  return to ? <input type="hidden" name="back" value={to} /> : null;
}

/* ── 채널 ── */

/** 채널 넣기 · 고치기 — 숫자 칸과 상태 고르기는 그 숫자 자료가 '샘플 숫자'일 때(numbers)만 */
export function ChannelFields({ hallId, channel, numbers, uid = "" }: { hallId: string; channel: ChannelRecord | null; numbers: boolean; uid?: string }) {
  return (
    <>
      <input type="hidden" name="id" value={channel?.id ?? ""} />
      <input type="hidden" name="hallId" value={hallId} />
      {channel ? null : (
        <fieldset className="hp-choice ad-field is-wide">
          <legend className="ad-label">종류</legend>
          <div className="hp-choice-list">
            {CHANNEL_KINDS.map((kind, i) => (
              <label key={kind} className="hp-choice-item">
                <input type="radio" name="kind" value={kind} defaultChecked={i === 0} />
                <span>
                  <ChannelIcon kind={kind} size={32} />
                  {CHANNEL_LABEL[kind]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="ad-grid">
        <Field label="주소" htmlFor={`c-url${uid}`} required wide>
          <input id={`c-url${uid}`} className="hp-input" name="url" defaultValue={channel?.url ?? ""} placeholder="https://" required inputMode="url" autoComplete="off" />
        </Field>
        <Field label="이름" htmlFor={`c-label${uid}`}>
          <input id={`c-label${uid}`} className="hp-input" name="label" defaultValue={channel?.label ?? ""} maxLength={40} />
        </Field>
        {channel && numbers ? (
          <Field label="상태" htmlFor={`c-status${uid}`}>
            <select id={`c-status${uid}`} className="hp-input" name="status" defaultValue={channel.status}>
              {CHANNEL_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABEL[status]}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <input type="hidden" name="status" value={channel?.status ?? "planned"} />
        )}
      </div>
      {channel && numbers && channel.kind !== "homepage" ? (
        <fieldset className="ad-group">
          <legend>숫자</legend>
          <div className="ad-grid is-3">
            {CHANNEL_METRICS[channel.kind].map((metric) => (
              <Field key={metric.key} label={`${metric.label} (${metric.unit})`} htmlFor={`m-${metric.key}${uid}`}>
                <input
                  id={`m-${metric.key}${uid}`}
                  className="hp-input"
                  name={`m_${metric.key}`}
                  inputMode="numeric"
                  defaultValue={channel.values[metric.key] ?? ""}
                  autoComplete="off"
                />
              </Field>
            ))}
          </div>
        </fieldset>
      ) : null}
    </>
  );
}

/* ── 키워드 ── */

/** 키워드 여러 개 넣기 — 한 줄에 하나(쉼표도 됨) · 확인 영역 · 대표 영역 · 월 검색량(하나만 넣을 때) */
export function KeywordAddFields({ hallId, uid = "" }: { hallId: string; uid?: string }) {
  return (
    <>
      <input type="hidden" name="hallId" value={hallId} />
      <div className="ad-grid">
        <Field label="키워드" htmlFor={`k-words${uid}`} wide required>
          <textarea id={`k-words${uid}`} className="hp-input" name="keywords" rows={4} required placeholder={"동탄 웨딩홀\n동탄 결혼식장\n동탄 스몰웨딩"} />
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
        <Field label="대표 영역" htmlFor={`k-primary${uid}`}>
          <select id={`k-primary${uid}`} className="hp-input" name="primary" defaultValue="integrated">
            {RANK_SURFACES.map((surface) => (
              <option key={surface} value={surface}>
                {SURFACE_LABEL[surface]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="월 검색량" htmlFor={`k-searches${uid}`}>
          <input id={`k-searches${uid}`} className="hp-input" name="monthlySearches" inputMode="numeric" autoComplete="off" />
        </Field>
      </div>
    </>
  );
}

/** 키워드 줄마다 고치기 — 순서 · 이름 · 확인 영역 · 대표 영역 · 월 검색량 · 보이기 · 저장 · 지우기.
   ranks 를 주면(순위 숫자가 샘플일 때) 이름 아래에 지금 보이는 샘플 순위 */
export function KeywordRows({
  hallId,
  keywords,
  ranks,
  back,
}: {
  hallId: string;
  keywords: KeywordRecord[];
  ranks?: Map<string, number | null | undefined>;
  back?: string;
}) {
  return (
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
          const rank = ranks?.get(keyword.id);
          return (
            <li key={keyword.id} className={keyword.visible ? "ad-kw" : "ad-kw is-hidden"}>
              <form action={updateKeyword} className="ad-kw-form">
                <input type="hidden" name="id" value={keyword.id} />
                <input type="hidden" name="hallId" value={hallId} />
                <Back to={back} />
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
                  {ranks ? <small>샘플 순위 {rank === undefined ? "—" : rank === null ? "순위 밖" : `${rank}위`}</small> : null}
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
                <CtaRow stack={false} className="ad-kw-actions">
                  <ButtonCta type="submit" size="sm">
                    저장
                  </ButtonCta>
                  <ConfirmSubmit formAction={deleteKeyword} look={{ kind: "secondary", size: "sm" }} message={`‘${keyword.keyword}’ 키워드를 지울까요?`}>
                    지우기
                  </ConfirmSubmit>
                </CtaRow>
              </form>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/* ── 월간 리포트 ── */

/** 리포트 넣기 · 고치기 — 달 · 공개일 · 공개일 전 '준비 중' · 요약 · 핵심 숫자 넷 · PDF · 링크 */
export function ReportFields({
  hallId,
  report,
  defaults,
  uid = "",
}: {
  hallId: string;
  report: ReportRecord | null;
  defaults: { month: string; publishAt: string };
  uid?: string;
}) {
  const highlights = [0, 1, 2, 3].map((i) => report?.highlights[i] ?? { label: "", value: "" });
  return (
    <>
      <input type="hidden" name="id" value={report?.id ?? ""} />
      <input type="hidden" name="hallId" value={hallId} />
      <div className="ad-grid is-3">
        <Field label="리포트 달" htmlFor={`r-month${uid}`} required>
          <input id={`r-month${uid}`} className="hp-input" name="month" type="month" defaultValue={report?.month ?? defaults.month} required />
        </Field>
        <Field label="공개일" htmlFor={`r-publish${uid}`} required>
          <input id={`r-publish${uid}`} className="hp-input" name="publishAt" type="date" defaultValue={report?.publishAt ?? defaults.publishAt} required />
        </Field>
        <div className="ad-field">
          <span className="ad-label">공개일 전</span>
          <label className="ad-switch">
            <input type="checkbox" name="showBefore" defaultChecked={report ? report.showBefore : true} role="switch" />
            <span className="ad-switch-track" aria-hidden="true" />
            <span className="ad-switch-text">
              <strong>‘준비 중’으로 보이기</strong>
            </span>
          </label>
        </div>
        <Field label="요약" htmlFor={`r-summary${uid}`} wide>
          <textarea id={`r-summary${uid}`} className="hp-input" name="summary" rows={3} maxLength={400} defaultValue={report?.summary ?? ""} />
        </Field>
      </div>
      <fieldset className="ad-group">
        <legend>핵심 숫자</legend>
        <div className="ad-pairs">
          {highlights.map((item, i) => (
            <div key={i} className="ad-pair">
              <input className="hp-input" name={`hl_label_${i}`} defaultValue={item.label} maxLength={20} placeholder="이름" aria-label={`핵심 숫자 ${i + 1} 이름`} />
              <input className="hp-input" name={`hl_value_${i}`} defaultValue={item.value} maxLength={20} placeholder="값" aria-label={`핵심 숫자 ${i + 1} 값`} />
            </div>
          ))}
        </div>
      </fieldset>
      <fieldset className="ad-group">
        <legend>리포트 파일</legend>
        <div className="ad-grid">
          <Field
            label="PDF 올리기"
            htmlFor={`r-file${uid}`}
            hint={report?.file ? `지금 파일: ${report.file.name} (${sizeLabel(report.file.size)})` : undefined}
          >
            <input id={`r-file${uid}`} className="ad-file" name="file" type="file" accept="application/pdf,.pdf" />
          </Field>
          <Field label="또는 링크" htmlFor={`r-link${uid}`}>
            <input id={`r-link${uid}`} className="hp-input" name="link" defaultValue={report?.link ?? ""} placeholder="https://" inputMode="url" />
          </Field>
        </div>
        {report?.file ? (
          <label className="ad-check-line">
            <input type="checkbox" name="removeFile" />
            지금 올린 PDF 지우기
          </label>
        ) : null}
      </fieldset>
    </>
  );
}

/* ── 공지 ── */

/** 공지 올리기 · 고치기 — 보일 곳(모든 웨딩홀 · 웨딩홀 한 곳) · 보이기 시작 · 내리는 날 · 내용 */
export function NoticeFields({
  notice,
  halls,
  target,
  today,
  uid = "",
}: {
  notice: NoticeRecord | null;
  halls: { id: string; name: string }[];
  /** 넣기 칸의 처음 대상 — 'all' 또는 웨딩홀 번호 */
  target: string;
  today: string;
  uid?: string;
}) {
  return (
    <>
      <input type="hidden" name="id" value={notice?.id ?? ""} />
      <div className="ad-grid is-3">
        <Field label="보일 곳" htmlFor={`n-target${uid}`}>
          <select id={`n-target${uid}`} className="hp-input" name="target" defaultValue={notice ? (notice.hallId ?? "all") : target}>
            <option value="all">모든 웨딩홀</option>
            {halls.map((hall) => (
              <option key={hall.id} value={hall.id}>
                {hall.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="보이기 시작" htmlFor={`n-from${uid}`} required>
          <input id={`n-from${uid}`} className="hp-input" name="from" type="date" defaultValue={notice?.from ?? today} required />
        </Field>
        <Field label="내리는 날" htmlFor={`n-until${uid}`}>
          <input id={`n-until${uid}`} className="hp-input" name="until" type="date" defaultValue={notice?.until ?? ""} />
        </Field>
        <Field label="내용" htmlFor={`n-text${uid}`} wide required>
          <textarea id={`n-text${uid}`} className="hp-input" name="text" rows={3} maxLength={200} required defaultValue={notice?.text ?? ""} />
        </Field>
      </div>
    </>
  );
}

/* ── 담당 매니저 ── */

/** 담당 매니저 — 이름 · 직함 · 전화 · 이메일 · 카카오톡 주소 */
export function ManagerFields({ hall, uid = "" }: { hall: HallRecord; uid?: string }) {
  return (
    <>
      <input type="hidden" name="id" value={hall.id} />
      <div className="ad-grid is-3">
        <Field label="이름" htmlFor={`m-name${uid}`}>
          <input id={`m-name${uid}`} className="hp-input" name="manager" defaultValue={hall.manager} maxLength={20} />
        </Field>
        <Field label="직함" htmlFor={`m-title${uid}`}>
          <input id={`m-title${uid}`} className="hp-input" name="managerTitle" defaultValue={hall.managerTitle} maxLength={30} />
        </Field>
        <Field label="전화" htmlFor={`m-phone${uid}`}>
          <input id={`m-phone${uid}`} className="hp-input" name="managerPhone" type="tel" defaultValue={hall.managerPhone ?? ""} maxLength={20} />
        </Field>
        <Field label="이메일" htmlFor={`m-email${uid}`}>
          <input id={`m-email${uid}`} className="hp-input" name="managerEmail" type="email" defaultValue={hall.managerEmail} maxLength={80} autoComplete="off" />
        </Field>
        <Field label="카카오톡 주소" htmlFor={`m-kakao${uid}`}>
          <input
            id={`m-kakao${uid}`}
            className="hp-input"
            name="managerKakao"
            defaultValue={hall.managerKakao}
            maxLength={300}
            placeholder="https://"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
          />
        </Field>
      </div>
    </>
  );
}

/** 담당 매니저 사진 — 지금 사진(없으면 이름 첫 글자) · 올리기 · 지우기 */
export function ManagerPhoto({ hall, back, uid = "" }: { hall: HallRecord; back?: string; uid?: string }) {
  return (
    <div className="ad-logo ad-photo">
      {hall.managerPhoto ? (
        <HallLogo base={hall.managerPhoto} size={64} className="hp-avatar is-xl is-photo" />
      ) : (
        <span className="hp-avatar is-xl" aria-hidden="true">
          {(hall.manager || "하").slice(0, 1)}
        </span>
      )}
      <AdminForm action={uploadManagerPhoto} submit="사진 올리기" pendingLabel="올리는 중…" className="is-inline">
        <input type="hidden" name="id" value={hall.id} />
        <Back to={back} />
        <Field label="사진 파일" htmlFor={`m-photo${uid}`}>
          <input id={`m-photo${uid}`} className="ad-file" name="photo" type="file" accept="image/png,image/jpeg,image/webp" required />
        </Field>
      </AdminForm>
      {hall.managerPhoto ? (
        <form action={removeManagerPhoto}>
          <input type="hidden" name="id" value={hall.id} />
          <Back to={back} />
          <ConfirmSubmit look={{ kind: "secondary", size: "sm" }} message="사진을 지울까요?">
            사진 지우기
          </ConfirmSubmit>
        </form>
      ) : null}
    </div>
  );
}

/* ── 월 목표 ── */

/** 일정 종류별 월 목표 건수 — 비우거나 0 이면 목표 없음 */
export function TargetsFields({ hallId, targets, uid = "" }: { hallId: string; targets: Partial<Record<TargetKind, number>>; uid?: string }) {
  return (
    <>
      <input type="hidden" name="id" value={hallId} />
      <div className="ad-grid is-3 ad-targets">
        {TARGET_KINDS.map((kind) => (
          <Field key={kind} label={`${SCHEDULE_KIND_LABEL[kind]} (건)`} htmlFor={`t-${kind}${uid}`}>
            <input id={`t-${kind}${uid}`} className="hp-input" name={`t_${kind}`} inputMode="numeric" maxLength={2} defaultValue={targets[kind] ?? ""} autoComplete="off" />
          </Field>
        ))}
      </div>
    </>
  );
}
