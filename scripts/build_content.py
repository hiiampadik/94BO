#!/usr/bin/env python3
"""Sestaví obsah webu z almanachu (jednorázově; dál se obsah upravuje ručně / v CMS).

Použití: python3 scripts/build_content.py ../ALL
Výstup: src/content/historie/*.md, src/content/tabory/*.md, src/content/tradice/*.md,
        src/data/{timeline,vedeni,mezinarodni,archiv,pohledy}.json
"""
import json
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from extract_book import lines_of, paragraphs  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
ALL = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT.parent / "ALL").resolve()
PDF = str(ALL / "Kniha/Export/Almanach94-v1.pdf")
CONTENT = ROOT / "src/content"
DATA = ROOT / "src/data"

JUNK = re.compile(r"^(\d{1,3}|Almanach94_vymazat\.indd \d+|\d\d\.\d\d\.\d{4} \d\d:\d\d|Historie|Tábory a výpravy|Tradice a rituální předměty|Archiv|Topic)$")
INLINE_JUNK = re.compile(r"\s*(?:\b\d{1,3}\s+)?(?:Almanach94_vymazat\.indd \d+|\d\d\.\d\d\.\d{4} \d\d:\d\d)(?:\s+(?:Historie|Tábory a výpravy|Tradice a rituální předměty))?\s*")
FIXES = [
    (r" ([,.;:!?])", r"\1"), (r"defi nitiv", "definitiv"), (r"zahájil y", "zahájily"),
    (r"21 letý", "21letý"), (r"E\. ?mezera T\.", "E. T."), (r"Gilverský", "Gilwellský"),
    (r"Gilverského", "Gilwellského"), (r"Gillwelského", "Gilwellského"), (r"fi ", "fi"),
]


def clean(p: str) -> str:
    p = INLINE_JUNK.sub(" ", p)
    for a, b in FIXES:
        p = re.sub(a, b, p)
    return p.strip()


_cache: dict[tuple[int, int], list[str]] = {}


def paras(a: int, b: int | None = None) -> list[str]:
    key = (a, b or a)
    if key not in _cache:
        ps = [clean(p) for p in paragraphs(lines_of(PDF, *key)) if not JUNK.match(p.strip())]
        ps = [p for p in ps if p and not JUNK.match(p)]
        # odstavec přetržený zlomem strany: předchozí nekončí větou
        merged: list[str] = []
        for p in ps:
            if merged and not re.search(r"[.!?…“\")»:]$", merged[-1]) and (len(merged[-1]) > 120 or re.match(r"[a-zěščřžýáíéúůťďňó]", p)):
                merged[-1] = merged[-1] + " " + p
            else:
                merged.append(p)
        _cache[key] = merged
    return _cache[key]


def between(a, b, start: str, end: str | None = None, include_end=False) -> list[str]:
    ps = paras(a, b)
    i = next(i for i, p in enumerate(ps) if p.startswith(start))
    if end is None:
        return ps[i:]
    j = next(j for j, p in enumerate(ps) if j > i and p.startswith(end))
    return ps[i: j + (1 if include_end else 0)]


def pick(a, b, *starts: str) -> list[str]:
    ps = paras(a, b)
    return [next(p for p in ps if p.startswith(s)) for s in starts]


def md(path: Path, front: dict, body: list[str] | str):
    path.parent.mkdir(parents=True, exist_ok=True)
    text = body if isinstance(body, str) else "\n\n".join(body)
    fm = json.dumps(front, ensure_ascii=False, indent=2)
    path.write_text(f"---\n{fm}\n---\n\n{text.strip()}\n")


def img(id_, caption=None, credit=None):
    d = {"id": id_}
    if caption:
        d["caption"] = caption
    if credit:
        d["credit"] = credit
    return d


