import type { ReactNode } from "react";
import AdminForm from "@/components/admin/AdminForm";
import AdminScheduleForm from "@/components/admin/AdminScheduleForm";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ButtonCta } from "@/components/LineCta";
import { SettingsFields } from "@/components/admin/fields";
import { Back, ChannelFields, KeywordAddFields, KeywordRows, ManagerFields, ManagerPhoto, NoticeFields, ReportFields, TargetsFields } from "@/components/admin/forms";
import { IconCheck, IconPencil, IconPlus, IconSliders, IconTrash } from "@/components/hall/icons";
import {
  addKeywords,
  approveChannel,
  deleteChannel,
  deleteNotice,
  deleteReport,
  endNotice,
  publishReportNow,
  saveChannel,
  saveNotice,
  saveReport,
  saveTargets,
  updateHallManager,
  updateHallSettings,
} from "@/lib/platform/admin-actions";
import { shiftMonth } from "@/lib/platform/calendar";
import { deleteSchedule, toggleScheduleDone } from "@/lib/platform/schedule-actions";
import { channelNumbersOn } from "@/lib/platform/settings";
import type { ChannelRecord, HallRecord, KeywordRecord, NoticeRecord, ReportRecord, ScheduleItem } from "@/lib/platform/types";
import BackHere from "./BackHere";
import EditDialog from "./EditDialog";

/* 고객 화면 미리보기(하람 계정의 '고객 화면으로 보기')에서만 그리는 편집 도구 — 웨딩홀 계정에는 그리지 않습니다.
   팝업 안 폼은 하람 관리 화면과 같은 처리(lib/platform/admin-actions · schedule-actions)로 저장하고, back 으로 지금 화면에 돌아옵니다.
   모두 ed-only 라서 미리보기 띠의 '편집 버튼 숨기기'로 한꺼번에 감출 수 있습니다. 스타일: app/(platform)/edit.css */

const plus = <IconPlus />;
const pencil = <IconPencil />;

/** 편집 버튼 줄 (구역 머리 · 제목 아래) */
export function EditBar({ children }: { children: ReactNode }) {
  return <div className="ed-only ed-bar">{children}</div>;
}

/** 줄 · 카드 안의 작은 편집 버튼 묶음 */
function EditActions({ children }: { children: ReactNode }) {
  return <div className="ed-only ed-actions">{children}</div>;
}

/** 지우기 버튼 — 한 번 더 묻고 보냄 */
function DeleteButton({ label, message }: { label: string; message: string }) {
  return (
    <ConfirmSubmit className="ed-btn is-icon is-danger" message={message}>
      <IconTrash />
      <span className="sr-only">{label}</span>
    </ConfirmSubmit>
  );
}

/* ── 마케팅 일정 ── */

type HallRef = Pick<HallRecord, "id" | "name">;

const scheduleView = (month: string, back: string) => ({ month, hall: "", back });

export function ScheduleAdd({ hall, back, date }: { hall: HallRef; back: string; date: string }) {
  return (
    <EditDialog label="일정 넣기" title="일정 넣기" icon={plus}>
      <AdminScheduleForm
        halls={[{ id: hall.id, name: hall.name, active: true }]}
        fixedHall={hall.id}
        item={null}
        defaults={{ hallId: hall.id, date }}
        view={scheduleView(date.slice(0, 7), back)}
      />
    </EditDialog>
  );
}

/** 일정 한 줄 — 완료 표시 · 고치기 · 지우기 */
export function ScheduleItemTools({ hall, item, back }: { hall: HallRef; item: ScheduleItem; back: string }) {
  const keep = (
    <>
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="viewMonth" value={item.date.slice(0, 7)} />
      <input type="hidden" name="viewHall" value="" />
      <input type="hidden" name="back" value={back} />
    </>
  );
  const done = item.status === "done";
  return (
    <EditActions>
      <form action={toggleScheduleDone}>
        {keep}
        <input type="hidden" name="status" value={done ? "planned" : "done"} />
        <button type="submit" className={done ? "ed-btn is-icon is-on" : "ed-btn is-icon"} title={done ? "예정으로 되돌리기" : "완료 표시"}>
          <IconCheck />
          <span className="sr-only">{done ? `${item.title} 예정으로 되돌리기` : `${item.title} 완료 표시`}</span>
        </button>
      </form>
      <EditDialog label={`${item.title} 고치기`} title="일정 고치기" icon={pencil} className="ed-btn is-icon">
        <AdminScheduleForm
          halls={[{ id: hall.id, name: hall.name, active: true }]}
          fixedHall={hall.id}
          item={item}
          defaults={{ hallId: hall.id, date: item.date }}
          view={scheduleView(item.date.slice(0, 7), back)}
        />
      </EditDialog>
      <form action={deleteSchedule}>
        {keep}
        <DeleteButton label={`${item.title} 지우기`} message={`‘${item.title}’ 일정을 지울까요?`} />
      </form>
    </EditActions>
  );
}

