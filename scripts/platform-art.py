"""웨딩홀 플랫폼 3D 아이콘을 표시 크기별로 미리 줄여 둡니다.

  python3 scripts/platform-art.py      (Pillow 필요)

원본은 홈페이지 서비스 그림(public/images/service-art, 1254px 무손실)입니다.
작은 크기로 줄인 3D 그림은 브라우저나 이미지 최적화기가 줄이면 뭉개져서,
크기마다 Lanczos로 줄인 뒤 살짝 선명하게(언샵 마스크) 해서 저장합니다.
화면에서는 components/hall/art.tsx 가 1x · 2x · 3x 파일을 골라 씁니다.
"""

from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/images/service-art"
OUT = ROOT / "public/images/platform/art"

# 이름: (원본, 자르는 상자(원본 좌표, 바깥으로 나가도 됨), 표시 크기들)
ART = {
    "channel-homepage": ("homepage-pearl-3d-lossless.webp", (57, 82, 1197, 1222), (32, 48, 64)),
    "channel-blog": ("blog-wedding-3d-lossless.webp", (101, 98, 1182, 1179), (32, 48, 64)),
    "channel-place": ("place-wedding-3d-lossless.webp", (89, 109, 1168, 1188), (32, 48, 64)),
    "channel-instagram": ("instagram-wedding-3d-lossless.webp", (103, 99, 1181, 1176), (32, 48, 64)),
    "report": ("crm-graphite-3d-lossless.webp", (16, 23, 1229, 1235), (64, 128)),
}
PAD = 300  # 상자가 원본 밖으로 나가는 경우를 위한 투명 여백


def render(src: Image.Image, box: tuple[int, int, int, int], width: int) -> Image.Image:
    padded = Image.new("RGBA", (src.width + 2 * PAD, src.height + 2 * PAD), (0, 0, 0, 0))
    padded.paste(src, (PAD, PAD))
    shifted = tuple(v + PAD for v in box)
    # 투명 가장자리가 검게 번지지 않도록 알파를 곱한 상태(RGBa)에서 줄입니다.
    small = padded.convert("RGBa").resize((width, width), Image.LANCZOS, box=shifted).convert("RGBA")
    rgb = small.convert("RGB").filter(ImageFilter.UnsharpMask(radius=0.6, percent=60, threshold=0))
    return Image.merge("RGBA", (*rgb.split(), small.getchannel("A")))


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (file, box, sizes) in ART.items():
        src = Image.open(SRC / file).convert("RGBA")
        widths = sorted({size * density for size in sizes for density in (1, 2, 3)})
        for width in widths:
            path = OUT / f"{name}-{width}.webp"
            render(src, box, width).save(path, "WEBP", quality=92, method=6)
            print(f"{path.relative_to(ROOT)}  {path.stat().st_size:>6} B")


if __name__ == "__main__":
    main()
