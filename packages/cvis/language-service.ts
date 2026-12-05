import { EmptyFileSystem, inject } from 'langium';
import { createDefaultModule, createDefaultSharedModule, startLanguageServer } from 'langium/lsp';
import type { Connection } from 'vscode-languageserver';
import { VisualsGeneratedModule, VisualsGeneratedSharedModule } from './generated/module.ts';
import { compileVisuals } from './compiler.ts';
import { VisualsSignatureHelpProvider } from './signature.ts';
import { VisualsSemanticTokenProvider, VisualsInlayHintProvider } from './editor-hints.ts';
import { VisualsFormatter } from './formatter.ts';
import { VisualsCompletionProvider } from './completion.ts';
import { VisualsDefinitionProvider, VisualsHoverProvider, VisualsReferencesProvider, VisualsRenameProvider } from './navigation.ts';

export function createVisualsServices(connection?: Connection) {
    const shared = inject(createDefaultSharedModule({ connection, ...EmptyFileSystem }), VisualsGeneratedSharedModule);
    const services = inject(createDefaultModule({ shared }), VisualsGeneratedModule, {
        lsp: {
            CompletionProvider: services => new VisualsCompletionProvider(services),
            DefinitionProvider: () => new VisualsDefinitionProvider(),
            HoverProvider: () => new VisualsHoverProvider(),
            ReferencesProvider: () => new VisualsReferencesProvider(),
            RenameProvider: () => new VisualsRenameProvider(),
            Formatter: () => new VisualsFormatter(),
            SignatureHelpProvider: services => new VisualsSignatureHelpProvider(services),
            SemanticTokenProvider: services => new VisualsSemanticTokenProvider(services),
            InlayHintProvider: () => new VisualsInlayHintProvider()
        }
    });
    shared.ServiceRegistry.register(services);
    services.validation.ValidationRegistry.register({
        Diagram: (node, accept) => {
            const source = node.$cstNode?.text;
            if (!source) return;
            try {
                compileVisuals(source);
            } catch (cause) {
                const message = cause instanceof Error ? cause.message : String(cause);
                const match = /^(\d+):(\d+):\s*(.*)/s.exec(message);
                const line = Math.max(0, Number(match?.[1] ?? 1) - 1);
                const character = Math.max(0, Number(match?.[2] ?? 1) - 1);
                accept('error', match?.[3] ?? message, { node, range: { start: {line,character}, end: {line,character:character+1} } });
            }
        }
    });
    return { shared, services };
}

export function startVisualsServer(connection: Connection) {
    startLanguageServer(createVisualsServices(connection).shared);
}
