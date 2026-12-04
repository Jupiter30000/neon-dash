import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { loadGame } from './game-vm.mjs';
import LevelFormat from '../src/js/level-format.js';
import { loadManual } from '../scripts/trigger-docs.mjs';

const game = loadGame();
const plain = v => JSON.parse(JSON.stringify(v));
const level = (objects, extra = {}) => ({ name: 'Проба', length: 200, objects, ...extra });

test('цвета и поворот проходят через код уровня, лишнее отбрасывается', async () => {
    const source = level([
        { x: 20, y: 0, type: 'block_white', base: 3, detail: '#ff00aa' },
        { x: 22, y: 0, type: 'spike', rot: 135, flipX: true, detail: 3 },
        { x: 24, y: 4, type: 'deco_neon_line', w: 6, base: '#00ff00', rot: 45, flipY: true },
        { x: 26, y: 9, type: 'trig_channel', channel: 3, color: '#112233', dur: 1 }
    ], { colors: { 3: { color: '#ABCDEF', name: 'Неон' } } });
    const back = await LevelFormat.decode(await LevelFormat.encode(source));
    assert.deepEqual(back.colors, { 3: { color: '#abcdef', name: 'Неон' } });
    assert.deepEqual(back.objects, source.objects);
    const bad = LevelFormat.validate(level([{ x: 20, y: 0, type: 'spike', rot: 30, base: 500, detail: 'red', flipX: 'yes' }], { colors: { 0: { color: '#000000' }, 2: { color: 'x' } } }));
    assert.deepEqual(bad.objects, [{ x: 20, y: 0, type: 'spike' }]);
    assert.equal(bad.colors, undefined);
});

test('старые уровни и ссылки читаются без новых полей', async () => {
    const old = level([{ x: 20, y: 0, type: 'spike' }, { x: 30, y: 3, type: 'deco_bar', w: 4, color: '#22d3ee' }]);
    const back = await LevelFormat.decode(await LevelFormat.encode(old));
    assert.deepEqual(back.objects, old.objects);
    assert.equal('colors' in back, false);
});

test('цвет канала зависит только от положения игрока', () => {
    const colors = { 1: { color: '#000000' } };
    const at = game.physics.paintTimeline(colors, [{ x: 50, y: 0, type: 'trig_channel', channel: 1, color: '#ffffff', dur: 1, ease: 'linear' }]);
    const before = at(10).$1 ?? at(10)[1];
    assert.equal(before, '#000000');
    assert.equal(at(100)[1], '#ffffff');
    const middle = at(55.4)[1];
    assert.ok(middle !== '#000000' && middle !== '#ffffff', middle);
    // Порядок запросов не важен: перемотка и чекпоинты видят то же самое
    assert.equal(at(10)[1], '#000000');
    assert.equal(at(55.4)[1], middle);
});

test('повёрнутый шип убивает там, куда смотрит; блок на 45° сталкивается как прямой', () => {
    const die = objects => game.run(level(objects), 90, () => false, { x: 17 }).dead;
    // Шип на высоте 1 клетки куб проезжает под ним; повёрнутый на 90° вытянут вдоль хода, но не ниже
    assert.equal(die([{ x: 22, y: 0, type: 'spike' }]), true);
    assert.equal(die([{ x: 22, y: 1, type: 'spike' }]), false);
    const reach = rot => {
        let first = null;
        game.run(level([{ x: 22, y: 0, type: 'spike_small', ...(rot ? { rot } : {}) }]), 90, () => false, { x: 17 }, p => { if (p.dead) first = p.x; });
        return first;
    };
    assert.ok(reach(90) < reach(0), `${reach(90)} ${reach(0)}`);
    const wall = rot => {
        let at = null;
        game.run(level([{ x: 22, y: 0, type: 'block_white', ...(rot ? { rot } : {}) }]), 90, () => false, { x: 17 }, p => { if (p.dead) at = p.x; });
        return at;
    };
    assert.equal(wall(45), wall(0));
});

test('волна: направление меняется сразу, 45° при любой скорости, мини круче, след ломаный без сглаживания', () => {
    for (const [speedMult, mini, slope] of [[1, false, 1], [1.8, false, 1], [1.25, true, 2]]) {
        const steps = [];
        const hold = i => i < 8 || i >= 16;
        const p = game.run(level([]), 24, hold, { x: 20, y: 4, mode: 'wave', speedMult, mini }, e => steps.push({ x: e.x, y: e.y, rot: e.rot }));
        for (let i = 1; i < steps.length; i++) {
            const k = (steps[i].y - steps[i - 1].y) / (steps[i].x - steps[i - 1].x);
            assert.ok(Math.abs(k - (hold(i) ? slope : -slope)) < 1e-6, `шаг ${i}: ${k}`);
            assert.ok(Math.abs(steps[i].rot + Math.atan(k) * 180 / Math.PI) < 1e-6);
        }
        // Первая точка, два угла и нынешнее положение; углы стоят точно там, где сменилась кнопка
        assert.equal(p.trail.length, 4);
        assert.deepEqual(plain(p.trail.slice(1, 3)), [steps[7], steps[15]].map(({ x, y }) => ({ x, y })));
        assert.deepEqual(plain(p.trail[3]), { x: p.x, y: p.y });
    }
});

