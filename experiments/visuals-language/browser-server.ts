import { createConnection, BrowserMessageReader, BrowserMessageWriter } from 'vscode-languageserver/browser.js';
import { startVisualsServer } from './language-service.ts';

const reader = new BrowserMessageReader(self);
const writer = new BrowserMessageWriter(self);
startVisualsServer(createConnection(reader, writer));