# ---------------------------------------------------------------- historie
def historie():
    H = CONTENT / "historie"
    md(H / "o-vzniku-94-oddilu.md", {
        "title": "O vzniku 94. oddílu", "order": 1, "period": "1945–1946",
        "source": "Kronika číslo 1 – první zápis", "date": "Brno, 24. listopadu 1946", "author": "Mirek Klepáč",
        "images": [img("alba/alba-1946-taborova-rada", "1946, Oddílová rada. Horní řada zleva – Mauglí, Budka, Bělička, Borec, Matys; dolní řada zleva – Pekla, Mirek, Grizly"),
                   img("kroniky/kroniky-1-kronika", "Kronika číslo 1, 1946–1952")],
    }, [p for p in between(10, 11, "Dříve, nežli") if not p.startswith("Kronika číslo 1 1946")])

    md(H / "prvni-clenove-oddilove-rady.md", {
        "title": "První členové oddílové rady", "order": 2, "period": "1946", "layout": "roster",
        "roster": [
            ["Miroslav Klepáč (Clips)", "Vůdce oddílu"], ["Václav Buršík", "Zástupce vůdce oddílu"],
            ["Miloš Formánek (Grizly)", "Zástupce vůdce oddílu, kronikář 94. BO"],
            ["Zdeněk Matěja (Matys)", "Zástupce vůdce oddílu, rádce družiny Kondorů"],
            ["Zdeněk Brabec", "Zástupce vůdce oddílu"], ["Horymír Hejna (Bacílek)", "Rádce družiny Lišek"],
            ["Rostislav Cupák (Bělička)", "Rádce družiny Lišek"], ["Jan Klímek (Pekla)", ""],
            ["Milan Brabec (Mauglí)", "Rádce vlčat"], ["Mirek Kadlec (Budka)", ""],
            ["Jar. Boháč (Vydřiduch)", "Oddílový pokladník"], ["Vladimír Lerch", ""],
            ["Mirek Karpíšek (Don Bolero)", ""],
        ],
        "images": [img("tradice/vlajka-vlajka106", "Oddílová vlajka. Čtvrté narozeniny oddílu"),
                   img("tradice/vlajka-vlajka107", "Oddílová vlajka. Čtvrté narozeniny oddílu"),
                   img("alba/alba-1946-taborova-rada", "1946, Oddílová rada")],
    }, "")

    md(H / "stehovani-klubovny.md", {
        "title": "Stěhování klubovny", "order": 3, "period": "1947",
        "source": "Kronika číslo 1", "date": "Duben 1947",
        "images": [img("alba/alba-1947-klubovna2", "1947, Kopání základů pro klubovnu pod Bílou horou")],
        "dolepy": [img("dolepy/mala-gramaz-klubovna", "Klubovna")],
    }, [p for p in between(14, 14, "Po dlouhých") if not p.startswith("1947 Kopání")])

    p15 = paras(15)
    a = between(15, 15, "Pan Třesák", "V lednu už")
    b = between(15, 15, "V lednu už", "1950, Hlídkové")
    md(H / "zruseni-skautingu-1951.md", {
        "title": "Zrušení skautingu 1951", "order": 4, "period": "1948–1951",
        "source": "Kronika číslo 1", "date": "Květen 1948 – leden 1951", "ban": True,
        "images": [],
        "dolepy": [img("dolepy/zpracovane-zavod51", "Turistický branný závod, květen 1951")],
    }, ["### Květen 1948"] + a + ["### Leden 1951"] + b)
    del p15

    md(H / "fungovani-oddilu-1946-1968.md", {
        "title": "Fungování oddílu v letech 1946–1968", "order": 5, "period": "1946–1968",
        "source": "Kronika číslo 2", "date": "24. února 1969", "author": "Mirek Klepáč",
        "images": [img("alba/alba-havran", "Vladimír Rosol (Havran), vůdce oddílu od roku 1968"),
                   img("alba/alba-osin", "Osvald Gänsdorfer (Osin), zástupce vůdce oddílu od roku 1968 spolu s Janem Šnajdrem"),
                   img("kroniky/kroniky-7-kronika", "Kronika číslo 2, 1969")],
    }, [p for p in between(16, 17, "Dříve, nežli") if not p.startswith(("Vladimír Rosol", "Osvald", "Vůdce oddílu od", "Zástupce vůdce"))])

    md(H / "osada-locanda.md", {
        "title": "Osada Locanda", "order": 6, "period": "1965–",
        "images": [img("alba/alba-locanda078", "Na Locandě, táborák při výročí založení"),
                   img("alba/alba-locanda079", "Osada Locanda")],
    }, between(18, 18, "Roku 1965", "1973, Pionýrská"))

    md(H / "pionyrska-zakladna-pod-bilou-horou.md", {
        "title": "Pionýrská základna pod Bílou horou", "order": 7, "period": "1970–1989",
        "images": [img("alba/alba-1973-1", "1973, Pionýrská skupina „Spartakovci“"),
                   img("alba/alba-1973-2", "1973, Pionýrská skupina „Spartakovci“"),
                   img("alba/alba-1973-4", "1973, Pionýrská skupina „Spartakovci“")],
    }, "Za normalizace oddíl přežíval pod hlavičkou Pionýra jako pionýrská skupina „Spartakovci“ se základnou v lomu pod Bílou horou.")

    permon = subprocess.run(["textutil", "-convert", "txt", "-stdout", str(ALL / "Materialy/Texty/revoluce 1989.doc")],
                            capture_output=True, text=True).stdout
    rev: list[str] = []
    for line in (clean(l) for l in permon.splitlines() if l.strip()):
        if rev and re.match(r"[a-zěščřžýáíéúůťďňó]", line):
            rev[-1] += " " + line
        else:
            rev.append(line)
    if rev[-2:] == ["Váš", "Permon"]:
        rev[-2:] = ["*Váš Permon*"]
    md(H / "sametova-revoluce.md", {
        "title": "Sametová revoluce", "order": 8, "period": "1989–1990",
        "source": "Vzpomínka", "author": "Permon (Jiří Trávníček)",
        "note": "V knize jsou na stranách 19–21 vlepené materiály. Text je Permonova vzpomínka z archivu.",
        "dolepy": [img("dolepy/mala-gramaz-listopad-90", "Listopad 1990"),
                   img("dolepy/mala-gramaz-23-4-90", "23. 4. 1990"),
                   img("dolepy/mala-gramaz-1990-pysel", "1990, Pyšel")],
    }, ["### " + rev[0].rstrip(",")] + rev[1:])

    md(H / "vedeni-oddilu-po-sametove-revoluci.md", {
        "title": "Vedení oddílu po Sametové revoluci", "order": 9, "period": "1989–dnes", "layout": "relay",
        "images": [img("vedeni/predavani-oddilu-image-013", "Zprava – Mára, Čert, Véna. 1995, Tábor"),
                   img("vedeni/predavani-oddilu-image-200", "Permon. Oddílové fotoalbum"),
                   img("vedeni/predavani-oddilu-dubinek", "Zleva – Dubínek, Mirek H., Matěj, Permon, Štěpán. 2020, Předávání oddílu", "Pádík")],
    }, "")


