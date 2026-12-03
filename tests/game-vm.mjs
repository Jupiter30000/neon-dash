// Загружает физику и генератор уровней без браузера и ищет прохождение уровня
import fs from 'node:fs';
import vm from 'node:vm';

export function loadGame() {
    const el = () => ({ classList: { add() {}, remove() {} }, style: {} });
    const context = vm.createContext({ document: { getElementById: el } });
    const read = n => fs.readFileSync(new URL(`../src/js/${n}.js`, import.meta.url), 'utf8').replace("'use strict';", '');
    const ranks = read('state').match(/const DEMON_RANKS = \[[\s\S]*?\];/)[0];
    const prelude = `const mhState = { noclip: false, botEnabled: false };
        const userStats = {}; let gameState = 'PLAYING'; ${ranks}
        const playSfx = () => {}; const hideAllScreens = () => {};`;
    const solver = `
    const DT = 1 / 60;

    function prepare(level) {
        const all = JSON.parse(JSON.stringify(level.objects));
        all.forEach((o, i) => { o.id_ = i; o.used = false; });
        // Окно объектов вокруг игрока: физика та же, но не перебирает весь уровень на каждом кадре
        const windows = [];
        const windowAt = x => windows[x | 0] || (windows[x | 0] = all.filter(o => o.x > (x | 0) - 4 && o.x < (x | 0) + 7));
        activeLevel = { ...level, objects: all };
        return { all, windowAt };
    }

    // decide — раз в сколько кадров (1/60 с) можно менять нажатие: проверяем, что не нужна покадровая точность.
    // coins — искать только прохождения, на которых собраны все монеты
    function solve(level, decide, { cap = 400000, coins = false } = {}) {
        const { all, windowAt } = prepare(level);
        const wanted = coins ? all.filter(o => o.type === 'coin') : [];
        const seen = new Set();
        const stack = [{ p: createFreshEntity(), hold: false, dash: false, used: [], f: 0, modes: 1, path: null }];
        let best = 0, nodes = 0;
        while (stack.length && nodes++ < cap) {
            const s = stack.pop();
            const near = windowAt(s.p.x);
            activeLevel.objects = near;
            // Порядок: сначала проверяется «не нажимать» (вершина стека)
            for (const hold of [true, false]) {
                for (const o of near) o.used = false;
                for (const i of s.used) all[i].used = true;
                player = { ...s.p }; dashActive = s.dash && hold;
                if (hold && !s.hold) handleActionPress(true);
                let f = s.f, modes = s.modes;
                for (let k = 0; k < decide && !player.dead && player.x < level.length; k++, f++) {
                    stepEntityPhysics(player, DT, hold);
                    modes |= 1 << PLAYER_MODES.indexOf(player.mode);
                }
                if (player.dead) continue;
                if (wanted.some(c => player.x > c.x + 0.8 && !c.used && !s.used.includes(c.id_))) continue;
                if (player.x > best) best = player.x;
                const path = { hold, prev: s.path };
                // modes — режимы именно найденного пути, а не всех перебранных веток
                if (player.x >= level.length) {
                    const holds = [];
                    for (let n = path; n; n = n.prev) holds.push(n.hold);
                    return { ok: true, nodes, decide, holds: holds.reverse(), frames: f, modes: new Set(PLAYER_MODES.filter((m, i) => modes & (1 << i))) };
                }
                const used = s.used.filter(i => all[i].x > player.x - 4 || all[i].type === 'coin');
                for (const o of near) if (o.used && o.x > player.x - 4 && !used.includes(o.id_)) used.push(o.id_);
                used.sort((a, b) => a - b);
                const key = f + ',' + Math.round(player.x * 4) + ',' + Math.round(player.y * 8) + ',' + Math.round(player.vy * 2) + ',' + player.grav + ',' + player.mode + ',' + (hold ? 1 : 0) + (dashActive ? 1 : 0) + (player.onGround ? 1 : 0) + ',' + used;
                if (seen.has(key)) continue;
                seen.add(key);
                stack.push({ p: player, hold, dash: dashActive, used, f, modes, path });
            }
        }
        const near = level.objects.filter(o => Math.abs(o.x - best) < 8 && !o.type.startsWith('decor') && !o.type.startsWith('neon')).map(o => o.type + '@' + o.x + ',' + o.y);
        return { ok: false, at: Math.round(best), nodes, capped: nodes >= cap, near };
    }

    function ballProbe(level) {
        activeLevel = JSON.parse(JSON.stringify(level));
        player = createFreshEntity(); player.mode = 'ball';
        const step = () => stepEntityPhysics(player, DT, false);
        step();
        const rot = player.rot;
        handleActionPress(true); step();
        const firstStep = player.y;
        let flightFrames = 1;
        while (!player.onGround && flightFrames < 100) { step(); flightFrames++; }
        handleActionPress(true);
        for (let i = 0; i < flightFrames - 4; i++) step();
        handleActionPress(true); // в воздухе, за пару кадров до касания
        let buffered = false;
        for (let i = 0; i < 12; i++) { step(); if (player.grav === -1) buffered = true; }
        return { firstStep, flightFrames, buffered, rolls: player.rot !== rot && player.rot % 90 !== 0 };
    }
    globalThis.api = { levels: generateOfficialLevels(), weekly: typeof WEEKLY_LEVELS === 'undefined' ? [] : WEEKLY_LEVELS, solve, ballProbe, DEMON_RANKS };`;
    // Всё внутри функции: обращения к глобальным именам vm-контекста на порядок медленнее локальных
    const code = ['(() => {', prelude, read('level-format'), read('levels'), read('weekly'), read('physics'), solver, '})();'].join('\n').replace("if (typeof module !== 'undefined') module.exports = LevelFormat;", '');
    vm.runInContext(code, context);
    return context.api;
}
