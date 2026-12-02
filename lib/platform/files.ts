import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { FILES_DIR } from "./store";

/* 올린 파일 — DATA_DIR/platform-files 아래 (재배포해도 남는 볼륨).
   리포트 PDF: reports/<번호>.pdf — 웨딩홀은 공개된 자기 리포트만 받습니다(app/api/platform/files).
   로고: logos/<웨딩홀>-<시각>-<크기>.webp — 올릴 때 32 ~ 192px 일곱 크기로 줄여 둡니다(화면 밀도별로 고름).
   담당 매니저 사진: logos/<웨딩홀>-p-<시각>-<크기>.webp — 로고와 같은 크기 · 주소, 정사각형으로 잘라서(얼굴 쪽 남김) */

export type FileKind = "reports" | "logos";

/** 저장 이름 규칙 — 주소로 들어온 이름이 폴더 밖을 가리키지 못하게 */
const SAFE_NAME = /^[a-z0-9][a-z0-9-]{0,80}\.(pdf|webp)$/;

export const LOGO_SIZES = [32, 48, 64, 96, 128, 144, 192] as const;

/** 리포트 PDF 최대 크기 (next.config 의 serverActions.bodySizeLimit · proxyClientMaxBodySize 보다 작게) */
export const REPORT_MAX_BYTES = 25 * 1024 * 1024;
export const LOGO_MAX_BYTES = 5 * 1024 * 1024;

export function filePath(kind: FileKind, name: string) {
  return SAFE_NAME.test(name) ? path.join(FILES_DIR, kind, name) : null;
}

/** PDF 확인 — 앞 다섯 글자가 %PDF- */
export async function isPdf(file: File) {
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  return String.fromCharCode(...head) === "%PDF-";
}

export async function saveReportFile(file: File) {
  const name = `rp-${randomUUID().slice(0, 12)}.pdf`;
  await fs.mkdir(path.join(FILES_DIR, "reports"), { recursive: true });
  await fs.writeFile(path.join(FILES_DIR, "reports", name), Buffer.from(await file.arrayBuffer()));
  return name;
}

/** 로고 — 정사각형으로 맞춰(남는 곳은 투명) 일곱 크기 webp 로 저장. 돌려주는 값은 화면이 쓰는 주소 앞부분 */
export async function saveLogo(hallId: string, file: File) {
  const { default: sharp } = await import("sharp");
  const input = Buffer.from(await file.arrayBuffer());
  const base = `${hallId.replace(/[^a-z0-9-]/g, "")}-${Date.now().toString(36)}`;
  await fs.mkdir(path.join(FILES_DIR, "logos"), { recursive: true });
  for (const size of LOGO_SIZES) {
    const output = await sharp(input, { density: 300 })
      .rotate()
      .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: "lanczos3" })
      .webp({ quality: 92 })
      .toBuffer();
    await fs.writeFile(path.join(FILES_DIR, "logos", `${base}-${size}.webp`), output);
  }
  return `/api/platform/files/logos/${base}`;
}

/** 담당 매니저 사진 — 정사각형으로 잘라(눈에 띄는 쪽 남김) 로고와 같은 일곱 크기 webp. 돌려주는 값은 화면이 쓰는 주소 앞부분 */
export async function savePhoto(hallId: string, file: File) {
  const { default: sharp } = await import("sharp");
  const input = Buffer.from(await file.arrayBuffer());
  const base = `${hallId.replace(/[^a-z0-9-]/g, "")}-p-${Date.now().toString(36)}`;
  await fs.mkdir(path.join(FILES_DIR, "logos"), { recursive: true });
  for (const size of LOGO_SIZES) {
    const output = await sharp(input, { density: 300 })
      .rotate()
      .resize(size, size, { fit: "cover", position: sharp.strategy.attention, kernel: "lanczos3" })
      .webp({ quality: 90 })
      .toBuffer();
    await fs.writeFile(path.join(FILES_DIR, "logos", `${base}-${size}.webp`), output);
  }
  return `/api/platform/files/logos/${base}`;
}

/** 올린 로고 · 사진 지우기 (public 폴더의 샘플 로고는 건드리지 않음) */
export async function removeLogo(logo: string | undefined) {
  const base = logo?.match(/^\/api\/platform\/files\/logos\/([a-z0-9-]+)$/)?.[1];
  if (!base) return;
  await Promise.all(
    LOGO_SIZES.map((size) => fs.rm(path.join(FILES_DIR, "logos", `${base}-${size}.webp`), { force: true }).catch(() => undefined)),
  );
}

export async function removeStored(kind: FileKind, name: string | undefined | null) {
  const target = name ? filePath(kind, name) : null;
  if (target) await fs.rm(target, { force: true }).catch(() => undefined);
}
