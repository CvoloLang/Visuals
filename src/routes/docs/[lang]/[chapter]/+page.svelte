<script lang="ts">
  import { base } from '$app/paths';
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import { Github, Moon, Sun, Languages, Search, ChevronRight, Menu } from '@lucide/svelte';
  import PageToc from '$lib/components/BookPageToc.svelte';
  import '$lib/book.css';
  import { enhanceDiagrams } from '@cvolo/visuals/client';
  import { renderDiagramFigure } from '@cvolo/visuals';
  import { normalizePlaygroundSource } from '$lib/visuals/playground-language';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  let search = $state('');
  let host: HTMLElement;
  let ru = $derived(data.lang === 'ru');
  let filtered = $derived(data.navigation.filter(item => item.title.toLowerCase().includes(search.toLowerCase())));
  let content = $derived(data.content);
  let dark = $state(false);
  let menu = $state(false);
  onMount(() => {
    dark = document.documentElement.classList.contains('dark');
  });
  function toggleTheme() {
    dark = !dark;
    document.documentElement.classList.toggle('dark',dark);
    try { localStorage.setItem('cvolo-visuals-theme',dark?'dark':'light'); } catch {}
  }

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

  async function openExample(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const copy = event.target.closest<HTMLButtonElement>('[data-copy-code]');
    if (copy) {
      const source = content.blocks[Number(copy.dataset.copyCode)];
      if (source === undefined) return;
      try {
        await navigator.clipboard.writeText(source);
        copy.textContent = ru ? 'Скопировано' : 'Copied';
      } catch { copy.textContent = ru ? 'Ошибка копирования' : 'Copy failed'; }
      return;
    }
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
  <div class="book-header-inner">
    <button class="mobile-menu" type="button" onclick={() => menu = !menu} aria-label={ru?'Оглавление':'Contents'} aria-expanded={menu}><Menu size={18}/></button>
    <a class="book-brand" href={base+'/docs/'+data.lang+'/01-introduction/'}><span class="brand-symbol"><svg viewBox="0 0 32 32" width="24" height="24" fill="none" aria-hidden="true"><path d="M7 24 16 7 25 24 16 19Z M16 7V19 M7 24H25" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></span><strong>CVIS</strong><span class="brand-tag">DOCS</span></a>
    <a class="header-book" href={base+'/docs/'+data.lang+'/01-introduction/'}>{ru?'Книга':'Book'}</a>
    <a class="header-book" href={base+'/visuals/?lang='+data.lang}>Playground</a>
    <div class="header-spacer"></div>
    <label class="header-search"><Search size={15}/><input bind:value={search} placeholder={ru?'Поиск главы':'Search docs'} aria-label={ru?'Поиск главы':'Search chapters'}/></label>
    <a class="header-control" href={base+'/docs/'+(ru?'en':'ru')+'/'+data.chapter.slug+'/'} aria-label={ru?'Switch to English':'Переключить на русский'}><Languages size={15}/>{ru?'RU':'EN'}</a>
    <button type="button" class="header-icon" onclick={toggleTheme} aria-label={ru?'Переключить тему':'Toggle theme'}>{#if dark}<Sun size={17}/>{:else}<Moon size={17}/>{/if}</button>
    <a class="header-icon" href="https://github.com/CvoloLang/Visuals" aria-label="GitHub"><Github size={18}/></a>
  </div>
</header>
<div class="book-layout">
  <aside class:menu class="book-sidebar sidebar-scrollbar">
    <div class="sidebar-title">CVIS Docs</div>
    <a class="sidebar-book" href={base+'/docs/'+data.lang+'/01-introduction/'}>{ru?'Книга':'Book'}</a>
    <div class="sidebar-heading">{ru?'Главы':'Chapters'}</div>
    <nav aria-label={ru?'Оглавление':'Contents'}>
      {#each filtered as item}
        <a class:active={item.slug===data.chapter.slug} aria-current={item.slug===data.chapter.slug?'page':undefined} onclick={() => menu=false} href={base+'/docs/'+data.lang+'/'+item.slug+'/'}>{item.title}</a>
      {/each}
    </nav>
  </aside>
  <main class="book-main">
    <div class="book-breadcrumb"><span>Docs</span><ChevronRight size={12}/><span>{ru?'Книга':'Book'}</span><ChevronRight size={12}/><span>{data.chapter.title}</span></div>
    <div class="book-eyebrow">{ru?'РУКОВОДСТВО':'TUTORIAL'}</div>
    <h1 class="book-title">{data.chapter.title}</h1>
    <article class="doc-prose" bind:this={host} onclick={openExample} role="presentation">{@html content.html}</article>
    <nav class="book-pagination">
      {#if data.index>0}<a href={base+'/docs/'+data.lang+'/'+data.navigation[data.index-1].slug+'/'}>← {data.navigation[data.index-1].title}</a>{/if}
      {#if data.index+1<data.navigation.length}<a href={base+'/docs/'+data.lang+'/'+data.navigation[data.index+1].slug+'/'}>{data.navigation[data.index+1].title} →</a>{/if}
    </nav>
  </main>
  <div class="book-toc"><PageToc toc={content.toc}/></div>
</div>
