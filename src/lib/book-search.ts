export type SearchEntry = { slug: string; chapter: string; id: string; title: string; text: string };

export type SearchResult = SearchEntry & { excerpt: string; score: number };

function normalize(value: string) {
  return value.toLowerCase().replaceAll('ё','е');
}

export function searchBook(index: SearchEntry[], query: string): SearchResult[] {
  const phrase = normalize(query.trim()).slice(0,200);
  if (!phrase) return [];
  const terms = [...new Set(phrase.split(/\s+/))];
  const results: SearchResult[] = [];
  for (const entry of index) {
    const title = normalize(entry.title), chapter = normalize(entry.chapter), body = normalize(entry.text);
    if (!terms.every(term => title.includes(term) || chapter.includes(term) || body.includes(term))) continue;
    let score = (title.includes(phrase) ? 20 : 0) + (chapter.includes(phrase) ? 6 : 0) + (body.includes(phrase) ? 3 : 0);
    for (const term of terms) score += (title.includes(term) ? 8 : 0) + (chapter.includes(term) ? 3 : 0) + (body.includes(term) ? 1 : 0);
    const found = body.indexOf(phrase);
    const offset = found >= 0 ? found : Math.max(0,...terms.map(term=>body.indexOf(term)).filter(position=>position>=0).slice(0,1));
    const start = Math.max(0,offset-55), end = Math.min(entry.text.length,start+170);
    const excerpt = (start ? '…' : '') + entry.text.slice(start,end) + (end < entry.text.length ? '…' : '');
    results.push({...entry,excerpt,score});
  }
  return results.sort((a,b)=>b.score-a.score).slice(0,16);
}
