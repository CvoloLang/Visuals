/** Portable code blocks consume validated token data, never HTML or a grammar. */
export type CodeToken = { text: string; light?: string; dark?: string };
export type CodeTokens = CodeToken[][];
export type CodeHighlighter = (code: string, language: string) => Promise<CodeTokens | undefined>;
type CodeBlock = {
  lines: string[];
  tokens?: CodeTokens;
  lineNumbers: boolean;
  highlightedLines: number[];
};

function fail(message: string): never {
  throw new Error('Diagram: ' + message);
}

function escape(value: string): string {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);
}

export function normalizeCode(source: string): string {
  return source.replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
}

function tokenColor(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !/^#[a-f0-9]{6}$/i.test(value)) fail('code token color must be a six-digit hex color');
  return value;
}

export function parseCodeBlock(input: Record<string, unknown>): CodeBlock {
  if (typeof input.code !== 'string' || input.code.length > 2048) fail('code block requires a string of at most 2048 characters');
  const lines = normalizeCode(input.code).split('\n');
  if (lines.length > 48 || lines.some(line => line.length > 160)) fail('code block requires at most 48 lines of 160 characters');
  if (input.language !== undefined && (typeof input.language !== 'string' || !/^[a-zA-Z0-9_+.-]{1,32}$/.test(input.language))) fail('invalid code language');
  if (input.lineNumbers !== undefined && typeof input.lineNumbers !== 'boolean') fail('lineNumbers must be boolean');
  const highlighted = input.highlightLines ?? [];
  if (!Array.isArray(highlighted) || highlighted.some(line => !Number.isInteger(line) || line < 1 || line > lines.length)) fail('invalid highlighted code lines');

  let tokens: CodeTokens | undefined;
  if (input.codeTokens !== undefined) {
    const supplied = input.codeTokens;
    if (!Array.isArray(supplied) || supplied.length !== lines.length) fail('code tokens must match the source lines');
    tokens = supplied.map((row, index) => {
      if (!Array.isArray(row) || row.length > 160) fail('invalid code token row');
      const parsed = row.map(raw => {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('invalid code token');
        const token = raw as Record<string, unknown>;
        if (Object.keys(token).some(key => !['text', 'light', 'dark'].includes(key)) || typeof token.text !== 'string' || !token.text.length) fail('invalid code token');
        return { text: token.text, light: tokenColor(token.light), dark: tokenColor(token.dark) };
      });
      if (parsed.map(token => token.text).join('') !== lines[index]) fail('code tokens must reproduce the source exactly');
      return parsed;
    });
  }
  return { lines, tokens, lineNumbers: input.lineNumbers !== false, highlightedLines: highlighted };
}

export function codeBlockSize(block: CodeBlock, fontSize: number) {
  const lineHeight = fontSize + 8;
  const gutter = block.lineNumbers ? (String(block.lines.length).length + 2) * fontSize * .66 : 0;
  const width = Math.max(...block.lines.map(line => [...line].length * fontSize * .66)) + gutter + 28;
  return { width: Math.ceil(width), height: block.lines.length * lineHeight + 24, gutter, lineHeight };
}

type CodePaintOptions = {
  x: number; y: number; width: number; fontSize: number;
  theme: 'book' | 'light' | 'dark';
  foreground: string; muted: string; accent: string;
};

export function paintCodeBlock(block: CodeBlock, options: CodePaintOptions): string {
  const { x, y, width, fontSize, theme, foreground, muted, accent } = options;
  const { gutter, lineHeight } = codeBlockSize(block, fontSize);
  const textX = x + 14 + gutter;
  return block.lines.map((line, index) => {
    const top = y + 12 + index * lineHeight;
    const baseline = top + fontSize;
    const highlight = block.highlightedLines.includes(index + 1)
      ? '<rect x="' + (x + 5) + '" y="' + top + '" width="' + (width - 10) + '" height="' + lineHeight +
        '" rx="3" fill="' + accent + '" fill-opacity=".12"/>'
      : '';
    const number = block.lineNumbers
      ? '<text x="' + (textX - 12) + '" y="' + baseline + '" text-anchor="end" fill="' + muted + '">' + (index + 1) + '</text>'
      : '';
    const tokens: CodeToken[] = block.tokens?.[index] ?? [{ text: line }];
    const content = tokens.map(token => {
      const fill = (theme === 'dark' ? token.dark : token.light) ?? foreground;
      const darkStyle = theme === 'book' && token.dark
        ? ' class="book-code-token" style="--book-token-dark:' + token.dark + '"'
        : '';
      return '<tspan fill="' + fill + '"' + darkStyle + '>' + escape(token.text) + '</tspan>';
    }).join('');
    return highlight + number + '<text x="' + textX + '" y="' + baseline + '" fill="' + foreground + '" xml:space="preserve">' + content + '</text>';
  }).join('');
}

/** Enrich literal code blocks. Dynamic code falls back to plain text. */
export async function prepareCodeHighlights(source: string, highlighter: CodeHighlighter): Promise<string> {
  if (source.length > 64000) fail('source exceeds 64,000 characters');
  const document: unknown = JSON.parse(source);
  let changed = false;
  let visited = 0;
  let codeBlocks = 0;
  async function visit(value: unknown, depth: number): Promise<void> {
    if (++visited > 16000 || depth > 40) fail('template is too complex');
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      for (const item of value) await visit(item, depth + 1);
      return;
    }
    const element = value as Record<string, unknown>;
    if (element.kind === 'code' && typeof element.code === 'string' && element.codeTokens === undefined &&
        (element.language === undefined || typeof element.language === 'string') &&
        (element.highlightLines === undefined || Array.isArray(element.highlightLines)) &&
        (element.lineNumbers === undefined || typeof element.lineNumbers === 'boolean')) {
      if (++codeBlocks > 32) fail('at most 32 highlighted code blocks');
      const code = normalizeCode(element.code);
      parseCodeBlock(element);
      const tokens = await highlighter(code, typeof element.language === 'string' ? element.language : 'text');
      if (tokens) {
        parseCodeBlock({ ...element, codeTokens: tokens });
        element.codeTokens = tokens;
        changed = true;
      }
      return;
    }
    for (const child of Object.values(element)) await visit(child, depth + 1);
  }
  await visit(document, 0);
  return changed ? JSON.stringify(document) : source;
}