# ------------------------------------------------------------------ tábory
CAMPS = [
    # n, od, do, místo, okres, gpx-name prefix
    (1, 1946, 1946, "Louka Havran, údolí Jihlavy", "Třebíč", "1946,"),
    (2, 1947, 1947, "Hrotovice", "Třebíč", "1947,"),
    (3, 1949, 1949, "Volary", "Prachatice", "1949,"),
    (4, 1950, 1950, "Na Bahniskách, Potštejn/Litice nad Orlicí", "Rychnov nad Kněžnou", "1950,"),
    (5, 1954, 1954, "Vysoké Tatry nad Pribylinou", "Liptovský Mikuláš", "1954,"),
    (6, 1956, 1956, "Police nad Metují", "Náchod", "1956,"),
    (7, 1957, 1957, "Orava", "Námestovo", "1957,"),
    (8, 1958, 1959, "Peklo u Netína", "Žďár nad Sázavou", "1958–1959,"),
    (9, 1960, 1960, "Přehrada Jevišovice", "Znojmo", "1960,"),
    (10, 1968, 1970, "Zahradiště", "Žďár nad Sázavou", "1968–1970,"),
    (11, 1971, None, "Nová Říše", "Jihlava", "1971"),
    (12, 1977, 1983, "Landštejn", "Jindřichův Hradec", "1977-1983,"),
    (13, 1984, 1984, "Vojtěchov", "Chrudim", "1984,"),
    (14, 1985, 1986, "Vidonín", "Žďár nad Sázavou", "1985-1986,"),
    (15, 1987, 1988, "Horní Kounice", "Znojmo", "1987"),
    (16, 1990, 1990, "Pyšel u Náměště nad Oslavou", "Třebíč", "1990,"),
    (17, 1991, 1991, "Březinky", "Svitavy", "1991,"),
    (18, 1992, 1993, "Nové Syrovice", "Třebíč", "1992–1993,"),
    (19, 1994, 2010, "Smilov", "Olomouc", "1994–2010,"),
    (20, 2011, 2018, "Kostelní Myslová", "Jihlava", "2011–2018,"),
    (21, 2019, None, "Kdousov", "Třebíč", "2019–dál,"),
]
THEMES = {
    1990: "Tábor ztracených", 1991: "Hobit", 1992: "Dawson", 1993: "Řecké báje a pověsti",
    1994: "Velká Morava", 1995: "Král Artuš", 1996: "Zlatá horečka", 1997: None, 1998: "Rolf zálesák",
    1999: "Kukulkan", 2000: "Ferdinand Magalhães", 2001: "Hobit", 2002: "Stěhování národů", 2003: None,
    2004: "Vikingové", 2005: "Egypt", 2006: "Řecké báje", 2007: "Zlatá horečka", 2008: "Rytíři Templáři",
    2009: "Rytíři kulatého stolu", 2010: "Hvězdné války", 2011: "Májové", 2012: "Piráti",
    2013: "Stroj času", 2014: "Harry Potter",  # korektura (Dotisk-Dolep/Korektury)
    2015: "Želvy Ninja", 2016: "Hvězdná brána", 2017: "Afrika", 2018: "Kelti",
    2019: "Postapokalypsa", 2020: "Mezopotámie", 2021: "Vesmírní trosečníci",
}
CAMP_IMAGES = {
    1946: [img("tabory/1946-tabor-vse-1946-tabor", "1946, Louka Havran")],
    1947: [img("tabory/1947-tabor-vse-1947-hrotovice2", "1947, Hrotovice"), img("tabory/1947-tabor-vse-1947-hrotovice3", "1947, Hrotovice")],
    1949: [img("tabory/1949-tabor-vse-image-198", "1949, Volary")],
    1950: [img("tabory/1950-tabor-vse-1950-na-bahniskach", "1950, Na Bahniskách")],
    1954: [img(f"tabory/1954-tabor-vse-1954-pribylina{i}", "1954, Pribylina") for i in (1, 2, 3)],
    1956: [img("tabory/1956-tabor-vse-1956-metuje", "1956, Police nad Metují")],
    1957: [img("tabory/1957-tabor-vse-1957-orava", "1957, Orava"), img("tabory/1957-tabor-vse-1957-orava-6", "1957, Orava"), img("tabory/1957-tabor-vse-1957-orava-10", "1957, Orava")],
    1958: [img("tabory/1958-tabor-vse-1958-peklo", "1958, Peklo"), img("tabory/1958-tabor-vse-1958-peklo-5", "1958, Peklo"), img("tabory/1959-tabor-vse-1959-peklo-071", "1959, Peklo")],
    1968: [img("tabory/1968-tabor-vse-1968-svizel-081", "1968, Svízel u Zahradiště"), img("tabory/1968-tabor-vse-1968-svizel-085", "1968, Svízel u Zahradiště")],
    1971: [img("tabory/1971-tabor-vse-1971-nova-rise101", "1971, Nová Říše")],
    1977: [img("tabory/1981-tabor-vse-1978-1", "1978, Landštejn"), img("tabory/1981-tabor-vse-1981-landstejn104", "1981, Landštejn")],
    1985: [img("tabory/1985-86-tabor-vse-image-193", "1985, Pohled na tábor z vysoké borovice")] + [img(f"tabory/1985-86-tabor-vse-image-{i}", "1985–1986, Vidonín") for i in (194, 195, 196, 197)],
    1990: [img("tabory/1990-tabor-vse-1990-5", "Jezero mrtvých stromů, závěr táborovky"), img("tabory/1990-tabor-vse-1990-1", "1990, Pyšel"), img("tabory/1990-tabor-vse-1990-2", "1990, Pyšel")],
    1991: [img("tabory/1991-tabor-1991-2", "Olympiáda"), img("tabory/1991-tabor-1991-sraz-pred-odjezdem-na-tabor", "Sraz před odjezdem na tábor"), img("tabory/1991-tabor-1991-3", "1991, Březinky")],
    1992: [img("tabory/1992-tabor-image-133", "1992, Cesta na nádraží"), img("tabory/1992-tabor-image-136", "1992, Stavba nejdelšího stožáru"), img("tabory/1992-tabor-image-137", "1992, Nové Syrovice")],
    1994: [img("tabory/1994-tabor-image-141", "1994"), img("tabory/1995-tabor-budik-1995-tabor-1-2", "1995", "Budík/Hela"), img("tabory/1995-tabor-budik-1995-tabor-2-2", "1995", "Budík/Hela"),
           img("tabory/1996-tabor-budik-1996-budik-tradicne-spravuje-snuru-na-stozaru", "1996, Budík tradičně spravuje šňůru"), img("tabory/1996-tabor-budik-1996-tom-a-zabak-s-kytarou", "1996, Tom a Žabák"),
           img("tabory/1998-tabor-budik-10kdotobudespravovat", "1998, Kdo to bude spravovat", "Budík/Hela"), img("tabory/1998-tabor-budik-21sylvaskvelakucharka", "1998, Silva", "Budík/Hela"),
           img("tabory/1998-tabor-budik-1998-na-cvicisti", "1998, Na cvičišti"), img("tabory/1999-tabor-budik-1999-1-2", "1999", "Budík/Hela"), img("tabory/1999-tabor-budik-1999-2-2", "1999", "Budík/Hela"),
           img("tabory/1999-tabor-budik-1999-3-2", "1999", "Budík/Hela"), img("tabory/1999-tabor-budik-1999-ziskavani-zprav", "1999, Získávání zpráv"), img("tabory/2001-tabor-budik-56vedeni", "Zleva – Permoník, Čert. 2001, Tábor", "Budík/Hela"),
           img("tabory/2004-tabor-vse-f1000019", "2004"), img("tabory/2005-tabor-vse-p1010334", "Zleva – Štěpán, Bíďa, Rýmař, Laurel, Aleš. 2005, Tábor"),
           img("tabory/2006-tabor-budik-dsc-0083", "2006", "Budík/Hela"), img("tabory/2010-tabor-budik-2589", "2010", "Budík/Hela"), img("tabory/2010-tabor-budik-2591", "Zleva – Papež, Permon, Karel C., Pekoš, Míša F., Radek F., Petrák. 2010, Tábor – Slibový oheň", "Budík")],
    2011: [img("tabory/2013-tabor-vse-img-0744-2", "2014, Sysel", "Silva"), img("tabory/2017-tabor-vse-img-2793-2", "2017", "Mirek H."), img("tabory/2017-tabor-vse-img-2969-2", "2017", "Mirek H."),
           img("tabory/2017-tabor-vse-img-3305-2", "2017", "Mirek H."), img("tabory/2018-tabor-vse-137-2", "2018", "Mirek H.")],
    2019: [img("tabory/2019-tabor-padik-154-tabor-2019", "2019", "Pádík"), img("tabory/2019-tabor-padik-178-tabor-2019", "2019", "Pádík"), img("tabory/2019-tabor-padik-186-tabor-2019", "2019", "Pádík"),
           img("tabory/2019-tabor-padik-190-tabor-2019", "2019", "Pádík"), img("tabory/2020-tabor-mirek-img-5049", "2020, Luigi", "Mirek H."), img("tabory/2020-tabor-mirek-img-5350", "2020", "Mirek H."), img("tabory/edit-mg-2898", "2021", "Pádík")],
}
NO_PHOTOS = {1960, 1984, 1987}
TRIPS = [
    (1947, "Putovní tábor", "Slovensko", "3.–15. 8.", None, [img(f"putovni/tabory-putovni-1947-{i}", "1947, Slovensko") for i in range(1, 6)]),
    (1951, "Cyklistický čtrnáctidenní putovní tábor", "Slovensko", "16.–28. 7.", "715 km",
     [img("putovni/tabory-putovni-1951-sjizdime-z-tater-pred-popradem", "Sjíždíme z Tater – před Popradem"), img("putovni/tabory-putovni-1951-bratislava-stefanikuv-pomnik-u-dunaje", "Bratislava – Štefánikův pomník u Dunaje"), img("putovni/tabory-putovni-1951", "1951, Slovensko")]),
    (1952, "Cyklistický čtrnáctidenní putovní tábor", "Severní Čechy", None, None, [img("putovni/tabory-putovni-1952-severni-cechy-1"), img("putovni/tabory-putovni-1952-severni-cechy-2")]),
    (1953, "Cyklistický čtrnáctidenní putovní tábor", "Jižní Čechy", None, None, [img(f"putovni/tabory-putovni-1953-{i}") for i in (1, 2, 3)]),
    (1955, "Putovní tábor", "Slovenský ráj, Vysoké Tatry", None, None, [img("putovni/tabory-putovni-1955-slovensko"), img("putovni/tabory-putovni-1955-slovensko-2")]),
    (1958, "Cyklistický putovní tábor", "Severní Čechy", None, None, [img("putovni/tabory-putovni-1958-1"), img("putovni/tabory-putovni-1958-2")]),
    (1959, "Cyklistický putovní tábor", "Jižní Čechy", None, None, [img("putovni/tabory-putovni-1959-1"), img("putovni/tabory-putovni-1959-3")]),
    (1961, "Putovní tábor", "Slovenský ráj – Tatry", None, None, [img("putovni/tabory-putovni-1961-slovensko-072"), img("putovni/tabory-putovni-1961-slovensko-073")]),
    (1962, "Motocyklový putovní tábor", "Slovensko", None, None, [img("putovni/tabory-putovni-1962-slovensko-074"), img("putovni/tabory-putovni-1962-slovensko-075")]),
    (1964, "Motocyklový putovní tábor", "Slovensko", None, None, [img("putovni/tabory-putovni-1964-slovensko-076"), img("putovni/tabory-putovni-1964-slovensko-077")]),
    (1980, "Putovní tábor", "Slovenské rudohoří", "19.–27. 7.", None,
     [img("putovni/tabory-putovni-1980-1", "Triumfální vchod do obce Muráně"), img("putovni/tabory-putovni-1980-2", "Tábořiště na louce Muráňské planiny"), img("putovni/tabory-putovni-1980-4", "Nastupte si do Muráňsko-Plešiveckého pacifiku"), img("ilustrace/ilustrace-slovensko109", "Mapa putovního táboru 1980")]),
    (1990, "1. oddílové Vánoce – Rychta", "Helvíkov (okres Ústí nad Orlicí)", "Vánoce", None, []),
]


