import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { compileVisuals } from '../compiler.ts';

for (const locale of ['en','ru']) {
    const directory = new URL('../docs/' + locale + '/',import.meta.url);
    const chapters = readdirSync(directory).filter(name => /^\d{2}-.+\.md$/.test(name)).sort();
    test('book index lists every chapter: ' + locale, () => {
        const index = readFileSync(new URL('README.md',directory),'utf8');
        assert.equal(chapters.length,16);
        for (const chapter of chapters) assert.ok(index.includes('(' + chapter + ')'),chapter);
    });

    for (const chapter of chapters) {
        const markdown = readFileSync(new URL(chapter,directory),'utf8').replace(/\r\n/g,'\n');
        // Only complete diagram examples are executable; partial syntax fragments
        // and deliberately invalid examples are documentation rather than programs.
        const fences = [...markdown.matchAll(/^\x60{3}cvis[ \t]*\n([\s\S]*?)^\x60{3}[ \t]*$/gm)];
        for (const [index, fence] of fences.entries()) {
            const source = fence[1];
            if (!/^\s*diagram\s+"/.test(source)) continue;
            test(locale + '/' + chapter + ' example ' + (index + 1), () => {
                assert.doesNotThrow(() => compileVisuals(source));
            });
        }
    }
}
