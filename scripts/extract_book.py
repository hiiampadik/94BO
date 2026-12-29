#!/usr/bin/env python3
"""Pomocník pro převod textů z PDF almanachu do Markdownu.

Čte `pdftotext -bbox-layout`, skládá řádky do odstavců podle odsazení
prvního řádku a spojuje rozdělená slova. Výstup je surovina, kterou
je potřeba ručně projít (nadpisy, popisky fotek).

Použití: python3 scripts/extract_book.py ../ALL/Kniha/Export/Almanach94-v1.pdf 10 11
"""
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

NS = "{http://www.w3.org/1999/xhtml}"


def lines_of(pdf: str, first: int, last: int):
    xml = subprocess.run(
        ["pdftotext", "-bbox-layout", "-f", str(first), "-l", str(last), pdf, "-"],
        capture_output=True, text=True, check=True,
    ).stdout
    root = ET.fromstring(xml)
    for page in root.iter(NS + "page"):
        for block in page.iter(NS + "block"):
            blines = []
            for line in block.iter(NS + "line"):
                words = [w.text for w in line.iter(NS + "word")]
                blines.append((float(line.get("xMin")), " ".join(words)))
            if blines:
                yield blines


def paragraphs(blocks):
    out = []
    for blines in blocks:
        left = min(x for x, _ in blines)
        cur = ""
        for x, text in blines:
            if cur and x > left + 6:
                out.append(cur)
                cur = ""
            if cur.endswith("-") and not cur.endswith(" -"):
                cur = cur[:-1] + text
            else:
                cur = (cur + " " + text).strip()
        if cur:
            out.append(cur)
    merged = []
    for p in out:
        # blok pokračující z předchozího sloupce/strany (začíná malým písmenem)
        if merged and re.match(r"^[a-zěščřžýáíéúůťďňó]", p):
            prev = merged[-1]
            merged[-1] = prev[:-1] + p if prev.endswith("-") else prev + " " + p
        else:
            merged.append(p)
    return merged


if __name__ == "__main__":
    pdf, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    print("\n\n".join(paragraphs(lines_of(pdf, a, b))))