def gpx(name):
    root = ET.parse(ALL / "Mapy Export" / name).getroot()
    ns = {"g": "http://www.topografix.com/GPX/1/1"}
    return [(w.find("g:name", ns).text, float(w.get("lat")), float(w.get("lon"))) for w in root.findall("g:wpt", ns)]


def tabory():
    T = CONTENT / "tabory"
    pts = gpx("export.gpx")
    texts = {
        1946: ["Tábor proběhl společně s 95. BO v počtu 32 členů po dobu 28 dní."],
        1947: between(31, 31, "Valem se"),
        1948: between(36, 36, "Přípravy na", "94. BO, 10. BO"),
        1949: between(36, 36, "94. BO, 10. BO"),
        1950: between(37, 37, "Jedna skupina", "Mirek Klepáč, 27") + ["*Mirek Klepáč, 27. 11. 1992*"],
    }
    for n, od, do, place, okres, key in CAMPS:
        name, lat, lon = next(p for p in pts if p[0].startswith(key))
        years = list(range(od, (do or od) + 1))
        # otevřený konec: Nová Říše do dalšího tábořiště (1977), Kdousov do vydání almanachu
        end = do or (2021 if n == 21 else CAMPS[n][1] - 1)
        themes = [{"year": y, "theme": THEMES[y]} for y in range(od, end + 1) if y in THEMES]
        slug = f"{od}-" + re.sub(r"[^a-z0-9]+", "-", place.lower().translate(str.maketrans("áčďéěíňóřšťúůýž", "acdeeinorstuuyz"))).strip("-")
        md(T / f"{slug}.md", {
            "number": n, "kind": "stanovy", "title": place, "yearFrom": od, "yearTo": do,
            "yearsLabel": f"{od}" if do == od else f"{od}–{do or ('202*' if n == 21 else '197*')}",
            "district": okres, "lat": lat, "lon": lon, "gpxName": name, "themes": themes,
            "images": CAMP_IMAGES.get(od, []), "noPhotos": od in NO_PHOTOS,
        }, texts.get(od, []))
    md(T / "1948-neprobehl.md", {"number": None, "kind": "neprobehl", "title": "Tábor neproběhl", "yearFrom": 1948, "yearTo": 1948,
                                 "yearsLabel": "1948", "source": "Kronika číslo 1", "images": []}, texts[1948])
    for y, kind, place, dates, dist, images in TRIPS:
        body = []
        if y == 1947:
            body = between(32, 34, "Vyjeli jsme")
        if y == 1990:
            ps = paras(53)
            d1 = between(53, 53, "Sraz byl", "Tuto zajímavou")
            d3 = between(53, 53, "Tuto zajímavou", "2. den")
            d2 = between(53, 53, "Brzy ráno", "4. den")
            d4 = between(53, 53, "Rozcvička")
            body = ["### 1. den"] + [p for p in d1 if p not in ("1. den", "3. den")] + ["### 2. den"] + d2 + \
                   ["### 3. den"] + [p for p in d3 if p != "2. den"] + ["### 4. den"] + d4
            body.append("*Vodník*")
            del ps
        slug = f"{y}-" + ("vanoce-helvikov" if y == 1990 else "putovni-" + re.sub(r"[^a-z0-9]+", "-", place.lower().translate(str.maketrans("áčďéěíňóřšťúůýž", "acdeeinorstuuyz"))).strip("-"))
        md(T / f"{slug}.md", {"number": None, "kind": "vanoce" if y == 1990 else "putovni", "title": place, "subtitle": kind,
                              "yearFrom": y, "yearTo": y, "yearsLabel": str(y), "dates": dates, "distance": dist, "images": images}, body)


