import { defineArrayMember, defineField, defineType } from 'sanity';

/** Fotka / sken s popiskem. */
export const foto = defineType({
  name: 'foto',
  title: 'Fotka',
  type: 'image',
  options: { hotspot: true },
  fields: [
    defineField({ name: 'caption', title: 'Popisek', type: 'string' }),
    defineField({ name: 'credit', title: 'Autor fotky', type: 'string' }),
  ],
  preview: { select: { title: 'caption', subtitle: 'credit', media: 'asset' } },
});

/** Text kapitoly – odstavce, mezititulky, kurzíva. */
export const text = defineType({
  name: 'text94',
  title: 'Text',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [
        { title: 'Odstavec', value: 'normal' },
        { title: 'Mezititulek', value: 'h3' },
        { title: 'Citace', value: 'blockquote' },
      ],
      lists: [],
      marks: {
        decorators: [
          { title: 'Kurzíva', value: 'em' },
          { title: 'Tučně', value: 'strong' },
        ],
        annotations: [],
      },
    }),
  ],
});

export const fotky = (name: string, title: string, description?: string) =>
  defineField({ name, title, description, type: 'array', of: [defineArrayMember({ type: 'foto' })], options: { layout: 'grid' } });

export const slug = defineField({
  name: 'slug',
  title: 'Adresa (slug)',
  type: 'slug',
  options: { source: 'title', maxLength: 80 },
  validation: (r) => r.required(),
});
