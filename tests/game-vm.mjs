// Загружает физику и генератор уровней без браузера и ищет прохождение уровня
import fs from 'node:fs';
import vm from 'node:vm';

export function loadGame() {
    const el = () => ({ classList: { add() {}, remove() {} }, style: {} });
    const context = vm.createContext({ document: { getElementById: el } });
    const read = n => fs.readFileSync(new URL(`../src/js/${n}.js`, import.meta.url), 'utf8').replace("'use strict';", '');
    const prelude = `const mhState = { noclip: false, botEnabled: false };
        const userStats = {}; let gameState = 'PLAYING'; const DEMON_RANKS = Array.from({ length: 30 }, (_, i) => 'Demon ' + i);
        const playSfx = () => {}; const hideAllScreens = () => {};`;
    const solver = `
    // decide — раз в сколько кадров (1/60 с) можно менять нажатие: проверяем, что не нужна покадровая точность
    function solve(level, decide, cap = 300000) {
        const all = JSON.parse(JSON.stringify(level.objects));
        all.forEach((o, i) => { o.id_ = i; o.used = false; });
        // Окно объектов вокруг игрока: физика та же, но не перебирает весь уровень на каждом кадре
        const windows = [];
        const windowAt = x => windows[x | 0] || (windows[x | 0] = all.filter(o => o.x > (x | 0) - 4 && o.x < (x | 0) + 7));
        activeLevel = { ...level, objects: all };
        const seen = new Set();
        const stack = [{ p: createFreshEntity(), hold: false, dash: false, used: [], f: 0, modes: 1 }];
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
                    stepEntityPhysics(player, 1 / 60, hold);
                    modes |= 1 << PLAYER_MODES.indexOf(player.mode);
                }
                if (player.dead) continue;
                if (player.x > best) best = player.x;
                // modes — режимы именно найденного пути, а не всех перебранных веток
                if (player.x >= level.length) return { ok: true, nodes, modes: new Set(PLAYER_MODES.filter((m, i) => modes & (1 << i))) };
                const used = [];
                for (const o of near) if (o.used && Math.abs(o.x - player.x) < 4) used.push(o.id_);
                const key = f + ',' + Math.round(player.y * 8) + ',' + Math.round(player.vy * 2) + ',' + player.grav + ',' + player.mode + ',' + (hold ? 1 : 0) + (dashActive ? 1 : 0) + (player.onGround ? 1 : 0) + ',' + used;
                if (seen.has(key)) continue;
                seen.add(key);
                stack.push({ p: player, hold, dash: dashActive, used, f, modes });
            }
        }
        const near = level.objects.filter(o => Math.abs(o.x - best) < 8).map(o => o.type + '@' + o.x + ',' + o.y);
        return { ok: false, at: Math.round(best), nodes, capped: nodes >= cap, near };
    }
    globalThis.api = { levels: generateOfficialLevels(), solve };`;
    // Всё внутри функции: обращения к глобальным именам vm-контекста на порядок медленнее локальных
    const code = ['(() => {', prelude, read('level-format'), read('levels'), read('physics'), solver, '})();'].join('\n').replace("if (typeof module !== 'undefined') module.exports = LevelFormat;", '');
    vm.runInContext(code, context);
    return context.api;
}
