<script lang="ts">
  import { Select } from 'bits-ui';
  import { Check, ChevronDown } from '@lucide/svelte';

  let { id, label, value, items, onChange }: {
    id?: string;
    label: string;
    value: string;
    items: { value: string; label: string }[];
    onChange: (value: string) => void;
  } = $props();
</script>

<Select.Root type="single" {value} {items} onValueChange={next => { if (next && next !== value) onChange(next); }}>
  <Select.Trigger {id} aria-label={label}
    class="group flex h-8 min-w-[72px] items-center gap-2 rounded-md border border-zinc-200/80 bg-white px-2.5 text-[12px] font-medium text-zinc-700 shadow-sm outline-none transition hover:border-zinc-300 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-violet-500/25 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-900">
    <span>{items.find(item => item.value === value)?.label ?? value}</span>
    <ChevronDown class="ml-auto size-3 shrink-0 text-zinc-400 transition-transform duration-150 group-data-[state=open]:rotate-180" strokeWidth={1.8} />
  </Select.Trigger>
  <Select.Portal>
    <Select.Content sideOffset={6}
      class="z-[100] min-w-[128px] rounded-lg border border-zinc-200 bg-white p-1 shadow-xl shadow-black/10 outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:shadow-black/35">
      <Select.Viewport class="flex flex-col gap-0.5">
        {#each items as item (item.value)}
          <Select.Item value={item.value} label={item.label}
            class="flex cursor-pointer select-none items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-zinc-700 outline-none transition data-[highlighted]:bg-zinc-100 data-[selected]:text-violet-700 dark:text-zinc-300 dark:data-[highlighted]:bg-zinc-900 dark:data-[selected]:text-violet-300">
            <span class="grid size-4 place-items-center text-violet-600 dark:text-violet-400">
              {#if item.value === value}<Check class="size-3.5" strokeWidth={2.2} />{/if}
            </span>
            <span>{item.label}</span>
          </Select.Item>
        {/each}
      </Select.Viewport>
    </Select.Content>
  </Select.Portal>
</Select.Root>
