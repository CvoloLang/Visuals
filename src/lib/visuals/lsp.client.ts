import type * as Monaco from 'monaco-editor';

type Completion = { label: string; detail?: string; kind?: number; sortText?: string; insertText?: string; textEdit?: { newText: string; range: { start: { line: number; character: number }; end: { line: number; character: number } } } };

export function connectVisualsLanguage(monaco: typeof Monaco, model: Monaco.editor.ITextModel, onStatus: (status: 'connecting' | 'ready' | 'error') => void) {
  const worker = new Worker(new URL('../../../experiments/visuals-language/browser-server.ts', import.meta.url), { type: 'module' });
  onStatus('connecting');
  let sequence = 0;
  let disposed = false;
  const pending = new Map<number, { resolve: (result: unknown) => void; reject: (error: Error) => void }>();
  const uri = model.uri.toString();
  const notify = (method: string, params: unknown) => worker.postMessage({ jsonrpc: '2.0', method, params });
  function request(method: string, params: unknown): Promise<unknown> {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      if (disposed) { reject(new Error('Language server stopped')); return; }
      pending.set(id, { resolve, reject });
      worker.postMessage({ jsonrpc: '2.0', id, method, params });
    });
  }
  worker.onmessage = ({ data }) => {
    if (data.method && data.id !== undefined) {
      // Langium may query workspace configuration during initialization.
      const result = data.method === 'workspace/configuration' ? (data.params?.items ?? []).map(() => null) : data.method === 'workspace/workspaceFolders' ? [] : null;
      worker.postMessage({jsonrpc:'2.0',id:data.id,result});
      return;
    }
    const entry = pending.get(data.id);
    if (entry) {
      pending.delete(data.id);
      if (data.error) entry.reject(new Error(data.error.message));
      else entry.resolve(data.result);
    }
  };
  function stop() {
    disposed = true;
    worker.terminate();
    for (const entry of pending.values()) entry.reject(new Error('Language server stopped'));
    pending.clear();
  }
  worker.onerror = () => { onStatus('error'); stop(); };
  const ready = request('initialize', { processId: null, rootUri: null, capabilities: {}, workspaceFolders: null }).then(() => {
    if (disposed) return;
    notify('initialized', {});
    onStatus('ready');
    notify('textDocument/didOpen', { textDocument: { uri, languageId: 'visuals', version: model.getVersionId(), text: model.getValue() } });
  });
  // Compilation diagnostics are already displayed by the compiler worker.
  // Avoid duplicate markers from the LSP validation of the same source.
  void ready.catch(() => { if (!disposed) onStatus('error'); });
  const changes = model.onDidChangeContent(event => {
    void ready.then(() => {
      if (disposed) return;
      // Incremental LSP sync: one full-content replacement is also legal.
      notify('textDocument/didChange', { textDocument: { uri, version: event.versionId }, contentChanges: [{ text: model.getValue() }] });
    }).catch(() => {});
  });
  const completion = monaco.languages.registerCompletionItemProvider('cvis', {
    async provideCompletionItems(current, position, _context, token) {
      if (current !== model) return { suggestions: [] };
      const version = model.getVersionId();
      try {
        await ready;
        const result = await request('textDocument/completion', { textDocument: { uri }, position: { line: position.lineNumber - 1, character: position.column - 1 } }) as Completion[] | { items: Completion[] } | null;
        if (token.isCancellationRequested || disposed || model.getVersionId() !== version) return { suggestions: [] };
        const word = model.getWordUntilPosition(position);
        const range = new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn);
        return { suggestions: (Array.isArray(result) ? result : result?.items ?? []).map(item => ({
          label: item.label, detail: item.detail, kind: item.kind === 10 ? monaco.languages.CompletionItemKind.Property : monaco.languages.CompletionItemKind.Keyword,
          sortText: item.sortText,
          insertText: item.textEdit?.newText ?? item.insertText ?? item.label,
          range: item.textEdit ? new monaco.Range(item.textEdit.range.start.line + 1, item.textEdit.range.start.character + 1, item.textEdit.range.end.line + 1, item.textEdit.range.end.character + 1) : range
        })) };
      } catch (cause) { console.error('CVIS completion failed', cause); return { suggestions: [] }; }
    }
  });
  return { dispose() { changes.dispose(); completion.dispose(); stop(); } };
}
