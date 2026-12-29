import { defineArrayMember, defineField, defineType } from 'sanity';

const req = (r: any) => r.required();

export const casovaOsa = defineType({
  name: 'casovaOsa',
  title: 'Časová osa',
  type: 'document',
  fields: [
    defineField({ name: 'from', title: 'Osa začíná rokem', type: 'number', validation: req }),
    defineField({ name: 'to', title: 'Osa končí rokem', type: 'number', validation: req }),
    defineField({
      name: 'bans', title: 'Období zákazu skautingu', type: 'array',
      of: [defineArrayMember({
        type: 'object', name: 'zakaz',
        fields: [
          defineField({ name: 'from', title: 'Od', type: 'number', validation: req }),
          defineField({ name: 'to', title: 'Do', type: 'number', validation: req }),
          defineField({ name: 'label', title: 'Nadpis', type: 'string' }),
          defineField({ name: 'note', title: 'Poznámka', type: 'string' }),
        ],
        preview: { select: { title: 'label', from: 'from', to: 'to' }, prepare: ({ title, from, to }) => ({ title, subtitle: `${from}–${to}` }) },
      })],
    }),
    defineField({
      name: 'events', title: 'Události', type: 'array',
      of: [defineArrayMember({
        type: 'object', name: 'udalost',
        fields: [
          defineField({ name: 'year', title: 'Rok', type: 'number', validation: req }),
          defineField({ name: 'text', title: 'Text', type: 'string', validation: req }),
          defineField({
            name: 'kind', title: 'Druh', type: 'string', validation: req,
            options: { list: [
              { title: 'Událost', value: 'udalost' }, { title: 'Tábor', value: 'tabor' }, { title: 'Vedení', value: 'vedeni' },
              { title: 'Svět', value: 'svet' }, { title: 'Zákaz', value: 'zakaz' }, { title: 'Obnovení', value: 'obnoveni' }, { title: 'Vznik', value: 'vznik' },
            ] },
          }),
          defineField({ name: 'link', title: 'Odkaz na stránku webu', type: 'string', description: 'Např. /tabory/1947-hrotovice' }),
          defineField({ name: 'page', title: 'Strana v almanachu', type: 'number' }),
          defineField({ name: 'thumb', title: 'Náhled', type: 'foto' }),
        ],
        preview: { select: { title: 'text', subtitle: 'year', media: 'thumb' } },
      })],
    }),
  ],
  preview: { prepare: () => ({ title: 'Časová osa' }) },
});

export const vedeni = defineType({
  name: 'vedeni',
  title: 'Vedení oddílu',
  type: 'document',
  fields: [
    defineField({
      name: 'legs', title: 'Štafeta vůdců', type: 'array',
      of: [defineArrayMember({
        type: 'object', name: 'obdobi',
        fields: [
          defineField({ name: 'from', title: 'Od', type: 'number', validation: req }),
          defineField({ name: 'to', title: 'Do', type: 'number', description: 'Prázdné = dosud' }),
          defineField({ name: 'date', title: 'Datum předání', type: 'string' }),
          defineField({ name: 'leaders', title: 'Vůdce / vůdci', type: 'array', of: [{ type: 'string' }] }),
          defineField({ name: 'deputies', title: 'Zástupci', type: 'array', of: [{ type: 'string' }] }),
          defineField({ name: 'image', title: 'Fotka', type: 'foto' }),
        ],
        preview: {
          select: { leaders: 'leaders', from: 'from', to: 'to', media: 'image' },
          prepare: ({ leaders, from, to, media }) => ({ title: (leaders ?? []).join(' & '), subtitle: `${from}–${to ?? ''}`, media }),
        },
      })],
    }),
  ],
  preview: { prepare: () => ({ title: 'Vedení oddílu' }) },
});

