import { marked } from 'marked';
import { createHighlighter } from 'shiki';
import { cvisGrammar } from '$lib/visuals/cvis-grammar';
import { base } from '$app/paths';

const github = 'https://github.com/CvoloLang/Visuals/blob/main/packages/cvis/';
const escape = (value: string) => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let highlighter: ReturnType<typeof createHighlighter> | undefined;

export async function renderBook(markdown: string, lang: string) {
  const syntax = await (highlighter ??= createHighlighter({
    themes: ['github-light','github-dark'],
    langs: [cvisGrammar as any,'bash','typescript','json','toml']
  }));
  const examples: string[] = [], blocks: string[] = [];
  const toc: {id:string;title:string;level:number}[] = [];
  const ids = new Set<string>();
  const renderer = new marked.Renderer();
  renderer.heading = function(token) {
    const title = this.parser.parseInline(token.tokens);
    if (token.depth === 1) return '';
    const plain = token.text.replace(/[`*_]/g,'');
    const stem = plain.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'') || 'section';
    let id = stem, suffix = 2;
    while (ids.has(id)) id = stem + '-' + suffix++;
    ids.add(id);
    toc.push({id,title:plain,level:token.depth});
    return '<h'+token.depth+' id="'+escape(id)+'">'+title+'</h'+token.depth+'>';
  };
  renderer.code = token => {
    const language = token.lang?.trim().split(/\s+/)[0] || 'text';
    const aliases: Record<string,string> = {sh:'bash',ts:'typescript'};
    const resolved = aliases[language] ?? language;
    const code = syntax.getLoadedLanguages().includes(resolved)
      ? syntax.codeToHtml(token.text,{lang:resolved,themes:{light:'github-light',dark:'github-dark'},defaultColor:'light'})
      : '<pre class="shiki plain-code"><code>'+escape(token.text)+'</code></pre>';
    const index = blocks.push(token.text)-1;
    const example = language === 'cvis' && /^\s*diagram\s+"/.test(token.text);
    const open = example ? '<button type="button" class="code-source" data-open-example="'+examples.length+'">Playground ↗</button>' : '';
    const frame = '<div class="code-frame" data-language="'+escape(language)+'"><div class="code-toolbar"><span class="code-language"> &lt;/&gt; '+escape(language)+'</span><div class="code-actions">'+open+'<button type="button" class="code-copy" data-copy-code="'+index+'">'+(lang==='ru'?'Копировать':'Copy')+'</button></div></div>'+code+'</div>';
    if (!example) return frame;
    const preview = examples.push(token.text)-1;
    return frame+'<div class="book-preview" data-preview-example="'+preview+'"></div>';
  };
  renderer.html = token => escape(token.text);
  renderer.table = function(token) {
    return '<div class="table-scroll">'+marked.Renderer.prototype.table.call(this,token)+'</div>';
  };
  renderer.link = function(token) {
    let href = token.href;
    if (href === 'README.md') href = base+'/docs/'+lang+'/01-introduction/';
    else if (/^\d{2}-[a-z-]+\.md$/.test(href)) href = base+'/docs/'+lang+'/'+href.replace(/\.md$/,'')+'/';
    else if (href.startsWith('../../')) href = github+href.slice(6);
    else if (!/^(https?:\/\/|#)/.test(href)) href = github+'docs/'+lang+'/'+href;
    return '<a href="'+escape(href)+'">'+this.parser.parseInline(token.tokens)+'</a>';
  };
  return {html:marked.parse(markdown,{renderer,async:false}) as string,examples,blocks,toc};
}
