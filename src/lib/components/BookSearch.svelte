<script lang="ts">
  import { tick } from 'svelte';
  import { goto } from '$app/navigation';
  import { base } from '$app/paths';
  import { Search, X } from '@lucide/svelte';
  import { searchBook } from '$lib/book-search';
  import type { SearchEntry } from '$lib/book-search';

  let { index, lang }: { index: SearchEntry[]; lang: string } = $props();
  let dialog: HTMLDialogElement;
  let input: HTMLInputElement;
  let query = $state('');
  let active = $state(0);
  let results = $derived(searchBook(index,query));
  let ru = $derived(lang === 'ru');

  async function open() {
    if (dialog.open) return;
    query = '';
    active = 0;
    dialog.showModal();
    await tick();
    input.focus();
  }

  function url(result: SearchEntry) {
    return base + '/docs/' + lang + '/' + result.slug + '/' + (result.id ? '#' + result.id : '');
  }

  async function select(result: SearchEntry) {
    dialog.close();
    await goto(url(result));
  }

  function keys(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      active = Math.max(0,Math.min(results.length-1,active+(event.key==='ArrowDown'?1:-1)));
      void tick().then(()=>dialog.querySelector('[data-search-active="true"]')?.scrollIntoView({block:'nearest'}));
    } else if (event.key === 'Enter' && results[active]) {
      event.preventDefault();
      void select(results[active]);
    }
  }

  function shortcut(event: KeyboardEvent) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      void open();
    }
  }
</script>

<svelte:window onkeydown={shortcut}/>
<button class="header-search book-search-trigger" type="button" onclick={open} aria-label={ru?'Поиск документации':'Search docs'}><Search size={15}/><span>{ru?'Поиск документации':'Search docs'}</span><kbd>Ctrl K</kbd></button>
<dialog class="book-search-dialog" bind:this={dialog} aria-label={ru?'Поиск документации':'Search documentation'}>
  <div class="book-search-input"><Search size={20}/><input bind:this={input} bind:value={query} oninput={()=>active=0} onkeydown={keys} placeholder={ru?'Функции, типы, примеры…':'Functions, types, examples…'} aria-label={ru?'Поисковый запрос':'Search query'}/><button type="button" onclick={()=>dialog.close()} aria-label={ru?'Закрыть':'Close'}><X size={19}/></button></div>
  <div class="book-search-results" aria-live="polite">
    {#each results as result,i}
      <a href={url(result)} data-search-active={active===i} onpointerenter={()=>active=i} onclick={(event)=>{event.preventDefault();void select(result);}}>
        <small>{result.chapter}</small><strong>{result.title}</strong>
        {#if result.excerpt}<p>{result.excerpt}</p>{/if}
      </a>
    {:else}
      <p class="book-search-empty">{query.trim()?(ru?'Ничего не найдено':'No results found'):(ru?'Введите название функции, конструкции или любой текст из книги.':'Search for a function, language construct or text from the book.')}</p>
    {/each}
  </div>
  <div class="book-search-footer">↑ ↓ {ru?'Навигация':'Navigate'} · Enter {ru?'Открыть':'Open'} · Esc {ru?'Закрыть':'Close'}</div>
</dialog>
