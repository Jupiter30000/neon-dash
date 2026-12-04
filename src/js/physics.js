'use strict';
// =========================================================
// 4. ФИЗИКА ИГРЫ, КОЛЛИЗИИ И УМНЫЙ PHYSICS TRAJECTORY BOT
// =========================================================
let activeLevel = null;
let player = null;
let isHoldingInput = false;
let dashActive = false;
let deathRespawnTimer = 0;
let runUsedCheats = false;
let particles = [];
let snowflakes = [];
let camX = 0;
let camShake = 0;
let camZoom = 1.0;
let screenFlash = 0;
let bgTint = '#090d24';
let neonAccent = '#22d3ee';

for (let i = 0; i < 65; i++) {
    snowflakes.push({
        x: Math.random() * 1600,
        y: Math.random() * 900,
        r: 1.5 + Math.random() * 3,
        vx: -25 - Math.random() * 30,
        vy: 45 + Math.random() * 55
    });
}

// Триггеры, меняющие саму игру. Действуют в момент пересечения и живут в состоянии игрока,
// поэтому бот, симуляция и настоящий забег видят их одинаково
function applyPlayTrigger(ent, trig) {
    const value = trig.value;
    if (trig.type === 'trig_gravity') ent.gscale = Math.max(0.4, Math.min(2, value ?? 1));
    else if (trig.type === 'trig_speed') ent.speedMult = Math.max(0.8, Math.min(1.8, value ?? 1));
    else if (trig.type === 'trig_flip') ent.grav = (value ?? 1) >= 0.5 ? -1 : 1;
    else if (trig.type === 'trig_warp') ent.warp = Math.max(0.5, Math.min(1.5, value ?? 1));
}

function createFreshEntity() {
    return {
        x: 0,
        y: 0,
        vy: 0,
        grav: 1,
        mode: 'cube',
        speedMult: 1.0,
        t: 0,
        mini: false,
        gscale: 1,
        warp: 1,
        buffer: 0,
        dashVy: 0,
        rot: 0,
        onGround: true,
        dead: false,
        trail: []
    };
}

// Цвета темы: низ неба и неоновый контур
const THEME_COLORS = {
    city: ['#090d24', '#22d3ee'], winter: ['#081b33', '#38bdf8'], space: ['#120a2e', '#a78bfa'],
    cave: ['#1a1209', '#fbbf24'], sunset: ['#2b0f24', '#fb7185'], ocean: ['#04222e', '#2dd4bf'],
    lava: ['#2a0905', '#f97316'], matrix: ['#031a0c', '#4ade80'], candy: ['#2a0b2c', '#f472b6'],
    storm: ['#111827', '#93c5fd']
};

// =========================================================
// ГРУППЫ И ТРИГГЕРЫ ПРЕОБРАЗОВАНИЙ
// Всё положение группы — чистая функция ent.x: прогресс = (x - trig.x) / (10.8 * dur).
// Никакого накопленного состояния, поэтому бот, чекпоинты и стартпозиции видят то же, что игрок.
// =========================================================
const EASINGS = {
    linear: k => k,
    sineInOut: k => 0.5 - 0.5 * Math.cos(Math.PI * k),
    bounce: k => {
        const n = 7.5625, d = 2.75;
        if (k < 1 / d) return n * k * k;
        if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
        if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
        return n * (k -= 2.625 / d) * k + 0.984375;
    },
    elastic: k => (k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (2 * Math.PI / 3)) + 1),
    backInOut: k => {
        const c = 1.70158 * 1.525;
        return k < 0.5 ? (4 * k * k * ((c + 1) * 2 * k - c)) / 2 : (Math.pow(2 * k - 2, 2) * ((c + 1) * (k * 2 - 2) + c) + 2) / 2;
    }
};
const DEFAULT_EASE = 'sineInOut';

function triggerProgress(trig, x) {
    const dur = trig.dur ?? 0.5;
    if (x < trig.x) return 0;
    return dur > 0 ? Math.min(1, (x - trig.x) / (10.8 * dur)) : 1;
}

// Кривая по имени (неизвестное имя — плавная синусоида). Ей же пользуется предпросмотр редактора
function easeValue(name, k) {
    return (EASINGS[name] || EASINGS[DEFAULT_EASE])(Math.min(1, Math.max(0, k)));
}

const easedProgress = (trig, x) => easeValue(trig.ease, triggerProgress(trig, x));

const GROUP_TRIGGERS = ['trig_move', 'trig_rotate', 'trig_scale', 'trig_toggle', 'trig_alpha', 'trig_color', 'trig_pulse', 'trig_osc', 'trig_follow', 'trig_spawn',
    'trig_wave', 'trig_stop', 'trig_spin', 'trig_beatpop'];
const isTrigger = type => type.startsWith('trig_');