export const mezinarodni = defineType({
  name: 'mezinarodni',
  title: 'Mezinárodní akce',
  type: 'document',
  fields: [
    defineField({
      name: 'akce', title: 'Akce', type: 'array',
      of: [defineArrayMember({
        type: 'object', name: 'akce',
        fields: [
          defineField({ name: 'year', title: 'Rok', type: 'number', validation: req }),
          defineField({ name: 'event', title: 'Akce', type: 'string', description: 'Jamboree, Roverway…', validation: req }),
          defineField({ name: 'country', title: 'Země', type: 'string' }),
          defineField({ name: 'place', title: 'Místo', type: 'string' }),
          defineField({ name: 'location', title: 'Poloha na mapě', type: 'geopoint' }),
          defineField({ name: 'participants', title: 'Účastníci', type: 'array', of: [{ type: 'string' }] }),
          defineField({ name: 'badge', title: 'Nášivka', type: 'foto' }),
        ],
        preview: { select: { title: 'event', subtitle: 'year', media: 'badge' } },
      })],
    }),
  ],
  preview: { prepare: () => ({ title: 'Mezinárodní akce' }) },
});

const svazek = (name: string, title: string, withNumber = false) =>
  defineArrayMember({
    type: 'object', name, title,
    fields: [
      ...(withNumber ? [defineField({ name: 'number', title: 'Číslo', type: 'number' })] : []),
      defineField({ name: 'title', title: 'Název', type: 'string' }),
      defineField({ name: 'years', title: 'Roky', type: 'string' }),
      defineField({ name: 'format', title: 'Formát', type: 'string', description: 'A4, A3…' }),
      defineField({ name: 'image', title: 'Obálka', type: 'foto' }),
    ],
    preview: { select: { title: 'title', subtitle: 'years', media: 'image' } },
  });

export const archiv = defineType({
  name: 'archiv',
  title: 'Archiv',
  type: 'document',
  fields: [
    defineField({ name: 'kroniky', title: 'Kroniky 94. oddílu', type: 'array', of: [svazek('kronika', 'Kronika', true)] }),
    defineField({ name: 'note', title: 'Poznámka pod kronikami', type: 'text', rows: 2 }),
    defineField({ name: 'alba', title: 'Fotoalba', type: 'array', of: [svazek('album', 'Album')] }),
    defineField({
      name: 'digitalni', title: 'Digitální alba', type: 'array',
      of: [defineArrayMember({
        type: 'object', name: 'digitalni',
        fields: [defineField({ name: 'title', title: 'Název', type: 'string' }), defineField({ name: 'years', title: 'Roky', type: 'string' })],
      })],
    }),
    defineField({ name: 'kroniky10', title: 'Kroniky 10. oddílu', type: 'array', of: [svazek('kronika10', 'Kronika')] }),
    defineField({
      name: 'pohledy', title: 'Pohledy z 1. kroniky', type: 'array',
      of: [defineArrayMember({
        type: 'object', name: 'pohled',
        fields: [
          defineField({ name: 'front', title: 'Líc', type: 'foto' }),
          defineField({ name: 'back', title: 'Rub', type: 'foto' }),
          defineField({ name: 'lines', title: 'Text na rubu (řádky)', type: 'array', of: [{ type: 'string' }] }),
        ],
        preview: { select: { title: 'lines.0', media: 'front' } },
      })],
    }),
    defineField({ name: 'dolepy', title: 'Dolepy', type: 'array', of: [defineArrayMember({ type: 'foto' })], options: { layout: 'grid' } }),
  ],
  preview: { prepare: () => ({ title: 'Archiv' }) },
});

export const nalepky = defineType({
  name: 'nalepky',
  title: 'Nálepky z výprav',
  type: 'document',
  fields: [
    defineField({
      name: 'items', title: 'Nálepky', type: 'array', options: { layout: 'grid' },
      of: [defineArrayMember({
        type: 'image', name: 'nalepka', title: 'Nálepka',
        fields: [defineField({ name: 'year', title: 'Rok', type: 'number' })],
        preview: { select: { title: 'year', media: 'asset' } },
      })],
    }),
  ],
  preview: { prepare: () => ({ title: 'Nálepky z výprav' }) },
});

export const SINGLETONS = ['casovaOsa', 'vedeni', 'mezinarodni', 'archiv', 'nalepky'] as const;
