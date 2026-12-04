'use strict';
// =========================================================
// 3. ОФИЦИАЛЬНЫЕ УРОВНИ: движок авторских сценариев
// Каждый уровень описан своим сценарием (конец файла). Сценарий — это хореография:
// ритм прыжков куба, трасса полёта, чередование перекатов. Генератор проигрывает её
// настоящей физикой и только затем строит препятствия вокруг пройденной траектории,
// оставляя запас на «окно нажатия» w, которое сужается с ростом сложности.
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
        city: { blocks: ['block_dark_neon', 'block_metal', 'block_circuit'], decor: ['decor_lamp', 'decor_tech_node', 'decor_arrow'], glow: '#22d3ee', rain: 'sparks' },
        winter: { blocks: ['block_ice', 'block_1_0', 'block_glass'], decor: ['decor_snowflake', 'decor_tree', 'decor_star'], glow: '#7dd3fc', rain: 'snow' },
        space: { blocks: ['block_metal', 'block_dark_neon', 'block_glass'], decor: ['decor_planet', 'decor_star', 'decor_ring'], glow: '#a78bfa', rain: 'sparks' },
        cave: { blocks: ['block_stone', 'block_brick', 'block_crystal'], decor: ['decor_torch', 'decor_crystal', 'decor_chain'], glow: '#fbbf24', rain: 'embers' },
        sunset: { blocks: ['block_grad_sunset', 'block_brick', 'block_dark_neon'], decor: ['decor_cloud', 'decor_lamp', 'decor_ring'], glow: '#fb7185', rain: 'embers' },
        ocean: { blocks: ['block_blue_pillar', 'block_glass', 'block_crystal'], decor: ['decor_bubble', 'decor_chain', 'decor_ring'], glow: '#2dd4bf', rain: 'rain' },
        lava: { blocks: ['block_lava', 'block_stone', 'block_brick'], decor: ['decor_torch', 'decor_gear', 'decor_chain'], glow: '#f97316', rain: 'embers' },
        matrix: { blocks: ['block_matrix', 'block_circuit', 'block_dark_neon'], decor: ['decor_tech_node', 'decor_gear'], glow: '#4ade80', rain: 'rain' },
        candy: { blocks: ['block_candy', 'block_grad_sunset', 'block_glass'], decor: ['decor_star', 'decor_bubble', 'decor_cloud'], glow: '#f472b6', rain: 'confetti' },
        storm: { blocks: ['block_metal', 'block_stone', 'block_blue_pillar'], decor: ['decor_cloud', 'decor_gear'], glow: '#93c5fd', rain: 'rain' }
    };
    // Палитры сценария: [неон, небо, земля]
    const PALETTES = {
        a: ['#22d3ee', '#0b1d4f', '#0e3a6b'], b: ['#f472b6', '#3b0a45', '#6b1250'], c: ['#4ade80', '#042f1a', '#0a4d2c'], d: ['#facc15', '#3a2a04', '#6b4d08'],
        e: ['#fb923c', '#431407', '#7c2d12'], f: ['#f43f5e', '#3f0612', '#6d0f22'], g: ['#a78bfa', '#1e1050', '#3b2184'], h: ['#38bdf8', '#062a4a', '#0b4a7a'],
        i: ['#2dd4bf', '#032f33', '#0a5258'], j: ['#e879f9', '#34063f', '#621070'], k: ['#a3e635', '#1b2d05', '#35540a'], l: ['#ffffff', '#111318', '#2a2f3a'],
        m: ['#fda4af', '#4a1328', '#80264a'], n: ['#7dd3fc', '#0c2f4f', '#1c5b86'], o: ['#ef4444', '#120202', '#3b0707'], p: ['#818cf8', '#0f0f45', '#25257a'],
        q: ['#fde68a', '#4a2c12', '#7a4a1e'], r: ['#5eead4', '#0a1f2e', '#12455a'], s: ['#c084fc', '#09020f', '#26073d'], t: ['#f9a8d4', '#2d1b4e', '#59327d'],
        u: ['#fcd34d', '#1c0b2b', '#4d1d52'], v: ['#34d399', '#02120d', '#073326'], w: ['#60a5fa', '#020617', '#0f2250'], x: ['#ff6ad5', '#10002b', '#3c096c'],
        y: ['#00f5d4', '#001219', '#005f73'], z: ['#ffbe0b', '#240046', '#5a189a']
    };
    // Стили оформления: куб, полёт (корабль, НЛО, волна), перекаты (шар, паук)
    const STYLES = {
        cube: ['spk', 'alt', 'saw', 'tow', 'pop', 'roof', 'hang', 'press', 'gate', 'mine', 'orbit'],
        flight: ['canyon', 'tunnel', 'steps', 'gates', 'needle', 'ribbon', 'bars', 'crystal', 'spikes', 'doors', 'press', 'pistons', 'rings', 'teeth', 'saws', 'mines', 'giants', 'pendulum', 'drops'],
        flip: ['spk', 'saw', 'pop', 'mid', 'orbit', 'cage', 'rails', 'stal', 'press', 'big']
    };
    const SPEEDS = [0.8, 1, 1.25, 1.5, 1.8];
    const SPEED_TYPE = ['speed_slow', 'speed_normal', 'speed_fast', 'speed_faster', 'speed_fastest'];
    const MODES = { c: 'cube', s: 'ship', u: 'ufo', w: 'wave', b: 'ball', p: 'spider' };
    const APPEAR = { r: 'rise', d: 'drop', f: 'fade', p: 'pop', s: 'slide', t: 'spin', n: 'none' };
    const DT = 1 / 60;
    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    // Всё, что зависит от сложности: окно нажатия, передышка, запас по высоте в полёте
    function tuning(D) {
        const demon = D > 0.62;
        const k = demon ? clamp((D - 0.66) / 0.34, 0, 1) : D / 0.6;
        const curve = (easy, insane, first, last) => demon ? lerp(first, last, k) : lerp(easy, insane, k);
        return {
            D, demon, k,
            win: curve(0.27, 0.15, 0.1, 0.028),
            rest: curve(0.5, 0.2, 0.03, 0),
            slack: curve(1.35, 0.7, 0.5, 0.08),
            shipT: curve(0.95, 0.68, 0.52, 0.34),
            ufoT: curve(0.9, 0.62, 0.44, 0.3),
            leg: curve(3.2, 2.1, 2.2, 1.5),
            maxRun: demon ? 12 : 1 + Math.round(D * 6),
            speed: demon ? 2 + Math.min(1.8, k * 1.9) : D < 0.05 ? 0.5 : D < 0.45 ? 1 : 2
        };
    }

    function speedIndex(t, flags, rng) {
        let base = t.speed;
        if (base % 1) base = Math.floor(base) + (rng() < base % 1 ? 1 : 0);
        if (flags.includes('^')) base += 1;
        if (flags.includes('v')) base -= 1;
        return clamp(base, t.demon ? 2 : 0, t.demon ? 4 : t.D > 0.45 ? 3 : t.D > 0.2 ? 2 : 1);
    }

    // ---------- Контекст сборки и эталонный игрок ----------
    function makeContext(spec) {
        const rng = seededRng(spec.seed);
        for (let i = 0; i < 4; i++) rng();
        const style = THEME_STYLE[spec.theme];
        const c = { spec, rng, style, theme: spec.theme, objs: [], guide: [], cells: new Set(), spots: [], errors: [], x: 12, group: 1, deco: 80, speed: 1, mode: 'cube', gscale: 1, ...tuning(spec.D) };
        c.orbPace = c.demon ? 1 - c.k * 0.3 : 1;
        c.int = (a, b) => a + Math.floor(rng() * (b - a + 1));
        c.pick = list => list[Math.floor(rng() * list.length)];
        c.put = (x, y, type, extra) => {
            const o = { x: Math.round(x), y: Math.round(y), type, ...extra };
            c.objs.push(o);
            return o;
        };
        // Опасности и блоки: одна клетка — один объект
        c.solid = (x, y, type, extra) => {
            const key = x + ',' + y;
            if (y < 0 || y > 11 || c.cells.has(key)) return null;
            c.cells.add(key);
            return c.put(x, y, type, extra);
        };
        return c;
    }

    function newRun(c, x, setup) {
        const ent = Object.assign(createFreshEntity(), { x }, setup);
        return { ent, sim: [], samples: new Map(), hold: false, frames: 0 };
    }

    // Выполняет fn с эталонным игроком на месте настоящего
    function withRun(run, fn) {
        const saved = { activeLevel, player, dashActive, gameState, noclip: mhState.noclip };
        activeLevel = { objects: run.sim };
        player = run.ent;
        gameState = 'PLAYING';
        dashActive = !!run.dash;
        mhState.noclip = false;
        try {
            return fn();
        } finally {
            run.dash = dashActive;
            activeLevel = saved.activeLevel;
            player = saved.player;
            dashActive = saved.dashActive;
            gameState = saved.gameState;
            mhState.noclip = saved.noclip;
        }
    }

    function step(c, run, hold = false) {
        c.guide.push([run.ent.x, hold ? 1 : 0]);
        withRun(run, () => rawPhysics.step(run.ent, DT, hold, true));
        run.frames++;
        const e = run.ent;
        if (e.dead) {
            const hit = run.sim.filter(o => Math.abs(o.x - e.x) < 1.2 && Math.abs(o.y - e.y) < 1.2).map(o => `${o.type}@${o.x},${o.y}`);
            c.errors.push(`эталон погиб: ${c.mode} [${c.token}] x=${e.x.toFixed(1)} y=${e.y.toFixed(1)} vy=${e.vy.toFixed(1)} grav=${e.grav} ${hit.slice(0, 4).join(' ')}`);
            e.dead = false;
        }
        const s = { x: e.x, y: e.y, mini: e.mini, ground: e.onGround, grav: e.grav };
        const k = Math.floor(e.x);
        if (!run.samples.has(k)) run.samples.set(k, []);
        run.samples.get(k).push(s);
        return s;
    }

    function press(run) {
        withRun(run, () => rawPhysics.press(true));
    }

    // Не задевает ли объект эталонную траекторию, если игрок ошибётся по горизонтали на mt клеток
    function clear(c, run, o, mt, vs = 0.02) {
        const type = o.type;
        const moving = type === 'saw_move' || type === 'saw_orbit' || type === 'saw_drop' || type === 'saw_pop' || type === 'block_drop' || type === 'block_rise' || type === 'block_move';
        const reach = mt + (type === 'saw_orbit' ? 3.4 : SAW_RADIUS[type] ? SAW_RADIUS[type] + 0.4 : 1);
        for (let k = Math.floor(o.x - reach); k <= o.x + reach; k++) {
            for (const s of run.samples.get(k) || []) {
                const shifts = moving ? [-mt, -mt / 2, 0, mt / 2, mt] : [0];
                for (const shift of shifts) {
                    const px = s.x + shift;
                    const dx = px - o.x - (moving ? objectOffsetX(o, px) : 0);
                    const dy = s.y - o.y - (moving ? objectOffsetY(o, px) : 0);
                    const adx = Math.max(0, Math.abs(dx) - (moving ? 0.16 : mt));
                    if (type.startsWith('block_')) { if (adx < 0.93 && Math.abs(dy) < 0.97 + vs) return false; }
                    else if (type === 'spike' || type === 'spike_down') { if (adx < 0.37 && Math.abs(dy) < (s.mini ? 0.35 : 0.45) + vs) return false; }
                    else if (type === 'spike_small') { if (adx < 0.31 && dy < 0.16 + vs && dy > -0.56 - vs) return false; }
                    else if (type === 'spike_small_down') { if (adx < 0.31 && dy > -0.16 - vs && dy < 0.56 + vs) return false; }
                    else if (SAW_RADIUS[type]) {
                        const r = SAW_RADIUS[type] + (s.mini ? 0.19 : 0.31) + vs;
                        if (adx * adx + dy * dy < r * r) return false;
                    }
                }
            }
        }
        return true;
    }

    // Ставит объект, только если траектория остаётся проходимой
    function place(c, run, x, y, type, mt, vs, extra) {
        if (y < 0 || y > 8 || c.cells.has(x + ',' + y) || !clear(c, run, { x, y, type }, mt, vs)) return null;
        // Рядом с паучьим орбом блоков нет: паук телепортировался бы на них вместо потолка
        if (type.startsWith('block_') && run.sim.some(o => o.type === 'orb_spider' && Math.abs(o.x - x) < 4)) return null;
        return c.solid(x, y, type, extra);
    }

    function spot(c, s) {
        const x = Math.round(s.x), y = Math.round(s.y);
        if (Math.abs(s.x - x) < 0.5 && Math.abs(s.y - y) < 0.45 && y >= 0 && y <= 8) c.spots.push({ x, y });
    }

    // Триггеры, расставляемые прямо из хореографии
    function effect(c, x, ch) {
        x = Math.round(x);
        const pal = PALETTES[c.spec.pal[c.section % c.spec.pal.length]];
        if (ch === '!') c.put(x, 9, 'trig_flash', { color: pal[0], value: 0.55, dur: 0.4 });
        else if (ch === '@') c.put(x, 10, 'trig_shake', { value: 8 + c.int(0, 6), dur: 0.5 });
        else if (ch === '+') c.put(x, 11, 'trig_zoom', { value: 1.1, dur: 0.6 });
        else if (ch === '-') c.put(x, 11, 'trig_zoom', { value: 0.9, dur: 0.6 });
        else if (ch === '=') c.put(x, 11, 'trig_zoom', { value: 1, dur: 0.6 });
        else if (ch === '~') {
            c.put(x, 9, 'trig_tilt', { value: c.rng() < 0.5 ? -3.5 : 3.5, dur: 0.8 });
            c.put(x + 22, 9, 'trig_tilt', { value: 0, dur: 1 });
        } else if (ch === '%') c.put(x, 10, 'trig_particles', { value: LevelFormat.PARTICLE_KINDS.indexOf(c.style.rain), dur: 3.6 });
        else if (ch === '&') c.put(x, 9, 'trig_beat', { dur: 3.4, color: pal[0] });
        else return false;
        return true;
    }

    // ---------- КУБ: ритм прыжков, орбов, батутов и платформ ----------
    const ORB_OF = { o: 'orb_yellow', k: 'orb_pink', r: 'orb_red' };
    // Добавки к паузе у демонов, секунды
    const OFFBEAT = [0, 0.1, 0, 0.05, 0.15, 0, 0.07];
    const ORB_WAIT = { o: 0.4, k: 0.34, r: 0.5, jump: 0.36 };
    const PAD_OF = { y: 'pad_yellow', Y: 'pad_red', i: 'pad_pink' };

    function cubeSection(c, run, tokens, skin) {
        const v = () => 10.8 * run.ent.speedMult;
        const arcs = [];
        const surfaces = [{ y: 0, up: true, from: run.ent.x, to: Infinity }];
        let platform = null;
        const walk = n => { for (let i = 0; i < n; i++) step(c, run); };
        const land = () => {
            let air = false, apex = null;
            for (let i = 0; i < 200; i++) {
                const s = step(c, run);
                if (!s.ground) { air = true; if (!apex || s.y * s.grav > apex.y * s.grav) apex = s; }
                else if (air || i > 6) break;
            }
            if (apex) spot(c, apex);
        };
        const jump = () => {
            for (let i = 0; i < 6 && !run.ent.onGround && Math.abs(run.ent.vy) < 3; i++) step(c, run);
            press(run);
            step(c, run, true);
        };
        const wait = seconds => walk(Math.round(seconds * 60));
        const orbHere = (type) => {
            const y = clamp(Math.round(run.ent.y), 0, 8);
            const o = c.put(Math.round(run.ent.x + 0.2), y, type);
            run.sim.push(o);
            c.cells.add(o.x + ',' + o.y);
            return o;
        };
        const orb = type => { orbHere(type); jump(); };
        const gate = (type, ahead = 2, y = 2) => { const o = c.put(Math.ceil(run.ent.x) + ahead, y, type); run.sim.push(o); return o; };
        const base = () => platform ? platform.level : 0;
        const endPlatform = (at) => {
            if (!platform) return;
            const end = Math.round(at);
            for (const o of platform.blocks) {
                if (o.x <= end) continue;
                run.sim.splice(run.sim.indexOf(o), 1);
                c.objs.splice(c.objs.indexOf(o), 1);
                c.cells.delete(o.x + ',' + o.y);
            }
            platform.surface.to = end;
            platform = null;
        };
        const openPlatform = (from, level) => {
            const blocks = [];
            for (let x = from; x < from + 110; x++) {
                const o = c.solid(x, level - 1, c.block);
                if (o) { blocks.push(o); run.sim.push(o); }
            }
            const surface = { y: level, up: true, from, to: Infinity };
            surfaces.push(surface);
            platform = { level, blocks, surface, from };
        };
        const dropPlatform = () => {
            if (!platform) return;
            endPlatform(run.ent.x + 2);
            for (let i = 0; i < 40 && (run.ent.onGround && run.ent.y > 0.1); i++) step(c, run);
            land();
        };
        // Прыжок на площадку выше: сначала холостой прогон, чтобы найти место приземления
        const climb = () => {
            const level = Math.min(5, base() + 1);
            if (level === base()) return jump(), land();
            const probe = { ent: { ...run.ent, trail: [] }, sim: run.sim, samples: new Map(), frames: 0, dash: false };
            press(probe);
            let at = null, rose = false, up = false;
            for (let i = 0; i < 90 && at === null; i++) {
                withRun(probe, () => rawPhysics.step(probe.ent, DT, false, true));
                if (probe.ent.vy > 5) up = true;
                if (up && probe.ent.vy < 0) rose = true;
                if (rose && probe.ent.y <= level + 0.45) at = probe.ent.x;
            }
            if (at === null) return jump(), land();
            const old = platform;
            platform = null;
            const from = Math.round(at - 0.2);
            openPlatform(from, level);
            if (old) {
                const next = platform;
                platform = old;
                endPlatform(from - 1);
                platform = next;
            }
            jump();
            land();
        };
        const dress = (from, kind) => arcs.push({ from, to: run.ent.x, kind });

        // У демонов нет передышек: секция начинается почти сразу после портала
        walk(Math.round((c.demon ? 0.14 : 0.35) * 60));
        const start = run.ent.x;
        let beat = 0;
        for (const token of tokens) {
            c.token = token;
            const head = token[0];
            if (effect(c, run.ent.x + 4, head)) continue;
            let pause = c.rest + (Number(token.match(/\d+/)?.[0] || 0)) * 0.1;
            let word = token.replace(/\d+/g, '');
            if (head >= '0' && head <= '9') { wait(Number(token) * (c.demon ? 0.025 : 0.1)); continue; }
            if (c.demon) {
                // Ломаный ритм: паузы между нажатиями разные, поэтому просто держать кнопку нельзя
                pause = c.rest + (Number(token.match(/\d+/)?.[0] || 0)) * 0.03 + OFFBEAT[(beat++ + c.spec.seed) % OFFBEAT.length];
                // Вместо одиночных прыжков — связки с орбами
                if (word === 'j' && c.rng() < 0.2 + c.k * 0.55) word = c.pick(['o', 'ok', 'k', 'ko']);
                else if (word === 'o' && c.rng() < c.k) word = 'ok';
            }
            wait(pause);
            const from = run.ent.x;
            const act = word[0];
            const chain = word.slice(1);
            const orbs = () => {
                let last = 'jump';
                for (const ch of chain) {
                    if (!ORB_OF[ch]) continue;
                    wait(ORB_WAIT[last] * c.orbPace);
                    orb(ORB_OF[ch]);
                    last = ch;
                }
            };
            if (act === 'j' || act === 'w' || act === 'W') {
                jump();
                land();
                dress(from, act === 'w' ? 'saw' : act === 'W' ? 'tow' : null);
            } else if (ORB_OF[act]) {
                jump();
                wait(ORB_WAIT.jump * c.orbPace);
                orb(ORB_OF[act]);
                orbs();
                land();
                dress(from);
            } else if (PAD_OF[head]) {
                gate(PAD_OF[head], 1, run.ent.grav === 1 ? base() : 8);
                for (let i = 0; i < 40 && run.ent.vy * run.ent.grav < 5; i++) step(c, run);
                let last = head === 'Y' ? 'r' : 'o';
                for (const ch of chain) {
                    if (!ORB_OF[ch]) continue;
                    wait(ORB_WAIT[last] + 0.06);
                    orb(ORB_OF[ch]);
                    last = ch;
                }
                land();
                dress(from);
            } else if (head === 'B') {
                dropPlatform();
                gate('pad_yellow', 1, 0);
                for (let i = 0; i < 40 && run.ent.vy < 5; i++) step(c, run);
                wait(0.24);
                orb('orb_black');
                land();
                dress(from);
            } else if (head === 'z') {
                dropPlatform();
                gate('pad_blue', 1, run.ent.grav === 1 ? 0 : 8);
                for (let i = 0; i < 30 && run.ent.grav === (run.ent.y < 4 ? 1 : -1) && run.ent.onGround; i++) step(c, run);
                walk(4);
                land();
                dress(from);
            } else if (head === 'q' || head === 'g' || head === 's') {
                dropPlatform();
                jump();
                wait(head === 'g' ? 0.3 : 0.22);
                orb(head === 'q' ? 'orb_blue' : head === 'g' ? 'orb_green' : 'orb_spider');
                walk(4);
                land();
                dress(from);
            } else if (head === 'U') {
                if (run.ent.grav === 1) climb();
                else { jump(); land(); }
                dress(from);
            } else if (head === 'D') {
                dropPlatform();
                dress(from);
            } else if (head === 'L') {
                // Склон: въезд на площадку без нажатия
                dropPlatform();
                const x = Math.ceil(run.ent.x) + 2;
                const slope = c.solid(x, 0, 'slope_45');
                if (slope) run.sim.push(slope);
                openPlatform(x + 2, 1);
                walk(Math.ceil((x + 4 - run.ent.x) / v() * 60));
            } else if (head === 'h' || head === 'H') {
                jump();
                wait(0.3);
                orbHere(head === 'h' ? 'orb_dash' : 'orb_dash_up');
                press(run);
                const frames = Math.round((head === 'h' ? 0.55 + c.D * 0.35 : 0.22) * 60);
                for (let i = 0; i < frames; i++) spot(c, step(c, run, true));
                run.dash = false;
                land();
                dress(from);
            } else if (head === 'T') {
                // Телепорт на верхнюю дорогу
                dropPlatform();
                const x = Math.ceil(run.ent.x) + 3;
                openPlatform(x - 1, 5);
                gate('tp_high', x - Math.ceil(run.ent.x), 2);
                walk(8);
                land();
                for (let i = 0; i < 30 && !(run.ent.onGround && run.ent.y > 4); i++) step(c, run);
            } else if (head === '>' || head === '<') {
                const i = clamp(SPEEDS.indexOf(run.ent.speedMult) + (head === '>' ? 1 : -1), c.demon ? 2 : 0, 4);
                gate(SPEED_TYPE[i], 1, 3);
                walk(14);
            } else if (head === 'm' || head === 'M') {
                gate(head === 'm' ? 'size_mini' : 'size_normal', 1, 3);
                walk(14);
            } else if (head === '(' || head === ')') {
                // Лунная гравитация триггером: действует в точке пересечения, эталон проходит через неё же
                const o = c.put(Math.ceil(run.ent.x) + 1, 11, 'trig_gravity', { value: head === '(' ? 0.65 : 1 });
                run.sim.push({ ...o, y: 0 });
                c.put(o.x, 9, 'trig_flash', { color: head === '(' ? '#c4b5fd' : '#e2e8f0', value: 0.35, dur: 0.3 });
                c.put(o.x, 3, head === '(' ? 'grav_low' : 'grav_std');
                walk(14);
            } else c.errors.push(`неизвестное слово куба: ${token}`);
        }
        if (run.ent.grav === -1) {
            wait(c.rest);
            const from = run.ent.x;
            gate('pad_blue', 1, 8);
            for (let i = 0; i < 30 && run.ent.onGround; i++) step(c, run);
            land();
            dress(from);
        }
        dropPlatform();
        walk(Math.round((c.demon ? 0.08 : 0.25) * 60));
        dressCube(c, run, surfaces, arcs, skin, start, run.ent.x - (c.demon ? 1 : 2));
        if (c.demon) tighten(c, run, arcs);
        if (surfaces.length > 1) for (const s of surfaces.slice(1)) for (let x = s.from + 1; x < s.to; x += 5) if (s.y > 1) c.put(x, 0, 'deco_pillar', { h: s.y - 1, depth: 0 });
    }

    function dressCube(c, run, surfaces, arcs, skin, start, end) {
        const mt = Math.max(0.12, 10.8 * run.ent.speedMult * c.win / 2);
        const a = Math.floor(start), b = Math.floor(end);
        let usedCeiling = false;
        for (const list of run.samples.values()) if (list.some(s => s.grav === -1)) usedCeiling = true;
        if (usedCeiling) surfaces.push({ y: 8, up: false, from: a, to: b });
        const arcAt = x => arcs.find(r => x >= r.from - 0.5 && x <= r.to + 0.5);
        for (const s of surfaces) {
            const type = s.up ? 'spike' : 'spike_down';
            let line = [];
            const flush = () => {
                if (!line.length) return;
                // Легким уровням оставляем короткие связки шипов
                const extra = s.y === 0 && s.up ? line.length - c.maxRun : 0;
                if (extra > 0) line = line.slice(Math.floor(extra / 2), Math.floor(extra / 2) + c.maxRun);
                const arc = arcAt(line[0]);
                const kind = arc?.kind || (skin === 'alt' ? (arcs.indexOf(arc) % 2 ? 'saw' : null) : skin === 'saw' || skin === 'tow' || skin === 'pop' ? skin : null);
                if (kind === 'saw' && s.y === 0) line.forEach((x, i) => { if (i % 2 === 0) place(c, run, x, 0, 'saw_small', mt - 0.15, 0); });
                else if (kind === 'pop' && s.y === 0) line.forEach((x, i) => { if (!(i % 2 && place(c, run, x, 0, 'saw_pop', mt - 0.15, 0))) place(c, run, x, 0, 'spike', mt, 0); });
                else if (kind === 'tow' && s.y === 0 && line.length > 1) {
                    const mid = line[line.length >> 1];
                    if (place(c, run, mid, 0, c.block, mt, 0.05)) place(c, run, mid, 1, 'spike', mt, 0);
                    for (const x of line) place(c, run, x, 0, 'spike', mt, 0);
                } else for (const x of line) place(c, run, x, s.y, type, mt, 0);
                line = [];
            };
            for (let x = Math.max(a, Math.floor(s.from)); x <= Math.min(b, s.to); x++) {
                const o = { x, y: s.y, type };
                if (!c.cells.has(x + ',' + s.y) && clear(c, run, o, mt, 0)) line.push(x);
                else flush();
            }
            flush();
        }
        const margin = mt + 0.2, vs = 0.2 + c.slack * 0.4;
        if (skin === 'roof') {
            for (let x = a + 2; x < b - 2; x++) {
                for (let y = 3; y <= 8; y++) {
                    if (!clear(c, run, { x, y, type: 'block_dark_neon' }, margin, vs + 0.5)) continue;
                    if (!clear(c, run, { x, y: y + 1, type: 'block_dark_neon' }, margin, vs)) continue;
                    place(c, run, x, y, c.block, margin, vs);
                    if (y < 8 && x % 3 === 0) place(c, run, x, y - 1, 'spike_small_down', margin, vs);
                    break;
                }
            }
        } else if (skin === 'hang') {
            for (let x = a + 4; x < b - 3; x += 3) {
                for (let y = 2; y <= 6; y++) {
                    if (!clear(c, run, { x, y, type: 'spike_down' }, margin, vs + 0.25)) continue;
                    if (place(c, run, x, y, 'spike_down', margin, vs)) c.put(x, y + 1, 'deco_chain', { h: 8 - y, depth: 0 });
                    break;
                }
            }
        } else if (skin === 'press' || skin === 'gate') {
            for (let x = a + 6; x < b - 4; x += 5 + c.int(0, 3)) {
                for (let y = 3; y <= 6; y++) {
                    const type = skin === 'press' ? 'block_drop' : c.block;
                    if (!clear(c, run, { x, y, type }, margin, vs)) continue;
                    for (let k = y; k <= 8; k++) place(c, run, x, k, type, margin, vs);
                    break;
                }
            }
        } else if (skin === 'mine' || skin === 'orbit') {
            for (let x = a + 5; x < b - 4; x += (skin === 'mine' ? 3 : 7) + c.int(0, 3)) {
                const type = skin === 'mine' ? c.pick(['saw_small', 'saw']) : c.pick(['saw_orbit', 'saw_move']);
                for (let tries = 0; tries < 6; tries++) if (place(c, run, x, c.int(2, 7), type, margin, vs)) break;
            }
        }
    }

    // Демоны: зубцы под потолком прижимают дуги прыжков (прыгнуть раньше или позже уже нельзя)
    // и орбы-обманки там, где нажимать не нужно
    function tighten(c, run, arcs) {
        const mt = Math.max(0.08, 10.8 * run.ent.speedMult * c.win / 2);
        const spots = [...run.samples.values()].flat();
        for (const arc of arcs) {
            if (c.rng() > 0.35 + c.k * 0.65) continue;
            const span = arc.to - arc.from;
            for (const part of [0.12, 0.5, 0.86]) {
                const x = Math.round(arc.from + span * part);
                const here = spots.filter(s => Math.abs(s.x - x) < 0.8 && s.grav === 1);
                if (!here.length) continue;
                const top = Math.max(...here.map(s => s.y));
                for (let y = Math.ceil(top + 0.4); y <= Math.min(8, top + 2); y++) {
                    if (!place(c, run, x, y, part === 0.5 && c.rng() < 0.5 ? 'saw_small' : 'spike_down', mt, 0.04)) continue;
                    if (y < 8) c.put(x, y + 1, 'deco_chain', { h: 8 - y, depth: 1 });
                    break;
                }
            }
        }
        // Орб-обманка висит на пути в воздухе: лишнее нажатие рядом с ним уводит с маршрута
        if (c.k < 0.45) return;
        const pressed = c.guide.filter(g => g[1]).map(g => g[0]);
        let last = -99;
        for (const s of spots) {
            if (s.ground || s.x - last < 26 - c.k * 12) continue;
            const reach = 10.8 * run.ent.speedMult * 0.22;
            const x = Math.round(s.x), y = Math.round(s.y);
            if (y < 1 || y > 7 || Math.abs(s.x - x) > 0.3 || c.cells.has(x + ',' + y) || pressed.some(p => p > x - 1.2 - reach && p < x + 1.4)) continue;
            c.cells.add(x + ',' + y);
            c.put(x, y, c.pick(['orb_yellow', 'orb_red', 'orb_black', 'orb_pink']));
            last = x;
        }
    }

    // ---------- ПОЛЁТ: трасса из высот, стены строятся вокруг неё ----------
    function flightSection(c, run, tokens, style) {
        const mode = run.ent.mode;
        const v = 10.8 * run.ent.speedMult;
        const entry = run.ent.x;
        let hold = false, since = 20, y = 3.5;
        const fly = (target, frames) => {
            for (let i = 0; i < frames; i++, since++) {
                const e = run.ent;
                if (mode === 'ship') {
                    if (i % 4 === 0) hold = (target - (e.y + e.vy * 0.26)) * e.grav > 0;
                } else {
                    hold = false;
                    if (since >= 9 && (target - (e.y + e.vy * 0.14)) * e.grav > 0.5 && e.vy * e.grav < 2.5) { press(run); hold = true; since = 0; }
                }
                const s = step(c, run, hold);
                if (i % 9 === 4) spot(c, s);
            }
        };
        // Волна идёт прямыми под 45 градусов до заданной высоты
        const leg = target => {
            const e = run.ent;
            const dir = target > e.y ? 1 : -1;
            hold = dir * e.grav > 0;
            for (let i = 0; i < 120; i++) {
                const s = step(c, run, hold);
                if (i % 7 === 3) spot(c, s);
                // Хотя бы три кадра в одну сторону, если это не уводит в пол или потолок
                const next = s.y + dir * Math.abs(e.vy || 0) * DT;
                if ((s.y - target) * dir >= 0 && (i >= 2 || next > 7.5 || next < 0.5)) break;
            }
        };
        // Волна ломается мгновенно: чтобы на реакцию оставалось время, плечо зигзага растёт вместе со скоростью
        const span = clamp(c.leg * Math.max(1, run.ent.speedMult) * 1.05, 2, 4.2);
        if (mode === 'wave') { leg(5); leg(2); leg(5); leg(2); leg(5); }
        else fly(y, c.demon ? 30 : 62);
        const from = entry + v * (c.demon ? 0.32 : 0.7);
        let previous = run.ent.y;
        for (const token of tokens) {
            if (effect(c, run.ent.x + 5, token[0])) continue;
            if (token === 'm' || token === 'M') {
                const o = c.put(Math.ceil(run.ent.x) + 1, 3, token === 'm' ? 'size_mini' : 'size_normal');
                run.sim.push(o);
                continue;
            }
            for (const ch of token) {
                if (ch < '0' || ch > '9') { c.errors.push(`неизвестная высота: ${token}`); continue; }
                let target = clamp(Number(ch), 1, 7);
                // У демонов каждая точка маршрута требует действия: ровных участков нет
                if (c.demon && mode !== 'wave' && Math.abs(target - previous) < 1.6) {
                    const dir = target >= previous ? 1 : -1;
                    target = previous + dir * 2;
                    if (target < 1.5 || target > 6.5) target = previous - dir * 2;
                }
                previous = target;
                if (mode === 'wave') {
                    const e = run.ent;
                    // Длинные пролёты демонской волны режутся на два поворота: частота нажатий вместо размаха
                    if (c.demon && Math.abs(target - e.y) > span * 1.9) {
                        const mid = (e.y + target) / 2;
                        leg(clamp(mid + (target > e.y ? span : -span) / 2, 1, 7));
                        leg(clamp(mid - (target > e.y ? span : -span) / 2, 1, 7));
                    }
                    if (Math.abs(target - e.y) < span) {
                        const dir = target >= e.y ? 1 : -1;
                        target = e.y + dir * span;
                        if (target < 1 || target > 7) target = e.y - dir * span;
                    }
                    leg(clamp(target, 1, 7));
                } else fly(target, Math.round((mode === 'ship' ? c.shipT : c.ufoT) * 60));
            }
        }
        const to = run.ent.x;
        const tail = Math.round((c.demon ? 0.24 : 0.45) * 60);
        if (mode === 'wave') { const end = run.ent.x + v * (c.demon ? 0.24 : 0.45); while (run.ent.x < end) { leg(clamp(run.ent.y + span * 0.8, 1, 6.5)); leg(clamp(run.ent.y - span * 0.8, 1.5, 7)); } }
        else fly(clamp(run.ent.y, 2, 5), tail);
        carve(c, run, style, mode, from, to);
    }

    function carve(c, run, style, mode, from, to) {
        const v = 10.8 * run.ent.speedMult;
        const mt = Math.max(0.1, v * c.win / 2 * (mode === 'ufo' ? 0.8 : 1));
        // Волна не сглаживает ошибок: запас на реакцию даёт ширина коридора, даже у демонов
        const tight = c.slack * (mode === 'wave' ? 0.95 : mode === 'ufo' ? 0.75 : 1) * (style === 'tunnel' ? 0.55 : 1);
        const base = mode === 'wave' ? Math.max(tight, c.demon ? 0.34 : 0.8) : tight;
        const ramp = v * (c.demon ? 0.5 : 0.8), a = Math.ceil(from), b = Math.floor(to);
        const funnel = x => (c.demon ? 5 : 7) * Math.max(0, 1 - (x - a) / ramp) + (c.demon ? 3 : 5) * Math.max(0, 1 - (b - x) / (v * (c.demon ? 0.18 : 0.3)));
        const bounds = [];
        for (let x = a; x <= b; x++) {
            let lo = 99, hi = -99;
            const reach = 0.95 + mt;
            for (let k = Math.floor(x - reach); k <= x + reach; k++) {
                for (const s of run.samples.get(k) || []) {
                    if (Math.abs(s.x - x) >= reach) continue;
                    lo = Math.min(lo, s.y);
                    hi = Math.max(hi, s.y);
                }
            }
            const slack = base + funnel(x);
            bounds.push({ x, fr: Math.floor(lo - 0.98 - slack), cr: Math.ceil(hi + 0.98 + slack), slack });
        }
        const vs = base * 0.75;
        const put = (x, y, type, extra) => place(c, run, x, y, type, mt, vs, extra);
        const column = (x, from2, to2, type = c.block) => { for (let y = Math.max(0, from2); y <= Math.min(8, to2); y++) put(x, y, type); };
        const lips = (g, every = 1) => {
            if (g.x % every) return;
            if (g.fr >= -1 && g.fr < 7) put(g.x, g.fr + 1, g.fr < 0 ? 'spike' : 'spike_small');
            if (g.cr <= 9 && g.cr > 1) put(g.x, g.cr - 1, g.cr > 8 ? 'spike_down' : 'spike_small_down');
        };
        const carpet = g => { put(g.x, 0, 'spike'); put(g.x, 8, 'spike_down'); };
        const walls = (g, type) => { column(g.x, 0, g.fr, type); column(g.x, g.cr, 8, type); };
        // Сплошная кромка без дыр: тянется до соседней высоты
        const ribbon = (i, type = c.block) => {
            const g = bounds[i], p = bounds[i - 1] || g, n = bounds[i + 1] || g;
            if (g.fr >= 0) column(g.x, Math.max(0, Math.min(g.fr, p.fr, n.fr)), g.fr, type);
            if (g.cr <= 8) column(g.x, g.cr, Math.min(8, Math.max(g.cr, p.cr, n.cr)), type);
        };
        const P = Math.max(4, Math.round(v * (mode === 'ship' ? 0.5 : 0.46) * (1.25 - c.D * 0.4)));
        const scatter = (types, every, rows = [0, 8]) => {
            for (let x = a + 4; x < b - 2; x += every) for (let t = 0; t < 7; t++) if (put(x + c.int(0, 1), c.int(rows[0], rows[1]), c.pick(types))) break;
        };
        bounds.forEach((g, i) => {
            const m = (g.x - a) % P;
            if (style === 'canyon' || style === 'tunnel') { walls(g); lips(g, 2); }
            else if (style === 'steps') {
                const group = bounds.slice(i - (g.x % 3), i - (g.x % 3) + 3).filter(Boolean);
                column(g.x, 0, Math.min(...group.map(h => h.fr)));
                column(g.x, Math.max(...group.map(h => h.cr)), 8);
                if (g.x % 3 === 1) lips(g);
            } else if (style === 'gates') {
                if (m < 2) { walls(g); lips(g); } else carpet(g);
            } else if (style === 'needle') {
                if (m === 0) {
                    const side = ((g.x - a) / P) % 3;
                    if (side !== 1) { column(g.x, 0, g.fr); put(g.x, g.fr + 1, 'spike'); }
                    if (side !== 0) { column(g.x, g.cr, 8); put(g.x, g.cr - 1, 'spike_down'); }
                } else carpet(g);
            } else if (style === 'ribbon') { ribbon(i, 'block_glass'); carpet(g); lips(g, 3); }
            else if (style === 'bars') {
                ribbon(i);
                if (m < P * 0.65) { column(g.x, g.fr - 1, g.fr); column(g.x, g.cr, g.cr + 1); }
                carpet(g);
            } else if (style === 'crystal') {
                for (let y = 0; y <= 8; y++) if ((y <= g.fr || y >= g.cr) && ((g.x + y) % 2 === 0 || y === g.fr || y === g.cr)) put(g.x, y, 'block_crystal');
                lips(g, 4);
            } else if (style === 'spikes') {
                carpet(g);
                for (let y = 1; y <= 7; y++) if ((g.x * 3 + y * 5) % 7 === 0 && (y <= g.fr + 1 || y >= g.cr - 1)) put(g.x, y, y > (g.fr + g.cr) / 2 ? 'spike_down' : 'spike');
                lips(g, 3);
            } else if (style === 'doors') {
                ribbon(i); carpet(g);
                const group = c.group + Math.floor((g.x - a) / P);
                if (m < 2 && g.cr <= 7 && funnel(g.x) === 0 && group <= 80) {
                    const lift = 3;
                    for (let y = g.cr; y <= 8; y++) {
                        if (!clear(c, run, { x: g.x, y, type: c.block }, mt, vs)) continue;
                        // Верхняя створка поставлена выше и опускается триггером до подлёта
                        if (y + lift <= 11 && !c.cells.has(g.x + ',' + y)) { c.cells.add(g.x + ',' + y); c.put(g.x, y + lift, 'block_metal', { group }); }
                    }
                    column(g.x, 0, g.fr);
                    if (m === 0) c.put(Math.max(0, g.x - 17), 11, 'trig_move', { target: group, dy: -lift, dur: 0.75, ease: g.x % 2 ? 'bounce' : 'backInOut' });
                }
            } else if (style === 'press') {
                carpet(g);
                if (m < 2) { column(g.x, 0, g.fr, 'block_rise'); column(g.x, g.cr, 8, 'block_drop'); }
            } else if (style === 'pistons') {
                carpet(g);
                if (Math.floor(g.x / 6) % 2 === 0) { column(g.x, 0, g.fr - 0, 'block_move'); column(g.x, g.cr, 8, 'block_move'); }
            } else if (style === 'rings') {
                carpet(g);
                if (m < 3) {
                    const out = m === 1 ? 0 : 1;
                    for (let k = 0; k < 4; k += 2) { put(g.x, g.fr + 1 - out - k, 'saw_small'); put(g.x, g.cr - 1 + out + k, 'saw_small'); }
                    if (m === 1) { column(g.x, 0, g.fr - 3); column(g.x, g.cr + 3, 8); }
                }
            } else if (style === 'teeth') {
                column(g.x, 0, Math.min(g.fr, g.x % 4 < 2 ? 8 : g.fr - 2));
                column(g.x, Math.max(g.cr, g.x % 4 >= 2 ? 0 : g.cr + 2), 8);
                lips(g);
            } else if (style === 'saws') {
                carpet(g);
                if (g.x % 3 === 0) {
                    for (let y = g.fr; y > g.fr - 2; y--) if (put(g.x, y + 1, 'saw')) break;
                    for (let y = g.cr; y < g.cr + 2; y++) if (put(g.x, y - 1, 'saw')) break;
                }
            } else carpet(g);
        });
        // У демонов коридор закрыт на всём протяжении: между воротами и пилами тоже нет свободного неба
        if (c.demon) {
            // НЛО прыгает дугами и не может лететь ровно: ему оставляется клетка сверху
            const extra = Math.round(lerp(1.6, 0, c.k));
            const roof = extra + (mode === 'ufo' ? 1 : 0);
            bounds.forEach((g, i) => {
                if (funnel(g.x) > 1.5) return;
                const p = bounds[i - 1] || g, n = bounds[i + 1] || g;
                const lo = g.fr - extra, hi = g.cr + roof;
                if (lo >= 0) column(g.x, Math.max(0, Math.min(lo, p.fr - extra, n.fr - extra)), lo);
                if (hi <= 8) column(g.x, hi, Math.min(8, Math.max(hi, p.cr + roof, n.cr + roof)));
                if (g.x % 3 === 0) {
                    if (lo >= -1 && lo < 7) put(g.x, lo + 1, 'spike_small');
                    if (hi <= 9 && hi > 1) put(g.x, hi - 1, 'spike_small_down');
                }
            });
        }
        // Дыры в одну-две клетки внутри стен читаются как проход: закладываются
        if (c.demon) {
            const blocks = new Set(c.objs.filter(o => o.type.startsWith('block_')).map(o => o.x + ',' + o.y));
            const has = (x, y) => y < 0 || y > 8 || blocks.has(x + ',' + y);
            for (let x = a; x <= b; x++) for (let y = 0; y <= 8; y++) {
                if (has(x, y) || !has(x, y - 1) || !(has(x, y + 1) || (!c.cells.has(x + ',' + (y + 1)) && has(x, y + 2)))) continue;
                if ((y > 0 && y < 8) && put(x, y, c.block)) blocks.add(x + ',' + y);
            }
        }
        if (style === 'mines') scatter(['saw', 'saw_small', 'saw'], 2);
        else if (style === 'giants') scatter(['saw_big'], 3);
        else if (style === 'pendulum') { scatter(['saw_move', 'saw_orbit'], Math.max(3, P - 2), [2, 6]); scatter(['saw_small'], 4); }
        else if (style === 'drops') { scatter(['saw_drop', 'saw_pop'], 3, [0, 7]); }
        else if (style === 'bars' || style === 'ribbon') scatter(['saw_small'], P);
        if (style === 'doors') c.group = Math.min(81, c.group + Math.ceil((b - a) / P) + 1);
    }

    // ---------- ШАР и ПАУК: чередование поверхностей ----------
    const SHELF = { v: 5, w: 6, x: 7 };
    function flipSection(c, run, tokens, skin) {
        const mode = run.ent.mode;
        const v = 10.8 * run.ent.speedMult;
        const walk = n => { for (let i = 0; i < n; i++) { const s = step(c, run); if (i % 5 === 2) spot(c, s); } };
        const surfaces = [{ y: 0, up: true }, { y: 8, up: false }];
        walk(Math.round((c.demon ? 0.3 : 0.62) * 60));
        const start = run.ent.x;
        let shelf = 0;
        const flip = (kind, units) => {
            const seconds = (mode === 'ball' ? 0.37 / Math.sqrt(run.ent.gscale) : 0.17) + c.win * 1.25 + c.rest * 0.5 + units * (c.demon ? 0.07 - c.k * 0.045 : 0.07);
            if (kind === 'p') {
                const o = c.put(Math.ceil(run.ent.x) + 1, run.ent.grav === 1 ? 0 : Math.round(run.ent.y), 'pad_blue');
                run.sim.push(o); c.cells.add(o.x + ',' + o.y);
                const grav = run.ent.grav;
                for (let i = 0; i < 30 && run.ent.grav === grav; i++) step(c, run);
            } else if (kind === 'q') {
                // Голубой орб в воздухе: перекат, обрыв и перекат обратно
                press(run); step(c, run, true);
                walk(mode === 'ball' ? 9 : 2);
                const o = c.put(Math.round(run.ent.x + 0.2), clamp(Math.round(run.ent.y), 0, 8), mode === 'ball' ? 'orb_blue' : 'orb_spider');
                run.sim.push(o); c.cells.add(o.x + ',' + o.y);
                press(run); step(c, run, true);
            } else { press(run); step(c, run, true); }
            walk(Math.round(seconds * 60));
        };
        for (const token of tokens) {
            c.token = token;
            if (effect(c, run.ent.x + 4, token[0])) continue;
            let kind = '';
            for (const ch of token) {
                if (SHELF[ch]) { shelf = SHELF[ch]; continue; }
                if (ch === 'p' || ch === 'q') { kind = ch; continue; }
                if (ch < '0' || ch > '9') { c.errors.push(`неизвестный перекат: ${token}`); continue; }
                if (shelf && run.ent.grav === 1) {
                    // Полка вместо потолка на время этой фазы и обратного переката
                    const from = Math.floor(run.ent.x) - 1;
                    const len = Math.ceil(v * (0.45 + c.win * 1.25 + c.rest * 0.5 + Number(ch) * 0.07)) + 2;
                    for (let x = from; x <= from + len; x++) { const o = c.solid(x, shelf, c.block); if (o) run.sim.push(o); }
                    surfaces.push({ y: shelf - 1, up: false, from, to: from + len });
                    shelf = 0;
                }
                flip(kind, Number(ch));
                kind = '';
            }
        }
        if (run.ent.grav === -1) flip('', 1);
        walk(Math.round((c.demon ? 0.08 : 0.2) * 60));
        const end = run.ent.x - (c.demon ? 0 : 1);
        const mt = Math.max(0.1, v * c.win / 2);
        const a = Math.floor(start), b = Math.floor(end);
        for (const s of surfaces) {
            const type = s.up ? 'spike' : 'spike_down';
            for (let x = Math.max(a, s.from || 0); x <= Math.min(b, s.to || Infinity); x++) {
                if (skin === 'saw') { if (x % 2 === 0) place(c, run, x, s.y, 'saw_small', Math.max(0, mt - 0.15), 0); }
                else if (skin === 'pop' && x % 4 === 0 && s.y === 0 && place(c, run, x, 0, 'saw_pop', mt - 0.1, 0)) continue;
                else place(c, run, x, s.y, type, mt, 0.02);
            }
        }
        const margin = mt + 0.15, vs = 0.18 + c.slack * 0.35;
        const every = (n, fn) => { for (let x = a + 3; x < b - 1; x += n + c.int(0, 1)) fn(x); };
        if (skin === 'mid') every(3, x => { for (let t = 0; t < 4; t++) if (place(c, run, x, c.int(2, 6), c.pick(['saw', 'saw_small']), margin, vs)) break; });
        else if (skin === 'orbit') every(6, x => { for (let t = 0; t < 4; t++) if (place(c, run, x, c.int(3, 5), 'saw_orbit', margin, vs)) break; });
        else if (skin === 'cage') for (let x = a + 2; x < b; x++) for (let y = 2; y <= 6; y++) { if ((x + y) % 2 === 0) place(c, run, x, y, c.block, margin, vs); }
        else if (skin === 'rails') for (let x = a + 2; x < b; x++) { if (x % 9 < 6) place(c, run, x, 3 + (Math.floor(x / 9) % 3), c.block, margin, vs); }
        else if (skin === 'stal' || skin === 'press') every(4, x => {
            const up = c.rng() < 0.5;
            const depth = c.int(2, 4);
            for (let k = 0; k < depth; k++) {
                const type = skin === 'press' ? (up ? 'block_rise' : 'block_drop') : c.block;
                if (!place(c, run, x, up ? k : 8 - k, type, margin, vs)) break;
            }
        });
        else if (skin === 'big') every(5, x => { for (let t = 0; t < 4; t++) if (place(c, run, x, c.int(2, 6), 'saw_big', margin, vs)) break; });
    }

    // ---------- Декор секции ----------
    const MOTIFS = {
        bars: (c, x, add) => { add(x, c.int(2, 10), 'deco_bar', { w: c.int(3, 11), depth: c.int(0, 1) }); add(x + 3, c.int(1, 9), 'deco_bar', { w: c.int(2, 6), depth: 2 }); return c.int(5, 8); },
        blocks: (c, x, add) => { add(x, c.int(1, 7), 'deco_block', { w: c.int(2, 5), h: c.int(1, 4), depth: c.int(1, 2) }); add(x + 2, c.int(7, 10), 'deco_block', { w: c.int(1, 3), h: 1, depth: 0 }); return c.int(5, 8); },
        pillars: (c, x, add) => { add(x, 0, 'deco_pillar', { h: c.int(3, 9), depth: c.int(1, 2) }); add(x + c.int(2, 3), 0, 'deco_pillar', { h: c.int(2, 6), depth: 2 }); return c.int(6, 9); },
        chains: (c, x, add) => { const h = c.int(2, 5); add(x, 11 - h, 'deco_chain', { h, depth: c.int(0, 1) }); add(x + 2, 7, 'deco_chain', { h: 4, depth: 2 }); return c.int(4, 7); },
        windows: (c, x, add) => { add(x, c.int(0, 2), 'deco_window', { w: c.int(3, 6), h: c.int(3, 8), depth: 2 }); return c.int(6, 9); },
        rings: (c, x, add) => { add(x, c.int(2, 8), 'deco_ring', { w: c.int(1, 4), depth: c.int(1, 2) }); return c.int(6, 10); },
        arches: (c, x, add) => { add(x, 0, 'deco_arch', { w: c.int(6, 10), h: c.int(6, 10), depth: 1 }); return c.int(10, 14); },
        rays: (c, x, add) => { add(x, 0, 'deco_ray', { w: c.int(1, 3), h: 11, depth: c.int(1, 2) }); return c.int(6, 11); },
        cables: (c, x, add) => { add(x, c.int(7, 10), 'deco_cable', { w: c.int(6, 12), depth: c.int(0, 1) }); return c.int(6, 9); },
        hexes: (c, x, add) => { add(x, c.int(1, 8), 'deco_hex', { w: c.int(1, 3), depth: c.int(1, 2) }); add(x + 2, c.int(3, 10), 'deco_hex', { w: 1, depth: 0 }); return c.int(5, 8); },
        eq: (c, x, add) => { add(x, 0, 'deco_eq', { w: c.int(5, 10), h: c.int(2, 5), depth: 2 }); return c.int(8, 12); },
        crystals: (c, x, add) => { add(x, 0, 'deco_crystal', { h: c.int(2, 6), depth: c.int(1, 2) }); add(x + 3, c.int(8, 9), 'deco_crystal', { h: 2, depth: 1 }); return c.int(5, 9); },
        girders: (c, x, add) => { add(x, c.int(5, 10), 'deco_girder', { w: c.int(4, 9), depth: c.int(0, 1) }); add(x + 1, 0, 'deco_girder', { w: c.int(2, 4), depth: 2 }); return c.int(7, 10); }
    };

    function decorate(c, from, to, pal) {
        const add = (x, y, type, extra) => { if (x < to + 4) c.put(x, y, type, { color: c.rng() < 0.7 ? pal[0] : c.alt, ...extra }); };
        for (const motif of c.spec.motifs) for (let x = from + c.int(0, 4); x < to; x += MOTIFS[motif](c, x, add));
        for (let x = from + 1; x < to; x += c.int(6, 9)) add(x, 0, 'deco_strip', { w: c.int(3, 7), depth: 0 });
        for (let x = from + 2; x < to; x += c.int(9, 13)) add(x, 11, 'deco_bar', { w: c.int(6, 10), depth: 0 });
        for (let x = from + c.int(2, 6); x < to; x += c.int(8, 13)) {
            const y = c.int(5, 10);
            if (!c.cells.has(x + ',' + y)) c.put(x, y, c.pick(c.style.decor));
        }
        for (let x = from + c.int(3, 9); x < to; x += c.int(14, 22)) c.put(x, c.int(3, 8), 'neon_orb_glow', { color: pal[0] });
    }

    // Многослойная архитектура: ступени горизонтальных неоновых блоков, башни, фермы и свечение на дальних планах.
    // Своя случайность: убранство не меняет геометрию уровня. Всё лежит в слоях декора и рисуется под препятствиями
    function layers(c, from, to, pal, index) {
        const rng = seededRng(c.spec.seed * 31 + index * 977 + 5);
        for (let i = 0; i < 4; i++) rng();
        const int = (a, b) => a + Math.floor(rng() * (b - a + 1));
        const tone = () => rng() < 0.65 ? pal[0] : c.alt;
        const add = (x, y, type, extra) => { if (x < to + 4) c.put(x, y, type, { color: tone(), ...extra }); };
        // Лесенки из горизонтальных блоков
        for (let x = from + int(0, 3); x < to; x += int(9, 13)) {
            const y = int(1, 7), dir = rng() < 0.5 ? 1 : -1;
            add(x, y, 'deco_block', { w: int(3, 6), h: 1, depth: 2 });
            add(x + int(2, 3), y + dir, 'deco_block', { w: int(2, 4), h: 1, depth: 1 });
            if (rng() < 0.6) add(x + int(4, 6), y + dir * 2, 'deco_bar', { w: int(2, 5), depth: 2 });
        }
        // Башни на горизонте
        for (let x = from + int(2, 7); x < to; x += int(13, 18)) {
            const h = int(2, 5);
            add(x, 0, 'deco_block', { w: int(2, 4), h, depth: 2 });
            add(x + 1, h, 'deco_block', { w: 1, h: int(1, 3), depth: 2 });
        }
        // Потолочные фермы и длинные неоновые балки
        for (let x = from + int(1, 6); x < to; x += int(12, 17)) add(x, int(9, 10), 'deco_girder', { w: int(5, 9), depth: 1 });
        for (let x = from + int(4, 10); x < to; x += int(11, 16)) add(x, int(2, 9), 'deco_bar', { w: int(6, 12), depth: 1 });
        // Пятна света в глубине
        for (let x = from + int(5, 12); x < to; x += int(17, 25)) add(x, int(2, 8), 'neon_orb_glow', { depth: 2 });
    }

    // Триггеры секции: смена палитры, появление объектов, камера и «фишки» уровня.
    // Номера групп: 1–80 — створки на пути, 81–99 — декоративные конструкции (по кругу не используются)
    function direct(c, section, from, to) {
        const { spec } = c;
        const pal = PALETTES[spec.pal[section.index % spec.pal.length]];
        const drop = section.flags.includes('!') || section.flags.includes('*');
        const star = section.flags.includes('*');
        const x = Math.round(from), len = Math.round(to - from);
        const sec = cells => Math.round(cells / 10.8 * 100) / 100;
        const rain = LevelFormat.PARTICLE_KINDS.indexOf(c.style.rain);
        c.put(x, 11, 'trig_color', { color: pal[0], dur: 1.3 });
        c.put(x, 10, 'trig_bg', { color: pal[1], dur: 1.7 });
        c.put(x, 9, 'trig_ground', { color: pal[2], dur: 1.1 });
        c.put(x + 1, 11, 'trig_appear', { value: LevelFormat.APPEAR_STYLES.indexOf(APPEAR[spec.appear[section.index % spec.appear.length]]) });
        const flying = section.mode === 'ship' || section.mode === 'wave' || section.mode === 'ufo';
        c.put(x + 2, 10, 'trig_zoom', { value: drop ? (flying ? 1 : 1.07) : flying ? 0.93 : section.mode === 'cube' ? 1 : 0.96, dur: 1 });
        const has = ch => spec.fx.includes(ch);
        if (drop) {
            c.put(x + 3, 9, 'trig_flash', { color: pal[0], value: 0.5, dur: 0.5 });
            c.put(x + 3, 10, 'trig_shake', { value: 7 + Math.round(c.D * 7), dur: 0.35 });
            c.put(x + 4, 11, 'trig_beat', { dur: Math.min(10, sec(Math.max(10, len - 8))), color: pal[0] });
            if (has('P') || star) c.put(x + 5, 9, 'trig_particles', { value: rain, dur: Math.min(10, sec(Math.max(10, len - 6))) });
        } else if (has('B') && section.index % 2) c.put(x + 4, 11, 'trig_pulse', { color: pal[0], value: 0.7, dur: 1.5 });
        if (has('T') && (drop || section.index % 3 === 2)) {
            c.put(x + 6, 9, 'trig_tilt', { value: section.index % 2 ? -2.6 : 2.6, dur: 1.3 });
            c.put(x + len - 10, 9, 'trig_tilt', { value: 0, dur: 0.8 });
        }
        if (has('C') && section.index % 2 === 0) {
            c.put(x + 8, 10, 'trig_camera', { dy: section.index % 4 ? -1 : 1.4, dur: 1.1, ease: 'sineInOut' });
            c.put(x + len - 12, 10, 'trig_camera', { dy: 0, dur: 0.9, ease: 'sineInOut' });
        }
        const decoGroup = () => (c.deco < 99 ? ++c.deco : 0);
        if ((has('M') && section.index % 2 === 0) || star) {
            // Декоративные фермы: одна конструкция съезжается по триггерам, целой группой
            const group = decoGroup(), down = c.rng() < 0.5;
            if (group) {
                for (let at = x + 24; at < x + len - 4; at += 16) {
                    const y = down ? 11 : 4;
                    c.put(at, y, 'deco_girder', { w: 6, depth: 0, group, color: pal[0] });
                    c.put(at + 1, y - 1, 'deco_bar', { w: 4, depth: 0, group, color: c.alt });
                }
                c.put(x + 12, 11, 'trig_move', { target: group, dy: down ? -3 : 3, dur: 1, ease: c.pick(['bounce', 'backInOut', 'elastic', 'sineInOut']) });
                c.put(x + Math.round(len * 0.62), 11, 'trig_move', { target: group, dx: -3, dy: down ? 2 : -2, dur: 0.9, ease: 'sineInOut' });
                if (star) c.put(x + Math.round(len * 0.4), 11, 'trig_color', { target: group, color: '#ffffff', dur: 0.8 });
            }
        }
        if ((has('A') && section.index % 2) || star) {
            // «Свет гаснет и загорается»: дальние панели уходят в прозрачность и возвращаются
            const group = decoGroup();
            if (group) {
                for (let at = x + 14; at < x + len; at += 11) c.put(at, c.int(1, 5), 'deco_block', { w: c.int(3, 5), h: c.int(3, 5), depth: 1, group, color: pal[0] });
                c.put(x + 8, 9, 'trig_alpha', { target: group, value: 0.08, dur: 0.3 });
                c.put(x + Math.round(len * 0.4), 9, 'trig_alpha', { target: group, value: 1, dur: 0.4 });
                c.put(x + Math.round(len * 0.75), 9, 'trig_pulse', { target: group, color: '#ffffff', value: 1, dur: 0.8 });
            }
        }
        show(c, section, x, len, pal, sec);
        if (star) {
            // Фирменный момент уровня: кольца у горизонта крутятся и растут, ворота гаснут за спиной
            const spin = decoGroup(), gone = decoGroup();
            if (spin) {
                for (let k = 0; k < 4; k++) c.put(x + 26 + k * 4, 5 + (k % 2) * 3, 'deco_hex', { w: 1 + (k % 2), depth: 0, group: spin, color: c.alt });
                c.put(x + 14, 8, 'trig_rotate', { target: spin, value: spec.seed % 2 ? 180 : -180, dur: 3, ease: 'sineInOut' });
                c.put(x + 30, 8, 'trig_scale', { target: spin, value: 1.6, dur: 1.2, ease: 'elastic' });
            }
            if (gone) {
                for (let k = 0; k < 3; k++) c.put(x + 18 + k * 12, 0, 'deco_arch', { w: 7, h: 9, depth: 0, group: gone, color: pal[0] });
                c.put(x + Math.round(len * 0.55), 8, 'trig_toggle', { target: gone, value: 0 });
                c.put(x + Math.round(len * 0.68), 8, 'trig_toggle', { target: gone, value: 1 });
            }
        }
    }

    // Репертуар эффектов. Каждый уровень получает свой набор и порядок: шаг по списку зависит от номера уровня.
    // Декоративные группы всегда в воздухе за дорогой и не мешают читать препятствия
    const ACTS = {
        emitter: (c, x, len, pal) => { for (let at = x + 22; at < x + len - 6; at += 34) c.put(at, 0, 'trig_emitter', { color: pal[0], value: c.int(0, 3), dur: 3.5 }); },
        burst: (c, x, len, pal) => { c.put(x + 12, 7, 'trig_burst', { color: pal[0], value: 3 }); c.put(x + Math.round(len * 0.6), 6, 'trig_burst', { color: c.alt, value: 4 }); },
        ring: (c, x, len, pal) => { for (let at = x + 14; at < x + len; at += 28) c.put(at, 11, 'trig_ring', { color: pal[0], value: 2 }); },
        lasers: (c, x, len, pal, sec) => c.put(x + 10, 11, 'trig_lasers', { color: pal[0], value: c.int(3, 6), dur: Math.min(10, sec(len - 16)) }),
        weather: (c, x, len) => { c.put(x + 6, 11, 'trig_weather', { value: c.int(1, 4) }); c.put(x + len - 4, 11, 'trig_weather', { value: 0 }); },
        dark: (c, x, len) => { c.put(x + 16, 11, 'trig_dark', { value: 0.55, dur: 0.8 }); c.put(x + Math.round(len * 0.65), 11, 'trig_dark', { value: 0, dur: 0.8 }); },
        blur: (c, x, len) => { c.put(x + 12, 11, 'trig_blur', { value: 0.8, dur: 0.5 }); c.put(x + Math.round(len * 0.7), 11, 'trig_blur', { value: 0, dur: 0.8 }); },
        trail: (c, x, len, pal, sec) => c.put(x + 4, 11, 'trig_trail', { color: pal[0], value: 1, dur: Math.min(10, sec(len - 8)) }),
        counter: (c, x, len, pal) => c.put(x + 3, 11, 'trig_counter', { color: pal[0], value: 3, dur: 1.4 }),
        swap: (c, x, len) => { c.put(x + Math.round(len * 0.45), 11, 'trig_swap', { dur: 0.4 }); c.put(x + len - 6, 11, 'trig_swap', { dur: 0.4 }); },
        hide: (c, x) => {
            // Игрок на мгновение «телепортируется»: только на пустом разбеге в начале секции
            c.put(x + 3, 11, 'trig_hide', { value: 1 });
            c.put(x + 3, 3, 'trig_ring', { color: '#ffffff', value: 3 });
            c.put(x + 7, 11, 'trig_hide', { value: 0 });
        },
        warp: (c, x) => { c.put(x + 2, 11, 'trig_warp', { value: 0.75 }); c.put(x + 9, 11, 'trig_warp', { value: 1 }); },
        camera: (c, x, len) => {
            c.put(x + 14, 11, 'trig_static', { value: 1, dy: 1, dur: 0.9 });
            c.put(x + Math.round(len * 0.6), 11, 'trig_static', { value: 0, dur: 0.9 });
        },
        spawn: (c, x, len, pal) => {
            if (c.deco >= 99) return;
            const group = ++c.deco;
            for (let at = x + 20, k = 0; at < x + len - 4; at += 6, k++) c.put(at, 7 + (k % 3), 'deco_hex', { w: 1, depth: 0, group, color: pal[0] });
            c.put(x + 8, 11, 'trig_spawn', { target: group, dur: Math.min(10, Math.round((len - 20) / 12 * 10) / 10) });
        },
        wave: (c, x, len, pal) => {
            if (c.deco >= 98) return;
            const lead = ++c.deco, tail = ++c.deco;
            for (let at = x + 26; at < x + len - 4; at += 18) {
                c.put(at, 8, 'deco_ring', { w: 1, depth: 0, group: lead, color: pal[0] });
                c.put(at + 6, 4, 'deco_crystal', { h: 3, depth: 1, group: tail, color: c.alt });
            }
            c.put(x + 10, 11, 'trig_osc', { target: lead, dy: 2, dur: 1.2, value: 8 });
            c.put(x + 12, 11, 'trig_follow', { target: tail, value: lead });
            c.put(x + 20, 11, 'trig_move', { target: lead, dx: -4, dur: 3, ease: 'linear' });
        }
    };
    const ACT_NAMES = Object.keys(ACTS);

    function show(c, section, x, len, pal, sec) {
        const index = c.spec.seed % ACT_NAMES.length;
        // Два разных эффекта на секцию; в тихих секциях — один
        const count = section.flags.includes('!') || section.flags.includes('*') ? 2 : 1;
        for (let k = 0; k < count; k++) {
            let name = ACT_NAMES[(index + section.index * 5 + k * 7) % ACT_NAMES.length];
            // Темнота и размытие не соседствуют с самыми узкими коридорами демонов
            if (c.k > 0.7 && c.demon && (name === 'dark' || name === 'blur')) name = 'lasers';
            if (len > 40) ACTS[name](c, x, len, pal, sec);
        }
    }

    // ---------- Цвет и новое убранство ----------
    // Отдельный проход по готовому уровню со своей случайностью: геометрию, монеты и сложность он не меняет.
    // Каналы: 1 грани блоков, 2 грани опасностей, 3 светящаяся заливка, 5 и 6 два цвета декора, 7 вспышки
    const FINISHES = ['neon', 'theme', 'white', 'mix'];
    const MIX_BLOCKS = ['block_tile', 'block_panel', 'block_stripes', 'block_gem', 'block_chrome', 'block_grid'];
    const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

    function paint(c, objects, spans, length) {
        const { spec } = c;
        const palOf = i => PALETTES[spec.pal[i % spec.pal.length]];
        const first = palOf(0);
        const colors = {
            1: { color: first[0], name: 'Грани блоков' }, 2: { color: c.alt, name: 'Грани опасностей' },
            3: { color: shade(first[0], 0.8), name: 'Заливка неона' }, 5: { color: first[0], name: 'Декор' },
            6: { color: c.alt, name: 'Декор второй' }, 7: { color: shade(c.alt, 0.7), name: 'Вспышки' }
        };
        const taken = new Set(objects.flatMap(o => [o.group, o.target]).filter(Boolean));
        const free = [];
        for (let id = 99; id > 0; id--) if (!taken.has(id)) free.push(id);
        const extra = [];
        const put = (x, y, type, props) => {
            if (x >= 0 && x <= length) extra.push({ x: Math.round(x), y, type, ...props });
        };
        const sec = cells => Math.max(0.5, Math.min(10, Math.round(cells / 10.8 * 10) / 10));
        spans.forEach(({ from, to, section }, index) => {
            const rng = seededRng(spec.seed * 53 + index * 389 + 11);
            for (let i = 0; i < 4; i++) rng();
            const int = (a, b) => a + Math.floor(rng() * (b - a + 1));
            const pal = palOf(section.index);
            const x = Math.round(from), len = Math.round(to - from);
            const drop = section.flags.includes('!') || section.flags.includes('*');
            const star = section.flags.includes('*');
            const finish = FINISHES[(spec.seed + section.index) % FINISHES.length];
            const mix = MIX_BLOCKS[(spec.seed * 3 + section.index) % MIX_BLOCKS.length];
            const style = c.style.blocks;
            const here = objects.filter(o => o.x >= from && o.x < to);

            // Отделка секции: одна клетка — по-прежнему один полный блок, меняются только материал и цвет
            const blocks = here.filter(o => style.includes(o.type));
            const cells = new Set(blocks.map(o => `${o.x},${o.y}`));
            for (const o of blocks) {
                const row = cells.has(`${o.x - 1},${o.y}`) || cells.has(`${o.x + 1},${o.y}`);
                const column = cells.has(`${o.x},${o.y - 1}`) || cells.has(`${o.x},${o.y + 1}`);
                if (finish === 'neon') {
                    o.type = row && !column ? (section.index % 2 ? 'block_neon_bar' : 'block_neon_h') : (o.x + o.y) % 5 === 0 ? 'block_neon_fill' : 'block_neon';
                    if (o.type === 'block_neon_fill') o.base = 3;
                } else if (finish === 'white') o.type = row && !column && o.x % 4 === 0 ? 'block_neon_bar' : 'block_white';
                else if (finish === 'mix' && (row || (o.x + o.y) % 3 === 0)) o.type = mix;
                o.detail = 1;
            }
            for (const o of here) if (/^(spike|saw)/.test(o.type)) o.detail = 2;
            // Декор секции переходит на каналы и перекрашивается вместе с ними
            for (const o of here) {
                if (!/^(deco_|neon_)/.test(o.type) || !o.color) continue;
                const channel = o.color === pal[0] ? 5 : o.color === c.alt ? 6 : 0;
                if (channel) { o.base = channel; delete o.color; }
            }

            put(x, 8, 'trig_channel', { channel: 1, color: pal[0], dur: 1.2 });
            put(x, 7, 'trig_channel', { channel: 5, color: pal[0], dur: 1.5 });
            put(x + 1, 8, 'trig_channel', { channel: 3, color: shade(pal[0], 0.8), dur: 1 });
            put(x + 1, 7, 'trig_channel', { channel: 6, color: palOf(section.index + 1)[0], dur: 2, ease: 'sineInOut' });

            // Новое убранство в дальних слоях и под потолком
            const tone = () => rng() < 0.6 ? 5 : rng() < 0.6 ? 6 : 7;
            const add = (at, y, type, props) => { if (at < to + 2) put(at, y, type, { base: tone(), ...props }); };
            const kit = [
                at => add(at, int(2, 9), 'deco_neon_line', { w: int(5, 12), depth: int(0, 2) }),
                at => add(at, int(2, 6), 'deco_neon_frame', { w: int(3, 6), h: int(2, 4), depth: int(1, 2), ...(rng() < 0.3 ? { rot: 45 } : {}) }),
                at => add(at, int(1, 7), 'deco_plate', { w: int(2, 4), h: int(1, 3), depth: 2 }),
                at => add(at, rng() < 0.5 ? 0 : int(9, 10), 'deco_stripes', { w: int(3, 6), h: 1, depth: 1 }),
                at => add(at, int(3, 7), 'deco_dots', { w: int(4, 7), h: int(2, 3), depth: 2 }),
                at => add(at, int(4, 9), 'deco_gear', { w: int(1, 3), depth: int(1, 2) }),
                at => add(at, 8, 'deco_lantern', { h: int(2, 3), depth: 0 }),
                at => add(at, int(0, 2) * 4, 'deco_pipes', { w: int(4, 8), depth: 2 }),
                at => add(at, int(3, 6), 'deco_screen', { w: int(4, 6), h: 3, depth: 2 }),
                at => add(at, int(5, 8), 'deco_stars', { w: int(5, 9), h: int(3, 4), depth: 1 }),
                at => add(at, int(3, 9), 'deco_halo', { w: int(2, 4), depth: int(1, 2) })
            ];
            const own = [0, 1, 2, 3].map(k => kit[(spec.seed + section.index * 3 + k * (1 + spec.seed % 2) * 2 + k) % kit.length]);
            for (let at = x + int(3, 8), k = 0; at < x + len; at += int(7, 11), k++) own[k % own.length](at);

            // Живая конструкция секции: волна, вращение со стопом или прыжки в такт
            const act = (spec.seed + section.index) % 3;
            const group = len > 30 && free.length ? free.pop() : 0;
            if (group) {
                if (act === 0) {
                    for (let at = x + 24, k = 0; k < 8 && at < to - 2; at += 3, k++) put(at, 8, 'deco_neon_frame', { w: 2, h: 1, depth: 0, base: 7, group });
                    put(x + 6, 6, 'trig_wave', { target: group, dy: 1, dur: 0.9, value: Math.min(20, Math.max(3, Math.round(len / 12))) });
                } else if (act === 1) {
                    for (let at = x + 22, k = 0; k < 5 && at < to - 2; at += 8, k++) put(at, k % 2 ? 9 : 7, 'deco_gear', { w: 2, depth: 0, base: 6, group });
                    put(x + 6, 6, 'trig_spin', { target: group, value: section.index % 2 ? -0.5 : 0.75, dur: sec(len) });
                    put(x + Math.round(len * 0.7), 6, 'trig_stop', { target: group });
                } else {
                    for (let at = x + 20, k = 0; k < 6 && at < to - 2; at += 6, k++) put(at, 8, 'deco_halo', { w: 2, depth: 0, base: 7, group });
                    put(x + 6, 6, 'trig_beatpop', { target: group, value: 0.3, dur: sec(len - 8) });
                }
            }

            // Свет секции
            const light = (spec.seed + section.index * 2) % 4;
            if (drop) {
                put(x + 3, 6, 'trig_bloom', { value: star ? 0.9 : 0.6, dur: 0.6 });
                put(x + 4, 6, 'trig_edge', { color: pal[0], value: 0.6, dur: 1.8 });
                put(x + 5, 6, 'trig_chpulse', { channel: 7, color: '#ffffff', value: 4, dur: sec(len * 0.5) });
                put(x + len - 4, 6, 'trig_bloom', { value: 0, dur: 1 });
            }
            if (light === 0) put(x + 10, 5, 'trig_spotlight', { color: pal[0], value: 3 + section.index % 3, dur: sec(len - 16) });
            else if (light === 1) put(x + 9, 5, 'trig_chcycle', { channel: 6, value: 1, dur: sec(len * 0.6) });
            else if (light === 2) put(x + 2, 5, 'trig_glitch', { value: star ? 0.6 : 0.35, dur: 0.5 });
            else put(x + 12, 5, 'trig_chpulse', { channel: 5, color: '#ffffff', value: 3, dur: 2.4 });
            if (star) put(x + 8, 4, 'trig_chcycle', { channel: 7, value: 3, dur: sec(len - 12) });
        });
        const end = length - 27;
        for (const channel of [1, 3, 5, 6]) put(end, 8, 'trig_channel', { channel, color: channel === 6 ? '#fb923c' : '#facc15', dur: 0.6 });
        for (const o of extra) objects.push(o);
        return colors;
    }

    // «режим.стиль[флаги]: слова» — секции через « / »
    function parse(script) {
        return script.split('/').map((part, index) => {
            const [head, body = ''] = part.split(':');
            const m = head.trim().match(/^([csuwbp])\.([a-z]+)([\^!*]*)$/);
            if (!m) throw new Error(`Плохая секция «${part}»`);
            const known = STYLES[m[1] === 'c' ? 'cube' : m[1] === 'b' || m[1] === 'p' ? 'flip' : 'flight'];
            // Буквенные флаги пишутся слитно со стилем: canyonni — это canyon, мини, вверх ногами
            let style = m[2], letters = '';
            while (!known.includes(style) && /[nimhv]$/.test(style)) {
                letters += style.slice(-1);
                style = style.slice(0, -1);
            }
            if (!known.includes(style)) throw new Error(`Неизвестный стиль «${part}»`);
            return { index, mode: MODES[m[1]], style, flags: letters + m[3], tokens: body.trim().split(/\s+/).filter(Boolean) };
        });
    }

    // spec: { seed, theme, D, pal, motifs, appear, fx, script }
    function build(spec) {
        const c = makeContext(spec);
        const sections = parse(spec.script);
        c.alt = PALETTES[spec.pal[spec.pal.length - 1]][0];
        c.section = 0;
        let speed = 1, mode = 'cube', gscale = 1;
        const spans = [];
        // Демон начинается сразу: без долгого пустого разбега
        if (c.demon) c.x = 7;
        for (const section of sections) {
            if (c.demon) {
                // На верхних рангах нет замедлений, а куб, шар и НЛО часто летят в тяжёлой гравитации
                if (c.k > 0.6) section.flags = section.flags.replace('v', '').replace('m', '');
                if (c.k > 0.7 && 'cube ball ufo'.includes(section.mode) && !section.flags.includes('m') && (section.index + spec.seed) % 3 !== 2) section.flags += 'h';
            }
            c.section = section.index;
            c.mode = section.mode;
            c.block = c.style.blocks[(section.index + spec.seed) % c.style.blocks.length];
            const x0 = Math.round(c.x);
            const next = SPEEDS[speedIndex(c, section.flags, c.rng)];
            const mini = section.flags.includes('n');
            const inverted = section.flags.includes('i');
            const g = section.flags.includes('m') ? 'grav_low' : section.flags.includes('h') ? 'grav_high' : 'grav_std';
            if (section.mode !== mode) c.put(x0, 2, `portal_${section.mode}`);
            if (next !== speed) c.put(x0 + 1, 3, SPEED_TYPE[SPEEDS.indexOf(next)]);
            if (GRAVITY_GATES[g] !== gscale) c.put(x0 + 1, 4, g);
            if (mini) c.put(x0 + 2, 3, 'size_mini');
            if (inverted) { c.put(x0 + 2, 5, 'grav_flip'); c.put(x0 + 2, 11, 'trig_flip', { value: 1 }); }
            if (speed !== next) c.put(x0 + 1, 11, 'trig_speed', { value: next });
            speed = next;
            mode = section.mode;
            gscale = GRAVITY_GATES[g];
            const flying = mode === 'ship' || mode === 'wave' || mode === 'ufo';
            const run = newRun(c, x0 + 3, {
                mode, speedMult: speed, mini, gscale, grav: inverted ? -1 : 1,
                y: flying ? 3.5 : inverted ? 8 : 0, onGround: !flying
            });
            if (mode === 'cube') cubeSection(c, run, section.tokens, section.style);
            else if (flying) flightSection(c, run, section.tokens, section.style);
            else flipSection(c, run, section.tokens, section.style);
            c.x = Math.ceil(run.ent.x) + 1;
            if (inverted) { c.put(c.x, 5, 'grav_normal'); c.put(c.x, 11, 'trig_flip', { value: 0 }); c.x += 3; }
            if (mini || run.ent.mini) c.put(c.x, 3, 'size_normal');
            direct(c, section, x0, c.x);
            decorate(c, x0, c.x, PALETTES[spec.pal[section.index % spec.pal.length]]);
            layers(c, x0, c.x, PALETTES[spec.pal[section.index % spec.pal.length]], section.index);
            spans.push({ from: x0, to: c.x, section });
            // Разбег перед следующей секцией: после полёта нужно успеть спуститься и осмотреться
            c.x += c.demon ? Math.ceil(10.8 * speed * (flying ? 0.24 : 0.04)) + 1 : Math.ceil(10.8 * speed * (flying ? 0.5 : 0.12)) + 2;
        }
        const last = c.x;
        // Три монеты на эталонном пути: по одной из начала, середины и конца
        const chosen = [];
        for (const part of [0.2, 0.52, 0.84]) {
            const target = last * part;
            const found = c.spots.filter(s => !c.cells.has(s.x + ',' + s.y) && chosen.every(p => Math.abs(p.x - s.x) > 30))
                .sort((p, q) => Math.abs(p.x - target) - Math.abs(q.x - target) || q.y - p.y);
            const near = found.filter(s => Math.abs(s.x - target) < 40).sort((p, q) => Math.abs(q.y - 0.5) - Math.abs(p.y - 0.5) || Math.abs(p.x - target) - Math.abs(q.x - target));
            const pick = near[c.int(0, Math.min(2, near.length - 1))] || found[0];
            if (pick) { chosen.push(pick); c.cells.add(pick.x + ',' + pick.y); }
            else c.errors.push('нет места для монеты');
        }
        const objects = c.objs;
        for (const p of chosen) objects.push({ x: p.x, y: p.y, type: 'coin' });
        const length = Math.max(LevelFormat.MIN_LENGTH || 80, last + 30);
        objects.push({ x: last, y: 2, type: 'portal_cube' }, { x: last + 1, y: 3, type: 'speed_normal' }, { x: last + 1, y: 4, type: 'grav_std' }, { x: last + 2, y: 3, type: 'size_normal' });
        objects.push({ x: last + 3, y: 9, type: 'trig_flash', color: '#facc15', value: 0.6, dur: 0.6 }, { x: last + 3, y: 11, type: 'trig_color', color: '#facc15', dur: 0.6 },
            { x: last + 4, y: 10, type: 'trig_particles', value: 4, dur: 3 }, { x: last + 4, y: 11, type: 'trig_zoom', value: 1.08, dur: 1 });
        for (let i = 0; i < 3; i++) objects.push({ x: last + 8 + i * 6, y: 0, type: 'deco_arch', w: 5, h: 5 + i * 2, depth: 0, color: '#facc15' });
        objects.push({ x: length - 4, y: 3, type: 'neon_orb_glow', color: '#facc15' });
        const placed = objects.filter(o => o.x >= 0 && o.x <= length && o.y >= 0 && o.y <= 11);
        // Триггер, чьей группе не досталось ни одного объекта, ничего не делает: убираем
        const groups = new Set(placed.map(o => o.group).filter(Boolean));
        const kept = placed.filter(o => !o.target || groups.has(o.target));
        const colors = paint(c, kept, spans, length);
        return { length, colors, objects: kept, layout: sections.map(s => `${s.mode}.${s.style}`), errors: c.errors, guide: c.guide };
    }

    // Уровень, чья геометрия строится при первом обращении: физика к этому моменту уже загружена
    function lazy(meta, spec) {
        let built = null;
        const get = () => built || (built = build(spec));
        // guide — хореография эталонного игрока (положение, кнопка): нужна проверкам, в копию уровня не попадает
        return Object.defineProperty({
            ...meta,
            script: spec.script,
            get length() { return get().length; },
            get colors() { return get().colors; },
            get objects() { return get().objects; },
            get layout() { return get().layout; },
            get buildErrors() { return get().errors; }
        }, 'guide', { get: () => get().guide });
    }

    return { build, lazy, parse, tuning, PALETTES, MOTIFS: Object.keys(MOTIFS), THEMES: Object.keys(THEME_STYLE) };
})();

