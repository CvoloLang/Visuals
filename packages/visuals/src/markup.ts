/** Escape text and quoted attribute values in generated HTML and SVG.
 * Keep the historic apostrophe encoding of each renderer so exports stay stable.
 */
function escapeMarkup(value: string, apostrophe: string): string {
  return value.replace(/[&<>"']/g, character => {
    switch (character) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      case "'": return apostrophe;
      default: return character;
    }
  });
}

export function escapeXml(value: string): string {
  return escapeMarkup(value, '&apos;');
}

export function escapeHtml(value: string): string {
  return escapeMarkup(value, '&#39;');
}
