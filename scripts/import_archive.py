#!/usr/bin/env python3
"""Jednorázový převod originálů z ALL/ do src/assets/archive.

Zdroje: obrázky odkazované z InDesignu knihy (book_links.json), zpracované
dolepy, pohledy (PDF), obálka a obrázky starého webu. PSD/TIF převádí přes
psd-tools/Pillow (spouštět přes .venv/bin/python), zmenšení a formát řeší `sharp` (scripts/encode.mjs).

Použití: .venv/bin/python scripts/import_archive.py ../ALL
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image
from psd_tools import PSDImage

Image.MAX_IMAGE_PIXELS = None

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT.parent / "ALL").resolve()
OUT = ROOT / "src/assets/archive"
STAGE = Path(tempfile.mkdtemp(prefix="94bo-"))
MAX = 2000


def slug(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()
    return s


def category(rel: str) -> str:
    rules = [
        ("Ostatni/Nalepky", "nalepky"),
        ("Ostatni/Kroniky", "kroniky"),
        ("Ostatni/Zahranici", "mezinarodni"),
        ("Tradice_artefakty", "tradice"),
        ("Ostatni/Ilustrace", "ilustrace"),
        ("Dotisk-Dolep", "dolepy"),
        ("Predavani oddilu", "vedeni"),
        ("Foto/Alba", "alba"),
        ("Tabory putovni", "putovni"),
        ("Foto/Tabory", "tabory"),
        ("Foto/Dalsi", "tabory"),
    ]
    for needle, cat in rules:
        if needle in rel:
            return cat
    return "ostatni"


def find(rel: str) -> Path | None:
    for cand in (SRC / rel, SRC / unicodedata.normalize("NFD", rel)):
        if cand.exists():
            return cand
    return None


def collect() -> list[tuple[Path, str, str]]:
    items: list[tuple[Path, str, str]] = []
    links = json.load(open(ROOT / "scripts/book_links.json"))
    for rel in links:
        if rel.endswith((".ai", ".pdf", ".eps")):
            continue
        p = find(rel)
        if p:
            stem = slug(Path(rel).parent.name + "-" + Path(rel).stem)
            items.append((p, category(rel), stem))
    for p in sorted((SRC / "Dotisk-Dolep/Materialy/Zpracovane").rglob("*.psd")):
        items.append((p, "dolepy", slug(p.parent.name + "-" + p.stem)))
    for sub in ("timeline", "preview", "books"):
        for p in sorted((SRC / "App/public/images" / sub).glob("*")):
            # fotka-0 … fotka-5 jsou zástupné obrázky „doplnit fotku“
            if p.suffix.lower() in (".jpg", ".jpeg", ".png") and not (sub == "preview" and re.fullmatch(r"fotka-[0-5]", slug(p.stem))):
                items.append((p, f"web2021-{sub}", slug(p.stem)))
    for p in (SRC / "Obálka/obal.png", SRC / "Obálka/obal2.png"):
        if p.exists():
            items.append((p, "obalka", slug(p.stem)))
    seen, uniq = set(), []
    for it in items:
        key = (it[1], it[2])
        if key not in seen:
            seen.add(key)
            uniq.append(it)
    return uniq


def to_png(item):
    src, cat, stem = item
    dst = STAGE / cat / f"{stem}.png"
    dst.parent.mkdir(parents=True, exist_ok=True)
    try:
        if src.suffix.lower() == ".psd":
            im = PSDImage.open(src).composite()
        else:
            im = Image.open(src)
            im.load()
        if im.mode not in ("RGB", "RGBA"):
            im = im.convert("RGBA" if "A" in im.getbands() or im.mode == "P" else "RGB")
        im.thumbnail((MAX, MAX), Image.LANCZOS)
        im.save(dst, optimize=False, compress_level=1)
        return (cat, stem, str(src.relative_to(SRC)), dst)
    except Exception as e:  # noqa: BLE001
        print("  chyba", src.name, e)
        return (cat, stem, str(src.relative_to(SRC)), None)


def postcards():
    pdf = SRC / "Dotisk-Dolep/Pohledy/Pohledy.pdf"
    d = STAGE / "pohledy"
    d.mkdir(parents=True, exist_ok=True)
    # ořez na TrimBox (29.17 pt spadávka), 150 dpi
    subprocess.run(["pdftoppm", "-r", "150", "-x", "61", "-y", "61", "-W", "874", "-H", "620",
                    "-png", str(pdf), str(d / "p")], check=True)
    return [("pohledy", p.stem.replace("p-", "pohled-"), "Dotisk-Dolep/Pohledy/Pohledy.pdf", p)
            for p in sorted(d.glob("p-*.png"))]


def main():
    items = collect()
    print(f"{len(items)} zdrojů, staging {STAGE}")
    with ThreadPoolExecutor(max_workers=8) as ex:
        staged = list(ex.map(to_png, items))
    staged += postcards()
    failed = [s for s in staged if s[3] is None]
    ok = [s for s in staged if s[3] is not None]
    manifest = [{"category": c, "stem": s, "source": src, "staged": str(p)} for c, s, src, p in ok]
    mf = STAGE / "manifest.json"
    mf.write_text(json.dumps(manifest, ensure_ascii=False, indent=1))
    subprocess.run(["node", str(ROOT / "scripts/encode.mjs"), str(mf), str(OUT)], check=True)
    print(f"hotovo: {len(ok)}, selhalo: {len(failed)}")
    for f in failed:
        print("  FAIL", f[2])


if __name__ == "__main__":
    main()
