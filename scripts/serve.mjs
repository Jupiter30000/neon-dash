// Локальный просмотр собранной игры: npm run dev
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = process.env.DIST || path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const port = Number(process.env.PORT) || 8080;
http.createServer((req, res) => {
    let file = path.join(dist, path.normalize(decodeURIComponent(req.url.split('?')[0])));
    if (!file.startsWith(dist)) { res.writeHead(403).end(); return; }
    if (file.endsWith(path.sep) || file === dist) file = path.join(file, 'index.html');
    fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404).end('Not found'); return; }
        res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(data);
    });
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
