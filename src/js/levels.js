'use strict';
// =========================================================
// 3. ГЕНЕРАТОР УРОВНЕЙ: библиотека фрагментов для каждого режима
// Уровень = секции (режим + скорость + роль в темпе) из фрагментов. Все расстояния
// считаются от скорости и от «окна нажатия» w, которое сужается с ростом сложности.
// Проходимость и порядок сложности проверяет tests/levels.test.mjs настоящей физикой.
// =========================================================
function seededRng(seed) {
    let s = (seed * 9301 + 49297) % 233280;
    return () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
    };
}

const LevelBuilder = (() => {
    const THEME_STYLE = {
        city: { blocks: ['block_dark_neon', 'block_metal', 'block_circuit'], decor: ['decor_lamp', 'decor_tech_node', 'neon_beam_v', 'decor_arrow'], glow: '#22d3ee' },
        winter: { blocks: ['block_ice', 'block_1_0', 'block_glass'], decor: ['decor_snowflake', 'decor_tree', 'decor_star', 'decor_crystal'], glow: '#7dd3fc' },
        space: { blocks: ['block_metal', 'block_dark_neon', 'block_glass'], decor: ['decor_planet', 'decor_star', 'decor_ring', 'decor_tech_node'], glow: '#a78bfa' },
        cave: { blocks: ['block_stone', 'block_brick', 'block_crystal'], decor: ['decor_torch', 'decor_crystal', 'decor_chain'], glow: '#fbbf24' },
        sunset: { blocks: ['block_grad_sunset', 'block_brick', 'block_dark_neon'], decor: ['decor_cloud', 'decor_lamp', 'decor_ring'], glow: '#fb7185' },
        ocean: { blocks: ['block_blue_pillar', 'block_glass', 'block_crystal'], decor: ['decor_bubble', 'decor_chain', 'decor_ring'], glow: '#2dd4bf' },
        lava: { blocks: ['block_lava', 'block_stone', 'block_brick'], decor: ['decor_torch', 'decor_gear', 'decor_chain'], glow: '#f97316' },
        matrix: { blocks: ['block_matrix', 'block_circuit', 'block_dark_neon'], decor: ['decor_tech_node', 'neon_beam_v', 'decor_gear', 'contour_line'], glow: '#4ade80' },
        candy: { blocks: ['block_candy', 'block_grad_sunset', 'block_glass'], decor: ['decor_star', 'decor_bubble', 'decor_cloud', 'decor_tree'], glow: '#f472b6' },
        storm: { blocks: ['block_metal', 'block_stone', 'block_blue_pillar'], decor: ['decor_cloud', 'decor_gear', 'neon_beam_v'], glow: '#93c5fd' }
    };
    const SPEED_TYPE = { 0.8: 'speed_slow', 1: 'speed_normal', 1.25: 'speed_fast', 1.5: 'speed_faster', 1.8: 'speed_fastest' };
    const MODES = ['cube', 'ship', 'ball', 'ufo', 'wave', 'spider'];
    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    function makeContext(seed, theme) {
        const rng = seededRng(seed);
        for (let i = 0; i < 4; i++) rng(); // соседние зерна сначала похожи
        const style = THEME_STYLE[theme];
        const c = { objs: [], spots: [], rng, theme, style, x: 14, s: 1, D: 0, block: style.blocks[0] };
        c.int = (a, b) => a + Math.floor(rng() * (b - a + 1));
        c.pick = list => list[Math.floor(rng() * list.length)];
        c.add = (x, y, type, extra) => { c.objs.push({ x: Math.round(x), y, type, ...extra }); };
        c.spikes = (from, n, y = 0, type = y >= 8 ? 'spike_down' : 'spike') => { for (let i = 0; i < n; i++) c.add(from + i, y, type); };
        c.blocks = (from, n, y, type = c.block) => { for (let i = 0; i < n; i++) c.add(from + i, y, type); };
        c.column = (x, from, to, type = c.block) => { for (let y = from; y <= to; y++) c.add(x, y, type); };
        c.coin = (x, y) => c.spots.push({ x: Math.round(x), y: clamp(Math.round(y), 0, 8) });
        c.glow = (x, y, color = style.glow) => c.add(x, y, 'neon_orb_glow', { color });
        // Скорость в клетках/с, длина обычного прыжка куба, окно нажатия и передышка в секундах.
        // У демонов окно и передышка падают скачком: это отдельный класс сложности
        Object.defineProperty(c, 'v', { get: () => 10.8 * c.s });
        Object.defineProperty(c, 'J', { get: () => 7.2 * c.s });
        const curve = (easy, insane, demon, final) => c.D <= 0.62
            ? lerp(easy, insane, c.D / 0.62)
            : lerp(demon, final, clamp((c.D - 0.64) / 0.36, 0, 1));
        Object.defineProperty(c, 'w', { get: () => curve(0.32, 0.13, 0.085, 0.042) });
        Object.defineProperty(c, 'rest', { get: () => curve(0.62, 0.24, 0.1, 0.02) });
        Object.defineProperty(c, 'demon', { get: () => c.D > 0.62 });
        // Сколько шипов подряд можно перепрыгнуть, сохранив окно w
        c.maxSpikes = () => clamp(Math.floor(0.6 * c.v - 0.72 - c.v * c.w) + 1, 1, c.demon ? 12 : 1 + Math.round(c.D * 5));
        return c;
    }

    // ---------- КУБ: каждый фрагмент начинается и заканчивается на земле с обычной гравитацией ----------
    const cube = {
        spikes(c) {
            const n = Math.max(1, c.maxSpikes() - (c.rng() < 0.3 ? 1 : 0)), x = c.x + 2;
            c.spikes(x, n);
            c.coin(x + (n - 1) / 2, 2);
            c.x = x + n + Math.ceil(c.J);
        },
        rhythm(c) {
            const count = c.int(2, 3 + Math.round(c.D * 2));
            let x = c.x + 2;
            for (let i = 0; i < count; i++) {
                const n = clamp(c.maxSpikes() - c.int(1, 2), 1, 4);
                c.spikes(x, n);
                if (i === 1) c.coin(x, 2);
                c.glow(x, 5);
                x += n + Math.ceil(c.J + c.v * (c.w * 0.6 + c.rest * 0.4));
            }
            c.x = x;
        },
        deck(c) {
            const x = c.x + 3, n = clamp(c.maxSpikes() - 2, 1, 4);
            const at = Math.ceil(c.J * 1.1), len = at + n + Math.ceil(c.J * 1.1);
            c.blocks(x, len, 0);
            c.spikes(x + at, n, 1);
            c.coin(x + at, 3);
            c.add(x + 2, 3, 'decor_chain');
            c.x = x + len + Math.ceil(c.J);
        },
        stairs(c) {
            const steps = c.int(2, 3 + (c.D > 0.5 ? 1 : 0)), x = c.x + 3;
            const per = Math.max(4, Math.round(0.56 * c.v));
            const len = clamp(Math.round(c.v * lerp(0.36, 0.14, c.D)), 2, per - 1);
            for (let k = 0; k < steps; k++) {
                c.blocks(x + k * per, len, k);
                if (k < steps - 1) c.spikes(x + k * per + len, per - len);
            }
            c.coin(x + (steps - 1) * per, steps + 1);
            c.x = x + (steps - 1) * per + len + Math.ceil(c.J * 1.4);
        },
        islands(c) {
            const count = c.int(2, 3 + Math.round(c.D * 2)), x = c.x + 3;
            const per = Math.round(c.J * 0.96);
            const len = clamp(Math.round(c.v * lerp(0.34, 0.13, c.D)), 2, per - 2);
            for (let k = 0; k < count; k++) {
                c.blocks(x + k * per, len, 0);
                if (k < count - 1) c.spikes(x + k * per + len, per - len);
                c.glow(x + k * per + 1, 5);
            }
            c.coin(x + per - Math.round((per - len) / 2), 3);
            c.x = x + (count - 1) * per + len + Math.ceil(c.J);
        },
        tower(c) {
            const x = c.x + 3, h = c.D > 0.35 ? 2 : 1;
            c.column(x, 0, h - 1);
            c.column(x + 1, 0, h - 1);
            const n = clamp(Math.round(c.D * 4), 0, 3);
            c.spikes(x + 2, n);
            c.coin(x, h + 2);
            c.x = x + 2 + n + Math.ceil(c.J * 1.4);
        },
        orbChain(c) {
            const k = 1 + Math.floor(c.D * 3.2), jump = c.x + 3;
            const orb = jump + Math.round(c.J * 0.52), per = Math.round(c.J * 0.92);
            for (let i = 0; i < k; i++) c.add(orb + i * per, 2, 'orb_yellow');
            const from = jump + Math.ceil(2.4 * c.s), to = orb + (k - 1) * per + Math.round(c.J * 0.8);
            c.spikes(from, to - from);
            c.coin(orb + (k - 1) * per + c.J * 0.45, 4);
            c.x = to + Math.ceil(c.J * 1.1);
        },
        pinkSteps(c) {
            const k = 1 + Math.round(c.D * 2), jump = c.x + 3;
            const orb = jump + Math.round(c.J * 0.5), per = Math.round(c.J * 0.74);
            for (let i = 0; i < k; i++) c.add(orb + i * per, 2, 'orb_pink');
            const from = jump + Math.ceil(2.4 * c.s), to = orb + (k - 1) * per + Math.round(c.J * 0.66);
            c.spikes(from, to - from);
            c.coin(orb + c.J * 0.36, 3);
            c.x = to + Math.ceil(c.J * 1.1);
        },
        padPit(c) {
            const x = c.x + 3, red = c.rng() < 0.4;
            c.add(x, 0, red ? 'pad_red' : 'pad_yellow');
            const span = (red ? 10.6 : 9) * c.s;
            c.spikes(x + 2, Math.floor(span * lerp(0.55, 0.74, c.D)));
            c.coin(x + span * 0.5, red ? 5 : 4);
            c.add(x + Math.round(span * 0.5), 8, 'decor_chain');
            c.x = x + Math.ceil(span + c.J * 0.8);
        },
        padOrb(c) {
            const x = c.x + 3, first = x + Math.round(7.4 * c.s);
            c.add(x, 0, 'pad_yellow');
            c.add(first, 2, c.D > 0.6 ? 'orb_red' : 'orb_yellow');
            const to = first + Math.round(c.J * (c.D > 0.6 ? 1.05 : 0.8));
            c.spikes(x + 2, to - x - 2);
            c.coin(first + c.J * 0.5, c.D > 0.6 ? 5 : 4);
            c.x = to + Math.ceil(c.J * 1.2);
        },
        ceiling(c) {
            const x = c.x + 3, travel = Math.ceil(c.v * 0.7);
            const n = clamp(c.maxSpikes() - 1, 1, 4);
            const hazard = x + travel + 3, back = hazard + n + Math.ceil(c.J * 1.2);
            c.add(x, 0, 'pad_blue');
            c.add(back, 8, 'pad_blue');
            c.spikes(x + 2, back - x - 1);
            c.spikes(hazard, n, 8);
            for (let i = x; i < back; i += 1) c.add(i, 8, 'neon_beam_h');
            c.coin(hazard + (n - 1) / 2, 6);
            c.x = back + travel + Math.ceil(c.J * 0.6);
        },
        gravity(c) {
            const x = c.x + 2, travel = Math.ceil(c.v * 0.75);
            c.add(x, 2, 'grav_flip');
            let at = x + travel + 2;
            const count = c.int(2, 3);
            for (let i = 0; i < count; i++) {
                const n = clamp(c.maxSpikes() - c.int(1, 2), 1, 4);
                c.spikes(at, n, 8);
                if (i === 1) c.coin(at, 6);
                at += n + Math.ceil(c.J + c.v * (c.w + c.rest * 0.4));
            }
            for (let i = x; i < at; i++) c.add(i, 8, 'neon_beam_h');
            c.spikes(x + travel, at - x - travel - 2);
            c.add(at, 5, 'grav_normal');
            c.x = at + travel + Math.ceil(c.J * 0.6);
        },
        blueOrb(c) {
            const x = c.x + 3, orb = x + Math.round(c.J * 0.5), travel = Math.ceil(c.v * 0.75);
            const back = orb + travel + Math.ceil(c.J * 0.8);
            c.add(orb, 2, 'orb_blue');
            c.add(back, 8, 'pad_blue');
            c.spikes(x + 3, back - x - 3);
            for (let i = orb; i < back; i++) c.add(i, 8, 'neon_beam_h');
            c.coin(back - 3, 8);
            c.x = back + travel + Math.ceil(c.J * 0.6);
        },
        slam(c) {
            const x = c.x + 3, wall = x + Math.round(7.2 * c.s);
            c.add(x, 0, 'pad_yellow');
            c.add(x + Math.round(3.1 * c.s), 3, 'orb_black');
            c.column(wall, 2, 8);
            c.column(wall + 1, 2, 8);
            c.add(wall, 1, 'decor_arrow');
            c.coin(wall + 1, 0);
            c.x = wall + 2 + Math.ceil(c.J * 0.9);
        },
        saws(c) {
            const count = c.int(1, 2 + Math.round(c.D));
            let x = c.x + 3;
            for (let i = 0; i < count; i++) {
                const n = c.D > 0.6 ? 3 : c.D > 0.3 ? 2 : 1;
                c.add(x, 0, n === 1 ? 'saw' : 'saw_small');
                for (let k = 1; k < n; k++) c.add(x + k * 2, 0, 'saw_small');
                if (i === 0) c.coin(x + n - 1, 2);
                x += (n - 1) * 2 + Math.ceil(c.J + c.v * (c.w + c.rest * 0.5));
            }
            c.x = x;
        },
        movingSaw(c) {
            const x = c.x + 5, type = c.pick(['saw_pop', 'saw_drop', 'saw_move']);
            c.add(x, type === 'saw_move' ? 1 : 0, type);
            const n = clamp(Math.round(c.D * 3), 0, 2);
            const next = x + Math.ceil(c.J + c.v * (c.w + 0.1));
            if (n) c.spikes(next, n);
            c.coin(x, 3);
            c.x = next + n + Math.ceil(c.J);
        },
        lift(c) {
            // Секция из шести клеток, выровненная по сетке движения платформ
            const x = Math.ceil((c.x + 6) / 6) * 6;
            for (let i = 0; i < 6; i++) c.add(x + i, 0, 'block_move');
            c.spikes(x - 2, 2);
            const n = clamp(c.maxSpikes() - 2, 1, 3);
            c.spikes(x + 6, n);
            c.coin(x + 3, 2);
            c.x = x + 6 + n + Math.ceil(c.J * 1.2);
        },
        dash(c) {
            const jump = c.x + 3, orb = jump + Math.round(c.J * 0.5), len = Math.round(c.v * lerp(0.8, 1.3, c.D));
            c.add(orb, 2, 'orb_dash');
            c.spikes(jump + 3, orb + len - jump - 3);
            for (let i = orb + 5; i < orb + len; i += 5) c.add(i, 5, 'saw_big');
            for (let i = orb + 1; i < orb + len; i += 3) c.add(i, 1, 'decor_arrow');
            c.coin(orb + len * 0.6, 2);
            c.x = orb + len + Math.ceil(c.J * 1.3);
        }
    };
    // ---------- Приёмы, общие для режимов ----------
    // Рывок: внутри фрагмента скорость на ступень выше
    function surge(c, fn) {
        const speeds = [0.8, 1, 1.25, 1.5, 1.8], base = c.s;
        const fast = speeds[Math.min(4, speeds.indexOf(base) + 1)];
        c.add(c.x + 1, 3, SPEED_TYPE[fast]);
        c.add(c.x + 2, 5, 'trig_shake');
        c.s = fast;
        c.x += Math.ceil(c.v * 0.35) + 2;
        fn(c);
        c.add(c.x, 3, SPEED_TYPE[base]);
        c.s = base;
        c.x += Math.ceil(c.v * 0.3) + 2;
    }
    // Перевёрнутый полёт
    function inverted(c, fn) {
        c.add(c.x + 1, 4, 'grav_flip');
        c.x += Math.ceil(c.v * 0.5);
        fn(c);
        c.add(c.x, 4, 'grav_normal');
        c.x += Math.ceil(c.v * 0.5);
    }
    function shrunk(c, fn) {
        c.add(c.x + 1, 4, 'size_mini');
        c.x += Math.ceil(c.v * 0.4);
        fn(c);
        c.add(c.x, 4, 'size_normal');
        c.x += Math.ceil(c.v * 0.4);
    }

    Object.assign(cube, {
        mini(c) {
            shrunk(c, () => {
                const count = c.int(3, 4);
                let x = c.x + 2;
                for (let i = 0; i < count; i++) {
                    const n = clamp(Math.floor(0.5 * c.v - 0.56 - c.v * c.w) + 1, 1, 6);
                    if (i % 3 === 2) { c.add(x, 0, 'saw_small'); if (n > 2) c.add(x + 2, 0, 'saw_small'); }
                    else c.spikes(x, n);
                    // Низкий потолок: большой куб здесь не пролез бы
                    c.blocks(x - 1, n + 2, 4);
                    if (i === 1) c.coin(x + (n - 1) / 2, 1);
                    x += n + Math.ceil(c.v * (0.57 + c.w * 0.7 + c.rest * 0.5));
                }
                c.x = x;
            });
        },
        highway(c) {
            // Телепорт на верхнюю дорогу над сплошными шипами
            const x = c.x + 4, count = c.int(2, 3);
            c.add(x, 2, 'tp_high');
            let at = x + Math.ceil(c.v * 0.3) + 3;
            for (let i = 0; i < count; i++) {
                const n = clamp(c.maxSpikes() - c.int(0, 1), 1, 5);
                c.spikes(at, n, 6);
                if (i === 1) c.coin(at + (n - 1) / 2, 8);
                at += n + Math.ceil(c.J + c.v * (c.w * 0.8 + c.rest * 0.4));
            }
            c.blocks(x - 1, at - x + 1, 5);
            c.spikes(x + 2, at - x - 3);
            c.add(at - 1, 6, 'tp_low');
            c.x = at + Math.ceil(c.J);
        },
        dashClimb(c) {
            const jump = c.x + 3, orb = jump + Math.round(c.J * 0.5);
            const wall = orb + Math.round(c.v * 0.52);
            c.add(orb, 2, 'orb_dash_up');
            c.column(wall, 0, 3);
            c.column(wall + 1, 0, 3);
            c.spikes(jump + 3, wall - jump - 3);
            // Потолок в шипах: слишком долгое удержание тоже убивает
            c.spikes(orb + Math.round(c.v * (0.72 + c.w)), Math.ceil(c.v * 0.4), 8);
            c.spikes(wall + 2, Math.floor(c.v * 0.3));
            c.coin(wall, 5);
            c.x = wall + 2 + Math.ceil(c.v * 0.9);
        },
        crushers(c) {
            const count = c.int(2, 3);
            let x = c.x + 5;
            for (let i = 0; i < count; i++) {
                const rise = i % 2 === 0;
                c.column(x, 0, 0, rise ? 'block_rise' : 'block_drop');
                const n = clamp(Math.round(c.D * 4) - 1, 0, 3);
                if (n) c.spikes(x + 1, n);
                if (i === 0) c.coin(x, 2);
                c.column(x, 7, 8, 'block_drop');
                x += 1 + n + Math.ceil(c.J + c.v * (c.w + c.rest * 0.6));
            }
            c.x = x;
        },
        orbStorm(c) {
            // Длинная цепь орбов разной силы: каждое нажатие обязательно
            const jump = c.x + 3, count = c.int(4, 6);
            let orb = jump + Math.round(c.J * 0.52);
            for (let i = 0; i < count; i++) {
                const pink = i % 3 === 1;
                c.add(orb, 2, pink ? 'orb_pink' : 'orb_yellow');
                if (i === 2) c.coin(orb + c.J * 0.42, 4);
                if (i % 2) c.add(orb + 1, 7, 'saw_big');
                if (i < count - 1) orb += Math.round(c.J * (pink ? 0.74 : 0.92));
            }
            const to = orb + Math.round(c.J * 0.74);
            c.spikes(jump + Math.ceil(2.4 * c.s), to - jump - Math.ceil(2.4 * c.s));
            c.x = to + Math.ceil(c.J * 1.1);
        },
        pingPong(c) {
            // Батуты гравитации бросают с пола на потолок и обратно, между перелётами — шипы
            const count = 2 + 2 * Math.round(c.D), travel = Math.ceil(c.v * 0.68);
            const n = clamp(c.maxSpikes() - 2, 1, 4);
            const leg = travel + 2 + n + Math.ceil(c.J * 0.7 + c.v * c.w);
            let x = c.x + 3;
            for (let i = 0; i < count; i++) {
                const roof = i % 2 === 1, y = roof ? 8 : 0, other = roof ? 0 : 8;
                c.add(x, y, 'pad_blue');
                c.spikes(x + 2, travel - 2, y);
                c.spikes(x + travel + 3, n, other);
                if (i === 1) c.coin(x + c.v * 0.17, 4);
                x += leg;
            }
            for (let i = c.x; i < x; i++) c.add(i, 8, 'neon_beam_h');
            c.x = x + travel + Math.ceil(c.J * 0.6);
        },
        surge(c) { surge(c, c.rng() < 0.5 ? cube.rhythm : cube.spikes); }
    });

    const CUBE_MIN = { mini: 0.18, highway: 0.2, dashClimb: 0.3, crushers: 0.22, orbStorm: 0.62, pingPong: 0.38, surge: 0.35, tower: 0.12, ceiling: 0.15, gravity: 0.2, blueOrb: 0.2, slam: 0.3, movingSaw: 0.22, lift: 0.1, dash: 0.2, pinkSteps: 0.1 };

    // ---------- ПОЛЁТ (корабль и НЛО): высота коридора 0..8 ----------
    function gates(c, { h, spacing, count, climb, width = 1, tips = false, type }) {
        let x = c.x + 4, b = c.int(1, 7 - h);
        for (let i = 0; i < count; i++) {
            for (let k = 0; k < width; k++) {
                if (b > 0) c.column(x + k, 0, b - 1, type);
                if (b + h <= 8) c.column(x + k, b + h, 8, type);
            }
            if (tips && h >= 4) c.add(x, i % 2 ? b : b + h - 1, i % 2 ? 'spike' : 'spike_down');
            if (i === 1) c.coin(x, b + (h - 1) / 2);
            else c.glow(x + 3, b + 1);
            const lo = Math.max(0, b - climb), hi = Math.min(9 - h, b + climb);
            let next = c.int(lo, hi);
            if (next === b) next = b + climb <= hi && b + 1 <= hi ? hi : lo;
            b = next;
            x += width + spacing;
        }
        c.x = x + 2;
    }

    function tunnel(c, { h, len, per, spikes }) {
        const x = c.x + 3;
        let lo = Math.floor((9 - h) / 2), dir = c.rng() < 0.5 ? 1 : -1, run = c.int(2, 4);
        const lead = 4;
        for (let i = 0; i < len; i++) {
            if (i > lead * 2 && i % per === 0) {
                if (run-- <= 0 || lo + dir < 0 || lo + dir > 9 - h) { dir = -dir; run = c.int(1, 3); }
                lo = clamp(lo + dir, 0, 9 - h);
            }
            // Вход в туннель расширен: игрок может влетать на любой высоте
            const open = Math.max(0, lead - Math.floor(i / 2));
            const floorTop = lo - open, roof = lo + h + open;
            if (floorTop > 0) c.column(x + i, 0, floorTop - 1);
            if (roof <= 8) c.column(x + i, roof, 8);
            if (spikes && open === 0 && i % spikes === 0) {
                if (floorTop > 0 && h > 3) c.add(x + i, floorTop, 'spike_small');
                if (roof <= 8 && h > 3) c.add(x + i, roof - 1, 'spike_small_down');
            }
            if (i === Math.floor(len * 0.6)) c.coin(x + i, lo + (h - 1) / 2);
        }
        c.x = x + len + 2;
    }

    function minefield(c, { spacing, count, rows, type, carpet }) {
        const x = c.x + 4, len = count * spacing;
        if (carpet) {
            c.spikes(x, len, 0);
            c.spikes(x, len, 8);
        }
        let prev = -1;
        for (let i = 0; i < count; i++) {
            let y = c.pick(rows);
            if (y === prev) y = rows[(rows.indexOf(y) + 1) % rows.length];
            prev = y;
            const sx = x + 2 + i * spacing;
            c.add(sx, y, type);
            // Монета с противоположной от пилы стороны
            if (i === 1) c.coin(sx, y >= 4 ? 2 : 6);
        }
        c.x = x + len + 3;
    }

    const flight = (c, base) => Math.max(5, Math.round(c.v * lerp(base[0], base[1], c.D)));
    const ship = {
        gates(c) {
            const spacing = flight(c, [1.05, 0.52]);
            gates(c, { h: c.demon ? 3 : Math.round(lerp(5.4, 3.4, c.D)), spacing, count: c.int(3, 5) + (c.demon ? 1 : 0), climb: clamp(Math.floor(6.5 * (spacing / c.v) ** 2 + 0.6), 1, 4), tips: c.D > 0.25 });
        },
        slabs(c) {
            const spacing = flight(c, [1.1, 0.65]);
            gates(c, { h: Math.round(lerp(5.6, 3, c.D)), spacing, count: c.int(2, 3), climb: clamp(Math.floor(5 * (spacing / c.v) ** 2 + 0.5), 1, 3), width: 3 + Math.round(c.D * 2) });
        },
        tunnel(c) {
            tunnel(c, { h: Math.round(lerp(5.6, 3, c.D)), len: c.int(34, 52), per: Math.max(2, Math.round(c.s * lerp(3.6, 2.4, c.D))), spikes: c.D > 0.3 ? 3 : 0 });
        },
        mines(c) {
            minefield(c, { spacing: flight(c, [0.9, 0.44]), count: c.int(4, 6), rows: [1, 3, 5, 7], type: c.D > 0.55 ? 'saw_big' : 'saw', carpet: c.D > 0.15 });
        },
        orbit(c) {
            minefield(c, { spacing: flight(c, [1.2, 0.7]), count: c.int(3, 4), rows: [3, 4, 5], type: 'saw_move', carpet: true });
        },
        pistons(c) {
            const spacing = flight(c, [1.15, 0.65]);
            let x = Math.ceil((c.x + 4) / 6) * 6 + 2;
            const count = c.int(3, 4), top = c.D > 0.55 ? 5 : 6;
            for (let i = 0; i < count; i++) {
                c.column(x, 0, 1, 'block_move');
                c.column(x, top, 8, 'block_move');
                if (i === 1) c.coin(x, 3);
                x = Math.ceil((x + spacing) / 6) * 6 + 2;
            }
            c.x = x;
        },
        shelves(c) {
            const spacing = flight(c, [1.0, 0.55]), count = c.int(3, 4);
            let x = c.x + 4;
            c.spikes(x, count * (spacing + 5), 0);
            c.spikes(x, count * (spacing + 5), 8);
            for (let i = 0; i < count; i++) {
                const y = i % 2 ? 2 + (c.D > 0.5 ? 1 : 0) : 5 - (c.D > 0.5 ? 1 : 0);
                c.blocks(x, 5, y);
                if (i === 1) c.coin(x + 2, y + 2);
                x += 5 + spacing;
            }
            c.x = x + 2;
        }
    };
    // Колонны с телепортом перед каждой: коридор перескакивает вверх-вниз
    function warp(c, count, h) {
        let x = c.x + 5;
        for (let i = 0; i < count; i++) {
            const high = i % 2 === 0;
            const b = high ? 9 - h - 1 : 1;
            c.add(x, 4, high ? 'tp_high' : 'tp_low');
            const gate = x + Math.ceil(c.v * 0.42);
            c.column(gate, 0, (high ? Math.min(b, 5) : b) - 1);
            c.column(gate, (high ? Math.min(b, 5) : b) + h, 8);
            if (i === 1) c.coin(gate, 2);
            x = gate + Math.ceil(c.v * lerp(0.55, 0.3, c.D));
        }
        c.x = x + 3;
    }
    function crusherHall(c, spacing) {
        const count = c.int(3, 5), gap = c.D > 0.62 ? 3 : 4;
        let x = c.x + 6;
        for (let i = 0; i < count; i++) {
            const low = c.int(1, 7 - gap);
            c.column(x, 0, low - 1, 'block_rise');
            c.column(x, low + gap, 8, 'block_drop');
            if (i === 1) c.coin(x, low + 1);
            x += spacing;
        }
        c.x = x + 2;
    }
    Object.assign(ship, {
        crushers(c) { crusherHall(c, flight(c, [1.1, 0.6])); },
        buzzers(c) { minefield(c, { spacing: flight(c, [1.0, 0.55]), count: c.int(3, 5), rows: [3, 4, 5], type: 'saw_orbit', carpet: true }); },
        inverted(c) { inverted(c, c.rng() < 0.5 ? ship.gates : ship.mines); },
        mini(c) { shrunk(c, c.rng() < 0.5 ? ship.gates : ship.tunnel); },
        warp(c) { warp(c, c.int(3, 4), c.D > 0.62 ? 3 : 4); },
        surge(c) { surge(c, c.rng() < 0.5 ? ship.gates : ship.mines); },
        needle(c) {
            gates(c, { h: 2, spacing: flight(c, [1.0, 0.62]), count: c.int(3, 4), climb: 2 });
        }
    });
    const SHIP_MIN = { orbit: 0.18, pistons: 0.15, shelves: 0.2, crushers: 0.2, buzzers: 0.3, inverted: 0.25, mini: 0.35, warp: 0.4, surge: 0.45, needle: 0.7 };

    const ufo = {
        gates(c) {
            const spacing = flight(c, [1.15, 0.66]);
            gates(c, { h: Math.round(lerp(5.4, 3.2, c.D)), spacing, count: c.int(3, 5), climb: clamp(Math.floor(3.2 * spacing / c.v), 1, 3), tips: c.D > 0.4 });
        },
        fences(c) {
            const spacing = flight(c, [0.85, 0.52]), count = c.int(4, 6), x = c.x + 4;
            c.spikes(x, count * spacing, 0);
            for (let i = 0; i < count; i++) {
                const sx = x + 2 + i * spacing;
                const high = i % 2 === 1;
                if (high) c.column(sx, 5 - (c.D > 0.6 ? 1 : 0), 8);
                else {
                    const top = 1 + Math.round(c.D * 2);
                    c.column(sx, 0, top - 1);
                    c.add(sx, top, 'spike');
                }
                if (i === 2) c.coin(sx, 5);
            }
            c.x = x + count * spacing + 3;
        },
        mines(c) {
            minefield(c, { spacing: flight(c, [0.95, 0.52]), count: c.int(4, 5), rows: [2, 4, 6], type: c.D > 0.7 ? 'saw_big' : 'saw', carpet: true });
        },
        stairs(c) {
            const spacing = flight(c, [0.65, 0.42]), x = c.x + 4;
            const h = Math.round(lerp(5, 3.2, c.D)), top = 8 - h;
            let b = 0, at = x;
            for (let i = 0; i <= top * 2; i++) {
                b = i <= top ? i : top * 2 - i;
                for (let k = 0; k < spacing; k++) {
                    if (b > 0) c.column(at + k, 0, b - 1);
                    if (b + h + 1 <= 8) c.column(at + k, b + h + 1, 8);
                }
                c.add(at + spacing - 2, b, 'spike_small');
                if (i === top) c.coin(at + 2, b + 2);
                at += spacing;
            }
            c.x = at + 3;
        },
        drifters(c) {
            minefield(c, { spacing: flight(c, [1.2, 0.72]), count: c.int(3, 4), rows: [3, 4], type: 'saw_move', carpet: true });
        }
    };
    Object.assign(ufo, {
        crushers(c) { crusherHall(c, flight(c, [1.2, 0.7])); },
        inverted(c) { inverted(c, ufo.gates); },
        mini(c) { shrunk(c, ufo.gates); },
        buzzers(c) { minefield(c, { spacing: flight(c, [1.15, 0.65]), count: c.int(3, 4), rows: [3, 4, 5], type: 'saw_orbit', carpet: true }); },
        warp(c) { warp(c, c.int(3, 4), 4); },
        surge(c) { surge(c, ufo.fences); }
    });
    const UFO_MIN = { drifters: 0.2, stairs: 0.15, crushers: 0.25, inverted: 0.25, mini: 0.2, buzzers: 0.35, warp: 0.4, surge: 0.5 };

    // ---------- ШАР и ПАУК: пары «опасность на полу, затем на потолке» ----------
    // crossing — запас клеток (на скорости 1), который даёт время перелёта в формуле окна
    function pairs(c, { crossing, len, count, hazard, shelf = 0, extra }) {
        const gap = Math.max(shelf ? -2 : -4, Math.round(c.s * (10.8 * c.w - crossing) + 0.72) + (hazard === 'saw' ? 1 : 0));
        // Шару нужно успеть долететь и приземлиться до следующего нажатия
        if (crossing) len = Math.max(len, Math.ceil(c.s * (3.9 + 10.8 * c.w)) + 1 - gap);
        let at = c.x + 4 + Math.ceil(c.s * 2);
        for (let i = 0; i < count * 2; i++) {
            const roof = i % 2 === 1;
            const n = Math.max(1, Math.round(len * clamp(0.3 + c.D * 0.8, 0.3, 1)));
            const y = roof ? (shelf ? shelf : 8) : 0;
            const type = hazard === 'saw' ? 'saw_small' : roof ? 'spike_down' : 'spike';
            const step = hazard === 'saw' ? 2 : 1;
            // Опасности у краёв участка: именно края задают окно нажатия
            for (let k = 0; k < len; k += step) if (k < Math.ceil(n / 2) || k >= len - Math.ceil(n / 2)) c.add(at + k, roof && shelf ? shelf - 1 : y, type);
            if (shelf && roof) c.blocks(at - 1, len + 2, shelf);
            if (i === 1) c.coin(at + len / 2, 0);
            if (i === 2 && !shelf) c.coin(at + len / 2, 8);
            if (extra) extra(at, len, roof);
            at += len + gap;
        }
        c.x = at - gap + Math.ceil(c.J * 1.2);
    }
    const ballRun = c => Math.ceil(c.s * (4.2 + 5 * c.w) + c.v * c.rest * 0.6);
    const ball = {
        flips(c) { pairs(c, { crossing: 3.05, len: ballRun(c), count: c.int(1, 2 + Math.round(c.D)), hazard: 'spike' }); },
        saws(c) { pairs(c, { crossing: 3.05, len: ballRun(c), count: c.int(1, 2), hazard: 'saw' }); },
        pillars(c) {
            pairs(c, {
                crossing: 3.05, len: ballRun(c) + 1, count: 2, hazard: 'spike',
                extra: (at, len, roof) => { c.add(at + 2, 4, roof ? 'decor_tech_node' : 'decor_ring'); c.add(at + len - 2, roof ? 8 : 0, roof ? 'saw' : 'saw'); }
            });
        },
        islands(c) {
            // Островки посередине: шар цепляется за них и пролетает лишь полкоридора
            const len = ballRun(c), x = c.x + 5, count = c.int(2, 3);
            let at = x;
            for (let i = 0; i < count; i++) {
                c.spikes(at + 2, len - 2, 0);
                c.blocks(at, len, 5);
                c.coin(at + len * 0.7, 4);
                at += len + Math.ceil(c.J + c.v * (c.w + c.rest));
            }
            c.x = at;
        },
        greenOrbs(c) {
            const x = c.x + 4, orb = x + 2, travel = Math.ceil(c.v * 0.45);
            const n = 2 + Math.round(c.D * 4);
            c.add(orb, 0, 'orb_blue');
            c.spikes(orb + 3, n, 0);
            const down = orb + Math.max(travel + 1, n + 1);
            c.add(down, 8, 'orb_blue');
            c.spikes(down + 3, n, 8);
            c.coin(down + 1, 7);
            c.x = down + 3 + n + Math.ceil(c.J);
        }
    };
    Object.assign(ball, {
        // Узкие качели: перекаты один за другим без передышки
        rush(c) { pairs(c, { crossing: 3.05, len: Math.ceil(c.s * (4.1 + 4 * c.w)), count: c.int(3, 4), hazard: 'spike' }); },
        buzzers(c) {
            pairs(c, {
                crossing: 3.05, len: ballRun(c) + 2, count: 2, hazard: 'spike',
                extra: (at, len, roof) => { if (!roof) c.add(at + len / 2, 4, 'saw_orbit'); }
            });
        },
        presses(c) {
            // Прессы-перегородки въезжают то снизу, то сверху
            const count = c.int(3, 4), step = Math.ceil(c.s * 4.6 + c.v * (c.w + c.rest * 0.7)) + 2;
            let x = c.x + 6;
            for (let i = 0; i < count; i++) {
                const roof = i % 2 === 1;
                c.column(x, roof ? 6 : 0, roof ? 8 : 2, roof ? 'block_drop' : 'block_rise');
                if (i === 1) c.coin(x, 0);
                x += step;
            }
            c.x = x + Math.ceil(c.J);
        },
        surge(c) { surge(c, ball.flips); }
    });
    const BALL_MIN = { saws: 0.15, pillars: 0.3, greenOrbs: 0.15, islands: 0.1, rush: 0.5, buzzers: 0.35, presses: 0.2, surge: 0.4 };

    const spiderRun = c => Math.ceil(c.s * 2 + c.v * lerp(0.42, 0.08, c.D));
    const spider = {
        blink(c) { pairs(c, { crossing: 0, len: spiderRun(c), count: c.int(2, 3 + Math.round(c.D)), hazard: 'spike' }); },
        sawBlink(c) { pairs(c, { crossing: 0, len: spiderRun(c) + 1, count: c.int(2, 3), hazard: 'saw' }); },
        low(c) { pairs(c, { crossing: 0, len: spiderRun(c) + 2, count: c.int(2, 3), hazard: 'spike', shelf: c.int(4, 6) }); },
        orbs(c) {
            const x = c.x + 4, n = 3 + Math.round(c.D * 3);
            c.add(x + 1, 0, 'orb_spider');
            c.spikes(x + 3, n, 0);
            const down = x + 3 + n + 2;
            c.add(down, 8, 'orb_spider');
            c.spikes(down + 2, n, 8);
            c.coin(down + 1, 0);
            c.x = down + 2 + n + Math.ceil(c.J);
        },
        columns(c) {
            // Блоки разной высоты: паук телепортируется под них
            const len = spiderRun(c) + 2, x = c.x + 5, count = c.int(2, 3);
            let at = x;
            for (let i = 0; i < count; i++) {
                const y = c.int(3, 6);
                c.blocks(at - 1, len + 2, y);
                c.spikes(at + 1, len - 1, 0);
                c.coin(at + len / 2, y - 1);
                at += len + Math.ceil(c.v * (c.w + c.rest) + 4);
            }
            c.x = at;
        }
    };
    Object.assign(spider, {
        rush(c) { pairs(c, { crossing: 0, len: Math.ceil(c.s * 2) + 1, count: c.int(4, 5), hazard: 'spike' }); },
        buzzers(c) {
            pairs(c, {
                crossing: 0, len: spiderRun(c) + 3, count: 2, hazard: 'spike',
                extra: (at, len, roof) => c.add(at + len / 2, 4, 'saw_orbit')
            });
        },
        warp(c) {
            // Телепорт подбрасывает паука в воздух: приземлиться и сразу прыгнуть
            const x = c.x + 5, count = c.int(2, 3);
            let at = x;
            for (let i = 0; i < count; i++) {
                c.add(at, 4, 'tp_high');
                const land = at + Math.ceil(c.v * 0.56);
                const hazard = land + Math.ceil(c.v * (c.w + 0.03)) + 1;
                c.spikes(at + 2, 3, 8);
                c.spikes(hazard, 3, 0);
                if (i === 1) c.coin(hazard + 1, 8);
                const back = hazard + 3 + Math.ceil(c.v * (c.w + c.rest * 0.5)) + 1;
                c.spikes(back, 3, 8);
                at = back + 3 + Math.ceil(c.v * 0.2) + 2;
            }
            c.x = at + Math.ceil(c.J);
        },
        surge(c) { surge(c, spider.blink); }
    });
    const SPIDER_MIN = { sawBlink: 0.15, low: 0.2, columns: 0.1, rush: 0.62, buzzers: 0.35, warp: 0.4, surge: 0.45 };

    // ---------- ВОЛНА: пол и потолок смертельны ----------
    const wave = {
        zigzag(c) {
            tunnel(c, { h: Math.round(lerp(6.2, 3, c.D)), len: c.int(34, 54), per: Math.max(1, Math.round(c.s * lerp(2.2, 1.2, c.D))), spikes: c.D > 0.4 ? 4 : 0 });
        },
        slit(c) {
            tunnel(c, { h: Math.round(lerp(4.6, 2.2, c.D)), len: c.int(22, 36), per: 400, spikes: c.D > 0.25 ? 3 : 0 });
        },
        gates(c) {
            const spacing = flight(c, [0.75, 0.42]);
            gates(c, { h: Math.round(lerp(5.4, 2.6, c.D)), spacing, count: c.int(4, 6), climb: clamp(Math.floor(spacing / c.s * 0.55), 1, 4) });
        },
        saws(c) {
            minefield(c, { spacing: flight(c, [0.8, 0.4]), count: c.int(4, 6), rows: [2, 4, 6], type: c.D > 0.5 ? 'saw_big' : 'saw', carpet: c.D > 0.3 });
        },
        rotor(c) {
            minefield(c, { spacing: flight(c, [1.0, 0.6]), count: c.int(3, 5), rows: [3, 4, 5], type: 'saw_move', carpet: false });
        }
    };
    Object.assign(wave, {
        mini(c) {
            shrunk(c, () => tunnel(c, { h: c.demon ? 3 : 4, len: c.int(24, 38), per: Math.max(1, Math.round(c.s * 1.2)), spikes: 0 }));
        },
        buzzers(c) { minefield(c, { spacing: flight(c, [0.95, 0.55]), count: c.int(3, 5), rows: [2, 4, 6], type: 'saw_orbit', carpet: c.D > 0.6 }); },
        warp(c) { warp(c, c.int(3, 4), c.demon ? 3 : 4); },
        inverted(c) { inverted(c, wave.zigzag); },
        surge(c) { surge(c, wave.zigzag); },
        crushers(c) { crusherHall(c, flight(c, [0.9, 0.55])); }
    });
    const WAVE_MIN = { rotor: 0.2, slit: 0.1, mini: 0.4, buzzers: 0.3, warp: 0.35, inverted: 0.25, surge: 0.45, crushers: 0.2 };

    const LIBRARY = { cube, ship, ufo, ball, spider, wave };
    const MIN_D = { cube: CUBE_MIN, ship: SHIP_MIN, ufo: UFO_MIN, ball: BALL_MIN, spider: SPIDER_MIN, wave: WAVE_MIN };

    function speedFor(D, role, rng) {
        const table = D < 0.15 ? [0.8, 1, 1] : D < 0.4 ? [1, 1, 1.25] : D < 0.62 ? [1, 1.25, 1.25]
            : D < 0.82 ? [1.25, 1.5, 1.5] : [1.5, 1.5, 1.8];
        if (role === 'drop') return table[2];
        if (role === 'rest') return table[0];
        return table[rng() < 0.5 ? 0 : 1];
    }

    // Декор: только в воздухе и только там, где пусто
    function decorate(c, from, to) {
        const taken = new Set(c.objs.filter(o => o.x >= from - 1).map(o => o.x + ':' + o.y));
        for (let x = from + c.int(1, 4); x < to; x += c.int(5, 10)) {
            const y = c.int(3, 9);
            if (taken.has(x + ':' + y)) continue;
            const type = c.pick(c.style.decor);
            c.add(x, y, type);
        }
    }

    // spec: { seed, theme, length, D, sections: [{ mode, role, speed?, pats? }] }
    function build(spec) {
        const c = makeContext(spec.seed, spec.theme);
        const end = spec.length - 30;
        const accent = c.style.glow;
        c.glow(3, 4);
        c.add(6, 2, 'trig_color', { color: accent });
        let mode = 'cube', speed = 1, index = 0;
        const bags = {};
        for (; c.x < end - 30; index++) {
            const sec = spec.sections[index % spec.sections.length];
            // У демонов нет лёгких секций: вступление и передышка остаются демонскими
            const demon = spec.D > 0.62;
            const scale = (demon ? { intro: 0.97, build: 1, drop: 1.04, rest: 0.95 } : { intro: 0.82, build: 0.94, drop: 1.06, rest: 0.7 })[sec.role];
            c.D = clamp(spec.D * scale + (sec.role === 'drop' && !demon ? 0.02 : 0), demon ? 0.64 : 0, demon ? 1 : 0.6);
            const nextSpeed = sec.speed || speedFor(spec.D, sec.role, c.rng);
            c.block = c.style.blocks[index % c.style.blocks.length];
            const start = c.x;
            const checkpoint = { objs: c.objs.length, spots: c.spots.length };
            if (sec.mode !== mode) c.add(start, 2, `portal_${sec.mode}`);
            if (nextSpeed !== speed) c.add(start + 2, 2, SPEED_TYPE[nextSpeed]);
            c.s = nextSpeed;
            c.add(start + 3, 6, 'trig_color', { color: sec.role === 'drop' ? c.pick(['#f43f5e', '#facc15', '#d946ef']) : accent });
            if (sec.role === 'drop') {
                c.add(start + 4, 5, 'trig_pulse');
                c.add(start + 5, 5, 'trig_shake');
                c.add(start + 6, 5, 'trig_zoom', { zoom: 1.06 });
            } else if (sec.role === 'rest') c.add(start + 6, 5, 'trig_zoom', { zoom: 0.96 });
            else c.add(start + 6, 5, 'trig_zoom', { zoom: 1 });
            // Разбег: после смены режима игрок успевает долететь до пола и осмотреться
            c.x = start + Math.ceil(c.v * (demon ? 0.62 : 0.8)) + 5;
            // Демоны меняют режимы чаще
            const size = ({ intro: 70, build: 100, drop: 120, rest: 45 })[sec.role] * Math.max(1, nextSpeed) * (demon ? 0.75 : 1);
            const secEnd = Math.min(end, start + size);
            const lib = LIBRARY[sec.mode];
            const allowed = Object.keys(lib).filter(k => (MIN_D[sec.mode][k] || 0) <= c.D + 0.02);
            let placed = 0;
            for (let guard = 0; guard < 12 && c.x < secEnd; guard++) {
                // Новичкам достаются простые фрагменты, демонам — в основном сложные
                const bag = bags[sec.mode] || (bags[sec.mode] = []);
                let name = sec.pats?.[placed];
                if (!name) {
                    let i = bag.findIndex(n => allowed.includes(n));
                    if (i === -1) {
                        const fresh = c.demon ? allowed.concat(allowed.filter(n => (MIN_D[sec.mode][n] || 0) >= 0.3)) : allowed.slice();
                        while (fresh.length) bag.push(fresh.splice(Math.floor(c.rng() * fresh.length), 1)[0]);
                        i = bag.findIndex(n => allowed.includes(n));
                    }
                    name = bag.splice(i, 1)[0];
                }
                const before = { x: c.x, objs: c.objs.length, spots: c.spots.length };
                lib[name](c);
                // Не влезающий в уровень фрагмент убираем целиком
                if (c.x > end) {
                    c.objs.length = before.objs;
                    c.spots.length = before.spots;
                    c.x = before.x;
                    break;
                }
                placed++;
                c.x += Math.round(c.v * c.rest * 0.4);
            }
            if (!placed) {
                c.objs.length = checkpoint.objs;
                c.spots.length = checkpoint.spots;
                c.x = start;
                break;
            }
            decorate(c, start, c.x);
            mode = sec.mode;
            speed = nextSpeed;
        }

        // Три монеты: по одной из каждой трети собранной части уровня
        const last = c.x;
        const chosen = [];
        for (let k = 0; k < 3; k++) {
            const target = 14 + (last - 14) * (k + 0.2 + c.rng() * 0.6) / 3;
            const spot = c.spots.filter(s => chosen.every(p => Math.abs(p.x - s.x) > 20))
                .sort((a, b) => Math.abs(a.x - target) - Math.abs(b.x - target))[0];
            chosen.push(spot);
        }
        const objects = c.objs.filter(o => !chosen.some(p => p.x === o.x && p.y === o.y));
        for (const p of chosen) objects.push({ x: p.x, y: p.y, type: 'coin' });
        // Финал: скоростной портал назад, фейерверк и арка
        objects.push({ x: last + 2, y: 2, type: 'portal_cube' }, { x: last + 3, y: 2, type: 'speed_normal' }, { x: last + 4, y: 2, type: 'size_normal' });
        objects.push({ x: last + 5, y: 5, type: 'trig_pulse' });
        for (let x = last + 8; x < spec.length - 8; x += 5) objects.push({ x, y: 3 + (x % 4), type: c.pick(c.style.decor) });
        objects.push({ x: spec.length - 6, y: 3, type: 'neon_orb_glow', color: '#facc15' });
        return objects;
    }

    // Порядок режимов и темп официального уровня: разгон, дроп, передышка
    function planSections(seed) {
        const rng = seededRng(seed * 7 + 3);
        for (let i = 0; i < 5; i++) rng();
        const others = MODES.slice(1);
        for (let i = others.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [others[i], others[j]] = [others[j], others[i]];
        }
        const signature = others[0];
        const opening = rng() < 0.75 ? 'cube' : others[4];
        const shapes = [
            ['intro', 'build', 'drop', 'rest', 'build', 'drop', 'rest', 'drop'],
            ['intro', 'build', 'rest', 'build', 'drop', 'build', 'drop', 'rest'],
            ['build', 'drop', 'rest', 'intro', 'build', 'drop', 'build', 'drop'],
            ['intro', 'drop', 'rest', 'build', 'build', 'drop', 'rest', 'drop']
        ];
        const roles = shapes[Math.floor(rng() * shapes.length)];
        const order = [opening, signature, others[1], 'cube', others[2], signature, others[3], 'cube'];
        for (let i = 1; i < order.length; i++) if (order[i] === order[i - 1]) order[i] = others[4];
        return roles.concat(roles).map((role, i) => ({ mode: order[(i + (i >= 8 ? 2 : 0)) % 8], role }));
    }

    return { build, planSections, THEMES: Object.keys(THEME_STYLE), LIBRARY };
})();

