// Запускается в GitHub Actions, когда владелец репозитория ставит метку на issue с уровнем.
// Текст issue недоверенный: читаем его только как данные из файла события.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import LevelFormat from '../src/js/level-format.js';

export async function publishLevel(event, dir) {
    const { issue } = event;
    const labels = issue.labels.map(l => l.name);
    if (!labels.includes('approved')) return null;
    const number = Number(issue.number);
    if (!Number.isInteger(number) || number <= 0) throw new Error('Bad issue number');
    const rate = labels.map(l => /^rate-(2|5|8|10)$/.exec(l)).filter(Boolean).map(m => Number(m[1]));
    const stars = rate.length ? Math.max(...rate) : 0;
    const file = path.join(dir, `${number}.json`);

    let level;
    // Повторная метка (например, смена оценки) не подменяет уже проверенный уровень новым текстом issue
    if (fs.existsSync(file) && event.label?.name !== 'approved') {
        level = JSON.parse(fs.readFileSync(file, 'utf8'));
    } else {
        const code = /ND1\.[A-Za-z0-9_-]+/.exec(issue.body || '')?.[0];
        if (!code) throw new Error('В issue нет кода уровня (ND1.…)');
        level = { id: number, author: issue.user.login, ...(await LevelFormat.decode(code)) };
    }
    level.stars = stars;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(level) + '\n');
    return level;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
    const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
    const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
    const level = await publishLevel(event, path.join(root, 'levels/community'));
    console.log(level ? `Published #${level.id}` : 'Nothing to publish');
}
