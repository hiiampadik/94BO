# 94BO – historie 94. oddílu Mirka Klepáče

Statický web (Astro + React ostrůvky) postavený z almanachu 94. oddílu (2021),
dolepů do knihy a starého webu. Nasazuje se na GitHub Pages.

## Vývoj

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # → dist/
npm run check      # typy (astro check)
```

### Písmo

OT Neue Montreal (v `public/fonts/`, převedené do WOFF2) – použití na tomto webu
povolili autoři písma. Rukopisné písmo Caveat je pod OFL (@fontsource).

## Obsah (Sanity)

Obsah se edituje v Sanity Studiu: **https://oddil94.sanity.studio/**
(projekt `04xnhblt`, dataset `production`, veřejně čitelný).

Web při buildu stáhne obsah ze Sanity do souborů, které čte Astro:

```sh
npm run content:pull   # Sanity → src/content/*.md, src/data/*.json, nové obrázky
npm run build
```

Soubory v `src/content` a `src/data` jsou v repu jen jako snímek – zdrojem je Sanity,
ruční úpravy přepíše další pull. Obrázky z almanachu jsou v repu (`src/assets/archive/`),
obrázky nově nahrané v CMS se stahují do `src/assets/archive/sanity/` (není v gitu).

Mimo CMS zůstávají: hromádka na úvodu, rozcestník sekcí, stránka Dokumenty (příručka)
a tiráž (`src/data/prirucka.json`, `src/data/tiraz.json`, `src/pages/index.astro`).

### Studio

```sh
cd studio && npm install
npm run dev            # http://localhost:3333
npm run deploy         # → oddil94.sanity.studio
```

Schémata jsou ve `studio/schemaTypes/`. Po změně schématu uprav i `scripts/sanity/pull.mjs`.

### Prvotní import (už proběhl 29. 12. 2026)

`npm run content:push` připraví NDJSON s obrázky; nahrává se
`cd studio && npx sanity dataset import <soubor> --dataset production --replace`.
Znovu ho nespouštěj – přepsal by úpravy z CMS.

Původní převod z podkladů knihy (`ALL/`, mimo repo):
`scripts/import_archive.py` (obrázky) a `scripts/build_content.py` (texty).

## Nasazení

`.github/workflows/deploy.yml` – build a deploy na GitHub Pages při pushi do `main`,
ručně (`workflow_dispatch`) nebo po publikování v Sanity (`repository_dispatch` typu `content-updated`).
Adresu a base path (`/94BO/` nebo vlastní doména) dodá `actions/configure-pages`.

V repu na GitHubu: *Settings → Pages → Source: GitHub Actions*.

### Webhook Sanity → rebuild

1. Na GitHubu vytvoř fine-grained token jen pro repo `94BO` s oprávněním *Contents: Read and write*.
2. V https://www.sanity.io/manage/project/04xnhblt/api/webhooks přidej webhook:
   - URL: `https://api.github.com/repos/hiiampadik/94BO/dispatches`
   - Dataset `production`, Trigger on: Create, Update, Delete; Filter prázdný
   - HTTP method `POST`, Projection: `{"event_type": "content-updated"}`
   - Headers: `Authorization: Bearer <token>`, `Accept: application/vnd.github+json`
   - API version: libovolná, *Drafts* vypnuto
