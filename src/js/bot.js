'use strict';
// =========================================================
// БОТ: планировщик на настоящей физике
// Поиск в глубину по решениям «держать / не держать» с памятью о пройденных состояниях.
// Стек поиска и есть план: бот исполняет его снизу и каждый шаг достраивает сверху.
// На поиск отведён общий бюджет времени на кадр экрана. Если запас плана мал, бот не идёт
// наугад, а просит игровой цикл подождать (update возвращает false) и думает дальше.
// =========================================================
const Bot = (() => {
    const SILENT = () => {};
    const CRUISE_MS = 6;          // бюджет поиска на кадр экрана, пока запаса достаточно
    const THINK_MS = 11;          // бюджет, пока игра ждёт бота
    const BLIND_FRAMES = 24;      // столько кадров идём по «лучшей попытке», если пути нет
    const COIN_NODES = 6000;      // сколько узлов тратим на одну монету, прежде чем махнуть рукой
    // Чем чаще гибель на одном месте, тем больше обязательный запас и тем дольше бот готов думать
    const SAFE_FRAMES = [45, 420, 900];
    const THINK_LIMIT_MS = [3000, 8000, 15000];
    // step — раз во сколько кадров меняется нажатие, q* — мелкость сетки «уже видел такое состояние»
    const TIERS = [
        { step: 2, qx: 12, qy: 10, qvy: 2 },
        { step: 1, qx: 48, qy: 40, qvy: 8 }
    ];
    const KEY_SKIP = new Set(['x', 'y', 'vy', 'rot', 'trail', 'prevX', 'prevY', 't', 'dead', 'deathHandled', 'botCounted']);
    const WORLD_SKIP = new Set(['rot', 'trail', 'prevX', 'prevY', 'deathHandled', 'botCounted']);
    // Эти объекты не меняют флаг used
    const STATIC = /^(block_|spike|saw|slope|deco|neon_|contour_)/;

    let plan = null;
    let thought = 0;              // сколько мс подряд игра ждала бота на этом месте
    let framed = false;           // игровой цикл сообщает о начале кадра: тогда бюджет общий на кадр
    let spent = 0;
    let fullScan = false;         // окна оказались неточными: считаем на всём уровне
    let divergence = 0;
    const memory = { level: '', x: 0, deaths: 0, told: false };
    const contexts = new WeakMap();
    const info = { nodes: 0, lead: 0, replans: 0, failures: 0, waits: 0, frameMs: 0, status: 'выключен' };

    const now = () => performance.now();

    // Копия значения из состояния игрока. Ссылки на объекты уровня остаются ссылками
    function copyValue(v) {
        if (!v || typeof v !== 'object') return v;
        if (Array.isArray(v)) return v.map(copyValue);
        if (v instanceof Set) return new Set(v);
        if (v instanceof Map) return new Map(v);
        if (typeof v.type === 'string' && typeof v.x === 'number') return v;
        const out = {};
        for (const k in v) out[k] = copyValue(v[k]);
        return out;
    }

    function cloneEntity(ent) {
        const copy = { ...ent };
        for (const key in copy) {
            const v = copy[key];
            if (v && typeof v === 'object') copy[key] = key === 'trail' ? [] : copyValue(v);
        }
        return copy;
    }

    function serial(v) {
        if (typeof v === 'number') return Math.round(v * 16);
        if (!v || typeof v !== 'object') return v;
        if (v instanceof Set || v instanceof Map) v = [...v];
        if (Array.isArray(v)) return `[${v.map(serial)}]`;
        if (typeof v.type === 'string' && typeof v.x === 'number') return `@${v.x}:${v.y}`;
        let s = '{';
        for (const k in v) s += `${k}=${serial(v[k])};`;
        return s;
    }

    // Всё, что симуляция может задеть в настоящем мире, сохраняется и возвращается назад
    function sandbox(fn) {
        const saved = { player, activeLevel, dashActive, gameState, noclip: mhState.noclip, sfx: playSfx };
        playSfx = SILENT;
        mhState.noclip = false;
        gameState = 'PLAYING'; // нажатия в физике действуют только на уровне
        try {
            return fn();
        } finally {
            player = saved.player;
            activeLevel = saved.activeLevel;
            dashActive = saved.dashActive;
            gameState = saved.gameState;
            mhState.noclip = saved.noclip;
            playSfx = saved.sfx;
        }
    }

    function contextFor(level) {
        let ctx = contexts.get(level);
        if (!ctx) contexts.set(level, ctx = { level, windows: new Map(), full: null });
        return ctx;
    }

    // Окажется ли уезжающий по горизонтали объект рядом с игроком, пока тот идёт по окну
    function comesNear(o, from) {
        for (let x = from; x <= from + 4; x += 0.25) {
            if (Math.abs(o.x + objectOffsetX(o, x) - x) < 8) return true;
        }
        return false;
    }

    // Копия уровня только с объектами вокруг x: физика та же, но не перебирает весь уровень на каждом шаге.
    // Порядок объектов сохраняется. Физика смотрит не дальше 3.4 клетки, окно берём с большим запасом.
    // Объекты, которые триггеры уводят в сторону (dyn), физика ищет в отдельном списке dynamic по нынешнему месту
    function windowAt(ctx, x) {
        const make = (objects, dynamic) => ({
            level: { ...ctx.level, objects, dynamic },
            // stateful — объекты, чей флаг used может меняться во время прогона
            stateful: objects.filter(o => !o.dyn && !STATIC.test(o.type)).concat(dynamic.filter(o => !STATIC.test(o.type)))
        });
        const all = ctx.level.dynamic || [];
        if (fullScan) return ctx.full || (ctx.full = make(ctx.level.objects, all));
        const cell = Math.floor(x / 2);
        let win = ctx.windows.get(cell);
        if (!win) {
            const from = cell * 2 - 8, to = cell * 2 + 10;
            win = make(ctx.level.objects.filter(o => !o.dyn && o.x > from && o.x < to), all.filter(o => comesNear(o, cell * 2)));
            ctx.windows.set(cell, win);
        }
        return win;
    }

    // Чуть строже, чем в физике (0.75 × 0.85): монета, засчитанная планом, соберётся и в игре
    function touchesCoin(ent, coin) {
        if (coin.rig && isToggledOff(coin, ent.x)) return false;
        const at = objectPosition(coin, ent);
        const size = coin.rig ? Math.min(1, groupShift(coin, ent.x).scale) : 1;
        return Math.abs(ent.x - at.x) < 0.72 * size && Math.abs(ent.y - at.y) < 0.8 * size;
    }

    // Прогон frames кадров из узла с кнопкой hold. Вызывать только внутри sandbox().
    function simulate(ctx, node, hold, frames, coins) {
        const ent = cloneEntity(node.ent);
        const win = windowAt(ctx, ent.x);
        const near = win.stateful;
        activeLevel = win.level;
        const before = new Array(near.length);
        for (let i = 0; i < near.length; i++) before[i] = near[i].used;
        const earlier = node.used.map(o => o.used);
        for (const o of node.used) o.used = true;
        let got = node.got;
        player = ent;
        dashActive = node.dash;
        if (!hold) dashActive = false;
        if (hold && !node.hold) handleActionPress(true);
        let ran = 0;
        while (ran < frames && !ent.dead && ent.x < ctx.level.length) {
            stepEntityPhysics(ent, FIXED_DT, hold, true);
            ran++;
            for (const coin of coins) {
                if (!got.includes(coin) && touchesCoin(ent, coin)) got = [...got, coin];
            }
        }
        let used = node.used;
        for (let i = 0; i < near.length; i++) {
            const o = near[i];
            if (o.used && !before[i] && !used.includes(o)) used = [...used, o];
        }
        // Настоящие флаги возвращаются на место: сначала у объектов окна, потом у взятых раньше по плану
        for (let i = 0; i < near.length; i++) near[i].used = before[i];
        for (let i = 0; i < node.used.length; i++) node.used[i].used = earlier[i];
        // Давно пройденные орбы помнить незачем
        const passed = o => o.x < ent.x - 8 && !o.group && o.type.startsWith('orb_');
        if (used.length && used.some(passed)) used = used.filter(o => !passed(o));
        return { ent, hold, dash: dashActive, used, got, frames: ran, choices: null, parent: null };
    }

    const rootNode = () => ({ ent: cloneEntity(player), hold: !!isHoldingInput, dash: dashActive, used: [], got: [], frames: 0, choices: null, parent: null });

    // Какое нажатие пробовать первым: от порядка зависит скорость поиска и красота траектории
    function preferHold(p, node) {
        const e = node.ent;
        if (node.dash) return true;
        if (e.mode !== 'ship' && e.mode !== 'wave' && e.mode !== 'ufo') return false;
        let target = 3.6;
        const coin = p.coins.find(c => c.x > e.x - 0.5 && c.x < e.x + 22 && !node.got.includes(c));
        if (coin) target = coin.y;
        if (e.mode === 'wave') {
            // С учётом плавного поворота: волна ещё немного проедет по инерции
            const diff = (target - (e.y + e.vy * 0.07)) * e.grav;
            return Math.abs(diff) < 0.7 ? node.hold : diff > 0;
        }
        if (e.mode === 'ship') return (target - (e.y + e.vy * 0.22)) * e.grav > 0;
        return !node.hold && (target - (e.y + e.vy * 0.2)) * e.grav > 1.1;
    }

    function choicesFor(p, node) {
        const first = preferHold(p, node);
        return [first, !first];
    }

    function stateKey(p, node) {
        const e = node.ent, q = TIERS[p.tier];
        let key = `${Math.round(e.x * q.qx)},${Math.round((e.t || 0) * 60)},${Math.round(e.y * q.qy)},${Math.round(e.vy * q.qvy)},${node.hold ? 1 : 0}${node.dash ? 1 : 0}`;
        for (const k in e) {
            if (!KEY_SKIP.has(k)) key += ',' + serial(e[k]);
        }
        for (const o of node.used) if (!o.type.startsWith('orb_') || o.group || Math.abs(o.x - e.x) < 5) key += `;${o.x}:${o.y}`;
        for (const c of node.got) key += `$${c.x}`;
        return key;
    }

    // Память о состояниях разложена по секундам уровня: пройденное прошлое выбрасывается
    function remember(p, node) {
        const second = Math.floor(node.ent.t || 0);
        let set = p.seen.get(second);
        if (!set) p.seen.set(second, set = new Set());
        const key = stateKey(p, node);
        if (set.has(key)) return false;
        set.add(key);
        return true;
    }

    function wantedCoins(level, fromX, skipped) {
        if (!mhState.botCoins) return [];
        return level.objects.filter(o => o.type === 'coin' && !o.used && o.x > fromX && !skipped.has(o)).sort((a, b) => a.x - b.x);
    }

    const hardness = () => Math.min(SAFE_FRAMES.length - 1, memory.level === levelId() ? memory.deaths : 0);
    const levelId = () => (activeLevel ? `${activeLevel.id}:${activeLevel.name}:${activeLevel.length}` : '');
    const baseTier = () => (hardness() >= 2 ? 1 : 0);

    function createPlan(tier, keep) {
        const skipped = keep && keep.level === activeLevel ? keep.skipped : new Set();
        const root = rootNode();
        const p = {
            level: activeLevel, owner: player, ctx: contextFor(activeLevel), tier, step: TIERS[tier].step, sub: 0, skipped,
            coins: wantedCoins(activeLevel, player.x - 0.5, skipped),
            stack: [root], seen: new Map(), best: root, blind: 0, done: false, exhausted: false,
            coinTries: 0, coinTarget: null
        };
        root.choices = choicesFor(p, root);
        return p;
    }

    const lead = p => (p.stack.length - 1) * p.step - p.sub;

    // Достраивает план. Возвращает, когда набран запас target, вышло время или вариантов не осталось
    function search(p, target, budgetMs) {
        if (p.done || p.exhausted || p.blind || lead(p) >= target) return;
        const started = now();
        let count = 0;
        sandbox(() => {
            while (!p.done && !p.exhausted && lead(p) < target) {
                if ((++count & 7) === 0 && now() - started >= budgetMs) break;
                const top = p.stack[p.stack.length - 1];
                if (!top.choices.length) {
                    // Узел, который уже исполняется, отменить нельзя
                    if (p.stack.length <= (p.sub ? 2 : 1)) { p.exhausted = true; break; }
                    p.stack.pop();
                    continue;
                }
                const child = simulate(p.ctx, top, top.choices.shift(), p.step, p.coins);
                info.nodes++;
                if (p.coinTarget && ++p.coinTries > COIN_NODES) { p.exhausted = true; break; }
                if (child.ent.dead) continue;
                const missed = p.coins.find(c => child.ent.x > objectPosition(c, child.ent).x + 1.2 && !child.got.includes(c));
                if (missed) { p.coinTarget ||= missed; continue; }
                if (p.coinTarget && child.got.includes(p.coinTarget)) { p.coinTarget = null; p.coinTries = 0; }
                if (!remember(p, child)) continue;
                child.choices = choicesFor(p, child);
                child.parent = top;
                p.stack.push(child);
                if (child.ent.x >= p.level.length) p.done = true;
                if (child.ent.x > p.best.ent.x) p.best = child;
            }
        });
        spent += now() - started;
    }

    // Путь от корня плана до узла или null, если узел остался в отброшенной ветке прошлого
    function pathTo(p, node) {
        const path = [];
        for (let n = node; n; n = n.parent) path.push(n);
        path.reverse();
        return path[0] === p.stack[0] ? path : null;
    }

    // Пути не нашлось: отказываемся от монеты, потом ищем точнее, в крайнем случае идём по самой длинной попытке
    function recover(p) {
        const coin = p.coinTarget || p.coins[0];
        if (coin) {
            p.skipped.add(coin);
            return createPlan(p.tier, p);
        }
        if (p.tier + 1 < TIERS.length) return createPlan(p.tier + 1, p);
        info.failures++;
        const next = createPlan(baseTier(), p);
        const path = !p.sub && pathTo(p, p.best);
        if (path && path.length > 1) {
            next.step = p.step;
            next.stack = path.slice(0, 1 + Math.ceil(BLIND_FRAMES / p.step));
            next.blind = next.stack.length - 1;
        } else {
            next.blind = 1;
        }
        return next;
    }

    // Ждать дольше нельзя: берём самую дальнюю из найденных веток
    function takeBest(p) {
        const path = pathTo(p, p.best);
        if (path && path.length > p.stack.length) {
            for (const n of path) n.choices ||= [];
            p.stack = path;
        }
    }

    // Запоминаем место гибели: на следующей попытке бот будет осторожнее и настойчивее
    function onDeath(ent) {
        if (!ent || ent.botCounted || !activeLevel) return memory.deaths;
        ent.botCounted = true;
        const id = levelId();
        const same = memory.level === id && Math.abs(ent.x - memory.x) < 20;
        memory.deaths = same ? memory.deaths + 1 : 1;
        if (!same) memory.told = false;
        memory.level = id;
        memory.x = ent.x;
        if (memory.deaths >= 3 && !memory.told) {
            memory.told = true;
            const pct = Math.floor(Math.min(100, ent.x / activeLevel.length * 100));
            if (typeof showToast === 'function') showToast(`Бот не может пройти место на ${pct}%. Попробуйте пройти его сами, включить noclip или отключить сбор монет`);
        }
        return memory.deaths;
    }

    function retire(p) {
        if (p && p.owner.dead && p.level === activeLevel) onDeath(p.owner);
    }

    function reset() {
        retire(plan);
        plan = null;
        thought = 0;
        mhState.botTrajectory = [];
        // Новая попытка начинается с отпущенной кнопки: прошлое нажатие бота не переносится
        if (mhState.botEnabled) isHoldingInput = false;
        else info.status = 'выключен';
        info.lead = 0;
    }

    function press(hold) {
        const pressed = hold && !isHoldingInput;
        isHoldingInput = hold;
        if (!hold) dashActive = false;
        if (pressed) {
            handleActionPress(true);
            if (typeof hackCountClick === 'function') hackCountClick();
        }
    }

    // Настоящий мир совпадает с корнем плана по всем полям состояния
    function matchesWorld(p) {
        const root = p.stack[0], e = root.ent;
        if (p.level !== activeLevel || p.owner !== player || root.hold !== !!isHoldingInput || root.dash !== dashActive) return false;
        for (const k in player) {
            if (WORLD_SKIP.has(k)) continue;
            const a = player[k], b = e[k];
            if (typeof a === 'number') { if (!(Math.abs(a - b) < 1e-6)) return false; }
            else if (a && typeof a === 'object') { if (serial(a) !== serial(b)) return false; }
            else if (a !== b) return false;
        }
        return true;
    }

    // Игровой цикл вызывает это в начале каждого кадра экрана
    function frameStart() {
        info.frameMs = spent;
        spent = 0;
        framed = true;
    }

    const allowance = limit => (framed ? Math.max(0, limit - spent) : limit);

    function showPath() {
        if (mhState.botShowPath === false) {
            mhState.botTrajectory = [];
            return;
        }
        const points = [{ x: player.x, y: player.y }];
        for (let i = 1; i < plan.stack.length && i < 140; i++) points.push({ x: plan.stack[i].ent.x, y: plan.stack[i].ent.y });
        mhState.botTrajectory = points;
    }

    // Вызывается перед каждым шагом физики и решает, держать ли кнопку на этом шаге.
    // false — шаг делать рано: игра должна подождать, пока бот ищет путь
    function update() {
        if (!mhState.botEnabled || !player || player.dead || !activeLevel) return true;
        if (!plan || plan.level !== activeLevel || plan.owner !== player) {
            retire(plan);
            if (!plan || plan.level !== activeLevel) { thought = 0; fullScan = false; divergence = 0; }
            plan = createPlan(baseTier(), plan);
        } else if (!plan.sub && !matchesWorld(plan)) {
            info.replans++;
            // Мир раз за разом расходится с прогнозом: возможно, окну не хватает объектов
            if (++divergence > 3) fullScan = true;
            plan = createPlan(baseTier(), plan);
        }
        if (memory.level === levelId() && player.x > memory.x + 20) memory.deaths = 0;
        const level = hardness();
        const safe = SAFE_FRAMES[level];
        const target = Math.max(safe + 30, Math.round((mhState.botHorizon || 6) * 60));
        const stepping = !!mhState.frameStepper;
        const budget = () => (stepping ? 60 : allowance(lead(plan) < safe && !plan.done ? THINK_MS : CRUISE_MS));
        const before = spent;

        if (!plan.blind) {
            search(plan, target, budget());
            // Тупик: пока есть время в кадре, пробуем следующие способы
            for (let i = 0; i < 4 && plan.exhausted && !plan.sub && !plan.blind; i++) {
                plan = recover(plan);
                if (budget() > 0.5) search(plan, target, budget());
            }
        }

        if (!plan.blind && !plan.done && lead(plan) < safe && !(plan.exhausted && plan.sub)) {
            if (!stepping && thought < THINK_LIMIT_MS[level]) {
                thought += Math.max(0.2, spent - before);
                info.waits++;
                info.lead = lead(plan);
                info.status = thought > 1200 ? 'путь пока не найден, думаю' : 'думаю, ищу путь';
                return false;
            }
            takeBest(plan);
        } else if (plan.done || lead(plan) >= safe * 2) {
            thought = 0;
        }

        let next = plan.stack[1];
        if (!next && !plan.done) {
            // Поиск не успел: берём первый шаг самой далёкой найденной попытки
            takeBest(plan);
            next = plan.stack[1];
        }
        if (!next) {
            press(false);
            info.status = plan.done ? 'финиш' : 'путь не найден';
            info.lead = 0;
            plan = null;
            return true;
        }
        press(next.hold);
        info.lead = lead(plan);
        info.status = plan.blind || (!plan.done && info.lead < safe) ? 'путь не найден, пробую наугад' : plan.done ? 'путь до финиша найден' : 'веду по плану';
        showPath();

        if (++plan.sub >= plan.step) {
            plan.sub = 0;
            plan.stack.shift();
            const root = plan.stack[0];
            root.parent = null;
            if (!pathTo(plan, plan.best)) plan.best = plan.stack[plan.stack.length - 1];
            const second = Math.floor(root.ent.t || 0);
            for (const key of plan.seen.keys()) if (key < second) plan.seen.delete(key);
            if (plan.blind && --plan.blind === 0) plan = null;
        }
        return true;
    }

    // Проверка проходимости уровня без игры на экране: тот же поиск от старта до финиша.
    // Возвращает функцию, которая считает не дольше ms и сообщает, чем всё кончилось
    function verifier(level, withCoins) {
        const prepared = JSON.parse(JSON.stringify(level));
        const coins = prepared.objects.filter(o => o.type === 'coin').sort((a, b) => a.x - b.x || a.y - b.y);
        coins.forEach((o, i) => { o.coinIdx = i; });
        prepared.objects.forEach(o => { o.used = false; });
        prepareLevel(prepared);
        const skipped = new Set();
        const LIMIT = 1500000;
        let nodes = 0, reached = 0, p = null;

        // План от самого старта: состояние настоящей игры здесь не участвует
        function start(tier) {
            const root = { ent: createFreshEntity(), hold: false, dash: false, used: [], got: [], frames: 0, choices: null, parent: null };
            const next = {
                level: prepared, owner: root.ent, ctx: contextFor(prepared), tier, step: TIERS[tier].step, sub: 0, skipped,
                coins: withCoins ? coins.filter(c => !skipped.has(c)) : [],
                stack: [root], seen: new Map(), best: root, blind: 0, done: false, exhausted: false,
                coinTries: 0, coinTarget: null
            };
            root.choices = choicesFor(next, root);
            return next;
        }

        const result = state => ({
            state, percent: Math.floor(Math.min(100, reached / prepared.length * 100)), x: reached,
            missedCoins: [...skipped].map(c => c.coinIdx + 1).sort()
        });

        return function advance(ms) {
            p ||= start(0);
            const before = info.nodes, began = now(), frameSpent = spent;
            while (!p.done && now() - began < ms) {
                search(p, Infinity, ms - (now() - began));
                reached = Math.max(reached, p.best.ent.x);
                if (!p.exhausted) continue;
                const coin = p.coinTarget || p.coins[0];
                if (coin) { skipped.add(coin); p = start(p.tier); }
                else if (p.tier + 1 < TIERS.length) p = start(p.tier + 1);
                else return result('blocked');
            }
            nodes += info.nodes - before;
            info.nodes = before;
            spent = frameSpent;
            if (p.done) return result('passable');
            return result(nodes > LIMIT ? 'unknown' : 'running');
        };
    }

    // Куда прилетит игрок, если frames кадров держать (или не держать) кнопку
    function predict(hold, frames) {
        if (!player || !activeLevel) return { points: [], dead: false };
        const ctx = contextFor(activeLevel);
        return sandbox(() => {
            let node = rootNode();
            const points = [{ x: node.ent.x, y: node.ent.y }];
            for (let f = 0; f < frames && !node.ent.dead && node.ent.x < ctx.level.length; f += 2) {
                node = simulate(ctx, node, hold, 2, []);
                points.push({ x: node.ent.x, y: node.ent.y });
            }
            return { points, dead: node.ent.dead };
        });
    }

    // Погиб бы игрок на этом шаге без noclip
    function wouldDie(hold) {
        const ctx = contextFor(activeLevel);
        return sandbox(() => simulate(ctx, { ...rootNode(), hold }, hold, 1, []).ent.dead);
    }

    return { update, reset, frameStart, onDeath, verifier, predict, wouldDie, sandbox, cloneEntity, info, getPlan: () => plan };
})();

// false — игре нужно подождать с очередным шагом физики
function updateSmartBot() {
    return Bot.update();
}