// Привязывает триггеры к объектам их групп. Вызывается при запуске уровня
function linkLevel(objects) {
    const byTarget = new Map(), groups = new Map();
    for (const o of objects) {
        delete o.rig;
        delete o.dyn;
        if (o.group && !isTrigger(o.type)) {
            if (!groups.has(o.group)) groups.set(o.group, []);
            groups.get(o.group).push(o);
        }
        if (o.target && GROUP_TRIGGERS.includes(o.type)) {
            if (!byTarget.has(o.target)) byTarget.set(o.target, []);
            byTarget.get(o.target).push(o);
        }
    }
    const dynamic = [];
    for (const [id, members] of groups) {
        const list = (byTarget.get(id) || []).slice().sort((a, b) => a.x - b.x);
        if (!list.length) continue;
        const of = type => list.filter(t => t.type === type);
        const rig = {
            cx: members.reduce((s, o) => s + o.x, 0) / members.length,
            cy: members.reduce((s, o) => s + o.y, 0) / members.length,
            move: of('trig_move'), rotate: of('trig_rotate'), scale: of('trig_scale'),
            toggle: of('trig_toggle'), alpha: of('trig_alpha'), color: of('trig_color'), pulse: of('trig_pulse'),
            osc: of('trig_osc'), spawn: of('trig_spawn'),
            wave: of('trig_wave'), stop: of('trig_stop'), spin: of('trig_spin'), beatpop: of('trig_beatpop'),
            // Следование: повторяем движения группы-источника, начиная с точки триггера
            follow: of('trig_follow').map(t => ({ x: t.x, moves: (byTarget.get(Math.round(t.value ?? 0)) || []).filter(m => m.type === 'trig_move') }))
        };
        // Порядок появления группы: по исходному x
        const order = members.slice().sort((a, b) => a.x - b.x || a.y - b.y);
        // Если группа уезжает по горизонтали, искать её объекты по исходному x уже нельзя
        const sideways = rig.rotate.length || rig.scale.length || rig.move.some(t => t.dx) || rig.osc.some(t => t.dx) || rig.follow.some(f => f.moves.some(t => t.dx));
        for (const o of members) {
            o.rig = rig;
            o.order = order.indexOf(o) / members.length;
            if (sideways) { o.dyn = true; dynamic.push(o); }
        }
    }
    return dynamic;
}

// «Стоп» замораживает движения, начатые до него: для них положение игрока как бы остаётся у стоп-триггера
function frozenAt(rig, trig, x) {
    for (const s of rig.stop) if (s.x >= trig.x) return Math.min(x, s.x);
    return x;
}

// Смещение объекта его группой при положении игрока x
function groupShift(obj, x) {
    const rig = obj.rig;
    const stopped = rig.stop.length > 0;
    const at = t => (stopped ? frozenAt(rig, t, x) : x);
    let dx = 0, dy = 0, angle = 0, scale = 1, spin = 0;
    for (const t of rig.rotate) angle += (t.value ?? 90) * easedProgress(t, at(t));
    for (const t of rig.scale) scale *= 1 + ((t.value ?? 1.5) - 1) * easedProgress(t, at(t));
    if (angle || scale !== 1) {
        // Положительный угол — по часовой стрелке на экране (ось y смотрит вверх)
        const a = -angle * Math.PI / 180, rx = (obj.x - rig.cx) * scale, ry = (obj.y - rig.cy) * scale;
        dx = rig.cx + rx * Math.cos(a) - ry * Math.sin(a) - obj.x;
        dy = rig.cy + rx * Math.sin(a) + ry * Math.cos(a) - obj.y;
    }
    for (const t of rig.move) {
        const k = easedProgress(t, at(t));
        dx += (t.dx || 0) * k;
        dy += (t.dy || 0) * k;
    }
    // Колебание: value периодов по dur секунд с амплитудой dx / dy
    for (const t of rig.osc) {
        const period = 10.8 * (t.dur || 1), cycles = t.value || 3, now = at(t);
        if (now < t.x || now > t.x + period * cycles) continue;
        const k = Math.sin((now - t.x) / period * Math.PI * 2);
        dx += (t.dx || 0) * k;
        dy += (t.dy || 0) * k;
    }
    // Волна: то же колебание по вертикали, но каждый следующий объект группы начинает чуть позже
    for (const t of rig.wave) {
        const period = 10.8 * (t.dur || 1), cycles = Math.round(t.value || 3);
        const phase = (at(t) - t.x) / period - obj.order;
        if (phase > 0 && phase < cycles) dy += (t.dy ?? 1) * Math.sin(phase * Math.PI * 2);
    }
    for (const f of rig.follow) {
        if (x < f.x) continue;
        for (const t of f.moves) {
            const k = easedProgress(t, at(f)) - easedProgress(t, f.x);
            dx += (t.dx || 0) * k;
            dy += (t.dy || 0) * k;
        }
    }
    // Вращение вокруг собственной оси, градусы по часовой стрелке. Останавливается там, где кончилось
    for (const t of rig.spin) {
        const time = Math.min(Math.max(0, at(t) - t.x) / 10.8, t.dur ?? 3);
        spin += 360 * (t.value ?? 1) * time;
    }
    return { dx, dy, angle, spin, scale: Math.max(0.1, scale) };
}

// =========================================================
// ПОВОРОТ И ОТРАЖЕНИЕ САМОГО ОБЪЕКТА
// Сначала отражение, потом поворот по часовой стрелке (ось y здесь смотрит вверх)
// =========================================================
const isTurned = o => !!(o.rot || o.flipX || o.flipY);
const RAD = Math.PI / 180;

