// Záložky kroniky – hlavní navigace. Barvy odpovídají papírovým záložkám.
export const sections = [
  { path: '/osa', label: 'Časová osa', short: 'Osa', color: 'var(--c-red)', ink: '#fff' },
  { path: '/historie', label: 'Příběhy', short: 'Příběhy', color: 'var(--c-ochre)', ink: 'var(--ink)' },
  { path: '/vedeni', label: 'Vedení oddílu', short: 'Vedení', color: 'var(--c-blue)', ink: '#fff' },
  { path: '/tabory', label: 'Tábory a výpravy', short: 'Tábory', color: 'var(--c-green)', ink: '#fff' },
  { path: '/mezinarodni', label: 'Mezinárodní akce', short: 'Svět', color: 'var(--c-sky)', ink: 'var(--ink)' },
  { path: '/tradice', label: 'Tradice', short: 'Tradice', color: 'var(--c-pink)', ink: 'var(--ink)' },
  { path: '/archiv', label: 'Archiv', short: 'Archiv', color: 'var(--c-brown)', ink: '#fff' },
  { path: '/dokumenty', label: 'Dokumenty', short: 'Dokumenty', color: 'var(--c-grey)', ink: 'var(--ink)' },
] as const;
