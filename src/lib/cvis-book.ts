const documents = import.meta.glob('../../packages/cvis/docs/*/[0-9]*.md', { eager: true, query: '?raw', import: 'default' }) as Record<string,string>;

export type BookLocale = 'en' | 'ru';

export function chapters(locale: BookLocale) {
  return Object.entries(documents)
    .filter(([path]) => path.includes('/docs/' + locale + '/'))
    .map(([path, markdown]) => ({
      slug: path.split('/').at(-1)!.replace(/\.md$/, ''),
      title: /^#\s+(.+)$/m.exec(markdown)?.[1] ?? path,
      markdown
    }))
    .sort((a,b) => a.slug.localeCompare(b.slug));
}
