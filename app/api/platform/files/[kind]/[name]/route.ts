import { promises as fs } from "node:fs";
import { getHallContext, getViewer } from "@/lib/platform/dal";
import { reportState } from "@/lib/platform/data";
import { filePath } from "@/lib/platform/files";
import { readPlatformData } from "@/lib/platform/store";

export const dynamic = "force-dynamic";

const NO_STORE = "private, no-store, max-age=0";

const notFound = () => new Response("찾을 수 없습니다.", { status: 404, headers: { "Cache-Control": NO_STORE } });

/* 올린 파일 내려주기 (lib/platform/files.ts)
   - 리포트 PDF (reports/…pdf): 하람 계정은 전부, 웨딩홀 계정은 공개일이 지난 자기 리포트만
   - 로고 (logos/…webp): 로그인한 사람이면 누구나 (웨딩홀 이름 옆 동그란 그림) */
export async function GET(_request: Request, { params }: { params: Promise<{ kind: string; name: string }> }) {
  const { kind, name } = await params;
  if (kind !== "reports" && kind !== "logos") return notFound();
  const target = filePath(kind, name);
  const viewer = await getViewer();
  if (!target || !viewer) return notFound();

  if (kind === "logos") {
    if (!name.endsWith(".webp")) return notFound();
    const body = await fs.readFile(target).catch(() => null);
    return body
      ? new Response(new Uint8Array(body), { headers: { "Content-Type": "image/webp", "Cache-Control": NO_STORE } })
      : notFound();
  }

  const report = (await readPlatformData()).reports.find((item) => item.file?.stored === name);
  if (!report?.file) return notFound();
  if (viewer.role !== "admin") {
    const context = await getHallContext();
    if (!context || context.hallId !== report.hallId || reportState(report) !== "ready") return notFound();
  }
  const body = await fs.readFile(target).catch(() => null);
  if (!body) return notFound();
  const download = encodeURIComponent(report.file.name.endsWith(".pdf") ? report.file.name : `${report.file.name}.pdf`);
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="report.pdf"; filename*=UTF-8''${download}`,
      "Cache-Control": NO_STORE,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