test('после выхода из волны след очищается', () => {
    const p = game.run(level([{ x: 23, y: 2, type: 'portal_cube' }]), 40, () => true, { x: 20, y: 2, mode: 'wave' });
    assert.equal(p.mode, 'cube');
    assert.equal(p.trail.length, 0);
});

test('у каждого триггера есть статья справочника со всеми параметрами, docs/TRIGGERS.md не отстал', () => {
    const manual = loadManual();
    const types = LevelFormat.TYPES.filter(t => t.startsWith('trig_'));
    const entries = plain(manual.entries());
    assert.deepEqual(entries.map(e => e.type).sort(), [...types].sort());
    for (const type of types) assert.ok(manual.TRIGGER_MANUAL[type], `нет статьи ${type}`);
    for (const e of entries) {
        assert.ok(e.what.length > 20 && e.steps.length >= 1, e.type);
        assert.equal(e.params.length >= manual.OBJECT_META[e.type].params.length, true, e.type);
        for (const p of e.params) assert.ok(p.label && p.range && p.help && p.def !== 'undefined', `${e.type}.${p.name}`);
    }
    const file = fs.readFileSync(new URL('../docs/TRIGGERS.md', import.meta.url), 'utf8');
    assert.equal(file, manual.markdown(), 'выполните npm run docs');
});

test('официальные уровни раскрашены каналами', () => {
    for (const l of [...game.levels.slice(0, 12), ...game.weekly]) {
        const v = LevelFormat.validate(plain(l));
        assert.equal(Object.keys(v.colors).length, 6, l.id);
        assert.ok(v.objects.some(o => o.base) && v.objects.some(o => o.detail), l.id);
    }
});

// Настоящий игровой цикл на виртуальных часах: экран hz, кадр «стоит» 0.5 мс
function loopRun(cap, { hz = 240, seconds = 8 } = {}) {
    const read = n => fs.readFileSync(new URL(`../src/js/${n}.js`, import.meta.url), 'utf8').replace("'use strict';", '');
    const code = `(() => {
        const gfx = { fpsCap: ${cap} }, mhState = { speed: 1 };
        let gameState = 'PLAYING', frozen = false;
        const viewW = 0, viewH = 0;
        let frames = 0, clock = 0, raf = null;
        const path = [], tasks = [];
        const performance = { now: () => clock }, requestAnimationFrame = fn => { raf = fn; };
        const setTimeout = (fn, ms) => tasks.push({ at: clock + ms, fn });
        class MessageChannel {
            constructor() { this.port1 = {}; this.port2 = { postMessage: () => tasks.push({ at: clock + 0.01, fn: () => this.port1.onmessage() }) }; }
        }
        const document = { hidden: false, getElementById: () => ({ style: {} }) };
        const renderScene = () => { frames++; clock += 0.5; }, playSfx = () => {}, isGameFrozen = () => frozen;
        ${read('level-format').replace("if (typeof module !== 'undefined') module.exports = LevelFormat;", '')}
        ${read('physics')}
        ${read('loop')}
        activeLevel = { length: 100000, objects: [] };
        player = createFreshEntity();
        const raw = stepEntityPhysics;
        stepEntityPhysics = (ent, dt) => { raw(ent, dt, path.length % 90 < 12); path.push(ent.x + ':' + ent.y.toFixed(9)); };
        raf = gameLoop;
        let screenAt = 1000 / ${hz};
        const run = until => {
            while (true) {
                tasks.sort((a, b) => a.at - b.at);
                const task = tasks[0];
                if (Math.min(screenAt, task ? task.at : Infinity) > until) break;
                if (task && task.at <= screenAt) { tasks.shift(); clock = Math.max(clock, task.at); task.fn(); }
                else { clock = Math.max(clock, screenAt); const fn = raf; raf = null; fn(screenAt); screenAt += 1000 / ${hz}; }
            }
        };
        run(${seconds} * 1000);
        const playing = frames, steps = path.length;
        // Пауза, скрытая вкладка и меню: свой цикл останавливается, остаются кадры экрана
        const idle = [];
        for (const stop of [() => { frozen = true; }, () => { frozen = false; document.hidden = true; }, () => { document.hidden = false; gameState = 'MENU'; }]) {
            stop(); run(clock + 50); const before = frames; run(clock + 1000); idle.push(frames - before);
        }
        return { frames: playing, steps, path, idle, pending: tasks.length };
    })()`;
    return vm.runInNewContext(code, {});
}

