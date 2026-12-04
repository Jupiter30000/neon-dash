// Бот проходит уровни без noclip через настоящий physicsStep из игрового цикла
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function load() {
    const el = () => ({ classList: { add() {}, remove() {}, toggle() {} }, style: {} });
    const context = vm.createContext({
        document: { getElementById: el, querySelector: () => null },
        window: {}, performance, location: { hash: '' }
    });
    const read = n => fs.readFileSync(new URL(`../src/js/${n}.js`, import.meta.url), 'utf8').replace("'use strict';", '');
    const code = `(() => {
        const mhState = { noclip: false, botEnabled: true, botCoins: false, botHorizon: 6, frameStepper: false, speed: 1 };
        const userStats = {};
        // Настоящие ранги: от них зависит геометрия демонов
        ${read('state').match(/const DEMON_RANKS = \[[\s\S]*?\];/)[0]}
        let gameState = 'MENU', finished = false;
        function playSfx() {}
        const hideAllScreens = () => {}, showToast = () => {}, completeLevel = () => { finished = true; gameState = 'MENU'; };
        ${['level-format', 'levels', 'weekly', 'physics', 'bot', 'loop', 'session', 'rhythm-level'].map(read).join('\n').replace("if (typeof module !== 'undefined') module.exports = LevelFormat;", '')}
        globalThis.api = {
            levels: generateOfficialLevels(), weekly: WEEKLY_LEVELS, rhythm: RHYTHM_LEVEL,
            horizon(seconds) { mhState.botHorizon = seconds; },
            run(level, coins = false) {
                mhState.botCoins = coins;
                finished = false;
                launchLevel(level);
                let steps = 0, waits = 0, deaths = 0, slowest = 0;
                const replans = Bot.info.replans;
                while (!finished && steps < 20000 && waits < 20000) {
                    const before = performance.now(), x = player.x;
                    // false: бот ещё думает, шаг физики не сделан и игрок стоит на месте
                    if (physicsStep() === false) {
                        if (player.x !== x) throw new Error('ожидание сдвинуло игрока');
                        waits++;
                    } else steps++;
                    slowest = Math.max(slowest, performance.now() - before);
                    if (player.dead) { deaths = 1; break; }
                }
                const orbs = activeLevel.dynamic.concat(activeLevel.objects.filter(o => !o.dyn)).filter(o => o.type.startsWith('orb_') && o.used).length;
                return { orbs, finished, deaths, waits, slowest, replans: Bot.info.replans - replans, status: Bot.info.status, at: Math.round(player.x), mode: player.mode, coins: activeLevel.objects.filter(o => o.type === 'coin' && o.used).length, noclip: mhState.noclip };
            },
            verify(level, coins = true) {
                gameState = 'MENU';
                const advance = Bot.verifier(level, coins);
                let r;
                do r = advance(50); while (r.state === 'running');
                return { ...r, state: r.state, gameState };
            },
            // Планирование не должно менять уровень, игрока и настройки
            probe(level) {
                launchLevel(level);
                const snap = () => JSON.stringify([activeLevel, player, dashActive, mhState.noclip, camZoom, neonAccent, screenFlash]);
                const before = snap();
                Bot.predict(true, 120);
                Bot.predict(false, 120);
                const same = snap() === before;
                for (let i = 0; i < 120; i++) physicsStep();
                const used = activeLevel.objects.filter(o => o.used && o.x > player.x + 3).length;
                return { same, used, planned: Bot.info.lead };
            }
        };
    })();`;
    vm.runInContext(code, context);
    return context.api;
}

const game = load();
const official = game.levels;
const picked = new Map();
for (const l of official.filter(l => l.isXmas)) picked.set(l.id, l);
for (const tier of ['easy', 'hard', 'demon']) {
    const list = official.filter(l => l.tier === tier && !l.isXmas);
    for (const i of [0, list.length >> 1, list.length - 1]) picked.set(list[i].id, list[i]);
}
for (const l of [...game.weekly.filter(l => l.kind === 'weekly'), game.rhythm]) picked.set(l.id, l);
// Уровни с длинными ловушками: решение принимается за несколько секунд до гибели
for (const id of ['off_120', 'off_130']) picked.set(id, official.find(l => l.id === id));

for (const level of picked.values()) {
    test(`бот проходит ${level.id} (${level.diff})`, () => {
        const r = game.run(level);
        assert.ok(r.finished && !r.deaths && !r.noclip, `погиб или застрял: x=${r.at}/${level.length}, режим ${r.mode}`);
    });
}

test('бот с включённым сбором монет проходит уровень и берёт монеты', () => {
    const level = official.find(l => l.objects.some(o => o.type === 'coin'));
    if (!level) return;
    const r = game.run(level, true);
    assert.ok(r.finished, `x=${r.at}`);
    assert.ok(r.coins > 0, 'не собрано ни одной монеты');
});

