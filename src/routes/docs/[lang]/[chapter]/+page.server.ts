import { bookSearchIndex } from '$lib/book-search.server';
import { renderBook } from '$lib/book-markdown.server';
import { error } from '@sveltejs/kit';
import { chapters, type BookLocale } from '$lib/cvis-book';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () =>
  (['en','ru'] as const).flatMap(lang => chapters(lang).map(chapter => ({ lang, chapter: chapter.slug })));

export const load: PageServerLoad = async ({ params }) => {
  if (params.lang !== 'en' && params.lang !== 'ru') error(404, 'Unknown language');
  const lang: BookLocale = params.lang;
  const all = chapters(lang);
  const index = all.findIndex(chapter => chapter.slug === params.chapter);
  if (index < 0) error(404, 'Chapter not found');
  return { lang, searchIndex: bookSearchIndex(lang), chapter: { slug: all[index].slug, title: all[index].title }, content: await renderBook(all[index].markdown,lang), index, navigation: all.map(({slug,title}) => ({slug,title})) };
};
