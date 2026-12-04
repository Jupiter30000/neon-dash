// Собирает docs/TRIGGERS.md из справочника игры
import fs from 'node:fs';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

const read = n => fs.readFileSync(new URL(`../src/js/${n}.js`, import.meta.url), 'utf8').replace("'use strict';", '');

export function loadManual() {
    const code = ['(() => {', read('objects'), read('manual'), 'return { OBJECT_META, TRIGGER_MANUAL, entries: triggerManualEntries, markdown: triggerManualMarkdown };', '})()'].join('\n');
    return vm.runInNewContext(code, {});
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
    fs.mkdirSync(new URL('../docs/', import.meta.url), { recursive: true });
    fs.writeFileSync(new URL('../docs/TRIGGERS.md', import.meta.url), loadManual().markdown());
    console.log('docs/TRIGGERS.md обновлён');
}
