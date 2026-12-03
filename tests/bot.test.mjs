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
        const mhState = { noclip: false, botEnabled: true, botCoins: false, botHorizon: 4, frameStepper: false, speed: 1 };
        const userStats = {}, DEMON_RANKS = Array.from({ length: 30 }, (_, i) => 'Demon ' + i);
        let gameState = 'MENU', finished = false;
        function playSfx() {}
        const hideAllScreens = () => {}, showToast = () => {}, completeLevel = () => { finished = true; gameState = 'MENU'; };
        ${['level-format', 'levels', 'weekly', 'physics', 'bot', 'loop', 'session', 'rhythm-level'].map(read).join('\n').replace("if (typeof module !== 'undefined') module.exports = LevelFormat;", '')}
        globalThis.api = {
            levels: generateOfficialLevels(), weekly: WEEKLY_LEVELS, rhythm: RHYTHM_LEVEL,
            run(level, coins = false) {
                mhState.botCoins = coins;
                finished = false;
                launchLevel(level);
                let steps = 0, deaths = 0;
                while (!finished && steps < 20000) {
                    physicsStep();
                    steps++;
                    if (player.dead) { deaths = 1; break; }
                }
                return { finished, deaths, at: Math.round(player.x), mode: player.mode, coins: activeLevel.objects.filter(o => o.type === 'coin' && o.used).length, noclip: mhState.noclip };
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
for (const l of [...game.weekly.slice(0, 3), game.rhythm]) picked.set(l.id, l);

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