function orientPoint(o, x, y, rot = o.rot || 0) {
    if (o.flipX) x = -x;
    if (o.flipY) y = -y;
    if (!rot) return [x, y];
    const c = Math.cos(rot * RAD), s = Math.sin(rot * RAD);
    return [x * c + y * s, y * c - x * s];
}

// Обратное преобразование: смещение игрока в собственных осях объекта
function localPoint(o, x, y, rot = o.rot || 0) {
    if (rot) {
        const c = Math.cos(rot * RAD), s = Math.sin(rot * RAD);
        [x, y] = [x * c - y * s, x * s + y * c];
    }
    return [o.flipX ? -x : x, o.flipY ? -y : y];
}

const quarterTurn = o => (o.rot || 0) - (o.rot || 0) % 90;

// Склон: треугольник без одного угла. floor — по нему идут сверху, rising — поднимается слева направо.
// Лишние 45° на столкновение не влияют
function slopeShape(o) {
    const [mx, my] = orientPoint(o, -0.5, 0.5, quarterTurn(o));
    return { floor: my > 0, rising: mx < 0 };
}

// Полублок: смещение центра и половины сторон в клетках. Лишние 45° на столкновение не влияют
function slabShape(o) {
    const [x, y] = orientPoint(o, 0, 0.25, quarterTurn(o));
    const ox = Math.round(x * 4) / 4, oy = Math.round(y * 4) / 4;
    return { ox, oy, hw: oy ? 0.5 : 0.25, hh: oy ? 0.25 : 0.5 };
}

// =========================================================
// ЦВЕТОВЫЕ КАНАЛЫ
// Цвет канала — чистая функция положения игрока: начальный цвет уровня плюс пройденные цветовые триггеры.
// Ход перехода округляется до двадцатых, чтобы не плодить спрайты
// =========================================================
const CHANNEL_TRIGGERS = ['trig_channel', 'trig_chpulse', 'trig_chcycle'];
const parseHex = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const toHex = rgb => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mixHex = (a, b, k) => {
    if (k <= 0) return a;
    if (k >= 1) return b;
    const p = parseHex(a), q = parseHex(b);
    return toHex(p.map((v, i) => v + (q[i] - v) * k));
};
const steps20 = k => Math.round(k * 20) / 20;

