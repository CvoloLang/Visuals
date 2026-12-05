// Load the browser transport first so its runtime abstraction is installed
// before Langium or any protocol-dependent service is evaluated.
import { createConnection, BrowserMessageReader, BrowserMessageWriter } from 'vscode-languageserver/browser.js';

void import('./language-service.ts').then(({ startVisualsServer }) => {
    const reader = new BrowserMessageReader(self);
    const writer = new BrowserMessageWriter(self);
    startVisualsServer(createConnection(reader, writer));
}).catch(cause => {
    self.postMessage({jsonrpc:'2.0',method:'visuals/startupError',params:{message:cause instanceof Error ? cause.stack ?? cause.message : String(cause)}});
});
