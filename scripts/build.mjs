// Сборка статического сайта в dist/
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import LevelFormat from '../src/js/level-format.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const at = (...p) => path.join(root, ...p);
const dist = process.env.DIST || at('dist');
const pkg = JSON.parse(fs.readFileSync(at('package.json'), 'utf8'));
const repo = process.env.GITHUB_REPOSITORY || pkg.config.repo;
if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error(`Bad repository: ${repo}`);
const [owner, name] = repo.split('/');
const siteUrl = (process.env.SITE_URL || `https://${owner.toLowerCase()}.github.io/${name}/`).replace(/\/?$/, '/');

fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(at('src/static'), dist, { recursive: true });
fs.cpSync(at('src/js'), path.join(dist, 'js'), { recursive: true });

const replaceIn = (file, map) => {
    let text = fs.readFileSync(file, 'utf8');
    for (const [k, v] of Object.entries(map)) text = text.replaceAll(k, v);
    fs.writeFileSync(file, text);
};
// Главный файл игры можно переименовать в «запускатель.html»: в сборке он всё равно станет index.html
const entry = ['src/index.html', 'src/запускатель.html'].map(f => at(f)).find(f => fs.existsSync(f));
if (!entry) throw new Error('Не найден главный файл: src/index.html или src/запускатель.html');
fs.copyFileSync(entry, path.join(dist, 'index.html'));
replaceIn(path.join(dist, 'index.html'), { __SITE_URL__: siteUrl });
replaceIn(path.join(dist, 'js/config.js'), { __REPO__: repo });

// Стили: только реально используемые классы Tailwind
execFileSync(at('node_modules/.bin/tailwindcss'), ['-c', at('tailwind.config.js'), '-i', at('src/app.css'), '-o', path.join(dist, 'app.css'), '--minify'], { cwd: root, stdio: 'inherit' });

// Шрифты лежат у нас: без запросов к Google и с работой офлайн
fs.mkdirSync(path.join(dist, 'fonts'));
let fontCss = '';
const fonts = { inter: { weights: [400, 600, 700, 900], subsets: ['latin', 'latin-ext', 'cyrillic'] }, orbitron: { weights: [600, 800, 900], subsets: ['latin'] } };
for (const [family, { weights, subsets }] of Object.entries(fonts)) {
    const base = at('node_modules/@fontsource', family);
    for (const w of weights) for (const s of subsets) {
        const css = fs.readFileSync(path.join(base, `${s}-${w}.css`), 'utf8')
            .replace(/,\s*url\([^)]*\.woff\) format\('woff'\)/g, '')
            .replace(/url\(\.\/files\/([^)]+\.woff2)\)/g, (_, f) => {
                fs.copyFileSync(path.join(base, 'files', f), path.join(dist, 'fonts', f));
                return `url(fonts/${f})`;
            });
        fontCss += css;
    }
}
fs.writeFileSync(path.join(dist, 'app.css'), fontCss + fs.readFileSync(path.join(dist, 'app.css'), 'utf8'));

const dir = at('levels/community');
const community = fs.readdirSync(dir).filter(f => /^\d+\.json$/.test(f))
    .sort((a, b) => parseInt(b, 10) - parseInt(a, 10))
    .map(f => {
        const raw = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
        return { id: raw.id, author: raw.author, stars: raw.stars, ...LevelFormat.validate(raw) };
    });
fs.writeFileSync(path.join(dist, 'community.json'), JSON.stringify(community));

const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const assets = walk(dist).map(f => path.relative(dist, f).split(path.sep).join('/')).filter(f => f !== 'sw.js' && f !== '.nojekyll').sort();
const hash = crypto.createHash('sha256');
for (const a of assets) hash.update(a).update(fs.readFileSync(path.join(dist, a)));
replaceIn(path.join(dist, 'sw.js'), { __VERSION__: hash.digest('hex').slice(0, 12), "['__ASSETS__']": JSON.stringify(['./', ...assets]) });
fs.writeFileSync(path.join(dist, '.nojekyll'), '');
console.log(`Built ${assets.length} files for ${siteUrl} (community levels: ${community.length})`);
