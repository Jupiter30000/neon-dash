import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from './game-vm.mjs';
import LevelFormat from '../src/js/level-format.js';

const game = loadGame();
const all = [...game.levels, ...game.weekly];
const plain = l => JSON.parse(JSON.stringify(l));
const tier = l => l.demonRank ? 'demon' : { Easy: 'easy', Normal: 'easy', Hard: 'hard', Harder: 'hard', Insane: 'insane' }[l.diff];
const solved = new Map();

test('155 официальных, 6 weekly и 7 daily уровней корректны, в каждом по 3 монеты', () => {
    assert.equal(game.levels.length, 155);
    assert.equal(game.weekly.filter(l => l.kind === 'weekly' && l.demonRank).length, 6);
    assert.equal(game.weekly.filter(l => l.kind === 'daily').length, 7);
    assert.equal(new Set(all.map(l => l.id)).size, all.length);
    assert.equal(new Set(all.map(l => JSON.stringify(l.objects))).size, all.length);
    for (const l of all) {
        LevelFormat.validate(plain(l));
        assert.equal(l.objects.filter(o => o.type === 'coin').length, 3, l.id);
    }
});

// Решения принимаются раз в 3 кадра (демонам не нужна покадровая точность), все три монеты на одном пути
test('каждый уровень проходим со всеми тремя монетами и использует все режимы своих порталов', () => {
    const failed = [], used = new Set();
    for (const level of all) {
        const r = game.solve(level, 3, { coins: true });
        if (r.ok) {
            solved.set(level.id, r);
            const missed = level.objects.filter(o => o.type.startsWith('portal_')).map(o => o.type.slice(7)).filter(m => !r.modes.has(m));
            if (missed.length) failed.push(`${level.id}: пропущены режимы ${missed.join(', ')}`);
            r.modes.forEach(m => used.add(m));
        } else failed.push(`${level.id} застрял на x=${r.at}${r.capped ? ' (лимит перебора)' : ''}: ${r.near.join(' ')}`);
        // Перебор непроходимого уровня дорог: хватит первых нескольких, чтобы увидеть причину
        if (failed.length >= 3) break;
    }
    assert.deepEqual(failed, []);
    assert.deepEqual([...used].sort(), ['ball', 'cube', 'ship', 'spider', 'ufo', 'wave']);
});

test('сложность растёт: easy < hard < insane < demon, ранги демонов упорядочены', () => {
    const stats = {};
    for (const l of game.levels) {
        const r = solved.get(l.id);
        assert.ok(r, l.id);
        const seconds = r.frames / 60;
        const s = stats[tier(l)] ||= { n: 0, speed: 0, hazards: 0, coarse: 0 };
        s.n++;
        s.speed += l.length / seconds / 10.8;
        s.hazards += l.objects.filter(o => /^(spike|saw|orb|pad_blue|block_drop|block_rise|tp_|size_mini|grav_flip)/.test(o.type)).length / seconds;
        // Грубая сетка решений (раз в 8 кадров): чем теснее окна, тем реже уровень по ней проходится
        if (game.solve(l, 8, { cap: 12000 }).ok) s.coarse++;
    }
    for (const s of Object.values(stats)) for (const k of ['speed', 'hazards', 'coarse']) s[k] /= s.n;
    const order = ['easy', 'hard', 'insane', 'demon'].map(k => stats[k]);
    const report = JSON.stringify(stats);
    for (let i = 1; i < order.length; i++) {
        assert.ok(order[i].speed > order[i - 1].speed, report);
        assert.ok(order[i].hazards > order[i - 1].hazards * 1.15, report);
        assert.ok(order[i].coarse <= order[i - 1].coarse, report);
    }
    assert.ok(order[3].hazards > order[2].hazards * 1.25 && order[3].coarse < order[2].coarse - 0.2, report);
    const demons = game.levels.filter(l => l.demonRank && l.id.startsWith('off_'))
        .sort((a, b) => game.DEMON_RANKS.indexOf(a.demonRank) - game.DEMON_RANKS.indexOf(b.demonRank));
    const density = list => list.reduce((s, l) => s + l.objects.filter(o => /^(spike|saw|orb)/.test(o.type)).length / (solved.get(l.id).frames / 60), 0) / list.length;
    const thirds = [demons.slice(0, 10), demons.slice(10, 20), demons.slice(20)].map(density);
    assert.ok(thirds[0] < thirds[2], `ранги: ${thirds}`);
});

test('шар переворачивается сразу, а раннее нажатие срабатывает при касании', () => {
    const base = { length: 200, objects: [{ x: 0, y: 2, type: 'portal_ball' }, { x: 199, y: 3, type: 'neon_orb_glow' }] };
    const r = game.ballProbe(base);
    assert.ok(r.firstStep > 0.1, `первый кадр: ${r.firstStep}`);
    assert.ok(r.flightFrames <= 22, `перелёт: ${r.flightFrames}`);
    assert.ok(r.buffered);
    assert.ok(r.rolls);
});