test('симуляция бота не меняет состояние уровня', () => {
    const r = game.probe(official[10]);
    assert.ok(r.same);
    assert.equal(r.used, 0);
});

// Уровни, собранные вручную: группы, которые двигают триггеры
const column = (x, type, from, to, extra = {}) => Array.from({ length: to - from + 1 }, (_, i) => ({ x, y: from + i, type, ...extra }));
const handMade = (name, objects, length = 140) => ({ id: `test_${name}`, name, diff: 'Test', length, objects });

test('бот видит объекты, которые двигает триггер: стена уезжает, шипы приезжают', () => {
    const level = handMade('move', [
        // Стена от пола до потолка пропускает только после триггера
        { x: 20, y: 5, type: 'trig_move', target: 1, dy: 11, dur: 0.6 },
        ...column(50, 'spike', 0, 8, { group: 1 }),
        // Шипы висят под потолком и опускаются на дорогу перед носом
        { x: 66, y: 5, type: 'trig_move', target: 2, dy: -6, dur: 0.8 },
        { x: 84, y: 6, type: 'spike', group: 2 }, { x: 85, y: 6, type: 'spike', group: 2 },
        // Шипы приезжают издалека по горизонтали: по исходному x их рядом нет
        { x: 90, y: 5, type: 'trig_move', target: 3, dx: -40, dur: 0.8 },
        { x: 150, y: 0, type: 'spike', group: 3 }, { x: 151, y: 0, type: 'spike', group: 3 },
        // Орб, увезённый далеко от исходного места, и ряд шипов, который без него не перепрыгнуть
        { x: 100, y: 5, type: 'trig_move', target: 4, dx: -44, dur: 0.5 },
        { x: 175, y: 2, type: 'orb_yellow', group: 4 },
        ...[127, 128, 129, 130, 131, 132, 133, 134, 135].map(x => ({ x, y: 0, type: 'spike' })),
        // Стена, которую выключает триггер, и стена, которая появляется выключенной и не мешает
        { x: 140, y: 5, type: 'trig_toggle', target: 5, value: 0 },
        ...column(160, 'spike', 0, 8, { group: 5 })
    ], 200);
    const r = game.run(level);
    assert.ok(r.finished && !r.deaths, `x=${r.at}, ${r.status}`);
    assert.equal(r.replans, 0, 'прогноз разошёлся с миром');
    assert.equal(r.orbs, 1, 'увезённый орб не использован');
});

test('непроходимое место: бот не зависает, ждёт ограниченное время и сообщает об этом', () => {
    const level = handMade('wall', column(40, 'spike', 0, 8), 90);
    const r = game.run(level);
    assert.ok(r.deaths && !r.finished);
    assert.ok(r.waits > 0 && r.waits < 2000, `ожиданий: ${r.waits}`);
    assert.ok(r.slowest < 150, `самый долгий шаг ${r.slowest.toFixed(0)} мс`);
    assert.match(r.status, /не найден/);
});

test('проверка уровня редактора: проходимый, непроходимый и с недостижимой монетой', () => {
    const open = handMade('v1', [{ x: 30, y: 0, type: 'spike' }, { x: 60, y: 11, type: 'coin' }], 90);
    const a = game.verify(open);
    assert.equal(a.state, 'passable');
    assert.deepEqual([...a.missedCoins], [1]);
    assert.equal(a.gameState, 'MENU', 'проверка изменила состояние игры');
    const b = game.verify(handMade('v2', column(60, 'spike', 0, 8), 90));
    assert.equal(b.state, 'blocked');
    assert.ok(b.x > 50 && b.x < 61, `x=${b.x}`);
});

test('после гибели бот смотрит дальше и проходит ловушку даже с коротким горизонтом', () => {
    const level = official.find(l => l.id === 'off_120');
    game.horizon(4);
    let r;
    for (let attempt = 0; attempt < 3 && !r?.finished; attempt++) r = game.run(level);
    game.horizon(6);
    assert.ok(r.finished, `x=${r.at}`);
});

test('бот собирает монету и использует орб, которые триггер увозит по горизонтали', () => {
    const move = (x, target, dx) => ({ x, y: 9, type: 'trig_move', target, dx, dy: 0, dur: 0.5, ease: 'linear' });
    // Монета и орб записаны далеко впереди и приезжают назад, навстречу игроку
    const coin = game.run(handMade('h1', [move(10, 1, -30), { x: 60, y: 2, type: 'coin', group: 1 }], 80), true);
    assert.ok(coin.finished, `x=${coin.at}`);
    assert.equal(coin.coins, 1, 'увезённая монета не собрана');
    const wall = [];
    for (let x = 45; x <= 53; x++) wall.push({ x, y: 0, type: 'spike' });
    const orb = game.run(handMade('h2', [move(15, 2, -44), { x: 87, y: 1, type: 'orb_red', group: 2 }, ...wall], 80));
    assert.ok(orb.finished, `x=${orb.at}`);
});