test('FPS: лимит и режим без лимита меняют только число кадров, физика идёт теми же шагами', () => {
    const base = loopRun(0);
    for (const cap of [0, -1, 5, 30, 60, 144, 240, 500, 5000]) {
        const r = loopRun(cap);
        assert.ok(r.path.length >= 450, `${cap}: шагов ${r.path.length}`);
        assert.deepEqual(plain(r.path.slice(0, 450)), plain(base.path.slice(0, 450)), String(cap));
        const fps = r.frames / 8;
        if (cap === -1 || cap === 5000) assert.ok(fps > 1000, `${cap}: ${fps} кадров`);
        else assert.ok(Math.abs(fps - (cap || 240)) <= Math.max(1, (cap || 240) * 0.06), `${cap}: ${fps} кадров`);
        assert.ok(r.idle.every(n => n <= 241), `${cap}: вне игры ${r.idle}`);
        assert.equal(r.pending, 0, `${cap}: свой цикл не остановился`);
    }
    // На обычном экране 60 Гц лимит 144 тоже выполняется своим циклом
    const fast = loopRun(144, { hz: 60, seconds: 4 });
    assert.ok(Math.abs(fast.frames / 4 - 144) < 10, `${fast.frames / 4}`);
});

test('на слабом компьютере нет замедления: за 8 секунд проходит 8 секунд физики и на 12 кадрах', () => {
    const base = loopRun(0);
    for (const [cap, hz] of [[0, 30], [0, 12], [0, 5], [-1, 30]]) {
        const r = loopRun(cap, { hz });
        assert.ok(Math.abs(r.steps - 480) <= 480 * 0.05, `${cap}@${hz}: шагов ${r.steps}`);
        assert.deepEqual(plain(r.path.slice(0, 450)), plain(base.path.slice(0, 450)), `${cap}@${hz}`);
    }
});

// «Авто»-качество на выдуманном компьютере: cost(level) — время кадра [интервал, работа игры]
function autoRun(cost, { seconds = 60, auto = true, cap = 0, start = 0 } = {}) {
    const read = fs.readFileSync(new URL('../src/js/loop.js', import.meta.url), 'utf8');
    const state = fs.readFileSync(new URL('../src/js/state.js', import.meta.url), 'utf8');
    const levels = state.match(/const QUALITY_LEVELS = \[[\s\S]*?\n\];/)[0];
    const code = read.slice(read.indexOf('function createAutoQuality'), read.indexOf('const LOW_FPS_HINT'));
    const create = vm.runInNewContext(`${levels}\n${code}\ncreateAutoQuality`);
    let level = start, hints = 0, time = 0;
    const seen = [];
    const q = create({ level: () => level, setLevel: v => { level = v; seen.push([Math.round(time / 1000), v]); }, hint: () => hints++ });
    while (time < seconds * 1000) {
        const [gap, work] = cost(level, time / 1000);
        q.sample(gap, work, auto, cap);
        time += gap;
    }
    return { level, hints, seen };
}

test('«Авто»: тяжёлые кадры снижают качество, запас возвращает, без дёрганья', () => {
    const fast = autoRun(() => [16.7, 3]);
    assert.deepEqual([fast.level, fast.seen.length, fast.hints], [0, 0, 0]);
    // Слабый компьютер: каждая ступень вниз дешевле, 60 кадров получаются с четвёртой
    const weak = autoRun(l => [[55, 50], [40, 36], [30, 26], [16.7, 12], [16.7, 5]][l]);
    assert.equal(weak.level, 3);
    assert.equal(weak.hints, 0);
    // Нагрузка прошла — качество вернулось на самый верх
    const back = autoRun((l, t) => (t < 30 ? [40, 30] : [16.7, 2]), { seconds: 90 });
    assert.equal(back.level, 0);
    // На границе подъёмы становятся всё реже
    const edge = autoRun(l => (l === 0 ? [30, 25] : [16.7, 4]), { seconds: 300 });
    assert.ok(edge.seen.length <= 16, `смен ступени: ${edge.seen.length}`);
});

test('«Авто»: ровные 30 кадров энергосбережения не портят картинку и дают подсказку', () => {
    const saver = autoRun(() => [33.4, 3]);
    assert.equal(saver.level, 0);
    assert.ok(saver.hints >= 1);
    assert.ok(saver.seen.length <= 5, `смен ступени: ${saver.seen.length}`);
    const manual = autoRun(() => [33.4, 3], { auto: false });
    assert.equal(manual.seen.length, 0);
    assert.ok(manual.hints >= 1);
    // Свой лимит 30 — это выбор игрока, а не беда
    const capped = autoRun(() => [33.4, 3], { cap: 30 });
    assert.deepEqual([capped.level, capped.hints], [0, 0]);
});
