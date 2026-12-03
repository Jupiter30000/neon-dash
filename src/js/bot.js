'use strict';
// =========================================================
// БОТ: планировщик на настоящей физике
// Поиск в глубину по решениям «держать / не держать» с памятью о пройденных состояниях.
// Стек поиска и есть план: бот исполняет его снизу и каждый шаг достраивает сверху
// в пределах отведённого времени. Реальный мир разошёлся с планом — планируем заново.
// =========================================================
const Bot = (() => {
    const SILENT = () => {};
    const BLIND_FRAMES = 30;     // столько кадров идём по «лучшей попытке», если пути нет
    const MIN_LEAD = 36;         // меньше этого запаса стараемся не ходить вслепую
    const URGENT_MS = 40;        // разовый потолок, когда план кончился прямо перед игроком
    const COIN_NODES = 2500;     // сколько узлов тратим на одну монету, прежде чем махнуть рукой
    const KEY_SKIP = new Set(['x', 'y', 'vy', 'rot', 'trail', 'prevX', 'prevY', 't', 'dead', 'deathHandled']);

    let plan = null;
    const info = { nodes: 0, lead: 0, replans: 0, failures: 0, status: 'выключен' };

    const now = () => performance.now();

    function cloneEntity(ent) {
        const copy = { ...ent };
        for (const key in copy) {
            const v = copy[key];
            if (v && typeof v === 'object') copy[key] = key === 'trail' ? [] : Array.isArray(v) ? v.slice() : { ...v };
        }
        return copy;
    }

    // Всё, что симуляция может задеть в настоящем мире, сохраняется и возвращается назад
    function sandbox(fn) {
        const saved = { player, activeLevel, dashActive, noclip: mhState.noclip, sfx: playSfx };
        playSfx = SILENT;
        mhState.noclip = false;
        try {
            return fn();
        } finally {
            player = saved.player;
            activeLevel = saved.activeLevel;
            dashActive = saved.dashActive;
            mhState.noclip = saved.noclip;
            playSfx = saved.sfx;
        }
    }

    // Копия уровня только с объектами вокруг x: физика та же, но не перебирает весь уровень на каждом шаге.
    // Движущиеся объекты ходят только по вертикали, поэтому окно по x их не теряет.
    function windowAt(ctx, x) {
        const cell = Math.floor(x / 4);
        let win = ctx.windows.get(cell);
        if (!win) {
            const objects = ctx.level.objects.filter(o => o.x > cell * 4 - 5 && o.x < cell * 4 + 11);
            // orbs — объекты, чей флаг used меняется во время прогона
            win = { level: { ...ctx.level, objects }, orbs: objects.filter(o => o.type.startsWith('orb_')) };
            ctx.windows.set(cell, win);
        }
        return win;
    }

    // Чуть строже, чем в физике (0.75 × 0.85): монета, засчитанная планом, соберётся и в игре
    function touchesCoin(ent, coin) {
        return Math.abs(ent.x - coin.x) < 0.72 && Math.abs(ent.y - coin.y - objectOffsetY(coin, ent.x)) < 0.8;
    }

    // Прогон frames кадров из узла с кнопкой hold. Вызывать только внутри sandbox().
    function simulate(ctx, node, hold, frames) {
        const ent = cloneEntity(node.ent);
        const win = windowAt(ctx, ent.x);
        const near = win.orbs;
        activeLevel = win.level;
        const before = near.map(o => o.used);
        const earlier = node.used.map(o => o.used);
        for (const o of node.used) o.used = true;
        let got = node.got;
        player = ent;
        dashActive = node.dash;
        if (hold && !node.hold) handleActionPress(true);
        if (!hold) dashActive = false;
        let ran = 0;
        while (ran < frames && !ent.dead && ent.x < ctx.level.length) {
            stepEntityPhysics(ent, FIXED_DT, hold, true);
            ran++;
            for (const coin of ctx.coins) {
                if (!got.includes(coin) && Math.abs(coin.x - ent.x) < 6 && touchesCoin(ent, coin)) got = [...got, coin];
            }
        }
        let used = node.used;
        for (let i = 0; i < near.length; i++) {
            const o = near[i];
            if (o.used && !before[i] && !used.includes(o)) used = [...used, o];
        }
        // Настоящие флаги возвращаются на место: сначала у орбов окна, потом у взятых раньше по плану
        for (let i = 0; i < near.length; i++) near[i].used = before[i];
        node.used.forEach((o, i) => { o.used = earlier[i]; });
        // Давно пройденные объекты помнить незачем
        if (used.some(o => o.x < ent.x - 8)) used = used.filter(o => o.x >= ent.x - 8);
        return { ent, hold, dash: dashActive, used, got, frames: ran, choices: null };
    }

    // Какое нажатие пробовать первым: от порядка зависит скорость поиска и красота траектории
    function preferHold(plan, node) {
        const e = node.ent;
        if (node.dash) return true;
        if (e.mode !== 'ship' && e.mode !== 'wave' && e.mode !== 'ufo') return false;
        let target = 3.6;
        const coin = plan.coins.find(c => c.x > e.x - 0.5 && c.x < e.x + 22 && !node.got.includes(c));
        if (coin) target = coin.y;
        if (e.mode === 'wave') {
            const diff = (target - e.y) * e.grav;
            return Math.abs(diff) < 0.7 ? node.hold : diff > 0;
        }
        if (e.mode === 'ship') return (target - (e.y + e.vy * 0.22)) * e.grav > 0;
        return !node.hold && (target - (e.y + e.vy * 0.2)) * e.grav > 1.1;
    }

    function choicesFor(plan, node) {
        const first = preferHold(plan, node);
        return [first, !first];
    }

    function stateKey(plan, node) {
        const e = node.ent;
        const q = plan.fine ? 4 : 1;
        let key = `${Math.round(e.x * 12 * q)},${Math.round((e.t || 0) * 60)},${Math.round(e.y * 10 * q)},${Math.round(e.vy * 2 * q)},${node.hold ? 1 : 0}${node.dash ? 1 : 0}`;
        for (const k in e) {
            if (KEY_SKIP.has(k)) continue;
            const v = e[k];
            key += typeof v === 'number' ? ',' + Math.round(v * 16) : typeof v === 'object' && v ? ',' + JSON.stringify(v) : ',' + v;
        }
        for (const o of node.used) if (Math.abs(o.x - e.x) < 5) key += `;${o.x}:${o.y}`;
        for (const c of node.got) key += `$${c.x}`;
        return key;
    }

    function wantedCoins(level, fromX, skipped) {
        if (!mhState.botCoins) return [];
        return level.objects.filter(o => o.type === 'coin' && !o.used && o.x > fromX && !skipped.has(o)).sort((a, b) => a.x - b.x);
    }

    function createPlan(fine, keep) {
        const same = keep && keep.level === activeLevel;
        const skipped = same ? keep.skipped : new Set();
        const root = { ent: cloneEntity(player), hold: !!isHoldingInput, dash: dashActive, used: [], got: [], frames: 0, choices: null };
        const p = {
            level: activeLevel, owner: player, fine, step: fine ? 1 : 2, sub: 0,
            windows: new Map(), skipped,
            coins: wantedCoins(activeLevel, player.x - 0.5, skipped),
            stack: [root], seen: new Set(), best: [root], blind: 0, done: false, exhausted: false,
            coinTries: 0, coinTarget: null
        };
        root.choices = choicesFor(p, root);
        return p;
    }

    const lead = p => (p.stack.length - 1) * p.step - p.sub;

    // Достраивает план. Возвращает, когда набран запас target, вышло время или вариантов не осталось
    function search(p, target, budgetMs) {
        const started = now();
        let count = 0;
        sandbox(() => {
            while (!p.done && !p.exhausted && lead(p) < target) {
                if ((++count & 15) === 0 && now() - started > budgetMs) break;
                const top = p.stack[p.stack.length - 1];
                if (!top.choices.length) {
                    // Узел, который уже исполняется, отменить нельзя
                    if (p.stack.length <= (p.sub ? 2 : 1)) { p.exhausted = true; break; }
                    p.stack.pop();
                    continue;
                }
                const child = simulate(p, top, top.choices.shift(), p.step);
                info.nodes++;
                if (p.coinTarget && ++p.coinTries > COIN_NODES) { p.exhausted = true; break; }
                if (child.ent.dead) continue;
                const missed = p.coins.find(c => child.ent.x > c.x + 1.2 && !child.got.includes(c));
                if (missed) { p.coinTarget ||= missed; continue; }
                if (p.coinTarget && child.got.includes(p.coinTarget)) { p.coinTarget = null; p.coinTries = 0; }
                const key = stateKey(p, child);
                if (p.seen.has(key)) continue;
                p.seen.add(key);
                child.choices = choicesFor(p, child);
                p.stack.push(child);
                if (child.ent.x >= p.level.length) p.done = true;
                if (p.stack[p.stack.length - 1].ent.x > p.best[p.best.length - 1].ent.x) p.best = p.stack.slice();
            }
        });
    }

    function matchesWorld(p) {
        const e = p.stack[0].ent;
        return p.level === activeLevel && p.owner === player && p.stack[0].hold === !!isHoldingInput
            && Math.abs(e.x - player.x) < 1e-6 && Math.abs(e.y - player.y) < 1e-6 && Math.abs(e.vy - player.vy) < 1e-6
            && e.grav === player.grav && e.mode === player.mode && e.speedMult === player.speedMult && p.stack[0].dash === dashActive;
    }

    // Пути не нашлось: отказываемся от монеты, потом ищем точнее, в крайнем случае идём по самой длинной попытке
    function recover(p) {
        const coin = p.coinTarget || (p.coins.length && p.coins[0]);
        if (coin) {
            p.skipped.add(coin);
            return createPlan(p.fine, p);
        }
        if (!p.fine) return createPlan(true, p);
        info.failures++;
        const next = createPlan(false, p);
        if (p.best.length > 1 && p.best[0] === p.stack[0] && !p.sub) {
            next.step = p.step;
            next.stack = p.best.slice(0, 1 + Math.ceil(BLIND_FRAMES / p.step));
            next.blind = next.stack.length - 1;
        } else {
            next.blind = 1;
        }
        return next;
    }

    function reset() {
        plan = null;
        mhState.botTrajectory = [];
    }

    function press(hold) {
        const pressed = hold && !isHoldingInput;
        isHoldingInput = hold;
        if (pressed) {
            handleActionPress(true);
            if (typeof hackCountClick === 'function') hackCountClick();
        }
        if (!hold) dashActive = false;
    }

    // Вызывается перед каждым шагом физики и решает, держать ли кнопку на этом шаге
    function update() {
        if (!mhState.botEnabled || !player || player.dead || !activeLevel) return;
        if (!plan || plan.level !== activeLevel || plan.owner !== player) {
            plan = createPlan(false, plan);
        } else if (!plan.sub && !matchesWorld(plan)) {
            info.replans++;
            plan = createPlan(false, plan);
        }
        const target = Math.round((mhState.botHorizon || 4) * 60);

        if (!plan.blind) {
            const have = lead(plan);
            search(plan, target, have < 90 ? 8 : 3);
            // План вот-вот кончится: тратим больше времени, лучше короткая заминка, чем смерть
            if (!plan.done && !plan.exhausted && lead(plan) < MIN_LEAD) search(plan, MIN_LEAD, URGENT_MS);
            for (let i = 0; i < 4 && plan.exhausted && lead(plan) <= (plan.sub ? plan.step : 0) + 1; i++) {
                if (plan.sub) break;
                plan = recover(plan);
                if (!plan.blind) search(plan, MIN_LEAD, URGENT_MS);
            }
            // Впереди тупик, но время ещё есть: начинаем более точный поиск с того места, где стоим
            if (plan.exhausted && !plan.sub && !plan.blind) plan = recover(plan);
        }

        let next = plan.stack[1];
        if (!next && !plan.done) {
            // Поиск не успел: берём первый шаг самой далёкой найденной попытки
            next = plan.best[0] === plan.stack[0] && plan.best[1];
            if (next) plan.stack = [plan.stack[0], next];
        }
        if (!next) {
            press(false);
            info.status = plan.done ? 'финиш' : 'путь не найден';
            plan = null;
            return;
        }
        press(next.hold);
        info.lead = lead(plan);
        info.status = plan.blind ? 'путь не найден, пробую' : plan.done ? 'путь до финиша найден' : 'веду по плану';

        if (mhState.botShowPath === false) mhState.botTrajectory = [];
        else {
            const points = [{ x: player.x, y: player.y }];
            for (let i = 1; i < plan.stack.length && i < 140; i++) points.push({ x: plan.stack[i].ent.x, y: plan.stack[i].ent.y });
            mhState.botTrajectory = points;
        }

        if (++plan.sub >= plan.step) {
            plan.sub = 0;
            plan.stack.shift();
            if (plan.best[0] !== plan.stack[0]) plan.best = plan.best[1] === plan.stack[0] ? plan.best.slice(1) : [plan.stack[0]];
            if (plan.blind && --plan.blind === 0) plan = null;
        }
    }

    // Куда прилетит игрок, если frames кадров держать (или не держать) кнопку
    function predict(hold, frames) {
        if (!player || !activeLevel) return { points: [], dead: false };
        const ctx = { level: activeLevel, windows: new Map(), coins: [] };
        return sandbox(() => {
            let node = { ent: cloneEntity(player), hold: !!isHoldingInput, dash: dashActive, used: [], got: [] };
            const points = [{ x: node.ent.x, y: node.ent.y }];
            for (let f = 0; f < frames && !node.ent.dead && node.ent.x < ctx.level.length; f += 2) {
                node = simulate(ctx, node, hold, 2);
                points.push({ x: node.ent.x, y: node.ent.y });
            }
            return { points, dead: node.ent.dead };
        });
    }

    // Погиб бы игрок на этом шаге без noclip
    function wouldDie(hold) {
        const ctx = { level: activeLevel, windows: new Map(), coins: [] };
        return sandbox(() => simulate(ctx, { ent: cloneEntity(player), hold, dash: dashActive, used: [], got: [] }, hold, 1).ent.dead);
    }

    return { update, reset, predict, wouldDie, sandbox, cloneEntity, info, getPlan: () => plan };
})();

function updateSmartBot() {
    Bot.update();
}