// Сложность 0..1 определяет окна нажатий, скорости и ширину коридоров
function difficultyValue(diff, demonRank) {
    if (demonRank) return 0.66 + 0.34 * Math.max(0, DEMON_RANKS.indexOf(demonRank)) / (DEMON_RANKS.length - 1);
    return { Easy: 0.02, Normal: 0.1, Hard: 0.27, Harder: 0.4, Insane: 0.53 }[diff] ?? 0.2;
}

function generateOfficialLevels() {
    const list = [];
    const themes = LevelBuilder.THEMES;
    const make = (meta, seed, length) => {
        const D = difficultyValue(meta.diff, meta.demonRank);
        return { ...meta, length, objects: LevelBuilder.build({ seed, theme: meta.theme, length, D, sections: LevelBuilder.planSections(seed) }) };
    };
    const xmasNames = [
        { name: 'Winter Dash', diff: 'Easy', stars: 2, tier: 'easy', len: 680, theme: 'winter' },
        { name: 'Snowstorm Pulse', diff: 'Normal', stars: 3, tier: 'easy', len: 720, theme: 'storm' },
        { name: 'Candy Cane Clubstep', diff: 'Hard', stars: 5, tier: 'hard', len: 760, theme: 'candy' },
        { name: 'Frostbite Wave', diff: 'Insane', stars: 8, tier: 'hard', len: 820, theme: 'winter' },
        { name: "Santa's Extreme Gift", diff: 'Extreme Demon', stars: 10, tier: 'demon', demonRank: 'Extreme Demon', len: 880, theme: 'candy' }
    ];
    xmasNames.forEach((xl, idx) => {
        const { len, ...meta } = xl;
        list.push(make({ id: `xmas_${idx + 1}`, num: idx + 1, demonRank: null, isXmas: true, ...meta }, 100 + idx * 37, len));
    });

    const baseNames = ['Stereo Madness', 'Back On Track', 'Polargeist', 'Dry Out', 'Base After Base', 'Can’t Let Go', 'Jumper', 'Time Machine', 'Cycles', 'xStep', 'Clutterfunk', 'Theory of Everything', 'Electroman Adventures', 'Clubstep', 'Electrodynamix', 'Hexagon Force', 'Blast Processing', 'TOE 2', 'Geometrical Dominator', 'Deadlocked', 'Fingerdash', 'Dash'];
    for (let i = 0; i < 150; i++) {
        const num = i + 6;
        const title = i < baseNames.length ? baseNames[i] : `Neona Pulse #${i + 1}`;
        let diff = 'Normal', stars = 3, tier = 'easy', demonRank = null;
        if (i % 5 === 1) { diff = 'Hard'; stars = 5; tier = 'hard'; }
        else if (i % 5 === 2) { diff = 'Harder'; stars = 7; tier = 'hard'; }
        else if (i % 5 === 3) { diff = 'Insane'; stars = 9; tier = 'hard'; }
        else if (i % 5 === 4) {
            demonRank = DEMON_RANKS[Math.floor(i / 5) % DEMON_RANKS.length];
            diff = demonRank;
            stars = 10;
            tier = 'demon';
        }
        const theme = themes[(i * 3 + Math.floor(i / 10)) % themes.length];
        const len = 700 + (i % 6) * 40;
        list.push(make({ id: `off_${num}`, num, name: title, diff, demonRank, stars, tier, isXmas: false, theme }, 500 + i * 53, len));
    }
    return list;
}
