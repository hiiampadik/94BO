import { defineArrayMember, defineField, defineType } from 'sanity';
import { fotky, slug } from './shared';

export const kapitola = defineType({
  name: 'kapitola',
  title: 'Příběh (kapitola)',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Název', type: 'string', validation: (r) => r.required() }),
    slug,
    defineField({ name: 'order', title: 'Pořadí', type: 'number', validation: (r) => r.required() }),
    defineField({ name: 'period', title: 'Období', type: 'string', description: 'Např. 1945–1946', validation: (r) => r.required() }),
    defineField({ name: 'source', title: 'Zdroj', type: 'string', description: 'Např. Kronika číslo 1' }),
    defineField({ name: 'date', title: 'Datum zápisu', type: 'string' }),
    defineField({ name: 'author', title: 'Autor zápisu', type: 'string' }),
    defineField({ name: 'note', title: 'Poznámka', type: 'text', rows: 2 }),
    defineField({ name: 'ban', title: 'Období zákazu skautingu', type: 'boolean' }),
    defineField({
      name: 'layout', title: 'Zvláštní rozložení', type: 'string',
      options: { list: [{ title: 'Seznam členů (roster)', value: 'roster' }, { title: 'Štafeta vedení (relay)', value: 'relay' }] },
    }),
    defineField({
      name: 'roster', title: 'Seznam členů', type: 'array', hidden: ({ document }) => document?.layout !== 'roster',
      of: [defineArrayMember({
        type: 'object', name: 'clen',
        fields: [
          defineField({ name: 'name', title: 'Jméno', type: 'string' }),
          defineField({ name: 'role', title: 'Funkce', type: 'string' }),
        ],
        preview: { select: { title: 'name', subtitle: 'role' } },
      })],
    }),
    fotky('images', 'Fotky'),
    fotky('dolepy', 'Dolepy', 'Materiály vlepené do knihy dodatečně'),
    defineField({ name: 'body', title: 'Text', type: 'text94' }),
  ],
  orderings: [{ title: 'Pořadí', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'title', subtitle: 'period', media: 'images.0' } },
});

export const tabor = defineType({
  name: 'tabor',
  title: 'Tábor / výprava',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Místo / název', type: 'string', validation: (r) => r.required() }),
    slug,
    defineField({
      name: 'kind', title: 'Druh', type: 'string', validation: (r) => r.required(),
      options: { list: [
        { title: 'Stanový tábor (tábořiště)', value: 'stanovy' },
        { title: 'Putovní tábor / výprava', value: 'putovni' },
        { title: 'Vánoční výprava', value: 'vanoce' },
        { title: 'Tábor neproběhl', value: 'neprobehl' },
      ], layout: 'radio' },
    }),
    defineField({ name: 'number', title: 'Číslo tábořiště', type: 'number', description: 'Jen u stanových táborů (1, 2, …)' }),
    defineField({ name: 'subtitle', title: 'Podtitul', type: 'string' }),
    defineField({ name: 'yearFrom', title: 'Od roku', type: 'number', validation: (r) => r.required() }),
    defineField({ name: 'yearTo', title: 'Do roku', type: 'number', description: 'Prázdné = jen jeden rok / dosud' }),
    defineField({ name: 'yearsLabel', title: 'Roky (jak se mají vypsat)', type: 'string', description: 'Např. 1971–197*', validation: (r) => r.required() }),
    defineField({ name: 'district', title: 'Okres', type: 'string' }),
    defineField({ name: 'dates', title: 'Termín', type: 'string' }),
    defineField({ name: 'distance', title: 'Vzdálenost', type: 'string' }),
    defineField({ name: 'source', title: 'Zdroj', type: 'string' }),
    defineField({ name: 'location', title: 'Poloha na mapě', type: 'geopoint' }),
    defineField({ name: 'gpxName', title: 'Název v GPX exportu', type: 'string', hidden: true }),
    defineField({
      name: 'themes', title: 'Celotáborové hry po letech', type: 'array',
      of: [defineArrayMember({
        type: 'object', name: 'tema',
        fields: [
          defineField({ name: 'year', title: 'Rok', type: 'number' }),
          defineField({ name: 'theme', title: 'Téma', type: 'string' }),
        ],
        preview: { select: { title: 'theme', subtitle: 'year' } },
      })],
    }),
    defineField({ name: 'noPhotos', title: 'Fotografie se nedochovaly', type: 'boolean' }),
    fotky('images', 'Fotky'),
    defineField({ name: 'body', title: 'Text', type: 'text94' }),
  ],
  orderings: [{ title: 'Rok', name: 'year', by: [{ field: 'yearFrom', direction: 'asc' }] }],
  preview: {
    select: { title: 'title', years: 'yearsLabel', kind: 'kind', media: 'images.0' },
    prepare: ({ title, years, kind, media }) => ({ title, subtitle: `${years} · ${kind}`, media }),
  },
});

export const tradice = defineType({
  name: 'tradice',
  title: 'Tradice',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Název', type: 'string', validation: (r) => r.required() }),
    slug,
    defineField({ name: 'order', title: 'Pořadí', type: 'number', validation: (r) => r.required() }),
    defineField({ name: 'author', title: 'Autor textu', type: 'string' }),
    defineField({ name: 'year', title: 'Rok', type: 'number' }),
    defineField({
      name: 'layout', title: 'Zvláštní rozložení', type: 'string',
      options: { list: [{ title: 'Rituální předměty (jen fotky)', value: 'objects' }] },
    }),
    fotky('images', 'Fotky'),
    fotky('dolepy', 'Dolepy'),
    defineField({ name: 'body', title: 'Text', type: 'text94' }),
  ],
  orderings: [{ title: 'Pořadí', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
});

export const stranka = defineType({
  name: 'stranka',
  title: 'Textová stránka',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Název', type: 'string', validation: (r) => r.required() }),
    slug,
    defineField({ name: 'author', title: 'Autor', type: 'string' }),
    defineField({ name: 'year', title: 'Rok', type: 'number' }),
    defineField({ name: 'body', title: 'Text', type: 'text94' }),
  ],
});