/* ── 월 목표 ── */

export function TargetsEdit({ hall, back }: { hall: HallRecord; back: string }) {
  return (
    <EditDialog label="월 목표" title="월 목표" icon={pencil}>
      <AdminForm action={saveTargets} submit="월 목표 저장">
        <Back to={back} />
        <TargetsFields hallId={hall.id} targets={hall.targets} uid="-ed" />
      </AdminForm>
    </EditDialog>
  );
}

/* ── 공지 ── */

export function NoticeAdd({ hall, back, today }: { hall: HallRef; back: string; today: string }) {
  return (
    <EditDialog label="공지 올리기" title="공지 올리기" icon={plus}>
      <AdminForm action={saveNotice} submit="공지 올리기">
        <Back to={back} />
        <NoticeFields notice={null} halls={[hall]} target={hall.id} today={today} uid="-new" />
      </AdminForm>
    </EditDialog>
  );
}

/** 공지 한 줄 — 고치기 · 지금 내리기 · 지우기 */
export function NoticeTools({ hall, notice, back, today }: { hall: HallRef; notice: NoticeRecord; back: string; today: string }) {
  return (
    <EditActions>
      <EditDialog label="공지 고치기" title="공지 고치기" icon={pencil} className="ed-btn is-icon">
        <AdminForm action={saveNotice} submit="공지 저장">
          <Back to={back} />
          <NoticeFields notice={notice} halls={[hall]} target={hall.id} today={today} uid={`-${notice.id}`} />
        </AdminForm>
      </EditDialog>
      <form action={endNotice}>
        <input type="hidden" name="id" value={notice.id} />
        <Back to={back} />
        <ButtonCta type="submit" kind="secondary" size="sm" className="ed-cta">
          내리기
        </ButtonCta>
      </form>
      <form action={deleteNotice}>
        <input type="hidden" name="id" value={notice.id} />
        <Back to={back} />
        <DeleteButton label="공지 지우기" message="이 공지를 지울까요?" />
      </form>
    </EditActions>
  );
}

/* ── 채널 ── */

export function ChannelAdd({ hall, back }: { hall: HallRecord; back: string }) {
  return (
    <EditDialog label="채널 넣기" title="채널 넣기" icon={plus}>
      <AdminForm action={saveChannel} submit="채널 넣기">
        <Back to={back} />
        <ChannelFields hallId={hall.id} channel={null} numbers={false} uid="-new" />
      </AdminForm>
    </EditDialog>
  );
}

/** 채널 하나 — 확인 완료(웨딩홀이 등록한 링크) · 고치기 · 지우기 */
export function ChannelTools({ hall, channel, back }: { hall: HallRecord; channel: ChannelRecord; back: string }) {
  const keep = (
    <>
      <input type="hidden" name="id" value={channel.id} />
      <input type="hidden" name="hallId" value={hall.id} />
      <Back to={back} />
    </>
  );
  return (
    <EditActions>
      {channel.status === "pending" ? (
        <form action={approveChannel}>
          {keep}
          <ButtonCta type="submit" kind="secondary" size="sm" className="ed-cta">
            확인 완료
          </ButtonCta>
        </form>
      ) : null}
      <EditDialog label={`${channel.label} 고치기`} title="채널 고치기" icon={pencil} className="ed-btn is-icon">
        <AdminForm action={saveChannel} submit="채널 저장">
          <Back to={back} />
          <ChannelFields hallId={hall.id} channel={channel} numbers={channelNumbersOn(hall.settings, channel.kind)} uid={`-${channel.id}`} />
        </AdminForm>
      </EditDialog>
      <form action={deleteChannel}>
        {keep}
        <DeleteButton label={`${channel.label} 지우기`} message={`${channel.label} 채널을 지울까요?`} />
      </form>
    </EditActions>
  );
}