// Сложность 0..1 определяет окна нажатий, скорости и ширину коридоров
// У демонов две лестницы: до Extreme Demon — плавный разгон, начиная с него — резкий скачок.
// floor поднимает отдельные уровни (рождественский и недельные демоны) не ниже указанной силы
function difficultyValue(diff, demonRank, floor = 0) {
    if (demonRank) {
        const rank = Math.max(0, DEMON_RANKS.indexOf(demonRank)), top = DEMON_RANKS.indexOf('Extreme Demon');
        const k = rank < top ? 0.34 + rank * 0.032 : 0.76 + 0.24 * (rank - top) / (DEMON_RANKS.length - 1 - top);
        return 0.66 + 0.34 * Math.max(k, floor);
    }
    return { Easy: 0.02, Normal: 0.11, Hard: 0.27, Harder: 0.4, Insane: 0.55 }[diff] ?? 0.2;
}

// Строка сценария: 'Название|тема|палитры|мотивы|появление|эффекты|секции'
function parseScript(line) {
    const [name, theme, pal, motifs, appear, fx, script] = line.split('|');
    return { name, theme, pal, motifs: motifs.split(','), appear, fx, script };
}

// Уровни, которым выпала неудачная раскладка (лазейка мимо препятствий или слишком вялый участок): другое зерно
const RESEED = { off_70: 1, off_125: 1, off_115: 1 };

