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

// Extreme Demon и выше (вместе с рождественским и старшими недельными демонами)
const isExtreme = l => !!l.demonRank && game.DEMON_RANKS.indexOf(l.demonRank) >= game.DEMON_RANKS.indexOf('Extreme Demon');

// Решения принимаются раз в 3 кадра, у Extreme и выше — раз в 2 (покадровая точность не нужна нигде),
// все три монеты на одном пути
test('каждый уровень проходим со всеми тремя монетами и использует все режимы своих порталов', () => {
    const failed = [], used = new Set();
    for (const level of all) {
        const r = game.solve(level, isExtreme(level) ? 2 : 3, { coins: true, guided: true });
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

const officialDemons = () => game.levels.filter(l => l.demonRank && l.id.startsWith('off_'))
    .sort((a, b) => game.DEMON_RANKS.indexOf(a.demonRank) - game.DEMON_RANKS.indexOf(b.demonRank));
const average = (list, f) => list.reduce((s, x) => s + f(x), 0) / list.length;
const hazardCount = l => l.objects.filter(o => /^(spike|saw|orb|pad_blue|block_drop|block_rise|tp_|size_mini|grav_flip)/.test(o.type)).length;

test('сложность растёт: easy, hard, insane, demon по скорости и плотности препятствий', () => {
    const stats = {};
    for (const l of game.levels) {
        const r = solved.get(l.id);
        assert.ok(r, l.id);
        const seconds = r.frames / 60;
        const s = stats[tier(l)] ||= { n: 0, speed: 0, hazards: 0 };
        s.n++;
        s.speed += l.length / seconds / 10.8;
        s.hazards += hazardCount(l) / seconds;
    }
    for (const s of Object.values(stats)) for (const k of ['speed', 'hazards']) s[k] /= s.n;
    const order = ['easy', 'hard', 'insane', 'demon'].map(k => stats[k]);
    const report = JSON.stringify(stats);
    for (let i = 1; i < order.length; i++) {
        assert.ok(order[i].speed >= order[i - 1].speed, report);
        assert.ok(order[i].hazards > order[i - 1].hazards, report);
    }
    assert.ok(order[3].hazards > order[2].hazards * 1.25 && order[3].speed > order[2].speed * 1.1, report);
});

// Лестница демонов: шесть ступеней по пять рангов. Окно нажатия — на сколько кадров можно ошибиться
test('демоны: каждая ступень быстрее, плотнее и с более узкими окнами; всё проходимо раз в 2 кадра', () => {
    const rows = officialDemons().map(l => {
        const known = solved.get(l.id);
        const r = known?.decide === 2 ? known : game.solve(l, 2, { coins: true, guided: true });
        assert.ok(r.ok, `${l.id} не проходится при решениях раз в 2 кадра`);
        const seconds = r.frames / 60;
        const w = game.windows(l, r);
        assert.ok(w, l.id);
        return { speed: l.length / seconds / 10.8, hazards: hazardCount(l) / seconds, window: w.window };
    });
    assert.equal(rows.length, 30);
    const steps = [0, 1, 2, 3, 4, 5].map(i => rows.slice(i * 5, i * 5 + 5));
    const metric = k => steps.map(s => average(s, x => x[k]));
    const speed = metric('speed'), hazards = metric('hazards'), window = metric('window');
    const report = JSON.stringify({ speed, hazards, window });
    for (let i = 1; i < 6; i++) {
        assert.ok(speed[i] > speed[i - 1], report);
        // Окна соседних ступеней могут совпадать в пределах шума перебора
        assert.ok(window[i] < window[i - 1] * 1.08, report);
        assert.ok(hazards[i] > hazards[i - 1] * 0.97, report);
    }
    // Нижняя ступень сама стала трудной, поэтому разрыв с верхней меньше, чем был
    assert.ok(window[5] < window[0] * 0.75 && hazards[5] > hazards[0] * 1.5 && speed[5] > speed[0] * 1.12, report);
});

// Метрики «глазами человека»: только обязательные нажатия и то, на сколько можно ошибиться в каждом
test('Extreme и выше ощущаются как экстрим: частые нажатия, окна около 80 мс, почти без передышек', () => {
    const list = all.filter(isExtreme);
    assert.ok(list.length >= 25 && list.some(l => l.id === 'xmas_5'));
    const rows = list.map(l => {
        const h = game.human(l, solved.get(l.id));
        assert.ok(h, l.id);
        assert.ok(h.cps >= 1.5 && h.actions >= 2.2 && h.median <= 101 && h.rest <= 4.5 && h.first <= 2.5,
            `${l.id}: ${JSON.stringify({ ...h, gaps: undefined })}`);
        return h;
    });
    const mean = k => average(rows, r => r[k]);
    const report = JSON.stringify(Object.fromEntries(['cps', 'actions', 'median', 'tight83', 'rest', 'resting', 'first'].map(k => [k, mean(k)])));
    assert.ok(mean('cps') >= 1.75 && mean('actions') >= 2.5 && mean('median') <= 90 && mean('tight83') >= 0.52 && mean('rest') <= 2.4 && mean('resting') <= 0.22 && mean('first') <= 1.4, report);
});

// Отпечаток геометрии: куски по 20 клеток без декора и триггеров, сдвинутые к началу куска
function shingles(level) {
    const objects = level.objects.filter(o => !/^(deco|decor|neon|trig|coin|contour)/.test(o.type));
    const set = new Set();
    for (let a = 0; a < level.length; a += 8) {
        const part = objects.filter(o => o.x >= a && o.x < a + 20);
        if (part.length < 4) continue;
        const x0 = Math.min(...part.map(o => o.x));
        set.add(part.map(o => `${o.type.startsWith('block_') ? '#' : o.type}:${o.x - x0}:${o.y}`).sort().join());
    }
    return set;
}

test('все уровни различаются по существу: сценарий, имя и геометрия, а не только зерно', () => {
    assert.equal(new Set(all.map(l => l.name)).size, all.length);
    assert.equal(new Set(all.map(l => l.script)).size, all.length);
    const prints = all.map(shingles);
    let worst = [0], sum = 0, pairs = 0;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        let common = 0;
        for (const k of prints[i]) if (prints[j].has(k)) common++;
        const share = common / (prints[i].size + prints[j].size - common);
        sum += share;
        pairs++;
        if (share > worst[0]) worst = [share, all[i].id, all[j].id];
    }
    assert.ok(worst[0] < 0.25 && sum / pairs < 0.03, `похожесть: максимум ${worst}, средняя ${sum / pairs}`);
});

test('триггеры реально используются: каждый тип встречается, в каждом уровне их много разных', () => {
    const types = LevelFormat.TYPES.filter(t => t.startsWith('trig_'));
    const used = new Set();
    for (const level of all) {
        assert.deepEqual([...level.buildErrors || []], [], level.id);
        const own = new Set(level.objects.filter(o => o.type.startsWith('trig_')).map(o => o.type));
        assert.ok(own.size >= 12, `${level.id}: только ${own.size} видов триггеров`);
        own.forEach(t => used.add(t));
        // У каждой цели есть объекты в группе
        const groups = new Set(level.objects.map(o => o.group).filter(Boolean));
        for (const o of level.objects) if (o.target) assert.ok(groups.has(o.target), `${level.id}: ${o.type} на пустую группу ${o.target}`);
    }
    assert.deepEqual(types.filter(t => !used.has(t)), []);
});

test('группы: движение, колебание, следование, очередь и выключение зависят только от положения игрока', () => {
    const objects = [
        { x: 50, y: 1, type: 'block_ice', group: 1 }, { x: 52, y: 1, type: 'block_ice', group: 2 }, { x: 54, y: 1, type: 'block_ice', group: 3 },
        { x: 10, y: 0, type: 'trig_move', target: 1, dx: 4, dy: 2, dur: 1, ease: 'linear' },
        { x: 10, y: 0, type: 'trig_follow', target: 2, value: 1 },
        { x: 10, y: 0, type: 'trig_osc', target: 3, dy: 2, dur: 1, value: 1 },
        { x: 40, y: 0, type: 'trig_toggle', target: 3, value: 0 }
    ];
    const { linkLevel, objectOffsetX, objectOffsetY, isToggledOff } = game.physics;
    linkLevel(objects);
    const half = 10 + 10.8 / 2;
    assert.ok(Math.abs(objectOffsetX(objects[0], half) - 2) < 1e-6);
    assert.ok(Math.abs(objectOffsetY(objects[1], half) - 1) < 1e-6);
    assert.ok(Math.abs(objectOffsetY(objects[2], 10 + 10.8 / 4) - 2) < 1e-6);
    assert.equal(objectOffsetX(objects[0], 5), 0);
    assert.equal(isToggledOff(objects[2], 39), false);
    assert.equal(isToggledOff(objects[2], 41), true);
});

test('шар переворачивается сразу, а раннее нажатие срабатывает при касании', () => {
    const base = { length: 200, objects: [{ x: 0, y: 2, type: 'portal_ball' }, { x: 199, y: 3, type: 'neon_orb_glow' }] };
    const r = game.ballProbe(base);
    assert.ok(r.firstStep > 0.1, `первый кадр: ${r.firstStep}`);
    assert.ok(r.flightFrames <= 22, `перелёт: ${r.flightFrames}`);
    assert.ok(r.buffered);
    assert.ok(r.rolls);
});
