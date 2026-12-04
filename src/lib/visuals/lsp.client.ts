import type * as Monaco from 'monaco-editor';

type Completion = { label: string; detail?: string; documentation?: string | {kind:string;value:string}; kind?: number; sortText?: string; insertText?: string; textEdit?: { newText: string; range: { start: { line: number; character: number }; end: { line: number; character: number } } } };

export function connectVisualsLanguage(monaco: typeof Monaco, model: Monaco.editor.ITextModel, onStatus: (status: 'connecting' | 'ready' | 'error', detail?: string) => void) {
  const worker = new Worker(new URL('../../../experiments/visuals-language/browser/language.js', import.meta.url), { type: 'module' });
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
    if (data.method === 'visuals/startupError') {
      onStatus('error', data.params.message);
      console.error('CVIS LSP startup:',data.params.message);
      stop();
      return;
    }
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
  worker.onerror = event => { onStatus('error',event.message || 'Worker module failed to load'); console.error('CVIS LSP worker:',event); stop(); };
  let semanticLegend: Monaco.languages.SemanticTokensLegend = {tokenTypes:[],tokenModifiers:[]};
  const ready = request('initialize', { processId: null, rootUri: null, capabilities: {textDocument:{semanticTokens:{requests:{full:true},tokenTypes:['class','comment','enum','enumMember','event','function','interface','keyword','macro','method','modifier','namespace','number','operator','parameter','property','regexp','string','struct','type','typeParameter','variable','decorator'],tokenModifiers:['abstract','async','declaration','defaultLibrary','definition','deprecated','documentation','modification','readonly','static'],formats:['relative']},inlayHint:{}}}, workspaceFolders: null }).then(result => {
    semanticLegend = (result as {capabilities?:{semanticTokensProvider?:{legend:Monaco.languages.SemanticTokensLegend}}})?.capabilities?.semanticTokensProvider?.legend ?? semanticLegend;
    if (disposed) return;
    notify('initialized', {});
    onStatus('ready');
    notify('textDocument/didOpen', { textDocument: { uri, languageId: 'visuals', version: model.getVersionId(), text: model.getValue() } });
  });
  // Compilation diagnostics are already displayed by the compiler worker.
  // Avoid duplicate markers from the LSP validation of the same source.
  void ready.catch(cause => { if (!disposed) onStatus('error',String(cause)); });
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
          label: item.label, detail: item.detail,
          documentation: typeof item.documentation === 'string' ? item.documentation : item.documentation ? {value:item.documentation.value} : undefined,
          kind: item.kind === 10 ? monaco.languages.CompletionItemKind.Property : item.kind === 3 ? monaco.languages.CompletionItemKind.Function : item.kind === 6 ? monaco.languages.CompletionItemKind.Variable : monaco.languages.CompletionItemKind.Keyword,
          sortText: item.sortText,
          insertText: item.textEdit?.newText ?? item.insertText ?? item.label,
          range: item.textEdit ? new monaco.Range(item.textEdit.range.start.line + 1, item.textEdit.range.start.character + 1, item.textEdit.range.end.line + 1, item.textEdit.range.end.character + 1) : range
        })) };
      } catch (cause) { console.error('CVIS completion failed', cause); return { suggestions: [] }; }
    }
  });
  type LspRange = { start: { line:number; character:number }; end: { line:number; character:number } };
  const asRange = (range: LspRange) => new monaco.Range(range.start.line+1,range.start.character+1,range.end.line+1,range.end.character+1);
  async function at(method: string, position: Monaco.Position) {
    await ready;
    return request(method,{textDocument:{uri},position:{line:position.lineNumber-1,character:position.column-1}});
  }
  const definition = monaco.languages.registerDefinitionProvider('cvis', {
    async provideDefinition(current,position,token) {
      if (current !== model) return;
      const version = model.getVersionId();
      const result = await at('textDocument/definition',position) as {targetUri:string;targetRange:LspRange;targetSelectionRange:LspRange;originSelectionRange?:LspRange}[] | null;
      if (disposed || token.isCancellationRequested || version !== model.getVersionId()) return;
      return result?.map(link => ({uri:monaco.Uri.parse(link.targetUri),range:asRange(link.targetRange),targetSelectionRange:asRange(link.targetSelectionRange),originSelectionRange:link.originSelectionRange ? asRange(link.originSelectionRange) : undefined}));
    }
  });
  const hover = monaco.languages.registerHoverProvider('cvis', {
    async provideHover(current,position,token) {
      if (current !== model) return;
      const version = model.getVersionId();
      const result = await at('textDocument/hover',position) as {contents:{kind:string;value:string};range?:LspRange} | null;
      if (!result || disposed || token.isCancellationRequested || version !== model.getVersionId()) return;
      return {contents:[{value:result.contents.value}],range:result.range ? asRange(result.range) : undefined};
    }
  });
  const references = monaco.languages.registerReferenceProvider('cvis', {
    async provideReferences(current,position,context,token) {
      if (current !== model) return;
      const version = model.getVersionId();
      await ready;
      const result = await request('textDocument/references',{textDocument:{uri},position:{line:position.lineNumber-1,character:position.column-1},context}) as {uri:string;range:LspRange}[] | null;
      if (disposed || token.isCancellationRequested || version !== model.getVersionId()) return;
      return result?.map(item => ({uri:monaco.Uri.parse(item.uri),range:asRange(item.range)}));
    }
  });
  const rename = monaco.languages.registerRenameProvider('cvis', {
    async resolveRenameLocation(current,position,token) {
      if (current !== model) return;
      const version = model.getVersionId();
      const result = await at('textDocument/prepareRename',position) as LspRange | null;
      if (disposed || token.isCancellationRequested || version !== model.getVersionId()) return;
      if (!result) return {range:new monaco.Range(position.lineNumber,position.column,position.lineNumber,position.column),text:'',rejectReason:'This symbol cannot be renamed'};
      const range = asRange(result);
      return {range,text:model.getValueInRange(range)};
    },
    async provideRenameEdits(current,position,newName,token) {
      if (current !== model) return;
      const version = model.getVersionId();
      try {
        await ready;
        const result = await request('textDocument/rename',{textDocument:{uri},position:{line:position.lineNumber-1,character:position.column-1},newName}) as {changes:Record<string,{range:LspRange;newText:string}[]>} | null;
        if (disposed || token.isCancellationRequested || version !== model.getVersionId()) return;
        return {edits:Object.entries(result?.changes ?? {}).flatMap(([resource,edits]) => edits.map(edit => ({resource:monaco.Uri.parse(resource),versionId:version,textEdit:{range:asRange(edit.range),text:edit.newText}})))};
      } catch (cause) {
        return {edits:[],rejectReason:cause instanceof Error ? cause.message : String(cause)};
      }
    }
  });
  const formatter = monaco.languages.registerDocumentFormattingEditProvider('cvis', {
    async provideDocumentFormattingEdits(current,options,token) {
      if (current !== model) return [];
      const version = model.getVersionId();
      await ready;
      const result = await request('textDocument/formatting',{textDocument:{uri},options}) as {range:LspRange;newText:string}[] | null;
      if (disposed || token.isCancellationRequested || version !== model.getVersionId()) return [];
      return (result ?? []).map(edit => ({range:asRange(edit.range),text:edit.newText}));
    }
  });
  const signature = monaco.languages.registerSignatureHelpProvider('cvis', {
    signatureHelpTriggerCharacters: ['(', ','],
    signatureHelpRetriggerCharacters: [',', ')'],
    async provideSignatureHelp(current,position,token) {
      if (current !== model) return;
      const version = model.getVersionId();
      try {
        const result = await at('textDocument/signatureHelp',position) as Monaco.languages.SignatureHelp | null;
        if (!result || disposed || token.isCancellationRequested || version !== model.getVersionId()) return;
        return {value:result,dispose() {}};
      } catch (cause) {
        console.error('CVIS signature help failed',cause);
        return undefined;
      }
    }
  });
  // Register after initialize so Monaco obtains the actual server legend.
  let semantic: Monaco.IDisposable | undefined;
  void ready.then(() => {
    if (disposed || !semanticLegend.tokenTypes.length) return;
    semantic = monaco.languages.registerDocumentSemanticTokensProvider('cvis', {
      getLegend: () => semanticLegend,
      async provideDocumentSemanticTokens(current,_previous,token) {
        if (current !== model) return null;
        const version = model.getVersionId();
        try {
          const result = await request('textDocument/semanticTokens/full',{textDocument:{uri}}) as {data:number[];resultId?:string} | null;
          if (!result || disposed || token.isCancellationRequested || version !== model.getVersionId()) return null;
          return {data:Uint32Array.from(result.data),resultId:result.resultId};
        } catch (cause) {
          console.error('CVIS semantic tokens failed',cause);
          return null;
        }
      },
      releaseDocumentSemanticTokens() {}
    });
  }).catch(() => {});
  const inlay = monaco.languages.registerInlayHintsProvider('cvis', {
    async provideInlayHints(current,range,token) {
      if (current !== model) return {hints:[],dispose() {}};
      const version = model.getVersionId();
      try {
        await ready;
        const result = await request('textDocument/inlayHint',{textDocument:{uri},range:{start:{line:range.startLineNumber-1,character:range.startColumn-1},end:{line:range.endLineNumber-1,character:range.endColumn-1}}}) as {position:{line:number;character:number};label:string;kind?:number;paddingRight?:boolean}[] | null;
        if (disposed || token.isCancellationRequested || version !== model.getVersionId()) return {hints:[],dispose() {}};
        return {hints:(result ?? []).map(hint=>({position:new monaco.Position(hint.position.line+1,hint.position.character+1),label:hint.label,kind:monaco.languages.InlayHintKind.Parameter,paddingRight:hint.paddingRight})),dispose() {}};
      } catch (cause) {
        console.error('CVIS inlay hints failed',cause);
        return {hints:[],dispose() {}};
      }
    }
  });
  return { dispose() { semantic?.dispose(); inlay.dispose(); signature.dispose(); formatter.dispose(); changes.dispose(); completion.dispose(); definition.dispose(); hover.dispose(); references.dispose(); rename.dispose(); stop(); } };
}