function generateOfficialLevels() {
    const make = (meta, line, seed) => {
        // Santa's Extreme Gift — первый демон в списке: он сразу настоящий Extreme
        const spec = { ...parseScript(line), seed, D: difficultyValue(meta.diff, meta.demonRank, meta.isXmas ? 0.86 : 0) };
        return LevelBuilder.lazy({ ...meta, name: spec.name, theme: spec.theme }, spec);
    };
    const list = [];
    const xmas = [['Easy', 2, 'easy'], ['Normal', 3, 'easy'], ['Hard', 5, 'hard'], ['Insane', 8, 'hard'], ['Extreme Demon', 10, 'demon']];
    xmas.forEach(([diff, stars, tier], i) => {
        const demonRank = tier === 'demon' ? diff : null;
        list.push(make({ id: `xmas_${i + 1}`, num: i + 1, diff, demonRank, stars, tier, isXmas: true }, XMAS_SCRIPTS[i], 100 + i * 37));
    });
    for (let i = 0; i < 150; i++) {
        const num = i + 6;
        const [diff, stars, tier] = [['Normal', 3, 'easy'], ['Hard', 5, 'hard'], ['Harder', 7, 'hard'], ['Insane', 9, 'hard'], ['Demon', 10, 'demon']][i % 5];
        const demonRank = tier === 'demon' ? DEMON_RANKS[Math.floor(i / 5) % DEMON_RANKS.length] : null;
        list.push(make({ id: `off_${num}`, num, diff: demonRank || diff, demonRank, stars, tier, isXmas: false }, OFFICIAL_SCRIPTS[i], 500 + i * 53 + (RESEED[`off_${num}`] || 0)));
    }
    return list;
}

