/** Identical heading IDs for rendered Markdown and the offline search index. */
export function headingIds() {
  const used = new Set<string>();
  return (title: string) => {
    const stem = title.replace(/[`*_]/g,'').toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'') || 'section';
    let id = stem, suffix = 2;
    while (used.has(id)) id = stem + '-' + suffix++;
    used.add(id);
    return id;
  };
}
