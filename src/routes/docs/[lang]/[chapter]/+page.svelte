<script lang="ts">
  import { base } from '$app/paths';
  import { goto } from '$app/navigation';
  import { marked } from 'marked';
  import { enhanceDiagrams } from '@cvolo/visuals/client';
  import { renderDiagramFigure } from '@cvolo/visuals';
  import { normalizePlaygroundSource } from '$lib/visuals/playground-language';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  let search = $state('');
  let host: HTMLElement;
  let ru = $derived(data.lang === 'ru');
  let filtered = $derived(data.navigation.filter(item => item.title.toLowerCase().includes(search.toLowerCase())));
  const github = 'https://github.com/CvoloLang/Visuals/blob/main/packages/cvis/';
  const escape = (value: string) => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

  function render(markdown: string, lang: string) {
    const examples: string[] = [];
    const renderer = new marked.Renderer();
    renderer.code = token => {
      if (token.lang?.trim() !== 'cvis' || !/^\s*diagram\s+"/.test(token.text)) {
        return '<pre><code>' + escape(token.text) + '</code></pre>';
      }
      const index = examples.push(token.text) - 1;
      return '<div class="book-example"><pre><code>' + escape(token.text) + '</code></pre>' +
        '<button type="button" data-open-example="' + index + '">' + (lang === 'ru' ? 'Открыть в Playground' : 'Open in Playground') + '</button>' +
        '<div data-preview-example="' + index + '"></div></div>';
    };
    renderer.html = token => escape(token.text);
    renderer.link = token => {
      let href = token.href;
      if (href === 'README.md') href = base + '/docs/' + lang + '/01-introduction/';
      else if (/^\d{2}-[a-z-]+\.md$/.test(href)) href = base + '/docs/' + lang + '/' + href.replace(/\.md$/, '') + '/';
      else if (href.startsWith('../../')) href = github + href.slice(6);
      else if (!/^(https?:\/\/|#)/.test(href)) href = github + 'docs/' + lang + '/' + href;
      return '<a href="' + escape(href) + '">' + escape(token.text) + '</a>';
    };
    return { html: marked.parse(markdown,{renderer,async:false}) as string, examples };
  }

  let content = $derived(render(data.chapter.markdown,data.lang));
  $effect(() => {
    const article = host, current = content, lang = data.lang;
    if (!article) return;
    let cancelled = false;
    const cleanup = enhanceDiagrams(article);
    async function previews() {
      for (const [index,source] of current.examples.entries()) {
        const target = article.querySelector<HTMLElement>('[data-preview-example="' + index + '"]');
        if (!target) continue;
        try {
          const json = await normalizePlaygroundSource(source,'cvis');
          if (cancelled) return;
          target.innerHTML = renderDiagramFigure(json,lang,'book-' + data.chapter.slug + '-' + index,json,'json');
        } catch (cause) {
          if (cancelled) return;
          target.textContent = (lang === 'ru' ? 'Ошибка примера: ' : 'Example error: ') + (cause instanceof Error ? cause.message : String(cause));
        }
      }
    }
    void previews();
    return () => { cancelled = true; cleanup(); };
  });

  function openExample(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLElement>('[data-open-example]');
    if (!button) return;
    const source = content.examples[Number(button.dataset.openExample)];
    if (source === undefined) return;
    sessionStorage.setItem('cvolo-cvis-book-example',source);
    void goto(base + '/visuals/?lang=' + data.lang);
  }
</script>

<svelte:head><title>{data.chapter.title} — CVIS Book</title></svelte:head>

<header class="book-header">
  <a href={base + '/docs/' + data.lang + '/01-introduction/'}>CVIS Book</a>
  <nav>
    <a href={base + '/visuals/?lang=' + data.lang}>Playground</a>
    <a href={base + '/docs/' + (ru ? 'en' : 'ru') + '/' + data.chapter.slug + '/'}>{ru ? 'English' : 'Русский'}</a>
    <a href="https://github.com/CvoloLang/Visuals">GitHub</a>
  </nav>
</header>
<div class="book-layout">
  <aside>
    <label for="chapter-search">{ru ? 'Главы' : 'Chapters'}</label>
    <input id="chapter-search" bind:value={search} placeholder={ru ? 'Поиск главы' : 'Find a chapter'} />
    <nav aria-label={ru ? 'Оглавление' : 'Contents'}>
      {#each filtered as item}
        <a class:active={item.slug === data.chapter.slug} aria-current={item.slug === data.chapter.slug ? 'page' : undefined} href={base + '/docs/' + data.lang + '/' + item.slug + '/'}>{item.title}</a>
      {/each}
    </nav>
  </aside>
  <main>
    <article bind:this={host} onclick={openExample} role="presentation">{@html content.html}</article>
    <nav class="book-pagination">
      {#if data.index > 0}<a href={base + '/docs/' + data.lang + '/' + data.navigation[data.index-1].slug + '/'}>← {data.navigation[data.index-1].title}</a>{/if}
      {#if data.index + 1 < data.navigation.length}<a href={base + '/docs/' + data.lang + '/' + data.navigation[data.index+1].slug + '/'}>{data.navigation[data.index+1].title} →</a>{/if}
    </nav>
  </main>
</div>

<style>
  .book-header { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:16px; padding:16px 24px; border-bottom:1px solid #8883; }
  .book-header > a { font-weight:700; font-size:1.15rem; }
  .book-header nav { display:flex; gap:18px; }
  .book-layout { display:grid; grid-template-columns:270px minmax(0, 850px); justify-content:center; min-height:90vh; }
  aside { padding:24px 18px; border-right:1px solid #8883; }
  aside label { display:block; font-weight:600; margin-bottom:12px; }
  aside input { width:100%; border:1px solid #8885; border-radius:6px; padding:8px; margin-bottom:12px; }
  aside nav { display:grid; gap:3px; }
  aside a { padding:8px; border-radius:6px; font-size:.9rem; }
  aside a.active { background:#8b5cf622; color:#7c3aed; font-weight:600; }
  main { min-width:0; padding:32px 40px 64px; line-height:1.7; }
  article :global(h1) { font-size:2rem; font-weight:700; margin-bottom:24px; line-height:1.3; }
  article :global(h2) { font-size:1.4rem; font-weight:600; margin:32px 0 12px; }
  article :global(p), article :global(ul), article :global(ol) { margin:12px 0; }
  article :global(ul), article :global(ol) { padding-left:24px; list-style:revert; }
  article :global(a), .book-pagination a { color:#7c3aed; text-decoration:underline; text-underline-offset:3px; }
  article :global(pre) { padding:16px; background:#8881; border:1px solid #8883; border-radius:8px; overflow:auto; margin:16px 0; font-size:.86rem; }
  article :global(code) { font-family:ui-monospace,monospace; }
  article :global(table) { width:100%; border-collapse:collapse; margin:16px 0; display:block; overflow-x:auto; }
  article :global(th), article :global(td) { border:1px solid #8883; padding:8px 12px; text-align:left; }
  article :global(.book-example) { margin:20px 0; }
  article :global([data-open-example]) { border:1px solid #8885; border-radius:6px; padding:6px 12px; margin-bottom:12px; cursor:pointer; }
  .book-pagination { display:flex; flex-wrap:wrap; justify-content:space-between; gap:16px; border-top:1px solid #8883; padding-top:20px; margin-top:40px; }
  @media(max-width:760px) { .book-layout { grid-template-columns:1fr; } aside { border-right:0; border-bottom:1px solid #8883; } aside nav { max-height:240px; overflow:auto; } main { padding:24px 16px; } }
</style>
