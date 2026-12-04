import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import LevelFormat from '../src/js/level-format.js';
import { publishLevel } from '../scripts/publish-level.mjs';

const level = { name: 'Тест <img src=x>', length: 120, objects: [{ x: 10, y: 0, type: 'spike' }, { x: 20, y: 2, type: 'orb_yellow', multi: true }] };
const event = (body, labels, added) => ({ label: { name: added }, issue: { number: 7, body, user: { login: 'someone' }, labels: labels.map(name => ({ name })) } });
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'nd-'));

test('код уровня кодируется и декодируется без потерь', async () => {
    assert.deepEqual(await LevelFormat.decode(await LevelFormat.encode(level)), level);
});

test('мусор, чужие типы и zip-бомбы отклоняются', async () => {
    await assert.rejects(LevelFormat.decode('hello'));
    assert.throws(() => LevelFormat.validate({ ...level, objects: [{ x: 1, y: 0, type: 'block_"><script>' }] }));
    assert.throws(() => LevelFormat.validate({ ...level, length: 1e9 }));
    const bomb = 'ND1.' + zlib.gzipSync(Buffer.alloc(20e6, 32)).toString('base64url');
    await assert.rejects(LevelFormat.decode(bomb), /слишком большой/);
});

test('без метки approved ничего не публикуется', async () => {
    const dir = tmp();
    assert.equal(await publishLevel(event(await LevelFormat.encode(level), ['level', 'rate-5'], 'rate-5'), dir), null);
    assert.deepEqual(fs.readdirSync(dir), []);
});

test('смена оценки не подменяет проверенный уровень', async () => {
    const dir = tmp();
    await publishLevel(event('```\n' + await LevelFormat.encode(level) + '\n```', ['approved'], 'approved'), dir);
    const swapped = await LevelFormat.encode({ ...level, name: 'Подмена' });
    const result = await publishLevel(event(swapped, ['approved', 'rate-8'], 'rate-8'), dir);
    assert.equal(result.name, level.name);
    assert.equal(result.stars, 8);
    assert.equal(result.author, 'someone');
});

test('параметры триггеров и групп переживают код уровня, старые уровни загружаются', async () => {
    const rich = {
        name: 'Группы', length: 120, objects: [
            { x: 5, y: 3, type: 'block_ice', group: 7, layer: 4 },
            { x: 8, y: 0, type: 'trig_move', target: 7, dx: -3, dy: 2, dur: 1.5, ease: 'bounce' },
            { x: 9, y: 0, type: 'trig_color', target: 7, color: '#22d3ee', dur: 0.5 },
            { x: 12, y: 0, type: 'trig_gravity', value: 0.65 }
        ]
    };
    assert.deepEqual(await LevelFormat.decode(await LevelFormat.encode(rich)), rich);
    assert.deepEqual(await LevelFormat.decode(await LevelFormat.encode(level)), level);
});