# ------------------------------------------------------------------ tradice
def tradice():
    R = CONTENT / "tradice"
    hora = between(69, 69, "V oddíle sloužila", "Gilwellský kruh je")
    md(R / "hora-muzu.md", {"title": "Hora mužů", "author": "Vilém", "year": 2021, "order": 2,
                            "dolepy": [img("dolepy/mala-gramaz-hora-muzu-1991", "Hora mužů, 1991")]}, hora)
    md(R / "gilwellsky-kruh.md", {"title": "Gilwellský kruh", "author": "Pádík", "year": 2021, "order": 3},
       ["Gilwellský kruh je tradiční skautský rituál, který dostal název podle Gilwellského parku nedaleko Londýna. "
        "U nás v oddíle se pravidelně provádí na vánočních výpravách. Jeho účastníci si stoupnou do kruhu a každý "
        "překříží svoji levou ruku přes pravou, přičemž se chytne nabízené ruky kamarádů po obou stranách. Poté vůdce "
        "oddílu vyšle signál stiskem ruky. Pokud se vyslaný signál vrátí z druhé strany, znamená to, že se účastníci zase sejdou."])
    md(R / "slibovy-vecer.md", {"title": "Slibový večer", "author": "Dubínek", "year": 2021, "order": 1,
                                "images": [img("tradice/vlajka-2570", "Oddílová vlajka ke slibu. 2010, Tábor – slibový oheň", "Budík")]},
       between(70, 70, "Slibový večer, neboli"))
    md(R / "predmety.md", {"title": "Rituální předměty", "order": 0, "layout": "objects",
                           "images": [img("tradice/sekera-img-3415", "Zlatá sekera práce. 2019, Tábor", "Mirek H."),
                                      img("tradice/sekera-img-3252", "Zlatá sekera práce", "Mirek H."),
                                      img("tradice/vlajka-mg-3133", "Oddílová vlajka ke stožáru. 2014, Tábor", "Silva"),
                                      img("tradice/vlajka-mg-3138", "Oddílová vlajka. 2014, Tábor", "Silva"),
                                      img("tradice/vlajka-2574", "Oddílová vlajka ke slibu", "Budík")]}, "")


