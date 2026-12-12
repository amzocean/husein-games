"""Generate Cabo-only card photos; originals and the Tiles manifest stay untouched."""

import hashlib
import io
import json
from pathlib import Path

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / "public" / "tiles" / "photos"
OUTPUT = ROOT / "public" / "photo-cabo" / "photos"


def main():
    names = json.loads((SOURCES / "manifest.json").read_text(encoding="utf-8"))
    OUTPUT.mkdir(parents=True, exist_ok=True)
    manifest = {}
    source_bytes = 0
    card_bytes = 0
    for name in names:
        source = SOURCES / name
        if source.parent.resolve() != SOURCES.resolve():
            raise ValueError(f"Invalid source name: {name}")
        source_bytes += source.stat().st_size
        with Image.open(source) as original:
            image = ImageOps.exif_transpose(original)
            profile = image.info.get("icc_profile", b"")
            if image.mode in ("RGBA", "LA") or "transparency" in image.info:
                backing = Image.new("RGBA", image.size, "#e6dce7")
                image = Image.alpha_composite(backing, image.convert("RGBA"))
            image = ImageOps.fit(image.convert("RGB"), (360, 504), Image.Resampling.LANCZOS)
            data = io.BytesIO()
            image.save(data, format="WEBP", quality=82, method=6, icc_profile=profile)
        content = data.getvalue()
        digest = hashlib.sha256(content).hexdigest()[:12]
        filename = f"{source.stem}-{digest}.webp"
        (OUTPUT / filename).write_bytes(content)
        manifest[name] = filename
        card_bytes += len(content)
    (OUTPUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"{len(manifest)} card photos: {source_bytes:,} -> {card_bytes:,} bytes "
          f"({100 * (1 - card_bytes / source_bytes):.1f}% smaller).")


if __name__ == "__main__":
    main()
