import { error } from '@sveltejs/kit';
import { chapters, type BookLocale } from '$lib/cvis-book';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () =>
  (['en','ru'] as const).flatMap(lang => chapters(lang).map(chapter => ({ lang, chapter: chapter.slug })));

export const load: PageLoad = ({ params }) => {
  if (params.lang !== 'en' && params.lang !== 'ru') error(404, 'Unknown language');
  const lang: BookLocale = params.lang;
  const all = chapters(lang);
  const index = all.findIndex(chapter => chapter.slug === params.chapter);
  if (index < 0) error(404, 'Chapter not found');
  return { lang, chapter: all[index], index, navigation: all.map(({slug,title}) => ({slug,title})) };
};
