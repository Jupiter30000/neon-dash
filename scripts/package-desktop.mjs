// Упаковка настольных приложений из dist/ в release/ (запускается на macOS в GitHub Actions)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { packager } from '@electron/packager';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const at = (...p) => path.join(root, ...p);
const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: 'inherit', cwd: root });
const electronVersion = process.env.ELECTRON_VERSION;
if (!electronVersion) throw new Error('Не задана ELECTRON_VERSION');

const stage = at('build/app'), out = at('build/out'), icons = at('build/icons'), release = at('release');
for (const d of ['build', 'release']) fs.rmSync(at(d), { recursive: true, force: true });
for (const d of [stage, out, release, path.join(icons, 'icon.iconset')]) fs.mkdirSync(d, { recursive: true });
fs.cpSync(at('dist'), path.join(stage, 'game'), { recursive: true });
fs.copyFileSync(at('desktop/main.cjs'), path.join(stage, 'main.cjs'));
fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify({ name: 'neon-dash', productName: 'NEON DASH', version: '1.0.0', main: 'main.cjs' }));

// Значки: .icns для macOS и .ico (PNG 256×256 внутри) для Windows
const source = at('src/static/icons/icon-512.png');
const resize = (size, file) => run('sips', '-z', String(size), String(size), source, '--out', file);
for (const size of [16, 32, 128, 256, 512]) {
    resize(size, path.join(icons, 'icon.iconset', `icon_${size}x${size}.png`));
    if (size < 512) resize(size * 2, path.join(icons, 'icon.iconset', `icon_${size}x${size}@2x.png`));
}
run('iconutil', '-c', 'icns', path.join(icons, 'icon.iconset'), '-o', path.join(icons, 'icon.icns'));
resize(256, path.join(icons, '256.png'));
const png = fs.readFileSync(path.join(icons, '256.png'));
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
fs.writeFileSync(path.join(icons, 'icon.ico'), Buffer.concat([head, png]));

fs.copyFileSync(path.join(icons, 'icon.ico'), path.join(release, 'icon.ico'));

const targets = [
    ['darwin', 'arm64', 'NEON-DASH-Mac-Apple-Silicon.zip'],
    ['darwin', 'x64', 'NEON-DASH-Mac-Intel.zip'],
    ['win32', 'x64', 'NEON-DASH-Windows.zip']
];
for (const [platform, arch, zip] of targets) {
    const [dir] = await packager({
        dir: stage, out, platform, arch, electronVersion, overwrite: true, asar: true, prune: false,
        name: 'NEON DASH', appBundleId: 'io.github.neondash.game', appVersion: '1.0.0',
        icon: path.join(icons, platform === 'darwin' ? 'icon.icns' : 'icon.ico'),
        win32metadata: { CompanyName: 'NEON DASH', ProductName: 'NEON DASH', FileDescription: 'NEON DASH' }
    });
    const target = path.join(release, zip);
    if (platform === 'darwin') {
        const bundle = path.join(dir, 'NEON DASH.app');
        // Подпись «для себя»: без неё Mac с Apple Silicon считает приложение повреждённым
        run('codesign', '--force', '--deep', '--sign', '-', bundle);
        run('codesign', '--verify', '--deep', '--strict', bundle);
        if (arch === process.arch) execFileSync(path.join(bundle, 'Contents/MacOS/NEON DASH'), { stdio: 'inherit', env: { ...process.env, NEON_SMOKE: '1' }, timeout: 120000 });
        run('ditto', '-c', '-k', '--sequesterRsrc', '--keepParent', bundle, target);
    } else {
        execFileSync('zip', ['-qry', target, path.basename(dir)], { stdio: 'inherit', cwd: out });
    }
    console.log(zip, `${Math.round(fs.statSync(target).size / 1e6)} МБ`);
}
