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

## Obsah

| Co | Kde |
| --- | --- |
| Kapitoly historie, tábory, tradice | `src/content/{historie,tabory,tradice,stranky}/*.md` (frontmatter je JSON) |
| Osa, vedení, mezinárodní akce, archiv, pohledy, tiráž | `src/data/*.json` |
| Obrázky | `src/assets/archive/<kategorie>/` + rejstřík `src/data/archive.json` |
| Příručka ke kronice (PDF) | `public/dokumenty/` |

Obsah byl jednorázově vygenerován ze složky `ALL/` (mimo repo):

```sh
.venv/bin/python scripts/import_archive.py ../ALL   # obrázky (PSD/TIFF/PDF → JPG/WebP)
python3 scripts/build_content.py ../ALL             # texty z PDF knihy + data
```

Pozor: `build_content.py` přepíše ručně upravené soubory v `src/content` a `src/data`.
Až bude obsah v Sanity, skripty slouží jen k prvotnímu importu.

## Nasazení

`.github/workflows/deploy.yml` – build a deploy na GitHub Pages při pushi do `main`,
ručně (`workflow_dispatch`) nebo z CMS přes `repository_dispatch` typu `content-updated`.
Adresu a base path (`/94BO/` nebo vlastní doména) dodá `actions/configure-pages`.

V repu na GitHubu: *Settings → Pages → Source: GitHub Actions*.