# ------------------------------------------------------------------ data
def attach_thumbs(events):
    """Náhledy z osy starého webu (App/data/data_all.json) podle roku a klíčového slova."""
    old = json.loads((ALL / "App/data/data_all.json").read_text())
    # fotka-0 … fotka-5 jsou na starém webu jen zástupné obrázky („doplnit fotku“)
    PLACEHOLDER = re.compile(r"^fotka-[0-5]$")
    pool = [(y["year"], e["text"], "web2021-preview/" + Path(e["preview"]).stem) for y in old for e in y["events"]
            if not PLACEHOLDER.match(Path(e["preview"]).stem)]
    kinds = {"tabor": ("Stanový tábor",), "vedeni": ("přebírá",), "zakaz": ("Zrušení",), "obnoveni": ("Sametová", "přebírá"),
             "vznik": ("Vznik",), "udalost": ("klubovna", "Locanda", "základny", "tělovýchovné", "Shrnutí", "Vánoce")}
    used = set()
    for ev in events:
        for year, text, thumb in pool:
            if year == ev["year"] and thumb not in used and any(k in text for k in kinds.get(ev["kind"], ())):
                ev["thumb"] = thumb
                used.add(thumb)
                break


def data():
    DATA.mkdir(parents=True, exist_ok=True)
    bans = [
        {"from": 1940, "to": 1945, "label": "Zákaz skautingu", "note": "Protektorát Čechy a Morava"},
        {"from": 1951, "to": 1968, "label": "Zrušení skautingu", "note": "Oddíl přežívá pod Sokolem a jako turistický oddíl"},
        {"from": 1970, "to": 1989, "label": "Zrušení skautingu", "note": "Normalizace, pionýrská skupina „Spartakovci“"},
    ]
    E = lambda year, text, kind="udalost", link=None, page=None: {k: v for k, v in dict(year=year, text=text, kind=kind, link=link, page=page).items() if v is not None}
    events = [
        E(1940, "Zrušení skautingu", "zakaz"),
        E(1945, "Obnovení skautingu", "obnoveni"), E(1945, "Příliv nováčků. 10. oddíl vede Zdeněk Matěj."),
        E(1946, "13. 5. 1946 – vznik 94. oddílu, Mirek vůdcem, zástupci Václav Buršík a Miloš Formánek", "vznik", "/historie/o-vzniku-94-oddilu", 10),
        E(1946, "Tábořiště louka Havran", "tabor", "/tabory/1946-louka-havran-udoli-jihlavy", 30),
        E(1947, "Tábořiště Hrotovice", "tabor", "/tabory/1947-hrotovice", 31),
        E(1947, "Stěhování klubovny pod Bílou horu", "udalost", "/historie/stehovani-klubovny", 14),
        E(1949, "Tábořiště Volary", "tabor", "/tabory/1949-volary", 36),
        E(1950, "Tábořiště Na Bahniskách", "tabor", "/tabory/1950-na-bahniskach-potstejn-litice-nad-orlici", 37),
        E(1951, "Zrušení skautingu. Přestup pod Sokol Židenice", "zakaz", "/historie/zruseni-skautingu-1951", 15),
        E(1954, "Tábořiště Vysoké Tatry", "tabor", "/tabory/1954-vysoke-tatry-nad-pribylinou", 43),
        E(1956, "Tábořiště Police nad Metují", "tabor", "/tabory/1956-police-nad-metuji", 44),
        E(1957, "Tábořiště Orava", "tabor", "/tabory/1957-orava", 44),
        E(1958, "Tábořiště Peklo u Netína", "tabor", "/tabory/1958-peklo-u-netina", 45),
        E(1959, "Starší členové začínají stavět srub Locanda", "udalost", "/historie/osada-locanda", 18),
        E(1960, "Tábořiště přehrada Jevišovice", "tabor", "/tabory/1960-prehrada-jevisovice", 46),
        E(1961, "Dostavba srubu Locanda", "udalost", "/historie/osada-locanda", 18),
        E(1965, "Ukončení tělovýchovné činnosti", "udalost", "/historie/osada-locanda", 18),
        E(1968, "Obnovení skautingu. Oddíl přebírá Havran, zástupce Osin a Jan Šnajdr", "obnoveni", "/historie/fungovani-oddilu-1946-1968", 16),
        E(1968, "Mirek vede 10. středisko"),
        E(1968, "Tábořiště Zahradiště", "tabor", "/tabory/1968-zahradiste", 48),
        E(1970, "Zrušení skautingu. Přestup pod turistický oddíl mládeže", "zakaz", "/historie/pionyrska-zakladna-pod-bilou-horou", 18),
        E(1971, "Tábořiště Nová Říše", "tabor", "/tabory/1971-nova-rise", 49),
        E(1977, "Tábořiště Landštejn", "tabor", "/tabory/1977-landstejn", 49),
        E(1984, "Tábořiště Vojtěchov", "tabor", "/tabory/1984-vojtechov", 51),
        E(1985, "Tábořiště Vidonín", "tabor", "/tabory/1985-vidonin", 51),
        E(1987, "Tábořiště Horní Kounice", "tabor", "/tabory/1987-horni-kounice", 52),
        E(1989, "Sametová revoluce", "obnoveni", "/historie/sametova-revoluce", 19),
        E(1990, "Obnovení skautingu. Oddíl přebírá Čert, zástupce Mára", "obnoveni", "/historie/vedeni-oddilu-po-sametove-revoluci", 22),
        E(1990, "Vznik 30. oddílu Bílé kytky"),
        E(1990, "Tábořiště Pyšel", "tabor", "/tabory/1990-pysel-u-nameste-nad-oslavou", 52),
        E(1991, "Tábořiště Březinky", "tabor", "/tabory/1991-brezinky", 54),
        E(1992, "Tábořiště Nové Syrovice", "tabor", "/tabory/1992-nove-syrovice", 55),
        E(1994, "Tábořiště Smilov", "tabor", "/tabory/1994-smilov", 56),
        E(1996, "Oddíl přebírá Permon, zástupce Permoník a Vilém", "vedeni", "/vedeni", 22),
        E(2002, "Oddíl přebírá Permoník, zástupce Vilém", "vedeni", "/vedeni", 23),
        E(2005, "Oddíl přebírají Štěpán a Bíďa", "vedeni", "/vedeni", 24),
        E(2005, "Čára Vlka vychází každý měsíc"),
        E(2007, "Jamboree, Spojené království", "mezinarodni", "/mezinarodni", 66),
        E(2008, "Oddíl přebírá Radek", "vedeni", "/vedeni", 24),
        E(2009, "Roverway, Island", "mezinarodni", "/mezinarodni", 66),
        E(2011, "Oddíl přebírá Sysel, zástupce Krtek", "vedeni", "/vedeni", 25),
        E(2011, "Tábořiště Kostelní Myslová", "tabor", "/tabory/2011-kostelni-myslova", 62),
        E(2014, "Zástupcem Pepek", "vedeni", "/vedeni", 25),
        E(2015, "Oddíl přebírá Boro, zástupce Desert", "vedeni", "/vedeni", 26),
        E(2016, "Roverway, Francie", "mezinarodni", "/mezinarodni", 66),
        E(2017, "Zástupcem Jura", "vedeni", "/vedeni", 26),
        E(2018, "Roverway, Nizozemsko", "mezinarodni", "/mezinarodni", 66),
        E(2019, "Oddíl přejmenován na 94. oddíl Mirka Klepáče"),
        E(2019, "Tábořiště Kdousov", "tabor", "/tabory/2019-kdousov", 64),
        E(2019, "Intercamp, Nizozemsko", "mezinarodni", "/mezinarodni", 66),
        E(2020, "Oddíl přebírá Dubínek, zástupci Mirek a Matěj", "vedeni", "/vedeni", 27),
        E(2020, "Vznik 67. oddílu Herbae"), E(2020, "Vznik 19. oddílu Černovice"),
        E(2021, "75 let oddílu, vychází almanach", "udalost", "/o-almanachu"),
    ]
    attach_thumbs(events)
    (DATA / "timeline.json").write_text(json.dumps({"from": 1940, "to": 2021, "bans": bans, "events": events}, ensure_ascii=False, indent=1))

    leaders = [
        {"from": 1946, "to": 1968, "leaders": ["Mirek Klepáč (Clips)"], "deputies": ["Václav Buršík", "Miloš Formánek (Grizly)", "Zdeněk Matěja (Matys)", "Zdeněk Brabec"], "image": "alba/alba-1946-taborova-rada"},
        {"from": 1968, "to": 1989, "leaders": ["Vladimír Rosol (Havran)"], "deputies": ["Osvald Gänsdorfer (Osin)", "Jan Šnajdr"], "image": "alba/alba-havran"},
        {"from": 1989, "to": 1996, "leaders": ["Čert"], "deputies": ["Mára"], "image": "vedeni/predavani-oddilu-image-013", "caption": "Zprava – Mára, Čert, Véna. 1995, Tábor"},
        {"from": 1996, "to": 2002, "leaders": ["Permon"], "deputies": ["Permoník", "Vilém"], "image": "vedeni/predavani-oddilu-image-200", "caption": "Permon. Oddílové fotoalbum"},
        {"from": 2002, "to": 2005, "leaders": ["Permoník"], "deputies": ["Vilém"], "image": "tabory/2001-tabor-budik-56vedeni", "caption": "Zleva – Permoník, Čert. 2001, Tábor", "credit": "Budík/Hela"},
        {"from": 2005, "to": 2008, "leaders": ["Štěpán", "Bíďa"], "deputies": [], "image": "tabory/2005-tabor-vse-p1010334", "caption": "Zleva – Štěpán, Bíďa, Rýmař, Laurel, Aleš. 2005, Tábor"},
        {"from": 2008, "to": 2011, "leaders": ["Radek"], "deputies": [], "image": "tabory/2010-tabor-budik-2591", "caption": "2010, Tábor – Slibový oheň", "credit": "Budík"},
        {"from": 2011, "to": 2015, "date": "22. 10. 2011", "leaders": ["Sysel"], "deputies": ["Krtek", "Pepek"], "image": "tabory/2013-tabor-vse-img-0744-2", "caption": "Sysel. 2014, Tábor", "credit": "Silva"},
        {"from": 2015, "to": 2020, "date": "28. 6. 2015", "leaders": ["Boro"], "deputies": ["Desert", "Jura"], "image": "vedeni/predavani-oddilu-43", "caption": "Boro. 2018, Tábor", "credit": "Mirek H."},
        {"from": 2020, "to": None, "date": "28. 6. 2020", "leaders": ["Dubínek"], "deputies": ["Mirek H.", "Matěj"], "image": "vedeni/predavani-oddilu-dubinek", "caption": "Zleva – Dubínek, Mirek H., Matěj, Permon, Štěpán. 2020, Předávání oddílu", "credit": "Pádík"},
    ]
    (DATA / "vedeni.json").write_text(json.dumps(leaders, ensure_ascii=False, indent=1))

    intl_pts = gpx("export mezinarodni akce.gpx")
    intl = [
        (1, 2007, "Jamboree", "Spojené království", "Hylands Park", ["Krtek", "Květa", "Pepek", "Permon"], "mezinarodni/zahranici-2007-uk1"),
        (2, 2009, "Roverway", "Island", "Úlfljótsvatn", ["Janka", "Karel C.", "Pekoš", "Šmako"], "mezinarodni/zahranici-2009-iceland"),
        (3, 2016, "Roverway", "Francie", "Jambville", ["Barča L.", "Desert", "Mate", "Pádík"], "mezinarodni/zahranici-2016-rw1"),
        (4, 2018, "Roverway", "Nizozemsko", "Zeewolde", ["Lemon", "Matěj K.", "Šimi", "Vítek P."], "mezinarodni/zahranici-skener-20210325"),
        (5, 2019, "Intercamp", "Nizozemsko", "Rheden", ["Boro", "Dubínek", "Jura"], "mezinarodni/zahranici-nasivky092"),
    ]
    out = []
    for n, y, ev, country, place, people, badge in intl:
        _, lat, lon = next(p for p in intl_pts if p[0].startswith(str(y)))
        out.append({"number": n, "year": y, "event": ev, "country": country, "place": place, "participants": people, "badge": badge, "lat": lat, "lon": lon})
    (DATA / "mezinarodni.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))

    # obálky přiřazené podle stran 78–81 almanachu (čísla v názvech souborů neodpovídají)
    kroniky = [
        (1, "1946–1952", "Oddílová kronika", "A4", "kroniky/kroniky-1-kronika"),
        (2, "1969", "Oddílová kronika", "A4", "kroniky/kroniky-7-kronika"),
        (3, "1977–1986", "Oddílová kronika", "A4", "kroniky/kroniky-9-kronika"),
        (4, "1980", "Putovní tábor", "A4", "kroniky/kroniky-8-kronika"),
        (5, "1990–1993", "Oddílová kronika", "A4", "kroniky/kroniky-10-kronika"),
        (6, "1990–1995", "Kronika družiny Čápů", "A4", "kroniky/kroniky-10capi-kronika"),
        (7, "1991", "Tábor – družinová kronika", "A4", "kroniky/kroniky-kronika-tabor3"),
        (8, "1991", "Tábor – družinová kronika", "A4", "kroniky/kroniky-kronika-tabor2"),
        (9, "1991", "Tábor – družinová kronika", "A4", "kroniky/kroniky-kronika-tabor1"),
        (10, "1995–2000", "Oddílová kronika", "A4", "kroniky/kroniky-11-kronika"),
        (11, "2000–2005", "Oddílová kronika", "A4", "kroniky/kroniky-12-kronika"),
        (12, "2009", "Tábor", "A4", "kroniky/kroniky-13-kronika"),
        (13, "2011", "Oddílová kronika", "A5", "kroniky/kroniky-14-kronika"),
        (14, "2012–dále", "Oddílová kronika", "A4", "kroniky/kroniky-15-kronikapsd"),
    ]
    archiv = {
        "note": "Seznam zkompletovaných materiálů je aktuální k roku 2021. Číslování kronik nevychází z čísel nalepených na jejich obálkách.",
        "kroniky": [{"number": n, "years": y, "title": t, "format": f, "image": i} for n, y, t, f, i in kroniky],
        "alba": [
            {"title": "Fotoalbum 1", "years": "1947–1958", "format": "A4", "image": "kroniky/kroniky-6-fotoalbum"},
            {"title": "Fotoalbum 2", "years": "1958–1981", "format": "A4", "image": "kroniky/kroniky-5-foto"},
            {"title": "Fotoalbum táborů", "years": "1990–2012", "format": "A3", "image": "kroniky/kroniky-tabory"},
            {"title": "Fotoalbum osobností", "years": "1990–2013", "format": "A3", "image": "kroniky/kroniky-osobnosti"},
            {"title": "Fotoalbum výprav", "years": "1990–2014", "format": "A3", "image": "kroniky/kroniky-vypravy"},
        ],
        "digitalni": [
            {"title": "Výpravy", "years": "2003–dále"}, {"title": "Tábory", "years": "1995–1996"},
            {"title": "Tábory", "years": "1998–1999"}, {"title": "Tábory", "years": "2001–dále"},
        ],
        "kroniky10": [
            {"title": "Kronika družiny Hadů", "years": "1939–1940", "format": "A4", "image": "kroniky/kroniky-4-kronika"},
            {"title": "Kronika družiny Kondorů", "years": "1945–1946", "format": "A4", "image": "kroniky/kroniky-3-kronika"},
        ],
    }
    (DATA / "archiv.json").write_text(json.dumps(archiv, ensure_ascii=False, indent=1))

    pdf = ALL / "Dotisk-Dolep/Pohledy/Pohledy.pdf"
    cards = []
    for i in range(10):
        back = subprocess.run(["pdftotext", "-f", str(2 * i + 2), "-l", str(2 * i + 2), str(pdf), "-"], capture_output=True, text=True).stdout
        lines = [l.strip() for l in back.splitlines() if l.strip() and not l.startswith("Pohledy.indd") and not re.match(r"^\d\d\.\d\d\.\d{4}", l)]
        cards.append({"front": f"pohledy/pohled-{2 * i + 1:02d}", "back": f"pohledy/pohled-{2 * i + 2:02d}", "lines": lines})
    (DATA / "pohledy.json").write_text(json.dumps(cards, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    historie()
    tabory()
    tradice()
    data()
    print("ok")
