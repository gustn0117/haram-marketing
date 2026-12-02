import { Seg, Switch } from "@/components/admin/ui";
import { DATA_MODE_LABEL, HALL_MENUS, MENU_LABEL, SERVICE_OPTIONS } from "@/lib/platform/format";
import type { HallSettings } from "@/lib/platform/types";

/* 하람 관리 화면에서 여러 번 쓰는 입력 묶음 — 계약 서비스 고르기 · 웨딩홀 화면 구성 */

/** 계약 서비스 — 자주 쓰는 서비스는 고르고, 그 밖의 서비스는 쉼표로 직접 입력 */
export function ServiceChecks({ selected }: { selected: string[] }) {
  const extra = selected.filter((item) => !SERVICE_OPTIONS.includes(item));
  return (
    <fieldset className="ad-field is-wide ad-checks-field">
      <legend className="ad-label">계약 서비스</legend>
      <div className="ad-checks">
        {SERVICE_OPTIONS.map((service) => (
          <label key={service}>
            <input type="checkbox" name="services" value={service} defaultChecked={selected.includes(service)} />
            <span>{service}</span>
          </label>
        ))}
      </div>
      <input className="hp-input" name="servicesExtra" defaultValue={extra.join(", ")} placeholder="그 밖의 서비스" aria-label="그 밖의 계약 서비스" />
    </fieldset>
  );
}

const MODE_OPTIONS = [
  { value: "sample", label: DATA_MODE_LABEL.sample },
  { value: "pending", label: DATA_MODE_LABEL.pending },
];

/** 웨딩홀 화면 구성 — 메뉴 · 숫자 자료 · 실시간 · 월 검색량 · 링크 등록.
   numbers = false 면 숫자 자료 칸을 빼고(설정의 새 웨딩홀 기본 구성 — 새 웨딩홀은 모두 연동 전으로 시작) */
export function SettingsFields({ settings, numbers = true }: { settings: HallSettings; numbers?: boolean }) {
  return (
    <>
      <fieldset className="ad-group">
        <legend>메뉴</legend>
        <div className="ad-switches">
          {HALL_MENUS.map((menu) => (
            <Switch key={menu} name={`menu_${menu}`} label={MENU_LABEL[menu]} defaultChecked={settings.menus[menu]} />
          ))}
        </div>
      </fieldset>

      {numbers ? (
        <fieldset className="ad-group">
          <legend>숫자 자료</legend>
          <div className="ad-grid is-3">
            <Seg name="rankData" legend="키워드 순위" defaultValue={settings.rankData} options={MODE_OPTIONS} />
            <Seg name="trafficData" legend="홈페이지 방문" defaultValue={settings.trafficData} options={MODE_OPTIONS} />
            <Seg name="channelData" legend="블로그 · 플레이스 · 인스타그램" defaultValue={settings.channelData} options={MODE_OPTIONS} />
          </div>
        </fieldset>
      ) : null}

      <fieldset className="ad-group">
        <legend>보이는 것</legend>
        <div className="ad-switches">
          <Switch name="live" label="실시간 영역" defaultChecked={settings.live} />
          <Switch name="searchVolume" label="월 검색량" defaultChecked={settings.searchVolume} />
          <Switch name="linkRequests" label="웨딩홀의 링크 등록" defaultChecked={settings.linkRequests} />
        </div>
      </fieldset>
    </>
  );
}