// =========================================================
// СЦЕНАРИИ. Название|тема|палитры|мотивы декора|появление|эффекты|секции
// Секция «режим.стиль[флаги]: слова». Режимы: c куб, s корабль, u НЛО, w волна, b шар, p паук.
// Флаги: ^ быстрее, v медленнее, n мини, i гравитация вверх, m лунная, h тяжёлая, ! дроп, * фирменный эпизод.
// Слова куба: j прыжок, w над пилой, W через башню, o/k/r орбы (цепочкой), y/Y/i батуты, B чёрный орб,
// z/q/g/s перевороты, U/D/L площадки, h/H рывки, T телепорт; цифры — пауза. Полёт: высоты 1–7.
// Шар и паук: длительности фаз; v/w/x полка вместо потолка, p гравибатут, q орб.
// Эффекты: ! вспышка, @ тряска, + - = зум, ~ наклон, % частицы, & бит.
// =========================================================
const XMAS_SCRIPTS = [
    'Winter Dash|winter|ahn|crystals,cables|rf|B|c.spk: j j2 U j D3 j o j / s.ribbon*: 44556 4333 / c.hang: j U U j D j2 y / b.spk: 3 2 4 2 3 / c.spk!: j j o j2 i j / u.gates: 3455 432 / c.alt: j U j D j j',
    'Snowstorm Pulse|storm|nph|girders,rays|sd|PT|c.mine: j2 j o j U j D / u.mines: 456 3245 / c.roof!: j j1 j y j k / s.teeth: 2365 4254 / c.alt*: % L j U j D oo j / b.pop: 2 4 2 3 2 / c.hang: j w j i j',
    'Candy Cane Clubstep|candy|tmbz|chains,hexes|pr|BA|c.alt: j w j o k j / s.bars: 3652 4 361 / b.cage!: 2 2 w3 2 v4 2 1 / c.tow: W j W U j D3 yo j / w.steps*: 5 2 6 1 5 3 6 2 5 / u.needle: 265 3 62 4 / c.press: j j1 o j w ok j',
    'Frostbite Wave|winter|hnwl|crystals,rays|fs|TPA|w.crystal: 6 2 6 3 5 1 4 2 / c.spk!: j o j U oo D j w / w.spikes: 5 3 6 2 5 1 6 4 2 6 / s.doors*: 4 2 6 3 5 2 / p.saw: 2 1 3 1 2 1 / c.orbit: y j k j q 3 j q j / w.canyon^: 1 6 2 5 3 7 2 6 / c.alt: j h j j',
    "Santa's Extreme Gift|candy|fbzxd|chains,eq|prd|TPBC|c.press!: @ j j w ooo j U j Y D j / w.rings^: 6 2 5 1 6 2 7 3 5 / s.doors!: 2 6 3 5 1 4 6 / b.stal: 1 2 w1 3 1 p2 1 1 / c.orbit*: % j g 2 j j g 3 k j Bo j / u.pendulum: 362 5 1 4 6 / w.tunneln^!: 5 3 6 2 5 3 4 6 / p.big: 1 1 2 1 1 1 1 / s.giants!: 4 1 6 2 7 3 / c.tow^!: W j h j ok W j j"
];

