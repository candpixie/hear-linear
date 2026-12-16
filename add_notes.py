"""Put handwritten notes on the site.

Drop photos or PDFs into notes-in/<page>/ and run:
    uv run --with pillow --with pillow-heif python add_notes.py

Files show in name order. Photo metadata (location, time, camera) is removed.
"""
import json
import pathlib
import subprocess
import tempfile

from PIL import Image, ImageOps
from pillow_heif import register_heif_opener

register_heif_opener()

HERE = pathlib.Path(__file__).resolve().parent
SOURCE = HERE / "notes-in"
OUT = HERE / "docs" / "notes"
PAGES = [
    "poles", "envelopes", "resonance", "chords", "subspaces", "transpose", "sort",
    "models", "string", "drummers", "fade", "defective", "ears",
]
PHOTOS = {".jpg", ".jpeg", ".png", ".heic", ".webp"}


def save(image, target):
    image = ImageOps.exif_transpose(image).convert("RGB")
    image.thumbnail((1600, 2200))
    clean = Image.new("RGB", image.size)
    clean.paste(image)
    clean.save(target, "JPEG", quality=82)


def load(path):
    if path.suffix.lower() in PHOTOS:
        return [Image.open(path)]
    if path.suffix.lower() != ".pdf":
        return []
    images = []
    with tempfile.TemporaryDirectory() as temp:
        command = ["pdftoppm", "-r", "170", "-png", str(path), temp + "/p"]
        subprocess.run(command, check=True)
        for sheet in sorted(pathlib.Path(temp).glob("*.png")):
            image = Image.open(sheet)
            image.load()
            images.append(image)
    return images


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    found = {}
    written = set()
    for page in PAGES:
        folder = SOURCE / page
        folder.mkdir(parents=True, exist_ok=True)
        images = []
        for path in sorted(folder.iterdir()):
            images.extend(load(path))
        for number, image in enumerate(images, 1):
            name = f"{page}-{number}.jpg"
            save(image, OUT / name)
            written.add(name)
            found.setdefault(page, []).append({"src": "notes/" + name})
        if images:
            print(page, len(images))
    # A note taken out of notes-in should leave the site too.
    for page in PAGES:
        for old in OUT.glob(page + "-*.jpg"):
            if old.name not in written:
                old.unlink()
    text = "const NOTES = " + json.dumps(found, indent=2) + ";\n"
    (HERE / "docs" / "notes.js").write_text(text)
    print("done" if found else "no notes yet")


main()
