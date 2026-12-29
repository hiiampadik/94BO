import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './schemaTypes';
import { SINGLETONS } from './schemaTypes/singletons';

const singleton = (S: any, id: string, title: string) =>
  S.listItem().title(title).id(id).child(S.document().schemaType(id).documentId(id).title(title));

export default defineConfig({
  name: 'default',
  title: '94. oddíl – kronika',
  projectId: '04xnhblt',
  dataset: 'production',
  plugins: [
    structureTool({
      structure: (S) =>
        S.list().title('Obsah').items([
          singleton(S, 'casovaOsa', 'Časová osa'),
          S.documentTypeListItem('kapitola').title('Příběhy'),
          singleton(S, 'vedeni', 'Vedení oddílu'),
          S.documentTypeListItem('tabor').title('Tábory a výpravy'),
          singleton(S, 'mezinarodni', 'Mezinárodní akce'),
          S.documentTypeListItem('tradice').title('Tradice'),
          singleton(S, 'nalepky', 'Nálepky z výprav'),
          singleton(S, 'archiv', 'Archiv'),
          S.divider(),
          S.documentTypeListItem('stranka').title('Textové stránky'),
        ]),
    }),
  ],
  schema: {
    types: schemaTypes,
    // jednorázové dokumenty nejdou založit znovu ani smazat
    templates: (templates) => templates.filter(({ schemaType }) => !SINGLETONS.includes(schemaType as any)),
  },
  document: {
    actions: (input, { schemaType }) =>
      SINGLETONS.includes(schemaType as any) ? input.filter(({ action }) => action && ['publish', 'discardChanges', 'restore'].includes(action)) : input,
  },
});
