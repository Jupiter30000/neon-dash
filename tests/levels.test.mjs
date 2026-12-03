import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from './game-vm.mjs';
import LevelFormat from '../src/js/level-format.js';

const game = loadGame();

test('155 официальных уровней с корректными объектами', () => {
    assert.equal(game.levels.length, 155);
    for (const l of game.levels) LevelFormat.validate(JSON.parse(JSON.stringify(l)));
});

test('каждый уровень проходим без покадровой точности и использует все свои порталы', () => {
    const failed = [], used = new Set();
    for (const level of game.levels) {
        const r = game.solve(level, 4);
        if (r.ok) {
            const wanted = level.objects.filter(o => o.type.startsWith('portal_')).map(o => o.type.slice(7));
            const missed = wanted.filter(m => !r.modes.has(m));
            if (missed.length) failed.push(`${level.id}: пропущены режимы ${missed.join(', ')}`);
            r.modes.forEach(m => used.add(m));
        } else failed.push(`${level.id} застрял на x=${r.at}${r.capped ? ' (лимит перебора)' : ''}: ${r.near.join(' ')}`);
        // Перебор непроходимого уровня дорог: хватит первых нескольких, чтобы увидеть причину
        if (failed.length >= 5) break;
    }
    assert.deepEqual(failed, []);
    assert.deepEqual([...used].sort(), ['ball', 'cube', 'ship', 'spider', 'ufo', 'wave']);
});
