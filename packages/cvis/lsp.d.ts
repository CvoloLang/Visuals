import type { LangiumServices, LangiumSharedServices } from 'langium/lsp';
import type { Connection } from 'vscode-languageserver';

export declare function createVisualsServices(connection?: Connection): {
    shared: LangiumSharedServices;
    services: LangiumServices;
};
export declare function startVisualsServer(connection: Connection): void;
