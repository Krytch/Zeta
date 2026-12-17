"""Generate placeholder PNG/ICO icons without external image libraries.

Replace with branded artwork before a public release; the generator keeps builds reproducible.
"""
from __future__ import annotations

import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "apps" / "desktop" / "src-tauri" / "icons"


def pixel(x: int, y: int, size: int) -> tuple[int, int, int, int]:
    # Deep blue field with a cyan diagonal band: simple, legible at 16px.
    t = x / max(1, size - 1)
    band = abs((x / size) - (y / size)) < 0.12
    if band:
        return (120, 230, 240, 255)
    return (18 + int(22 * t), 42 + int(28 * t), 96 + int(48 * t), 255)


def png_bytes(size: int) -> bytes:
    raw = bytearray()
    for y in range(size):
        raw.append(0)
        for x in range(size):
            raw.extend(pixel(x, y, size))

    def chunk(kind: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + kind
            + data
            + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")


def ico_bytes(sizes: tuple[int, ...]) -> bytes:
    images = []
    for size in sizes:
        rgba = bytearray()
        for y in reversed(range(size)):  # BMP rows are bottom-up
            for x in range(size):
                r, g, b, a = pixel(x, y, size)
                rgba.extend((b, g, r, a))
        mask = bytes(((size + 31) // 32) * 4 * size)
        dib = struct.pack(
            "<IiiHHIIiiII", 40, size, size * 2, 1, 32, 0, len(rgba), 0, 0, 0, 0
        ) + bytes(rgba) + mask
        images.append((size, dib))

    header = struct.pack("<HHH", 0, 1, len(images))
    offset = 6 + 16 * len(images)
    entries = bytearray()
    for size, dib in images:
        entries.extend(
            struct.pack(
                "<BBBBHHII",
                size if size < 256 else 0,
                size if size < 256 else 0,
                0,
                0,
                1,
                32,
                len(dib),
                offset,
            )
        )
        offset += len(dib)
    return header + bytes(entries) + b"".join(dib for _, dib in images)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for size in (32, 128, 256, 512):
        (OUT / f"icon-{size}.png").write_bytes(png_bytes(size))
    (OUT / "32x32.png").write_bytes(png_bytes(32))
    (OUT / "128x128.png").write_bytes(png_bytes(128))
    (OUT / "128x128@2x.png").write_bytes(png_bytes(256))
    (OUT / "icon.png").write_bytes(png_bytes(512))
    (OUT / "icon.ico").write_bytes(ico_bytes((32, 128, 256)))
    print(f"icons written to {OUT}")


if __name__ == "__main__":
    main()
