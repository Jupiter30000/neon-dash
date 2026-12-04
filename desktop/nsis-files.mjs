// Список файлов приложения для установщика: удаление убирает только то, что поставили, и не трогает чужое
import fs from 'node:fs';
import path from 'node:path';

const [app, out] = process.argv.slice(2);
const files = [], dirs = [];
const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const name = rel ? `${rel}\\${e.name}` : e.name;
        if (e.isDirectory()) { walk(path.join(dir, e.name), name); dirs.push(name); }
        else files.push(name);
    }
};
walk(app, '');
const quote = s => `"$INSTDIR\\${s.replaceAll('$', '$$$$')}"`;
fs.writeFileSync(out, [...files.map(f => `Delete ${quote(f)}`), ...dirs.map(d => `RMDir ${quote(d)}`)].join('\r\n') + '\r\n');
console.log(`${files.length} files`);