// 150 основных уровней по порядку: Normal, Hard, Harder, Insane, Demon
const OFFICIAL_SCRIPTS = [
    // 1–5
    'Stereo Madness|city|abh|pillars,eq|rr|B|c.spk: 4 j j4 j3 U j D j2 / c.spk*: & j j U j U j D4 j / s.canyon: 3 4 5 5 4 3 2 3 / c.spk: j j3 L j j D j / s.gates: 4 5 3 4 / c.spk!: j j j2 i j j3 / c.alt: j U j D4 j j',
    'Back On Track|sunset|eqm|cables,blocks|sf|P|c.spk: j2 L j D j y j / c.alt: j j2 w j3 j / b.spk: 4 3 5 3 4 / c.spk*: i j i2 U j j D yo / u.gates!: 4 5 4 3 4 5 / c.hang: j j4 j U j D j',
    'Polargeist|winter|ghn|crystals,hexes|df|BC|c.spk: j o j3 U j D o j / s.ribbon: 4 6 6 3 2 4 / c.spk*!: ok j2 oo j3 U o D j / w.canyon: 6 2 5 2 6 3 5 / b.spk: 3 4 w3 3 2 / c.saw: w j w3 o j',
    'Dry Out|cave|dqe|chains,pillars|dp|TA|c.hang: j j U j D yk j / b.stal!: 3 2 3 2 v4 3 2 / c.tow: W j2 W U W D j / u.spikes*: 2 4 6 5 3 1 3 / c.spk: B j2 o j / s.needle: 5 3 4 2 5 6 / c.alt^!: j w j y j',
    'Base After Base|matrix|cvk|windows,girders|ps|PTA|c.alt!: @ j j w o j U j D ok j / s.doors: 3 5 2 6 3 4 / b.saw: 2 1 3 1 2 2 / c.press*: & j j2 j Y j z 2 j j / w.steps: 6 2 6 1 5 2 6 / p.spk: 2 1 2 2 1 / c.spk^!: j h j oo j / u.mines: 4 6 3 5 2 4',
    // 6–10
    "Can't Let Go|storm|wpn|rays,cables|fd|B|c.spk: j2 j y3 j j2 U j D / u.pistons*: 4 4 5 3 4 4 / c.spk: ( j j3 o j ) j / b.spk: 5 3 3 5 3 / c.hang!: j j2 k j j / s.canyon: 2 3 5 6 4 2",
    'Jumper|candy|tbj|hexes,chains|pp|PZ|c.spk: y j3 i j y j / c.spk*!: & Y 2 yo j i i j / s.ribbon: 5 3 3 5 6 4 3 / c.tow: W j y W j2 / b.pop: 3 3 4 2 3 / c.alt!: yk j i w j Y j / u.gates: 3 5 4 6 3',
    'Time Machine|space|gpa|rings,windows|ts|CT|c.spk: j U j U j U j D j / w.crystal: 5 2 5 3 6 2 / c.orbit*: & ( j o j oo j U j D ) j / s.rings: 4 3 5 4 2 4 / c.spk^!: j j > j j < j / p.spk: 3 2 2 3 2 / c.alt: o j k j',
    'Cycles|ocean|irh|rings,rays|sp|BP|b.spk: 3 3 3 3 3 3 / c.spk: j o j2 L j D / b.orbit*: 2 q2 3 q2 4 2 / c.saw!: w w3 j w y / u.drops: 4 5 3 4 6 3 / b.rails^: 2 2 v3 2 w3 2 / c.spk: j j U o D j',
    'xStep|lava|efo|girders,blocks|dd|TPA|c.tow!: @ W j W w U W D ro j / s.press: 4 6 2 5 3 6 / c.spk: H j2 h j3 j / w.saws: 6 2 5 1 6 3 7 / b.press!: 2 1 2 1 w2 2 1 / c.hang*: % j k k j B j U j j D / p.pop: 1 2 2 1 2 / s.doors^!: 5 2 6 1 4 3 / c.alt: j j ok j',
    // 11–15
    'Clutterfunk|city|jxg|blocks,eq|pr|BT|c.gate: j j2 o j j / s.bars*: 4 4 2 6 4 4 / c.roof: j3 U j D j j / u.gates!: 6 4 2 4 6 4 / c.mine: j2 w j y / b.cage: 4 3 4 3 4 / c.spk!: oo j j L j D j',
    'Theory of Everything|space|sgz|rings,hexes|ft|PC|c.spk: o j k j2 o j / u.ribbon: 3 5 6 4 2 3 5 / c.spk*: & q 3 j j q 3 j / s.spikes: 4 5 3 4 5 3 / p.spk!: 3 3 2 2 3 / c.alt: g 2 j j g2 j / w.canyon: 5 2 6 2 4 6 / c.spk: oo j j',
    'Electroman Adventures|storm|dhw|cables,pillars|ds|TB|c.press: j j y j3 w / b.mid: 3 2 4 2 3 2 / c.spk!: h j h2 j o j / s.pistons: 3 4 5 3 4 5 / c.spk*: ! j z 2 j j2 U j D / w.teeth: 6 3 7 2 6 1 5 / u.needle^!: 4 2 5 3 6 2 / c.tow: W o W j',
    'Clubstep|matrix|cfv|eq,girders|pd|BPTZ|c.spk!: & j j oo j U j U j D ok j / w.tunnel: 5 3 6 2 5 3 6 4 / b.saw*: 1 2 v2 1 w2 1 2 1 / s.doors!: 6 2 5 3 7 1 4 / c.press: j ro j B j w j / p.big: 2 1 2 1 1 2 / u.pendulum^: 3 6 2 5 4 6 / c.alt^!: j h j kk j j / w.canyon: 6 2 7 1 6 2 5',
    'Electrodynamix|city|zax|eq,rays|sr|PZ|c.spk^!: j j j2 o j h j / s.canyon^: 2 3 6 5 2 4 6 3 / c.alt: y k j < j U j D / b.spk^: 3 2 3 2 3 / c.saw*!: % > w w j < oo j / u.gates: 4 6 4 2 4 / c.spk^: j h j j j2',
    // 16–20
    'Hexagon Force|space|ygs|hexes,rings|tt|CB|c.spk: j k j U j D j2 / b.spk*: 2 2 2 w2 2 2 v2 / s.rings!: 4 4 6 2 4 4 / c.orbit: q 3 j q2 j j / p.spk: 3 2 3 2 3 1 / w.ribbon: 6 2 6 2 6 / c.hang!: g 2 j j g j oo',
    'Blast Processing|lava|edf|rays,blocks|rd|TPA|w.canyon^: 6 3 6 2 5 2 6 1 4 / w.spikes!: 5 3 6 4 7 2 5 3 / c.spk: j j U h D j / w.rings*: 6 2 5 3 6 2 / s.drops: 3 5 4 6 2 / c.tow!: W r j W j / w.gates^!: 6 1 5 2 7 3 6 2 / c.alt: j y j',
    'TOE 2|space|gjw|windows,hexes|fp|PTC|c.roof!: @ o j k o j U ok D j / s.doors: 5 3 6 2 4 6 3 / p.stal: 2 1 2 2 1 1 2 / c.spk*: ( j y j o j j ) j / u.pistons!: 4 5 3 6 2 5 / w.saws: 6 2 5 1 6 2 7 3 / b.orbit^!: 2 1 q2 1 2 1 / c.press: j B j w H j',
    'Geometrical Dominator|candy|xtd|chains,eq|pr|BCZ|c.tow: j W j U U j D W j / b.rails: 3 w4 3 x4 3 2 / c.spk*!: & T j j2 j D3 y j / s.crystal: 3 4 6 5 3 2 / u.mines: 5 3 6 4 2 / c.alt!: ok j i w j / w.steps: 5 2 6 3 5 / c.spk: j U j D j',
    'Deadlocked|storm|ofl|girders,chains|ds|TPAB|c.press!: @ j j w j ro U j D j / s.pistons: 2 5 3 6 4 2 / c.mine*: % j k j B j y3 W j / b.press: 2 2 1 2 w2 1 2 / w.teeth^!: 6 2 5 3 6 1 5 2 / c.spk: q j j q j h j / u.drops!: 3 6 4 2 5 3 / p.cage: 2 1 1 2 1 / s.giants^!: 4 6 2 5 1 6',
    // 21–25
    'Fingerdash|candy|bzt|cables,rings|sf|BP|c.spk: h j h2 j j / u.gates: 3 4 5 6 5 4 / c.alt*!: & H j2 h oo j H j / p.spk: 3 3 3 3 / c.tow: W h W j / s.ribbon: 6 4 2 4 6 5 / c.spk: j y h j',
    'Dash|sunset|mez|rays,cables|rs|CP|c.spk^: j h j j3 w j / s.steps^: 2 4 6 4 2 4 / c.spk!: > j h j < j U j D / b.mid: 3 3 v3 3 3 / c.orbit*: % H 2 H j h j / w.canyon: 5 2 6 3 5 2 6 / c.alt^!: j j ok h j',
    'Neon Harbour|ocean|hir|pillars,cables|ft|BA|c.spk: j U j2 U j U j D4 j / b.stal: 4 2 4 2 4 2 / c.spk*: L j U j U h D j / s.pendulum: 4 4 3 5 4 4 / c.hang!: o U o U j D k j / u.ribbon: 2 4 6 4 2 4 5 / c.alt: j2 L j D j j',
    'Crimson Foundry|lava|ofe|girders,chains|dr|PTB|c.press!: @ j W j y W j j / w.crystal: 6 3 5 1 6 2 5 3 / c.tow: W W2 U W D B j / s.press!: 3 6 2 6 3 5 / b.big: 3 2 3 2 3 2 / c.spk*: % Y 3 r j U ro D j / p.pop: 2 2 1 2 2 / w.gates^!: 5 1 6 2 5 3 6 / c.alt: j j w j',
    'Night Parade|candy|jtp|hexes,windows|pt|BPTC|c.alt!: & i i j yk j j o j / p.spk: 1 2 1 2 1 2 1 / s.doors*!: 4 1 6 3 5 2 7 / c.orbit: g 2 j g j B j / w.saws: 6 2 6 1 5 2 7 / b.saw^!: 1 2 1 v2 1 w2 1 / u.needle: 3 5 2 6 4 / c.press^!: j h oo j w ro j / w.tunnel: 5 3 6 2 5 3',
    // 26–30
    'Quartz Gallery|cave|igs|crystals,windows|ff|CA|c.spk: j2 U j j D j2 L j D / s.crystal*: 4 5 5 4 3 3 4 5 / c.hang: j j o j3 U j D / u.gates!: 5 4 3 4 5 / c.spk: i j i j y / b.cage: 4 3 3 4 3 / c.tow!: j W j2 U j D j',
    'Paper Lanterns|sunset|qem|cables,chains|df|PB|c.spk: i j2 i j i i j / u.drops*: 4 4 5 3 4 / c.alt!: y o j3 k j U j D / s.gates: 3 4 5 4 3 / c.hang: j j L j U j D / w.ribbon: 5 3 5 3 6 / c.spk!: ok j j y j',
    'Polar Relay|winter|nal|girders,crystals|sr|TZ|c.roof: j U j D o j2 j / b.spk!: 3 3 2 2 w3 3 / c.pop: j j o j3 w / s.needle*: 4 3 5 4 3 5 / c.spk!: > j j h < j / u.mines: 3 5 4 2 4 / p.spk: 3 2 3 2 / c.alt: j U o D j',
    'Magma Choir|lava|fed|pillars,rays|dd|PTA|c.tow!: @ W j ok W U j D j / w.canyon: 6 2 5 2 7 3 6 2 / c.press: j j y j B j / s.rings!: 3 5 4 6 2 4 / b.stal*: % 2 3 v2 2 w2 3 2 / c.mine: o w j k j / w.spikes^!: 5 2 6 3 5 2 6 4 / u.pistons: 4 6 3 5 2',
    'Overclock|matrix|kcy|eq,windows|pp|BPT|c.spk^!: & j j j o j h j oo j / b.saw^: 1 1 2 1 1 2 1 / s.doors!: 2 6 4 1 5 3 6 / c.press*: > j w j ro j < U j D / w.teeth: 6 2 6 3 7 1 5 2 / p.big!: 1 2 1 1 2 1 1 / u.needle^: 2 6 3 5 1 6 / c.alt!: j B j h j W j',
    // 31–35
    'Meadow Circuit|city|kca|cables,blocks|rf|B|c.spk: 2 j j U j D j w j / u.gates: 4 3 3 4 5 5 / c.spk*: L j j U j D3 L j D / b.spk: 5 4 3 4 5 1 / c.alt!: j2 y j j o / s.steps: 3 4 5 4 3 4',
    'Rust Belt|storm|eql|girders,pillars|dr|TA|c.press: j j2 j U j D j / s.pistons*: 3 3 4 5 5 4 / c.gate!: j o j j2 w / b.press: 4 3 4 3 / c.tow: W j3 W j / u.pistons: 5 4 3 4 5 6 / c.spk!: y j j U o D j',
    'Coral Drift|ocean|iyh|rings,cables|ft|PC|s.ribbon: 3 2 3 5 6 5 3 / c.orbit: j o j2 U j D / u.pendulum*: 4 5 3 4 5 3 6 / c.spk!: y k j j / b.orbit: 3 3 4 3 3 / w.steps: 5 2 5 3 6 2 5 / c.alt: j w o j',
    'Dune Sprint|sunset|zqe|rays,pillars|sp|TPZ|c.spk^!: @ j h j W j > j j < / b.pop: 2 2 3 2 2 2 / c.saw: w j w ok j w / s.canyon*!: % 1 3 6 7 4 2 5 6 / c.spk: Y j r j U j D / w.canyon: 6 3 7 2 5 1 6 / u.spikes^!: 5 3 6 2 4 / c.alt: j j h j',
    'Cold Fusion|winter|hnyx|hexes,eq|tr|BTAC|w.spikes!: 6 2 5 2 6 3 7 1 5 / c.spk: s 2 j j s 3 j o j / b.cage: 2 1 2 w2 1 2 / s.doors*!: 3 6 1 5 2 6 4 / c.press: j ok j B j H j / u.needle: 5 2 6 3 5 1 / p.saw^!: 1 1 2 1 1 1 / w.rings: 5 2 6 3 5 2 / c.tow^!: W j W y j',
    // 36–40
    'Lamp Street|city|dap|windows,cables|rr|P|c.hang: j j j3 y j U j D / s.canyon: 4 5 4 3 4 5 6 / c.alt: j2 o j j / u.ribbon*: 5 5 4 3 3 4 5 / c.spk!: i i j j L j D / b.spk: 4 4 3 4',
    'Vine Temple|cave|kvq|chains,arches|df|BA|c.spk: o j U o U j D j / b.stal: 4 3 3 4 3 2 / c.tow!: W U W D j W / s.teeth*: 4 4 3 5 4 / c.spk: B j2 j y / w.canyon: 5 2 6 2 5 / c.hang!: j k j U j D',
    'Star Orchard|space|gts|rings,crystals|ft|CZ|c.spk: ( j j o j ) j / u.mines: 4 5 3 4 6 / c.orbit*!: ( y o j k j U j D ) / s.ribbon: 2 3 4 6 5 3 / b.spk^: 3 3 v3 3 3 3 / c.alt: ( oo j ) j j / p.spk!: 3 2 3 2 2 / c.spk: j L j D j',
    'Acid Reflex|matrix|ckv|blocks,girders|ps|TPB|c.alt!: @ w j w ok j j U w D / p.pop: 2 1 2 1 2 / c.press: j j y o w / w.crystal*: 6 2 5 3 6 1 5 2 4 / s.spikes!: 3 6 2 5 4 6 7 / b.mid: 2 2 1 2 2 1 / c.mine^: j h j ro j / u.gates^!: 2 5 3 6 4 2 1',
    'Furnace Heart|lava|foez|pillars,eq|dr|BPTA|c.press!: @ j W oo j w U j D B j / s.giants: 4 2 6 3 5 1 / w.canyon!: 6 2 7 2 5 1 6 3 5 / b.big: 2 2 1 2 1 2 / c.spk*: % Y 2 r j g 2 j j g j / u.drops^: 3 6 4 2 5 6 / p.stal!: 1 2 1 1 2 1 / s.doors: 5 2 6 1 4 3 4 / c.tow^!: W j h W ok j',
    // 41–45
    'Sugar Glider|candy|tbm|chains,rings|pf|PC|s.ribbon: 4 5 6 5 4 3 2 3 / c.spk: j i j2 i / u.gates*: 3 3 4 5 6 6 5 / c.alt: y j j U j D / s.pendulum!: 4 4 5 3 4 7 / c.hang: i j j o j / b.spk: 4 3 4',
    'Iron Orchard|storm|lnw|girders,arches|ds|TB|c.gate: j j U j D j o / b.rails*: 3 w3 3 w3 3 / c.spk!: Y 2 j y j2 U j D / s.bars: 3 5 4 2 4 5 / c.tow: j W o j / u.needle: 4 5 3 4 6 7 / w.steps!: 5 2 6 2 5 3',
    'Tidal Lock|ocean|rwy|rings,pillars|st|CA|b.spk: 3 2 4 3 2 4 / c.spk: q 3 j j q j2 / w.ribbon*: 6 3 6 2 5 2 6 / c.orbit!: g 2 j g2 j o / s.rings: 4 3 5 4 2 5 / p.spk: 2 3 2 2 3 / c.alt!: z 3 j j j / u.mines: 4 6 3 5',
    'Phantom Signal|matrix|vcl|windows,hexes|ff|TAP|c.roof!: & o j j k U j D oo j / s.doors: 3 5 2 6 4 2 / u.spikes: 5 3 6 4 2 5 / c.hang*: % H j j s 2 j s j h / w.saws!: 6 2 5 2 7 1 6 3 / b.cage: 2 2 w1 2 2 / c.press^!: j ok w j B j / w.tunnel: 5 3 6 4 2 6',
    'Solar Flare|sunset|zdfb|rays,eq|rd|BPTZ|c.tow^!: @ W h j W oo j U r D j / w.spikes: 6 2 6 1 5 3 7 2 / s.canyon!: 1 5 2 7 3 6 1 4 / b.saw: 1 2 1 2 v2 1 1 / c.mine*: % y ok j g 2 j w j g j / p.big^!: 1 1 1 2 1 1 / u.pistons: 5 2 6 3 5 2 5 / w.rings!: 6 2 5 1 6 3 / c.alt: j H j h j',
    // 46–50
    'Quiet Station|space|pal|windows,pillars|fr|A|c.spk: 3 j U j j D j / s.gates: 4 4 5 4 3 4 / c.spk*: L j D o j L U j D / u.gates: 4 5 4 3 / c.spk!: j j y j / b.spk: 5 4 4 5 / c.alt: j o j',
    'Bubble Reef|ocean|hiy|rings,crystals|sp|P|u.ribbon: 3 4 6 5 3 2 4 / c.spk: i j o j2 / s.pendulum*: 4 5 4 3 4 5 3 / c.hang!: y j U j D / b.pop: 4 3 3 4 3 2 2 / c.alt: i i j / u.drops: 5 4 3 5',
    'Glass Bridge|winter|nlh|girders,rays|ts|CB|c.spk: U j j j D U j D / s.ribbon: 5 6 4 3 2 4 / c.spk*!: U o U o U j D ok j / w.crystal: 6 2 5 3 6 / b.rails: 3 w3 x3 3 / c.gate: j T j j D j / u.needle!: 4 6 3 5 2 5',
    'Raven Keep|cave|slp|chains,arches|dd|TAP|c.hang!: @ j j B j U W D j / w.teeth: 6 2 6 3 5 1 6 / c.tow: W ro j W j / b.stal*: % 2 2 2 v2 2 w2 / s.press!: 3 6 3 5 2 6 / c.spk: s 2 j j s j / p.saw: 2 1 2 2 1 1 / w.gates^!: 5 2 6 1 5 3',
    'Zero Gravity|space|gwsx|rings,hexes|tt|TCPB|c.spk!: ( & o j oo j U o D ) j / p.orbit: 1 2 1 q2 1 2 1 / s.rings!: 3 6 2 5 4 1 6 / c.orbit*: q 3 j g 2 j s 2 j q j / b.midm: 3 2 3 2 3 2 2 / w.canyoni: 6 2 5 3 7 2 6 / u.pendulum^!: 3 6 2 4 6 2 / c.press: j B j h j / s.doorsi!: 5 2 6 3 4 1',
    // 51–55
    'Morning Rail|city|aqk|girders,windows|rs|B|c.spk: j j2 U j j D2 j / b.spk: 4 4 4 4 4 / c.spk: > j j j3 < j / s.canyon*: 4 4 4 5 6 6 5 4 / c.alt!: j y j2 / u.gates: 3 4 5 5',
    'Copper Mine|cave|qed|pillars,chains|dr|PA|c.tow: j W j2 W / c.spk*: U j U j U j U j D4 / u.steps: 3 4 5 4 3 4 2 / s.steps: 2 3 4 5 6 5 4 / c.hang!: j j o j / b.press: 4 3 4 3 4 2 / c.spk: L j D j j',
    'Frozen Clocktower|winter|hpn|rings,crystals|fd|TC|c.spk: j o j U j U o D j / u.ribbon: 2 3 5 6 4 3 / c.press*: & j j2 B j j U j D / b.orbit: 3 w3 3 3 v3 / s.needle!: 4 3 5 4 2 4 1 / c.alt: k j oo j / w.canyon: 5 3 6 2 5',
    'Viper Pit|matrix|kvc|chains,blocks|ps|TPB|c.pop!: @ j w j ok w j U j D / w.canyon: 6 2 5 1 6 3 7 2 / b.pop: 2 1 2 2 1 2 / c.mine*: % o j j y W q 2 j q j / s.mines!: 3 5 2 6 4 2 4 / p.spk: 2 1 1 2 1 1 / w.spikes^: 5 2 6 3 5 1 3 / c.tow!: W j h j',
    'Thunder Basilica|storm|pwlz|arches,rays|dd|BPTAZ|c.press!: @ & j j W ro j U ok D j / s.doors: 2 5 1 6 3 7 2 / p.stal!: 1 2 1 1 1 2 / w.teeth: 6 2 7 1 6 2 5 3 / c.orbit*: % B j g 2 w j g j h j / u.needle^!: 6 2 5 1 6 3 1 / b.big: 2 1 1 2 1 1 2 / s.pistons!: 3 6 2 5 4 1 / c.tow^!: W j oo W j j',
    // 56–60
    'Kite Festival|candy|mdt|cables,hexes|pp|P|u.gates: 4 5 6 6 5 4 3 3 / c.spk: j i j U j D / u.ribbon*: 2 4 6 4 2 4 6 / c.alt!: y j j2 o / b.spk: 4 3 5 3 / c.spk: i j i j',
    'Salt Flats|sunset|qmz|pillars,rays|ss|Z|c.spk: j j4 j L j j3 D j / s.canyon*: 4 3 2 2 3 4 5 5 / c.spk!: > j j j < / b.spk: 5 3 3 5 / c.saw: w j2 w j / u.gates: 3 5 4 4 / c.spk: j y j j',
    'Lumen Garden|ocean|iyk|crystals,cables|tf|BCA|c.orbit: j o j L j D / w.ribbon: 5 3 6 3 5 2 / c.spk*: & g 3 j j g 2 o j / u.drops: 4 5 3 5 4 / b.cage!: 3 3 w3 3 3 / s.crystal: 3 4 6 5 3 2 1 / c.alt!: k j U j D',
    'Static Cathedral|storm|lwg|arches,eq|df|TPAB|c.roof!: @ oo j U ok D j j / s.spikes: 3 5 2 6 4 3 / b.saw*: % 2 1 v2 2 1 w2 / c.press: j w y B j H j / w.saws!: 6 2 5 3 7 2 6 5 / u.pistons: 4 6 3 5 2 5 2 / p.cage^!: 1 2 1 2 1 / c.spk: s j j s2 j h j',
    'Dragon Spine|lava|edoz|girders,crystals|rd|TPBC|w.canyon!: 7 2 6 1 5 2 7 3 6 / c.tow: W r W U j U ro D j / s.teeth!: 2 5 3 6 1 5 4 / b.stal: 1 2 2 1 w2 1 2 / c.press*: % j q 2 w j q j Y 2 j / w.tunneln: 5 3 6 4 5 2 / p.pop!: 1 1 2 1 1 2 / s.doors^: 6 1 5 2 7 3 / c.alt^!: j h j ok w j / u.giants: 4 2 6 3 5',
    // 61–65
    'Windmill Road|city|kad|cables,arches|rt|B|c.spk: j j U j D j3 / u.pendulum: 4 4 5 4 3 / c.spk: o j j2 L j D / s.ribbon*: 5 4 2 2 4 6 6 / b.spk!: 4 3 4 3 1 / c.alt: j j i j',
    'Amber Vault|cave|dqz|windows,chains|dd|AC|c.gate: j2 j o j j / b.rails*: 3 w3 3 w3 3 w3 / c.spk!: U j y j D j / s.bars: 4 5 3 4 5 / c.tow: W j L j D / u.gates: 5 3 4 5 / c.hang: j j',
    'Orbit School|space|ahg|rings,windows|ts|CT|c.spk: ( j j j o ) j / s.rings*: 4 4 5 3 4 4 2 / c.orbit!: q 3 j j q 3 o j / p.spk: 3 2 3 3 2 / u.mines: 4 6 4 2 4 1 / b.spkm: 3 3 3 3 3 / c.alt!: ( y k j ) j',
    'Blizzard Engine|winter|nwlh|girders,rays|sr|TPB|c.press!: @ j j w j U oo D B j / s.pistons: 3 5 2 6 3 5 / c.mine: o w k j j / w.spikes*!: % 6 2 5 1 6 3 7 2 / b.press: 2 2 1 2 2 1 1 / u.drops^: 5 3 6 2 4 5 / c.spk!: g 2 j j g j h j / s.canyoni: 3 6 4 1 5 2',
    'Carnival of Teeth|candy|xjbf|eq,chains|pr|BPTA|c.saw!: @ w w ok w U w D w j / w.rings: 6 2 5 3 6 2 5 / s.teeth!: 1 4 2 6 3 7 2 5 / c.spk: Y 2 r j B j ro j / p.saw*: % 1 2 1 1 2 1 1 / u.needle^!: 2 6 3 5 1 7 / b.orbit: 1 q2 1 2 q1 2 / w.saws^!: 6 1 5 2 6 3 7 / c.tow: W h j W s 2 j s j',
    // 66–70
    'Pine Lantern|winter|nqa|crystals,cables|rf|P|c.hang: j j U j D i j / s.gates: 4 4 3 3 4 5 / c.spk*: L U j U j D j L j D / b.spk: 4 5 4 3 1 / u.ribbon!: 3 5 6 4 3 / c.alt: j o j j',
    'Tin Foundry|storm|lqe|girders,blocks|ds|BA|c.tow: j W j j U W D / u.pistons*: 4 4 3 5 4 7 / c.gate!: j y j j o / s.press: 4 5 4 3 4 / b.stal: 4 3 3 4 / c.spk: Y 2 j j / w.steps: 5 3 5 2 6',
    'Mirage Loop|sunset|zmq|arches,rays|ft|CTA|c.spk: z 3 j j2 j / b.orbit: 3 3 3 3 3 3 3 / c.alt*!: & z 2 w j z2 j U j D / s.ribbon: 3 2 4 6 5 3 / u.spikes: 4 6 3 5 3 / p.spk!: 2 3 2 3 / c.spk: q 3 o j q j',
    'Neural Storm|matrix|ycwk|windows,eq|pp|TPB|c.roof!: @ o j ok U j U j D oo j / s.mines: 3 6 2 5 4 2 / w.crystal!: 6 2 6 1 5 3 7 / b.rails: 2 w2 1 x2 2 1 / c.pop*: % w j h j g 2 j g j / u.needle: 3 5 2 6 4 1 / p.big^!: 2 1 1 2 1 1 1 / c.press: j B j w ro j',
    'Obsidian Crown|cave|sfol|arches,crystals|dd|TPBAC|c.press!: @ & W j ro W U j D B j / w.teeth!: 6 2 7 2 5 1 6 3 7 / s.doors: 2 6 3 5 1 6 2 / b.big!: 1 2 1 w2 1 1 2 / c.spk*: % s 2 w s 2 j H j kk j / u.pistons^: 3 6 2 5 1 6 / w.tunnel: 5 3 6 2 5 4 6 / p.stal^!: 1 1 1 2 1 1 2 / s.giants!: 5 2 6 3 7 1 / c.tow^: W j h j j3',
    // 71–75
    'Sea Glass|ocean|hri|crystals,rings|ff|B|c.spk: j j3 o j U j D / s.crystal*: 4 5 6 5 4 3 4 / c.hang: i j j L j D / u.gates!: 4 3 5 4 6 / c.alt: j y j2 j / w.canyon: 5 3 5 3',
    'Ferris Line|candy|btz|rings,cables|pt|PC|c.spk: y j yo j / c.orbit*!: Y 3 yk j y U j D / s.pendulum: 4 4 3 5 4 6 / b.mid: 4 3 4 3 2 / c.spk!: i i Y 2 j / u.ribbon: 5 6 4 2 3 / c.alt: y j',
    'Siren Dock|ocean|ymrh|pillars,windows|sd|TAB|c.gate!: j j U j o D j w / w.ribbon: 6 2 5 3 6 2 5 4 / b.pop: 2 3 2 2 3 3 / s.drops*: 3 5 2 6 4 3 4 / c.spk: H j j h2 j / u.mines!: 4 6 2 5 3 / p.spk: 3 2 2 3 2 3 / c.tow^: W ok j W',
    'Wildfire|lava|efd|rays,girders|dr|TPBZ|c.spk^!: @ j h j oo j > j j U j D < / s.canyon!: 2 5 6 3 1 4 7 5 / b.saw: 2 1 2 1 2 1 / c.tow*: % W j W ro W B j / w.canyon^!: 6 2 6 1 7 2 5 3 / u.drops: 5 2 6 3 4 / c.mine!: j y w k j h j / s.rings: 4 2 6 3 5 6',
    'Null Pointer|matrix|lvco|blocks,windows|ps|TPAB|c.roof!: & s 2 j s j oo j U j D / p.cage!: 1 1 2 1 1 1 2 / w.spikes: 6 3 7 1 5 2 6 3 / s.doors*: % 5 1 6 2 7 3 4 / c.press^!: j ok B j w H j q 2 j q / b.rails: 1 w1 2 x1 2 v1 / u.needle!: 6 2 5 3 7 1 / w.tunnelni: 5 3 5 2 6 4 / c.alt^!: j h ro j W j / s.pistons: 3 6 2 5 4',
    // 76–80
    'Sunday Drive|sunset|qde|cables,pillars|rs|Z|c.spk: 3 j j2 j3 U j j D / s.canyon: 4 5 6 5 4 3 / c.spk: L j j D j o j / u.gates*: 4 4 5 6 5 4 4 / b.spk!: 4 4 3 3 4 / c.alt: j y j U j D',
    'Mossy Steps|cave|kvq|crystals,arches|df|BA|c.spk*: U j U j U U j D U j U D / b.spk: 4 3 4 3 4 2 2 / c.hang: j o j j j2 / s.teeth: 4 4 5 3 4 2 / c.tow!: W j U W D / u.steps: 3 5 6 4 3 4 / c.spk: L j D',
    'Prism Walk|space|tgy|hexes,rays|tp|CBP|c.spk: o k o j2 j / s.rings: 4 4 6 4 2 4 / c.spk*!: kkk j ok j2 oko j / w.ribbon: 5 2 6 3 5 2 4 / b.cage: 3 2 3 w3 2 / u.mines!: 3 5 6 4 2 / c.alt: o j U k D j',
    'Gearbox|storm|eld|girders,rings|dd|TPA|c.press!: @ j j B j j U w D / b.press: 2 2 2 2 2 2 / s.pistons*: % 3 5 3 6 2 4 / c.gate: o j y j W / u.pistons!: 4 6 3 5 2 6 / w.steps: 6 2 5 3 6 1 / c.tow^: W j ro j W / p.stal!: 2 1 2 1 2 1 1',
    'Phoenix Rite|lava|fzeo|arches,eq|rd|BPTCZ|c.tow!: @ Y 3 r j W h j U ok D j / w.rings: 6 2 5 1 7 2 6 / u.giants!: 3 6 4 2 5 1 6 / b.saw: 1 1 v2 1 w2 1 2 / c.orbit*: % g 2 j w oo g j B j / s.doors!: 1 5 2 7 3 6 2 / p.big^: 1 1 2 1 1 / w.canyon!: 7 1 6 2 5 1 6 3 / c.press^: j H kk j s 2 j s j / s.spikes!: 3 6 2 5 4 1 4',
    // 81–85
    'Paper Planes|city|nat|cables,hexes|ft|P|s.ribbon: 4 4 5 6 6 5 4 3 2 3 / c.spk: j j j3 / u.gates: 3 4 4 5 5 4 / c.spk*: o j L j U j D o / s.canyon!: 4 5 3 4 5 4 / c.alt: j y j j2',
    'Beet Cellar|cave|mfq|chains,windows|dr|A|c.hang: j j2 j U j D / c.tow*: W j2 W W U j D W / b.stal: 4 4 3 3 4 2 / s.bars!: 4 5 3 5 4 7 / c.spk: y j j o j / u.spikes: 4 3 5 4 / c.spk: L j D j',
    'Aurora Mile|winter|ycgh|rays,crystals|sf|BCT|c.spk: j U o D j j / s.ribbon*: 2 3 5 6 5 3 2 4 6 / c.hang!: i o j k j / w.crystal: 6 2 5 3 6 2 5 7 / u.pendulum: 4 5 3 5 4 5 / b.spk: 3 w3 3 3 / c.alt!: > j j h < j j / p.spk: 3 2 3 2 3 3',
    'Hydraulic|storm|wlne|girders,pillars|ds|TPAZ|c.press!: @ j j2 j w U j D j / s.press: 3 5 2 6 4 3 1 / b.press*: % 2 1 2 2 1 2 / c.gate: oo j B j ro / u.pistons!: 5 3 6 2 4 6 / w.gates: 6 2 6 3 5 1 / c.press^!: W j h j y w / p.saw: 2 1 2 1 1',
    'Eclipse|space|slfx|rings,rays|tt|TPABC|w.canyon!: 6 2 6 1 5 3 7 2 6 / c.spk: s 2 j s j ok j U j D / p.orbit!: 1 1 q2 1 1 1 / s.doors*: % 6 2 7 1 5 3 6 / b.cagem: 2 2 1 2 2 1 2 / c.orbit^!: ( y oo j g 2 w g j ) B j / u.needle: 2 6 3 7 1 5 / w.tunneln!: 5 3 6 4 6 2 5 / s.giantsi: 4 1 6 2 5 / c.alt^!: j h W ro j j',
    // 86–90
    'Corner Cafe|candy|qtm|windows,cables|rr|B|c.spk: j j w j3 j U j D / b.spk: 5 4 4 4 / c.spk*: i j j i j j i U j D / s.gates: 5 4 4 3 4 / u.ribbon!: 3 4 6 4 3 / c.alt: o j j',
    'River Mouth|ocean|hia|cables,rings|sp|PZ|s.canyon*: 3 3 4 5 6 5 4 3 2 3 / c.spk: j o j L j D j / u.drops: 4 4 3 5 4 5 / c.hang!: y j j2 U j D / b.pop: 3 4 3 4 / w.canyon: 5 3 6 3 5 / c.spk: j j j',
    'Velvet Machine|city|jgxs|eq,girders|pd|BTC|c.alt!: & j k j U ok D j / b.mid: 3 2 3 2 3 3 3 / c.gate*: > oo j j h < B j / s.pendulum: 4 6 3 5 2 4 2 / w.steps!: 5 2 6 3 5 1 2 / p.spk: 2 3 2 2 / u.gates^: 3 6 4 2 5 / c.spk!: T j j j D j',
    'Bone Orchard|cave|lqos|chains,crystals|df|TPA|c.hang!: @ j W B j U j D w / s.saws: 3 5 2 6 4 2 5 / c.mine: ok j j q 2 j q j / w.teeth*!: % 6 2 5 2 7 1 6 / b.big: 3 2 2 2 3 / p.pop!: 2 1 2 1 2 1 1 1 / u.spikes^: 5 2 6 3 4 5 / c.tow^!: W ro W j h j',
    'Quantum Leap|space|xygz|hexes,eq|tr|TPBAC|c.spk!: & q 2 j g 2 j s 2 j q j / p.spk!: 1 1 1 2 1 1 1 2 / s.doors: 3 6 1 5 2 7 4 / u.needlei!: 5 2 6 1 5 3 4 / c.orbit*: % ( Y 2 ro j ) h oo j / w.rings^: 6 2 5 3 7 2 6 3 / b.rails!: 1 w1 1 x2 1 v1 2 / w.canyonn: 5 3 6 2 5 3 6 4 2 / c.press^!: j w B H j W j / s.mines^: 2 5 3 6 1 4',
    // 91–95
    'Hay Wagon|sunset|dqk|pillars,cables|rs|P|c.spk: j j U j j D j w / b.spk: 5 5 4 4 / c.tow: j W j j / s.canyon: 4 3 4 5 4 3 / c.spk*!: L j U j D o L j D / u.gates: 4 5 4 5',
    'Underpass|city|plw|pillars,girders|dd|AB|c.roof*: j j U j D j o j j / s.tunnel: 4 4 5 5 4 3 / c.gate: j2 w j j / b.rails: 3 w4 3 w4 / c.spk!: y j j U j D j1 / w.canyon: 5 3 5 4 / c.spk: j j j2',
    'Kelp Cathedral|ocean|vir|arches,cables|ft|CBA|c.spk: o U o D j j / u.ribbon: 3 5 6 4 2 3 / c.hang*: & U j U o U j D k j / w.ribbon: 6 2 5 3 6 5 / s.crystal!: 4 5 6 4 3 2 / b.orbit: 3 3 3 w3 / c.alt!: Y 2 o j j',
    'Siege Tower|storm|elof|arches,girders|dr|TPB|c.tow!: @ W U W U W U j D4 W j / s.teeth: 3 5 2 6 4 2 1 / b.stal: 2 2 2 v2 2 / c.press*: % j B j ro W j / w.gates!: 6 2 5 1 6 3 7 4 / u.giants: 4 2 6 3 5 4 / c.spk^!: h j oo U h D j / p.big: 2 1 2 2 1 1 1',
    'Acid Rain|matrix|kyco|rays,chains|df|TPABZ|c.pop!: @ w ok w j U w D j B j / s.drops!: 3 6 2 5 1 6 4 / b.saw: 1 2 1 1 v2 1 2 / w.saws!: 6 2 7 1 5 2 6 3 5 / c.mine*: % g 2 j w g j s 2 j s ro j / u.pendulum^: 3 6 2 5 4 1 2 / p.cage!: 1 1 2 1 1 2 2 / s.doors: 6 2 5 1 7 3 / w.spikesn^!: 5 3 6 2 5 4 6 4 / c.tow^: W h W kk j j',
    // 96–100
    'Little Harbor|ocean|han|cables,windows|rf|B|c.spk: 3 j U j D j2 j / s.gates*: 4 4 4 5 3 4 4 / c.spk: o j j L j D / b.spk: 4 4 5 4 / u.ribbon: 4 5 5 3 3 / c.alt!: j y j2 j j2',
    'Cider House|sunset|emq|chains,blocks|dr|PA|c.hang: j j o j U j D / b.pop: 4 3 4 4 / c.tow: W j W2 j / s.ribbon: 5 3 3 4 6 / c.spk*!: Y 2 i i j y j U j D / u.gates: 3 4 5 4',
    'Magnet Yard|storm|wnla|girders,hexes|sd|TCB|b.spk: 2 p2 3 p2 2 p2 / c.spk*: & z 3 j z 3 j j / b.rails!: p3 w3 p2 3 / s.bars: 4 2 5 6 4 / c.gate: j z 2 w j j / u.mines!: 5 3 6 4 2 4 / p.spk: 3 2 3 2 3 3 3 3 / c.alt: q 2 j q j',
    'Venom Lace|matrix|ckjv|cables,hexes|pt|TPAB|c.saw!: @ w j kk w j U ok D w / w.crystal: 6 2 5 1 6 3 7 2 1 / s.spikes!: 2 6 3 5 1 4 6 4 / c.hang: j H j s 2 j s j / b.orbit*: % 2 q2 1 2 q1 2 / u.needle!: 3 6 2 5 4 1 4 6 / p.saw^: 1 2 1 1 2 / c.press!: j B w ro j h j',
    'Final Ascent|storm|pwzfl|arches,rays|dd|TPBACZ|c.tow!: @ & U W U W U ro W D4 j / s.doors!: 2 5 3 7 1 6 2 5 / w.canyon: 6 1 7 2 6 1 5 3 7 / b.stal^!: 1 2 w1 1 v2 1 1 / c.press*: % T w j j D g 2 w j g B j / u.giants!: 4 1 6 2 7 3 5 / p.big^: 1 1 1 2 1 1 2 2 / w.tunnelni!: 5 3 6 4 5 2 6 / c.orbit^: h j oo w H j / s.pistons^!: 6 2 5 1 6 3 6',
    // 101–105
    'Cotton Sky|candy|ntm|rings,hexes|pf|C|s.ribbon: 4 5 6 6 5 4 / c.spk: i j j i j / u.ribbon*: 3 4 6 6 4 3 2 / c.spk!: ( j o j ) j / s.pendulum: 4 4 5 4 3 2 / b.spk: 4 4 4 / c.alt: j y j w',
    'Quarry Shift|cave|qel|pillars,girders|dd|TA|c.tow: j W j j W / s.steps*: 2 3 4 5 6 5 4 3 / c.gate: o j j2 j / b.press!: 4 3 3 4 2 / c.spk: U W U j D j / u.steps: 2 4 6 4 2 / c.hang!: y j j',
    'Mist Valley|winter|anh|crystals,rays|ff|BPA|c.spk: j L j D o j2 j / w.ribbon*: 5 3 6 2 5 3 6 / c.hang: j k j U j D j / s.canyon!: 3 2 4 6 5 3 2 / b.cage: 3 3 3 3 3 3 3 3 / u.mines: 4 5 3 6 4 / c.alt!: oo j j j1 / p.spk: 3 2 3',
    'Piston Opera|city|jxwe|eq,pillars|pd|TBPZ|c.press!: @ & j j j2 w U j D oo j / s.pistons!: 4 5 3 6 2 4 / b.press: 2 2 1 2 2 2 / c.gate*: % B j B j ro j / u.pistons: 3 6 4 2 5 7 / w.steps^!: 6 2 5 3 6 2 3 / p.stal: 2 1 1 2 1 1 1 1 / c.tow^!: W h W y j',
    'Serpent Code|matrix|cyvo|windows,cables|st|TPAC|w.canyon!: 5 7 3 5 1 3 6 2 7 4 6 1 / c.roof: s 2 j j s 2 ok j / w.teeth: 6 2 4 6 1 5 3 7 / s.doors!: 3 6 2 7 1 5 4 / b.saw*: % 1 1 2 v1 2 w1 1 / w.ringsn!: 5 3 6 2 5 4 / c.mine^!: j H w B j g 2 j g / u.drops: 3 6 2 5 1 / w.spikes^!: 6 2 5 1 6 3 5 2',
    // 106–110
    'Lemon Grove|sunset|dkq|cables,rings|rt|P|c.spk: j j3 y j j U j D / s.gates: 4 3 3 5 5 4 / b.spk*: 5 3 5 3 5 / c.alt!: j i j o j / u.ribbon: 3 5 5 4 / c.spk: L j D j j1',
    'Cargo Lines|city|ahl|girders,windows|ds|AZ|c.gate: j j U j j D j / u.pistons: 4 4 5 3 / c.spk*: T j j2 j D j T j D / s.bars!: 3 5 4 5 3 / b.rails: 3 w3 3 w3 / c.tow: W j o j / s.press: 4 5 4',
    'Cavern Echo|cave|sgi|crystals,arches|df|BCA|c.hang: o j U j D oo / b.stal*: 3 2 3 w2 3 2 / c.spk!: B j j y k j / w.crystal: 6 2 5 3 6 2 4 / s.teeth: 3 5 4 2 6 / u.spikes!: 4 6 3 5 7 / c.alt: & U o U j D / p.spk: 2 3 2',
    'Blood Moon Run|sunset|ofzs|rays,chains|rd|TPBA|c.spk^!: @ j j h j ok W j U j D / s.canyon!: 1 4 6 7 4 2 5 6 3 / p.pop: 2 1 2 1 2 1 1 1 1 / c.press*: % W B j ro j q 2 j q / w.saws!: 6 2 5 1 7 2 6 4 / b.big: 2 2 1 2 2 1 1 1 / u.needle^: 5 2 6 3 5 1 2 4 / c.saw^!: w oo w h w j',
    'Cryo Reactor|winter|nywhl|hexes,girders|tr|TPBACZ|c.press!: @ & j w ro U j D B j H j / w.tunnel!: 5 3 6 2 5 1 6 3 7 4 / u.pistons: 3 6 2 5 1 6 2 / c.orbit*: % s 2 w s 2 oo j g 2 j g / s.doorsn!: 2 5 3 6 1 4 6 / b.rails^: 1 w1 2 v1 1 x2 / p.big!: 1 1 1 1 2 1 / w.canyoni: 6 2 7 1 5 3 6 / c.tow^!: W h j kk W j j / s.giants: 4 6 2 5 1 / u.needlen!: 3 5 2 6 4 3 2',
    // 111–115
    'Postcard|city|qah|windows,cables|rf|B|c.spk: j j2 U j D L j D j / s.canyon*: 5 5 4 3 3 4 5 5 / c.alt: o j j w / u.gates: 4 3 5 4 3 / c.spk!: y j j2 j / b.spk: 4 5 3 4 1',
    'Autumn Wheel|sunset|edm|rings,pillars|st|PT|b.spk: 4 3 4 3 4 2 2 2 / c.saw: w j w j / b.mid*: 3 3 4 3 3 4 / c.spk!: o j y j U j D / s.rings: 4 4 5 3 6 / u.pendulum: 4 5 4 3 6 / c.hang: j i j',
    'Snow Globe|winter|ntg|rings,crystals|tp|CBA|c.orbit: j o j U o D / s.rings*: 4 5 5 3 3 4 5 / c.spk!: & ( y j o j ) j / w.ribbon: 5 3 6 2 5 2 / p.spk: 3 2 3 2 3 3 3 3 3 / u.drops: 4 5 3 4 6 7 6 / b.cage!: 3 w3 3 3 3 / c.alt: oo j',
    'Wrecking Crew|storm|dleo|chains,girders|dd|TPBZ|c.tow!: @ W W2 U j W D ro j / s.giants: 3 6 2 5 4 2 5 / b.big*!: % 3 2 2 3 2 2 / c.gate: B j y j w j / u.giants: 5 3 6 2 4 1 / w.gates^!: 6 2 5 3 7 1 4 6 / c.press: W h j W oo / s.drops!: 4 2 6 3 5 3',
    'Ghost Protocol|matrix|lvsp|windows,blocks|ff|TPABC|c.roof!: & s 2 j q 2 w q j U oo D j / s.doors!: 5 2 7 1 6 3 5 / w.crystal: 6 2 6 1 5 2 7 3 / p.orbit: 1 2 q1 1 2 1 / c.hang*: % g 2 j j g 2 H j B ro j / b.cage!: 1 2 1 w1 2 1 / u.needlei^: 3 6 2 5 1 6 4 3 / w.tunneln!: 5 3 6 4 2 6 3 5 / c.pop^!: w h w kk j / s.pistons: 2 6 3 5 1',
    // 116–120
    'Strawberry Lane|candy|mbt|hexes,cables|pp|PC|c.spk: j i j j3 y j / u.gates*: 5 6 6 4 3 3 4 5 / c.alt: j o j L j D j2 / s.ribbon!: 4 2 3 5 6 4 / b.pop: 4 4 3 4 1 / c.spk: i i j w',
    'Bronze Age|cave|qdf|arches,pillars|dr|AB|c.tow: j W j U j D W / c.gate: j j o j2 / s.teeth*: 4 4 3 5 5 4 / b.stal!: 3 4 3 3 4 / c.spk: L j D y j / w.steps: 5 3 6 3 / u.gates: 4 5 3',
    'Meteor Shower|space|egz|rays,rings|ts|PTBC|c.mine!: @ j o j j2 w U j D / s.drops*: % 3 4 6 2 5 4 3 / c.spk: ( k j oo j ) / u.drops!: 4 6 3 5 2 1 / b.orbit: 3 2 3 3 2 3 / w.saws: 5 2 6 3 5 2 4 2 / c.orbit^!: & y j o h j / p.spk: 2 2 3 2',
    'Ember Waltz|lava|zfeq|chains,eq|rd|TPBA|c.spk!: @ j j j2 oo j oo j U j D / w.canyon: 6 3 7 2 6 3 5 2 / c.tow*: % W j j2 W j j2 ro W / s.canyon!: 2 4 7 5 2 1 4 6 / b.saw: 2 2 1 2 2 1 1 1 1 / u.mines!: 5 2 6 3 4 6 / p.stal^: 2 1 1 2 1 1 1 1 1 / c.press^!: j B j h W j',
    'Titanfall Keep|storm|wfplz|arches,girders|dd|TPBACZ|c.press!: @ & W ro j U W D B j W j / s.teeth!: 1 5 2 6 3 7 1 4 / b.big: 2 1 2 1 w1 2 1 / w.canyon!: 7 1 6 2 7 1 5 3 6 2 / c.spk*: % T W j j D s 2 w s h oo j / u.pistons^!: 2 6 3 5 1 7 2 / p.cage: 1 1 1 2 1 1 1 / s.doors^!: 6 1 5 2 7 3 5 / w.tunnelni: 5 3 6 2 5 4 2 / c.tow^!: W h W kk W j / u.giantsi: 5 2 6 3 4 1 4 / b.railsn^!: 1 w1 1 x1 2 1',
    // 121–125
    'Tulip Field|candy|ktm|cables,crystals|rf|P|c.spk: j j w U j D j i j / s.ribbon: 3 4 5 6 5 4 3 / c.spk*: i U i U i j D i j / b.spk: 4 4 4 4 / u.gates!: 4 5 3 4 1 4 / c.alt: j j o',
    'Night Ferry|ocean|wha|windows,rays|ss|ZA|s.canyon: 4 4 3 2 3 4 / c.spk: j U j j D o j / u.ribbon: 5 4 3 4 6 / c.hang*: j j j3 T j j D3 j / b.rails!: 3 w4 3 3 / c.gate: j y j j j / w.canyon: 5 3 5',
    'Crystal Maze|cave|sgty|crystals,hexes|tf|BCT|c.spk: j U o D oo j / s.crystal*: 4 5 6 6 4 3 2 2 4 / b.cage!: 3 3 2 3 3 / c.alt: & L j U k D j / w.crystal: 6 2 5 2 6 3 / p.spk!: 3 2 2 3 / u.spikes: 4 6 3 5 4 / c.hang: B j j',
    'Turbine Hall|storm|helw|rings,girders|sd|TPBZ|c.gate^!: @ j j h j > j w j < / s.pendulum!: 3 6 2 5 4 6 3 / b.orbit^: 2 2 1 2 2 1 1 1 1 1 / c.orbit*: % o j w j q 3 j q / u.pistons!: 4 6 2 5 3 5 / w.rings: 6 2 5 3 6 1 4 / c.spk^!: h j H j oo / s.press: 5 3 6 2 4 6 4',
    'Hellmouth|lava|ofsfz|chains,arches|rd|TPBAC|c.saw!: @ w W w ro U w D B w / w.teeth!: 7 2 6 1 7 2 5 1 6 / s.giants: 3 6 1 5 2 7 / b.stal!: 1 1 w2 1 1 v1 2 / c.press*: % g 2 w j g Y 2 r j h j / p.big: 1 1 2 1 1 1 2 2 / w.canyonn^!: 5 2 6 3 5 1 6 4 / u.needle: 6 2 5 1 6 3 7 5 / s.doorsi!: 2 6 3 5 1 4 / c.tow^!: W h W s 2 j s kk W / w.saws^: 6 1 5 2 7 3 6',
    // 126–130
    'Granary|sunset|qek|pillars,blocks|dr|A|c.tow: j j W j U j D j / u.gates: 4 4 5 4 3 2 4 / c.spk*: U j j U j j D4 j L D / s.bars: 4 5 4 3 4 7 / c.hang!: o j j j / b.spk: 4 5 4 1',
    'Radio Silence|city|plx|windows,eq|fs|B|c.spk: j j3 j3 U j D / s.tunnel*: 4 4 4 5 5 4 3 3 / c.gate!: j o j j j2 w / b.mid: 4 3 4 3 2 2 / c.alt: w j y j / u.ribbon!: 3 5 4 6 / c.spk: L j D j3',
    'Magpie Nest|cave|ldr|chains,cables|dt|PCA|c.hang: j U j D o j / b.rails*: 3 w3 x3 w3 3 / c.spk!: Y 2 o j U j D / s.ribbon: 3 2 4 6 5 4 / u.pendulum: 4 5 3 4 5 6 / c.tow!: W k j W / w.steps: 5 2 6 3 5 6 / p.spk: 3 2 3 3',
    'Voltage Spike|matrix|ycdk|eq,girders|pp|TPBZ|c.spk!: @ & j j j oo j h j U ok D / p.saw: 2 1 2 1 2 1 1 1 1 1 / s.spikes!: 3 6 2 5 1 6 7 / c.pop*: % w y w q 2 j q j / w.canyon!: 6 2 6 1 5 3 7 2 1 / b.saw^: 2 1 2 1 1 1 / u.mines!: 4 6 2 5 3 6 7 / c.gate^: B j h W j',
    'Abyssal Throne|ocean|wsyfl|arches,rings|st|TPBACZ|c.roof!: @ & o j ok U s 2 j s D j / w.rings!: 6 2 7 1 5 2 6 3 7 / s.doors: 3 6 1 7 2 5 4 / b.orbit!: 1 q2 1 1 q1 2 1 / c.mine*: % ( ro j g 2 w g ) H B j / u.drops^!: 3 6 1 5 2 7 4 3 / w.tunnel: 5 3 6 2 5 1 6 4 / p.pop^!: 1 1 1 2 1 1 2 2 2 / s.rings: 4 2 6 3 5 1 3 / c.press^!: j W h j kk w j / w.spikesni: 5 3 6 4 5 2 5 / s.canyon^!: 1 5 7 3 2 6 4',
    // 131–135
    'Chalk Hills|winter|nlq|pillars,cables|rr|Z|c.spk: 2 j j U j D j L j D / s.gates: 4 5 4 4 3 / c.alt: j o j j3 / u.gates*: 3 3 5 5 3 3 5 / b.spk!: 4 4 3 4 1 1 / c.spk: y j j j3',
    'Signal Tower|city|axd|pillars,girders|ds|AB|c.spk*: U j U j U j U D4 U j D / s.steps: 2 4 6 5 3 / c.gate: j o j j j1 / b.rails!: 3 w3 3 w4 / c.spk: T j j D j / u.steps: 3 5 6 4 / c.alt!: h j j',
    'Lagoon Lights|ocean|riyt|rays,hexes|ft|BCP|c.spk: o j k j U j D / u.ribbon*: 2 4 6 6 4 2 3 5 / c.hang!: & i y j ok / s.pendulum: 4 5 3 5 4 6 / w.ribbon: 6 2 5 3 6 7 / b.pop!: 3 3 3 w3 3 / c.alt: j L j D o / p.spk: 2 3 2 3 3',
    'Blackout|storm|lpwg|windows,rays|ff|TPAB|c.roof!: @ j o j w U oo D j / s.doors: 3 5 2 6 4 2 1 4 / b.cage!: 2 2 2 w2 2 / c.hang*: % B j ro j s 2 j s / w.gates: 6 2 5 3 6 1 3 / u.needle!: 4 6 2 5 3 1 / p.stal^: 2 1 2 1 / c.tow^!: W h j W',
    'Molten Core|lava|fzodq|pillars,eq|rd|TPBACZ|c.tow!: @ & W W h W U ro D B j / s.canyon!: 1 5 7 2 6 1 4 7 3 / w.saws: 6 2 5 1 7 2 6 3 / b.big^!: 1 2 1 1 w2 1 1 / c.press*: % Y 2 r j g 2 w j g kk j / u.giants!: 3 6 1 5 2 7 4 5 / p.saw: 1 1 2 1 1 1 2 2 2 / w.tunneln!: 5 3 6 2 5 4 6 3 / s.pistons^: 6 2 5 1 6 3 2 / c.mine^!: j s 2 w s h W j / w.teethi: 6 1 5 3 7 2 / b.railsn!: 1 w1 2 v1 1 1',
    // 136–140
    'Orchard Bell|sunset|mqk|arches,cables|rf|P|c.spk: j j U j D o j j / b.spk: 4 5 4 5 1 / c.hang: j j i j j1 / s.ribbon*: 5 6 5 3 2 3 5 / c.alt!: j L j D y / u.gates: 4 3 5 4 1',
    'Clockwork|city|dqx|rings,girders|st|TA|c.gate*: j j2 o j j2 j U j D / b.press: 4 3 4 3 2 2 2 / s.pistons: 4 5 3 4 5 7 / c.spk!: y j k j / u.pistons: 3 5 4 6 5 / c.tow: W j W / w.steps: 5 3 6 2',
    'Starling Flight|space|tgn|hexes,rays|ts|CBP|u.ribbon*: 3 5 6 4 2 3 5 6 4 / c.spk: ( o j j ) j / s.ribbon: 2 4 6 5 3 2 / w.ribbon!: 5 3 6 2 5 3 6 3 / c.alt: & U j D k j / u.mines: 4 6 3 5 2 4 7 / b.spk!: 3 3 3 / s.crystal: 4 5 3 1',
    'Havoc Parade|candy|xbfj|chains,eq|pd|TPBZ|c.alt!: @ j w ok j U w D oo B j / u.needle: 3 5 2 6 4 1 3 / p.big!: 2 1 1 2 1 1 1 1 1 1 / c.orbit*: % g 2 j w g j h ro j / s.mines!: 3 6 2 5 1 4 / b.mid: 2 2 1 2 2 1 1 1 1 1 1 / w.gates^!: 6 2 5 1 7 3 2 / c.tow^: W y W kk j',
    'Void Emperor|space|spxfl|arches,hexes|tt|TPBACZ|c.spk!: @ & s 2 w q 2 j g 2 j s oo j / w.canyon!: 7 1 6 2 7 1 6 2 5 3 / s.doorsn: 2 6 1 5 3 7 2 / p.orbit!: 1 q1 1 1 q2 1 1 / c.press*: % T w ro j D B j H W j / u.needlei^!: 5 1 6 2 7 3 5 / b.cage: 1 1 w1 2 1 v1 1 / w.tunnelni!: 5 3 6 2 5 4 6 2 / s.giants^: 4 1 6 2 7 3 4 / c.tow^!: W h kk W s 2 w s j / w.rings^!: 6 2 5 1 6 3 7 4 3 / s.teethi: 3 6 2 5 1 4 2',
    // 141–145
    'Cherry Hour|sunset|mbq|cables,windows|rs|PC|c.spk: j i j U j D j j / s.canyon*: 4 5 6 5 3 2 3 5 / c.alt: o j y j / b.spk: 4 4 3 4 1 1 1 / c.hang!: L j U j D j / u.gates: 4 5 4 7',
    'Steel Canyon|storm|lhn|girders,pillars|dd|TA|c.tow: W j U W D j j / s.canyon: 3 2 4 6 5 3 1 / c.gate!: j o j j w / b.press*: 3 3 4 3 3 2 / u.pistons: 4 5 3 4 5 2 / c.spk: Y 2 j U j D / s.press!: 4 3 5 2',
    'Dream Engine|space|jgyt|rings,eq|tf|BCPA|c.orbit: & o j U ok D j / w.crystal*: 6 2 5 2 6 3 5 3 / p.spk: 2 3 2 2 3 3 3 / c.spk!: ( Y 2 o j ) y j / s.rings: 3 5 4 6 2 5 / b.orbit: 3 2 w3 2 3 / u.mines!: 5 3 6 4 / c.alt: z 3 j j',
    'Warpath|lava|feoz|chains,blocks|rd|TPBAZ|c.press!: @ j W j ro w U j D B j / s.teeth!: 2 5 3 6 1 4 7 / b.saw: 2 1 2 v2 1 2 / w.canyon*!: % 6 2 7 1 5 2 6 3 / c.tow: W h W y W / p.big!: 1 2 1 2 1 1 / u.drops^: 3 6 2 5 4 6 7 6 / s.doors^!: 6 2 5 1 4 / c.saw: w oo w j',
    'Omega Pulse|matrix|ofxyz|eq,hexes|pp|TPBACZ|c.spk!: @ & j h ok s 2 w s U ro D B j / w.spikes!: 6 1 7 2 6 1 5 3 7 2 / s.doors: 2 6 1 7 3 5 1 / b.rails^!: 1 w1 1 x1 v2 1 1 / c.orbit*: % ( g 2 w g ) Y 2 r j H kk j / u.needlen!: 3 6 2 5 1 6 4 3 5 / p.cage: 1 1 1 1 2 1 1 / w.tunnelni^!: 5 3 6 2 5 4 6 3 5 / s.pistonsi: 3 6 2 5 1 2 / c.press^!: W j h B W ro j / w.rings^: 7 2 5 1 6 3 / s.giantsn^!: 5 2 6 1 4 / p.big!: 1 1 2 1 1 2 2 2',
    // 146–150
    'Homecoming|city|aqc|windows,cables|rf|BP|c.spk: j j U j D j L j D / s.gates: 4 3 4 5 5 4 / c.alt*: & j o j U U j D4 y j / u.ribbon: 3 4 6 4 / b.spk!: 4 4 4 1 / c.hang: j i j j',
    'Lighthouse|ocean|dha|rays,pillars|ds|ACZ|c.spk: U U U j j D4 j / s.ribbon*: 2 2 3 4 5 6 6 5 / c.gate: j j y j w / w.canyon!: 5 3 6 2 5 3 2 / b.rails: 3 w3 3 3 2 / u.steps: 2 4 6 4 / c.alt: o L j D',
    'Aurora Crown|winter|ygnx|crystals,rings|tp|BCTP|c.spk: & o j k U oo D j / s.crystal*!: % 3 5 6 4 2 3 5 6 / w.ribbon: 6 2 5 3 6 2 1 / c.orbit!: q 3 j j q h j / u.pendulum: 4 6 3 5 2 3 / b.cage: 3 2 w2 3 2 / p.spk!: 2 2 2 3 / c.hang: Y 2 ok j',
    'Last Foundry|lava|efqo|girders,chains|dr|TPBAZ|c.tow!: @ W ro j U W D h W / w.teeth: 6 2 5 1 7 2 6 7 / s.press!: 3 6 2 5 4 1 2 3 / b.stal*: % 2 1 2 w2 1 2 / c.press: B j y w oo j / p.pop!: 2 1 1 2 1 1 1 1 1 1 1 / u.pistons^: 5 2 6 3 5 1 3 5 / c.gate^!: W j H j kk w / s.doors: 5 2 6 1 4 3 5',
    'NEON ENDGAME|space|fxzyol|arches,eq|rd|TPBACZ|c.press!: @ & j w h W s 2 w s U ro D B j / w.canyon!: 7 1 7 1 6 2 7 1 5 3 / s.doorsn!: 1 6 2 7 1 5 3 / b.big^: 1 1 w1 1 v2 1 1 / c.orbit*!: % T w kk j D g 2 w j g H ro j / u.needlei^!: 6 1 5 2 7 1 6 / p.orbit: 1 q1 1 1 q1 1 1 / w.tunnelni^!: 5 3 6 2 5 4 6 2 5 3 / s.giants^: 4 1 7 2 6 1 / c.tow^!: W h W B j s 2 j s oko W / w.spikes^!: 6 1 7 2 5 1 6 3 / b.railsn!: 1 w1 1 x1 1 v1 1 / s.teethi^!: 2 6 1 5 3 7 / c.alt^!: j h w ok W j j'
];
