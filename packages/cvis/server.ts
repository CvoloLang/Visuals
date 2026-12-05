import { createConnection, ProposedFeatures } from 'vscode-languageserver/node.js';
import { startVisualsServer } from './language-service.ts';

startVisualsServer(createConnection(ProposedFeatures.all));