// Тот же цвет со сдвигом тона; у серых и белых насыщенность добавляется, иначе крутить было бы нечего
function shiftHue(hex, degrees) {
    const [r, g, b] = parseHex(hex).map(v => v / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + degrees) % 360;
    const l = Math.max(0.35, Math.min(0.65, (max + min) / 2));
    const s = Math.max(0.75, d ? d / (1 - Math.abs(max + min - 1) || 1) : 0);
    const c = (1 - Math.abs(2 * l - 1)) * Math.min(1, s);
    const f = n => { const k = (n + h / 30) % 12; return (l - c / 2 * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255; };
    return toHex([f(0), f(8), f(4)]);
}

// Возвращает функцию x -> { номер канала: цвет }
function paintTimeline(colors, objects) {
    const initial = {};
    for (const [id, c] of Object.entries(colors || {})) initial[id] = c.color;
    const list = objects.filter(o => CHANNEL_TRIGGERS.includes(o.type)).sort((a, b) => a.x - b.x);
    if (!list.length) return () => initial;
    return x => {
        const now = { ...initial };
        const effects = [];
        for (const t of list) {
            if (t.x > x) break;
            const id = t.channel || 1;
            if (t.type === 'trig_channel') now[id] = mixHex(now[id] || '#ffffff', t.color || '#ffffff', steps20(easedProgress(t, x)));
            else effects.push(t);
        }
        // Пульс и радуга временные: ложатся поверх и кончаются сами
        for (const t of effects) {
            const k = triggerProgress(t, x), id = t.channel || 1;
            if (k >= 1) continue;
            const from = now[id] || '#ffffff';
            if (t.type === 'trig_chpulse') now[id] = mixHex(from, t.color || '#ffffff', steps20(Math.abs(Math.sin(Math.PI * Math.round(t.value || 2) * k))));
            else now[id] = shiftHue(from, Math.round(360 * (t.value || 1) * k / 12) * 12);
        }
        return now;
    };
}

// Выключенная триггером группа не видна и не сталкивается. «Очередь» включает объекты по одному
function isToggledOff(obj, x) {
    if (!obj.rig || !(obj.rig.toggle.length || obj.rig.spawn.length)) return false;
    for (const t of obj.rig.spawn) if (x < t.x + 10.8 * (t.dur ?? 1) * obj.order) return true;
    let on = true;
    for (const t of obj.rig.toggle) if (x >= t.x) on = (t.value ?? 0) >= 0.5;
    return !on;
}

// Смещение подвижных объектов. Зависит только от положения игрока,
// поэтому бот и проверка проходимости видят ровно то же, что и игрок.
function objectOffsetY(obj, playerX) {
    return obj.rig ? ownOffsetY(obj, playerX) + groupShift(obj, playerX).dy : ownOffsetY(obj, playerX);
}

function ownOffsetY(obj, playerX) {
    const d = playerX - obj.x;
    switch (obj.type) {
        case 'saw_move': return 2 * Math.sin(d * 0.5);
        // Платформы из одной шестиклеточной секции движутся вместе
        case 'block_move': return 0.6 * Math.sin((playerX - Math.floor(obj.x / 6) * 6 - 3) * 0.4);
        case 'saw_drop': return Math.min(4, Math.max(0, (-d - 4) * 0.5));
        case 'saw_pop': return -Math.min(2, Math.max(0, (-d - 4) * 0.35));
        case 'saw_orbit': return 1.6 * Math.sin(d * 0.55);
        // Прессы: приезжают на место перед самым носом
        case 'block_drop': return Math.min(4, Math.max(0, (-d - 3) * 0.45));
        case 'block_rise': return -Math.min(4, Math.max(0, (-d - 3) * 0.45));
        default: return 0;
    }
}

function objectOffsetX(obj, playerX) {
    const own = obj.type === 'saw_orbit' ? 1.6 * Math.cos((playerX - obj.x) * 0.55) : 0;
    return obj.rig ? own + groupShift(obj, playerX).dx : own;
}

// Где объект находится сейчас для данного игрока
function objectPosition(obj, ent) {
    return { x: obj.x + objectOffsetX(obj, ent.x), y: obj.y + objectOffsetY(obj, ent.x) };
}

// Чистый декор физике не нужен: он лежит отдельно, чтобы не замедлять игру и бота
const isDecoType = type => type.startsWith('deco_') || type.startsWith('decor_') || type.startsWith('neon_') || type === 'contour_line';

const SAW_RADIUS = { saw_small: 0.3, saw: 0.5, saw_big: 1.0, saw_move: 0.5, saw_drop: 0.45, saw_pop: 0.45, saw_orbit: 0.45 };
// Шар: резкий толчок к другой поверхности и своя, более сильная гравитация
const BALL_FLIP = 12.0;
const BALL_GRAVITY = 76.0;
// Нажатие чуть раньше касания не пропадает: срабатывает при приземлении
const INPUT_BUFFER = 0.12;
const PLAY_TRIGGERS = ['trig_gravity', 'trig_speed', 'trig_flip', 'trig_warp'];
// Гравитационные кольца: лунная и тяжёлая гравитация
const GRAVITY_GATES = { grav_low: 0.65, grav_high: 1.4, grav_std: 1 };
// Корабль разгоняется мягко; при смене направления тяга чуть сильнее, чтобы он слушался
const SHIP = { up: 25.0, down: 22.0, limit: 8.4, brake: 1.35 };
const UFO = { gravity: 31.0, hop: 8.9, miniHop: 7.8, fall: 12.0 };
// Классическая волна: направление меняется мгновенно, путь — прямые под 45° к ходу уровня
// (вертикальная скорость равна горизонтальной при любом портале скорости). Мини-волна вдвое круче
const WAVE = { slope: 1, miniSlope: 2 };
const SPEED_PORTALS = { speed_slow: 0.8, speed_normal: 1.0, speed_fast: 1.25, speed_faster: 1.5, speed_fastest: 1.8 };

// Раскладывает запущенный уровень: декор отдельно, группы связаны с триггерами
function prepareLevel(level) {
    const all = (level.deco || []).concat(level.objects);
    level.dynamic = linkLevel(all);
    level.deco = all.filter(o => isDecoType(o.type));
    level.objects = all.filter(o => !isDecoType(o.type));
}

function launchLevel(lvlObj) {
    activeLevel = JSON.parse(JSON.stringify(lvlObj));
    activeLevel.objects.forEach(o => { o.used = false; });
    // Номера монет по порядку вдоль уровня: под ними они сохраняются при прохождении
    activeLevel.objects.filter(o => o.type === 'coin').sort((a, b) => a.x - b.x || a.y - b.y).forEach((o, i) => { o.coinIdx = i; });
    prepareLevel(activeLevel);
    setPaused(false);
    player = createFreshEntity();
    dashActive = false;
    deathRespawnTimer = 0;
    particles = [];
    camX = 0;
    camZoom = 1.0;
    camShake = 0;
    screenFlash = 0;
    runUsedCheats = false;
    [bgTint, neonAccent] = THEME_COLORS[activeLevel.theme] || THEME_COLORS[activeLevel.isXmas ? 'winter' : 'city'];
    mhState.botTrajectory = [];

    hideAllScreens();
    gameState = 'PLAYING';
    document.getElementById('hudBackBtn').classList.remove('hidden');
    document.getElementById('playingHud').classList.remove('hidden');
    updateExitLabels();
    document.getElementById('playingLevelTitle').textContent = `${activeLevel.name} (${activeLevel.diff})`;
}

function restartCurrentLevel() {
    if (activeLevel) launchLevel(activeLevel);
}

function startLevelById(id) {
    if (!id) return;
    const found = officialLevels.find(l => l.id === id)
        || savedCustomLevels.find(l => l.id === id)
        || communityLevels.find(l => l.id === id)
        || (typeof WEEKLY_LEVELS !== 'undefined' ? WEEKLY_LEVELS.find(l => l.id === id) : null);
    if (found) launchLevel(found);
}

function triggerPlayerDeath() {
    // dead уже может быть выставлен физикой, поэтому эффекты отмечаем отдельным флагом
    if (!player || player.deathHandled) return;
    player.deathHandled = true;
    player.dead = true;
    dashActive = false;
    deathRespawnTimer = 0.38;
    camShake = 14;
    screenFlash = 0.65;
    playSfx('death');
    for (let i = 0; i < 32; i++) {
        const ang = (Math.PI * 2 * i) / 32 + Math.random() * 0.2;
        const spd = 4 + Math.random() * 14;
        particles.push({
            x: player.x + 0.5,
            y: player.y + 0.5,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.45 + Math.random() * 0.25,
            color: i % 2 === 0 ? userStats.primaryColor : userStats.secondaryColor
        });
    }
}

const PLAYER_MODES = ['cube', 'ship', 'ball', 'ufo', 'wave', 'spider'];

function getNearbyObjects(xPos) {
    if (!activeLevel) return [];
    const near = activeLevel.objects.filter(o => !o.dyn && Math.abs(o.x - xPos) <= 3.0 && !(o.rig && isToggledOff(o, xPos)));
    // Уехавшие по горизонтали ищутся по их нынешнему месту. Список общий и для копий уровня, которые делает бот
    for (const o of activeLevel.dynamic || []) {
        if (!isDecoType(o.type) && !isToggledOff(o, xPos) && Math.abs(o.x + objectOffsetX(o, xPos) - xPos) <= 3.4) near.push(o);
    }
    return near;
}

function performSpiderTeleport(ent) {
    const targetDir = ent.grav === 1 ? 1 : -1;
    let bestY = targetDir === 1 ? 8 : 0;
    const nearby = getNearbyObjects(ent.x);
    for (const obj of nearby) {
        if (!obj.type.startsWith('block_')) continue;
        const slab = obj.type === 'block_slab' ? slabShape(obj) : null;
        if (Math.abs(ent.x - obj.x - objectOffsetX(obj, ent.x) - (slab ? slab.ox : 0)) < (slab ? 0.35 + slab.hw : 0.85)) {
            const oy = obj.y + objectOffsetY(obj, ent.x);
            if (slab) {
                const low = oy + slab.oy + 0.5 - slab.hh, high = oy + slab.oy + 0.5 + slab.hh;
                if (targetDir === 1 && low > ent.y + 0.5 && low - 1 < bestY) bestY = low - 1;
                if (targetDir === -1 && high < ent.y + 0.5 && high > bestY) bestY = high;
                continue;
            }
            if (targetDir === 1 && oy > ent.y + 0.5 && oy - 1 < bestY) bestY = oy - 1;
            if (targetDir === -1 && oy < ent.y - 0.5 && oy + 1 > bestY) bestY = oy + 1;
        }
    }
    ent.y = bestY;
    ent.grav *= -1;
    ent.vy = 0;
    ent.onGround = true;
}

function activateOrb(ent, obj, silent) {
    obj.used = true;
    ent.buffer = 0;
    if (!silent) playSfx('orb');
    const power = ent.mini ? 0.85 : 1;
    const launch = v => { ent.vy = v * power * ent.grav; ent.onGround = false; };
    if (obj.type === 'orb_red') launch(19.0);
    else if (obj.type === 'orb_black') launch(-20.0);
    else if (obj.type === 'orb_yellow') launch(14.8);
    else if (obj.type === 'orb_pink') launch(11.2);
    else if (obj.type === 'orb_blue') {
        ent.grav *= -1;
        launch(ent.mode === 'ball' ? -BALL_FLIP : 3.2);
    } else if (obj.type === 'orb_green') {
        ent.grav *= -1;
        launch(14.5);
    } else if (obj.type === 'orb_spider') {
        performSpiderTeleport(ent);
    } else {
        // Dash-орбы: прямо, вверх или вниз, пока кнопка зажата
        dashActive = true;
        let rise = obj.type === 'orb_dash_up' ? 8 : obj.type === 'orb_dash_down' ? -8 : 0;
        if (isTurned(obj)) {
            // Повёрнутый орб несёт туда, куда смотрит его черта; игрок всегда летит вперёд, поэтому круче ~60° не бывает
            const [vx, vy] = orientPoint(obj, 10.8, rise);
            rise = Math.round(Math.max(-1.8, Math.min(1.8, vy / Math.max(0.01, Math.abs(vx)))) * 10.8 * 1000) / 1000;
        }
        ent.dashVy = rise * ent.grav;
        ent.vy = ent.dashVy;
    }
}

function touchingOrb(ent) {
    for (const obj of getNearbyObjects(ent.x)) {
        if (!obj.type.startsWith('orb_') || (obj.used && !obj.multi)) continue;
        const at = objectPosition(obj, ent);
        if (Math.abs(ent.x - at.x) < 1.15 && Math.abs(ent.y - at.y) < 1.25) return obj;
    }
    return null;
}

// Действие кнопки по режиму; false, если сейчас оно невозможно
function modeAction(ent, silent) {
    if (ent.mode === 'cube' && ent.onGround) {
        ent.vy = (ent.mini ? 12.6 : 14.8) * ent.grav;
    } else if (ent.mode === 'ball' && ent.onGround) {
        ent.grav *= -1;
        ent.vy = -BALL_FLIP * ent.grav;
    } else if (ent.mode === 'ufo') {
        ent.vy = (ent.mini ? UFO.miniHop : UFO.hop) * ent.grav;
    } else if (ent.mode === 'spider' && ent.onGround) {
        performSpiderTeleport(ent);
        if (!silent) playSfx('jump');
        return true;
    } else return false;
    ent.onGround = false;
    if (!silent) playSfx('jump');
    return true;
}

function handleActionPress(isFromBot = false) {
    if (gameState !== 'PLAYING' || !player || player.dead) return;
    const orb = touchingOrb(player);
    if (orb) return activateOrb(player, orb, isFromBot);
    // Прыжок / действие по текущему режиму; в воздухе нажатие запоминается
    if (modeAction(player, isFromBot)) player.buffer = 0;
    else if (player.mode !== 'ship' && player.mode !== 'wave') player.buffer = INPUT_BUFFER;
}

// След волны — вершины пройденной ломаной в клетках. Прямой участок хранится двумя точками,
// поэтому углы остаются точными при любой скорости и частоте кадров
function recordWaveTrail(ent, startY) {
    if (ent.mode !== 'wave') {
        if (ent.trail?.length) ent.trail = [];
        return;
    }
    const p = { x: ent.x, y: ent.y };
    let trail = ent.trail;
    // Телепорт разрывает след
    if (!trail || Math.abs(p.y - startY) > 1.5) trail = ent.trail = [];
    const n = trail.length;
    if (n >= 2) {
        const a = trail[n - 2], b = trail[n - 1];
        if (Math.abs((b.x - a.x) * (p.y - b.y) - (b.y - a.y) * (p.x - b.x)) < 1e-7) trail[n - 1] = p;
        else trail.push(p);
    } else trail.push(p);
    while (trail.length > 2 && trail[1].x < ent.x - 24) trail.shift();
}

// isSim: прогон бота «в будущее», он не должен менять триггеры и эффекты уровня
function stepEntityPhysics(ent, dt, holding, isSim = false) {
    // «Течение времени» замедляет или ускоряет весь забег, не меняя траекторий
    dt *= ent.warp || 1;
    const baseSpeed = 10.8 * ent.speedMult;
    ent.x += baseSpeed * dt;
    ent.t = (ent.t || 0) + dt;
    const prevX = ent.x - baseSpeed * dt;
    const startY = ent.y;
    const ceilingTopY = 8.0;

    if (dashActive && holding) {
        ent.vy = ent.dashVy || 0;
    } else {
        dashActive = false;
        if (ent.mode === 'ship') {
            const dir = holding ? 1 : -1;
            let thrust = (holding ? SHIP.up : SHIP.down) * (ent.mini ? 1.25 : 1);
            if (ent.vy * ent.grav * dir < 0) thrust *= SHIP.brake;
            const limit = SHIP.limit * (ent.mini ? 1.12 : 1);
            ent.vy += dir * thrust * ent.grav * dt;
            ent.vy = Math.max(-limit, Math.min(limit, ent.vy));
        } else if (ent.mode === 'wave') {
            // Без инерции: толчки орбов, батутов и прежнего режима волна не сохраняет
            ent.vy = (holding ? 1 : -1) * ent.grav * baseSpeed * (ent.mini ? WAVE.miniSlope : WAVE.slope);
        } else {
            // Гравитация для Cube, Ball, UFO, Spider
            if (holding && ent.mode === 'cube' && ent.onGround) {
                ent.vy = (ent.mini ? 12.6 : 14.8) * ent.grav;
                ent.onGround = false;
            }
            const ball = ent.mode === 'ball', ufo = ent.mode === 'ufo';
            const limit = ball ? 26 : ufo ? UFO.fall : 22;
            ent.vy -= (ball ? BALL_GRAVITY : ufo ? UFO.gravity : 44.0) * (ent.gscale || 1) * ent.grav * dt;
            // НЛО падает неторопливо, но прыжок и батуты не обрезаются
            ent.vy = ent.grav === 1 ? Math.max(-limit, Math.min(22, ent.vy)) : Math.min(limit, Math.max(-22, ent.vy));
        }
    }

    ent.y += ent.vy * dt;
    ent.onGround = false;

    // ОСНОВНОЙ ПОЛ (Y = 0) И ВЕРХНИЙ ПОЛ / ПОТОЛОК (Y = 8)
    if (ent.y <= 0) {
        if (ent.mode === 'wave' && !mhState.noclip) ent.dead = true;
        ent.y = 0;
        if (ent.grav === 1 && ent.vy <= 0) { ent.vy = 0; ent.onGround = true; }
        else if (ent.grav === -1 && ent.vy < 0) { ent.vy = 0; ent.onGround = true; }
    }
    if (ent.y >= ceilingTopY) {
        if (ent.mode === 'wave' && !mhState.noclip) ent.dead = true;
        ent.y = ceilingTopY;
        if (ent.grav === -1 && ent.vy >= 0) { ent.vy = 0; ent.onGround = true; }
        else if (ent.grav === 1 && ent.vy > 0) { ent.vy = 0; }
    }

    // Ближайшие по горизонтали первыми: на стыке плиток опорой служит та, что под игроком
    const nearby = getNearbyObjects(ent.x).sort((a, b) => Math.abs(a.x - ent.x) - Math.abs(b.x - ent.x));
    for (let i = 0; i < nearby.length; i++) {
        const obj = nearby[i];
        const dx = ent.x - obj.x - objectOffsetX(obj, ent.x);
        const dy = ent.y - obj.y - objectOffsetY(obj, ent.x);
        // Масштабированная группа меняет и размер зоны касания
        const size = obj.rig ? groupShift(obj, ent.x).scale : 1;
        const adx = Math.abs(dx) / size;
        const ady = Math.abs(dy) / size;

        // Порталы и триггеры срабатывают по X на всю высоту уровня
        if (adx < 0.85) {
            if (obj.type.startsWith('portal_')) {
                const nextMode = obj.type.slice('portal_'.length);
                if (PLAYER_MODES.includes(nextMode) && ent.mode !== nextMode) {
                    ent.mode = nextMode;
                    ent.grav = 1;
                    // Волна гибнет на полу и потолке: даём запас на входе, а падение куба или корабля гасим
                    if (nextMode === 'wave') {
                        ent.y = Math.max(1.5, Math.min(6.5, ent.y));
                        ent.vy = Math.max(-3, Math.min(3, ent.vy));
                    }
                }
            } else if (obj.type.startsWith('speed_')) {
                ent.speedMult = SPEED_PORTALS[obj.type] || 1;
            } else if (obj.type === 'size_mini') {
                ent.mini = true;
            } else if (obj.type === 'size_normal') {
                ent.mini = false;
            } else if (obj.type.startsWith('tp_')) {
                // Телепорт срабатывает один раз: в кадр пересечения центра
                const gateX = ent.x - dx;
                if (prevX < gateX && ent.x >= gateX) {
                    ent.y = obj.type === 'tp_high' ? 6 : 1;
                    ent.vy = 0;
                }
            } else if (obj.type in GRAVITY_GATES) {
                ent.gscale = GRAVITY_GATES[obj.type];
            } else if (obj.type === 'grav_flip') {
                ent.grav = -1;
            } else if (obj.type === 'grav_normal') {
                ent.grav = 1;
            } else if (obj.type.startsWith('trig_') && prevX < obj.x && ent.x >= obj.x && PLAY_TRIGGERS.includes(obj.type)) {
                applyPlayTrigger(ent, obj);
            } else if (obj.type.startsWith('trig_') && !isSim && !obj.used) {
                obj.used = true;
                // Всё длительное — чистая функция положения игрока и читается отрисовкой; здесь только разовые толчки
                if (obj.type === 'trig_flash') screenFlash = 0.5 * (obj.value ?? 0.6);
                else if (obj.type === 'trig_pulse' && !obj.target) screenFlash = 0.22 * (obj.value ?? 1);
                else if (obj.type === 'trig_color' && !obj.target) neonAccent = obj.color || '#d946ef';
                else if (obj.type === 'trig_zoom') camZoom = obj.value || obj.zoom || 1.05;
                else if (obj.type === 'trig_shake') camShake = obj.value || 9;
            }
        }

        // Монеты: в прогоне «в будущее» не собираются
        if (obj.type === 'coin') {
            if (!isSim && !obj.used && !ent.dead && adx < 0.75 && ady < 0.85) {
                obj.used = true;
                playSfx('coin');
            }
            continue;
        }

        // Объект крутится триггером или повёрнут сам: опасности и батуты проверяются в его осях
        const spin = obj.rig && obj.rig.spin.length ? groupShift(obj, ent.x).spin : 0;
        let hx = adx, hy = ady, ly = dy;
        if (spin || isTurned(obj)) {
            const [px, py] = localPoint(obj, dx, dy, (obj.rot || 0) + spin);
            hx = Math.abs(px) / size;
            hy = Math.abs(py) / size;
            ly = py;
        }

        // Батуты
        if (hx < 0.85 && hy < 1.1) {
            if (obj.type === 'pad_yellow') {
                ent.vy = 18.2 * ent.grav;
                ent.onGround = false;
            } else if (obj.type === 'pad_pink') {
                ent.vy = 13.5 * ent.grav;
                ent.onGround = false;
            } else if (obj.type === 'pad_red') {
                ent.vy = 21.5 * ent.grav;
                ent.onGround = false;
            } else if (obj.type === 'pad_blue') {
                // Батут на полу отправляет на потолок и наоборот
                // Перевёрнутый вверх ногами батут действует наоборот
                const grav = (obj.y < 4 ? -1 : 1) * (isTurned(obj) && orientPoint(obj, 0, 1)[1] < -0.5 ? -1 : 1);
                if (ent.grav !== grav) {
                    ent.grav = grav;
                    ent.vy = -(ent.mode === 'ball' ? BALL_FLIP : 8.0) * grav;
                    ent.onGround = false;
                }
            }
        }

        // Твёрдые коллизии (Склон 45°, Блоки, Шипы и Пилы)
        if (obj.type === 'slope_45' && isTurned(obj)) {
            if (adx >= 0.92) continue;
            const shape = slopeShape(obj), sign = shape.floor ? 1 : -1;
            const progress = Math.max(0, Math.min(1, shape.rising ? dx + 0.5 : 0.5 - dx));
            const rel = dy * sign;
            if (rel > progress + (shape.rising ? 0.18 : 0.26) || rel < -0.45 || ent.vy * sign > 3.0) continue;
            // Спускающийся склон спереди — это стена: заехать на неё снизу нельзя
            if (!shape.rising && progress - rel > 0.55) {
                if (!mhState.noclip) ent.dead = true;
                continue;
            }
            ent.y = ent.y - dy + sign * progress;
            ent.vy = 0;
            ent.onGround = ent.grav === sign;
        } else if (obj.type === 'slope_45' && adx < 0.92) {
            const baseY = ent.y - dy;
            const progress = Math.max(0, Math.min(1, dx + 0.5));
            const slopeTop = baseY + progress;
            if (ent.y <= slopeTop + 0.18 && ent.y >= baseY - 0.45 && ent.vy <= 3.0) {
                ent.y = slopeTop;
                ent.vy = 0;
                ent.onGround = true;
            }
        } else if (obj.type === 'block_slab') {
            const slab = slabShape(obj);
            const rx = dx - slab.ox * size, ry = dy - slab.oy * size;
            const ax = Math.abs(rx) / size, ay = Math.abs(ry) / size;
            const reachX = 0.42 + slab.hw, reachY = 0.46 + slab.hh;
            if (ax >= reachX || ay > reachY + 0.041) continue;
            const center = ent.y - ry;
            if (ay >= reachY) {
                if (ry * ent.grav > 0 && ent.vy * ent.grav <= 0) {
                    ent.y = center + ent.grav * (0.5 + slab.hh * size);
                    ent.vy = 0;
                    ent.onGround = true;
                }
            } else if ((reachY - ay) * size <= (reachX - ax) * size + 0.14 && ry * ent.grav >= 0 && ent.vy * ent.grav <= 3.2) {
                ent.y = center + ent.grav * (0.5 + slab.hh * size);
                ent.vy = 0;
                ent.onGround = true;
            } else if (!mhState.noclip) {
                ent.dead = true;
            }
        } else if (obj.type.startsWith('block_') && adx < 0.92 && ady >= 0.96 && ady <= 1.001 && dy * ent.grav > 0 && ent.vy * ent.grav <= 0) {
            // Лежим на плитке: без этого игрок на блоках мелко дрожал и «отрывался» от опоры
            ent.y = ent.y - dy + ent.grav * 0.5 * (1 + size);
            ent.vy = 0;
            ent.onGround = true;
        } else if (obj.type.startsWith('block_') && adx < 0.92 && ady < 0.96) {
            const top = ent.y - dy; // высота блока с учётом движения
            const overlapX = (0.92 - adx) * size;
            const overlapY = (0.96 - ady) * size;
            if (overlapY <= overlapX + 0.14) {
                if (dy >= 0 && ent.grav === 1 && ent.vy <= 3.2) {
                    ent.y = top + 0.5 + 0.5 * size;
                    ent.vy = 0;
                    ent.onGround = true;
                } else if (dy <= 0 && ent.grav === -1 && ent.vy >= -3.2) {
                    ent.y = top - 0.5 - 0.5 * size;
                    ent.vy = 0;
                    ent.onGround = true;
                } else if (!mhState.noclip) {
                    ent.dead = true;
                }
            } else if (!mhState.noclip) {
                ent.dead = true;
            }
        } else if ((obj.type === 'spike' || obj.type === 'spike_down') && hx < (ent.mini ? 0.28 : 0.36) && hy < (ent.mini ? 0.34 : 0.44)) {
            if (!mhState.noclip) ent.dead = true;
        } else if (obj.type === 'spike_small' && hx < 0.3 && ly < 0.15 * size && ly > -0.55 * size) {
            if (!mhState.noclip) ent.dead = true;
        } else if (obj.type === 'spike_small_down' && hx < 0.3 && ly > -0.15 * size && ly < 0.55 * size) {
            if (!mhState.noclip) ent.dead = true;
        } else if (SAW_RADIUS[obj.type]) {
            const reach = SAW_RADIUS[obj.type] * size + (ent.mini ? 0.18 : 0.3);
            if (dx * dx + dy * dy < reach * reach && !mhState.noclip) ent.dead = true;
        }
    }

    // Отложенное нажатие: орб или поверхность, до которых не хватило пары кадров
    if (ent.buffer > 0 && !ent.dead) {
        const orb = touchingOrb(ent);
        if (orb) activateOrb(ent, orb, isSim);
        else if (ent.onGround && ent.mode !== 'ufo' && modeAction(ent, isSim)) ent.buffer = 0;
        else ent.buffer = Math.max(0, ent.buffer - dt);
    }

    if (!isSim) recordWaveTrail(ent, startY);

    // Чёткое вращение по режимам
    if (ent.mode === 'wave') {
        // Нос смотрит точно по направлению движения
        ent.rot = -Math.atan2(ent.vy, baseSpeed) * 180 / Math.PI;
    } else if (ent.mode === 'ship' || ent.mode === 'ufo') {
        ent.rot = Math.max(-32, Math.min(32, -ent.vy * 2.5));
    } else if (ent.mode === 'ball') {
        // Шар катится всегда, на потолке — в обратную сторону
        ent.rot += 560 * ent.speedMult * ent.grav * dt;
    } else if (!ent.onGround) ent.rot += 380 * ent.grav * dt;
    else ent.rot = Math.round(ent.rot / 90) * 90;
}


// Исходные функции физики для генератора уровней: настройки Mega Hack не должны менять геометрию
const rawPhysics = { step: stepEntityPhysics, press: handleActionPress };
