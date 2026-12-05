import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'release');
const names = ['visuals', 'cvis'];
const manifests = names.map(name => JSON.parse(readFileSync(join(root, 'packages', name, 'package.json'), 'utf8')));
const version = manifests[0].version;
if (manifests.some(manifest => manifest.version !== version)) throw new Error('Package versions must match for a combined release');
if (manifests[1].dependencies['@cvolo/visuals'] !== version) throw new Error('CVIS renderer dependency must match release version');
if (process.env.GITHUB_REF_TYPE === 'tag' && process.env.GITHUB_REF_NAME !== 'v' + version) throw new Error('Release tag must match package version ' + version);

mkdirSync(output, { recursive: true });
if (readdirSync(output).length) throw new Error('Release directory must be empty');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
for (const name of names) {
  execFileSync(npm, ['pack', '--ignore-scripts', '--pack-destination', output], {
    cwd: join(root, 'packages', name),
    stdio: 'inherit',
    shell: process.platform === 'win32'
  });
}
const archives = readdirSync(output).filter(name => name.endsWith('.tgz')).sort();
if (archives.length !== names.length) throw new Error('Expected one archive per package');
writeFileSync(join(output, 'SHA256SUMS'), archives.map(name => createHash('sha256').update(readFileSync(join(output, name))).digest('hex') + '  ' + name).join('\n') + '\n');
