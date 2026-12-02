import { Seg, Switch } from "@/components/admin/ui";
import { HALL_MENUS, MENU_LABEL, SERVICE_OPTIONS } from "@/lib/platform/format";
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
      <input
        className="hp-input"
        name="servicesExtra"
        defaultValue={extra.join(", ")}
        placeholder="그 밖의 서비스 (쉼표로 나눠 입력)"
        aria-label="그 밖의 계약 서비스"
      />
      <p className="ad-hint">웨딩홀 화면 계정 창에 ‘계약 서비스’로 보입니다.</p>
    </fieldset>
  );
}

/** 웨딩홀 화면 구성 — 메뉴 · 숫자 자료 · 실시간 · 월 검색량 · 링크 등록 */
export function SettingsFields({ settings }: { settings: HallSettings }) {
  return (
    <>
      <fieldset className="ad-group">
        <legend>메뉴</legend>
        <p className="ad-group-note">끈 메뉴는 웨딩홀 화면 위 메뉴와 개요에서 빠지고, 주소로 들어와도 개요로 돌아갑니다. 개요는 늘 보입니다.</p>
        <div className="ad-switches">
          {HALL_MENUS.map((menu) => (
            <Switch key={menu} name={`menu_${menu}`} label={MENU_LABEL[menu]} defaultChecked={settings.menus[menu]} />
          ))}
        </div>
      </fieldset>

      <fieldset className="ad-group">
        <legend>숫자 자료</legend>
        <p className="ad-group-note">
          실제 자료를 연결하기 전에는 시연용 샘플 숫자를 보여 주거나, 숫자 없이 ‘연결 전’으로 둘 수 있습니다. 샘플 숫자가 하나라도 보이면 웨딩홀 화면 맨 위에
          ‘샘플 화면’ 안내가 함께 나옵니다.
        </p>
        <div className="ad-grid">
          <Seg
            name="rankData"
            legend="키워드 순위"
            defaultValue={settings.rankData}
            options={[
              { value: "sample", label: "샘플 숫자", hint: "순위 · 추이 · 분포를 샘플로" },
              { value: "pending", label: "연결 전", hint: "키워드 목록만, 순위는 ‘연결 전’" },
            ]}
          />
          <Seg
            name="trafficData"
            legend="홈페이지 방문"
            defaultValue={settings.trafficData}
            options={[
              { value: "sample", label: "샘플 숫자", hint: "방문 · 유입 경로 · 페이지를 샘플로" },
              { value: "pending", label: "연결 전", hint: "방문 숫자 대신 ‘연결 전’" },
            ]}
          />
        </div>
      </fieldset>

      <fieldset className="ad-group">
        <legend>보이는 것</legend>
        <div className="ad-switches">
          <Switch
            name="live"
            label="실시간 영역"
            hint="지금 방문 중 · 순위 자동 확인 (샘플 숫자인 부분만)"
            defaultChecked={settings.live}
          />
          <Switch name="searchVolume" label="월 검색량" hint="키워드 표의 검색량 칸과 ‘10위 안 검색량’" defaultChecked={settings.searchVolume} />
          <Switch
            name="linkRequests"
            label="웨딩홀의 링크 등록"
            hint="채널 관리에서 주소를 등록하면 ‘확인 중’으로 들어옴"
            defaultChecked={settings.linkRequests}
          />
        </div>
      </fieldset>
    </>
  );
}