/* ── 키워드 ── */

export function KeywordAdd({ hall, back }: { hall: HallRef; back: string }) {
  return (
    <EditDialog label="키워드 넣기" title="키워드 넣기" icon={plus}>
      <AdminForm action={addKeywords} submit="키워드 넣기">
        <Back to={back} />
        <KeywordAddFields hallId={hall.id} uid="-ed" />
      </AdminForm>
    </EditDialog>
  );
}

/** 키워드 전부 — 줄마다 고치기 · 순서 · 보이기 · 지우기 (숨긴 키워드 포함) */
export function KeywordEdit({ hall, keywords, back }: { hall: HallRef; keywords: KeywordRecord[]; back: string }) {
  if (keywords.length === 0) return null;
  return (
    <EditDialog label={`키워드 고치기 (${keywords.length})`} title={`키워드 ${keywords.length}개`} icon={pencil} wide>
      <KeywordRows hallId={hall.id} keywords={keywords} back={back} />
    </EditDialog>
  );
}

/* ── 월간 리포트 ── */

export function ReportAdd({ hall, back, today }: { hall: HallRef; back: string; today: string }) {
  return (
    <EditDialog label="리포트 넣기" title="리포트 넣기" icon={plus} wide>
      <AdminForm action={saveReport} submit="리포트 넣기" pendingLabel="올리는 중…">
        <Back to={back} />
        <ReportFields hallId={hall.id} report={null} defaults={{ month: shiftMonth(today.slice(0, 7), -1), publishAt: today }} uid="-new" />
      </AdminForm>
    </EditDialog>
  );
}

/** 리포트 하나 — 고치기 · 지금 공개(공개 전이면) · 지우기 */
export function ReportTools({ hall, report, back, ready }: { hall: HallRef; report: ReportRecord; back: string; ready: boolean }) {
  const keep = (
    <>
      <input type="hidden" name="id" value={report.id} />
      <input type="hidden" name="hallId" value={hall.id} />
      <Back to={back} />
    </>
  );
  return (
    <EditActions>
      <EditDialog label="리포트 고치기" title="리포트 고치기" icon={pencil} className="ed-btn is-icon" wide>
        <AdminForm action={saveReport} submit="리포트 저장" pendingLabel="올리는 중…">
          <Back to={back} />
          <ReportFields hallId={hall.id} report={report} defaults={{ month: report.month, publishAt: report.publishAt }} uid={`-${report.id}`} />
        </AdminForm>
      </EditDialog>
      {ready ? null : (
        <form action={publishReportNow}>
          {keep}
          <ButtonCta type="submit" kind="secondary" size="sm" className="ed-cta">
            지금 공개
          </ButtonCta>
        </form>
      )}
      <form action={deleteReport}>
        {keep}
        <DeleteButton label="리포트 지우기" message="이 리포트를 지울까요?" />
      </form>
    </EditActions>
  );
}

/* ── 담당 매니저 ── */

export function ManagerEdit({ hall, back }: { hall: HallRecord; back: string }) {
  return (
    <EditDialog label="담당 매니저 고치기" title="담당 매니저" icon={pencil}>
      <AdminForm action={updateHallManager} submit="담당 매니저 저장">
        <Back to={back} />
        <ManagerFields hall={hall} uid="-ed" />
      </AdminForm>
      <ManagerPhoto hall={hall} back={back} uid="-ed" />
    </EditDialog>
  );
}

/* ── 화면 구성 (미리보기 띠) ── */

export function ScreenEdit({ hall }: { hall: HallRecord }) {
  return (
    <EditDialog label="화면 구성" title={`${hall.name} 화면 구성`} icon={<IconSliders />} className="" look={{ kind: "secondary", size: "sm", tone: "dark" }} wide>
      <AdminForm action={updateHallSettings} submit="화면 구성 저장">
        <input type="hidden" name="id" value={hall.id} />
        <BackHere />
        <SettingsFields settings={hall.settings} />
      </AdminForm>
    </EditDialog>
  );
}
