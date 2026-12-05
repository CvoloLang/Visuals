import { marked } from 'marked';
import { chapters, type BookLocale } from './cvis-book';
import { headingIds } from './book-headings';

import type { SearchEntry } from './book-search';
const cache = new Map<BookLocale, SearchEntry[]>();

/** Index prose and code by section, without including rendered HTML. */
export function bookSearchIndex(locale: BookLocale): SearchEntry[] {
  const previous = cache.get(locale);
  if (previous) return previous;
  const index: SearchEntry[] = [];
  for (const chapter of chapters(locale)) {
    const nextId = headingIds();
    let section: SearchEntry = {slug:chapter.slug,chapter:chapter.title,id:'',title:chapter.title,text:''};
    index.push(section);
    for (const token of marked.lexer(chapter.markdown)) {
      if (token.type === 'heading') {
        if (token.depth === 1) continue;
        section = {slug:chapter.slug,chapter:chapter.title,id:nextId(token.text),title:token.text.replace(/[`*_]/g,''),text:''};
        index.push(section);
      } else {
        section.text += ' ' + token.raw;
      }
    }
  }
  for (const entry of index) entry.text = entry.text.replace(/\s+/g,' ').trim();
  cache.set(locale,index);
  return index;
}
