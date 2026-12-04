'use strict';
// Отрисовка объектов уровня
const PORTAL_COLORS = {
    portal_cube: '#4ade80', portal_ship: '#f472b6', portal_ball: '#f87171',
    portal_ufo: '#fbbf24', portal_wave: '#38bdf8', portal_spider: '#c084fc'
};
const ORB_COLORS = {
    orb_yellow: '#facc15', orb_pink: '#f472b6', orb_blue: '#38bdf8', orb_green: '#4ade80',
    orb_spider: '#c084fc', orb_dash: '#22d3ee', orb_dash_up: '#a3e635', orb_dash_down: '#fb923c',
    orb_red: '#ef4444', orb_black: '#1f2937'
};
const PAD_COLORS = { pad_yellow: '#facc15', pad_pink: '#f472b6', pad_red: '#ef4444', pad_blue: '#38bdf8' };
// Блоки: [верх, низ, контур] (контур null — цвет текущей неоновой палитры)
const BLOCK_STYLES = {
    block_dark_neon: ['#0f172a', '#0f172a', null],
    block_grad_sunset: ['#f59e0b', '#31102f', '#ffffff'],
    block_blue_pillar: ['#38bdf8', '#090d24', '#ffffff'],
    block_1_0: ['#e2e8f0', '#64748b', '#ffffff'],
    block_ice: ['#bae6fd', '#0369a1', '#e0f2fe'],
    block_brick: ['#b45309', '#451a03', '#fdba74'],
    block_metal: ['#94a3b8', '#1e293b', '#cbd5e1'],
    block_lava: ['#7f1d1d', '#f97316', '#fbbf24'],
    block_matrix: ['#052e16', '#022c22', '#4ade80'],
    block_candy: ['#f9a8d4', '#be185d', '#ffffff'],
    block_crystal: ['#a78bfa', '#312e81', '#ddd6fe'],
    block_stone: ['#57534e', '#1c1917', '#a8a29e'],
    block_glass: ['rgba(125,211,252,0.35)', 'rgba(30,58,138,0.55)', '#7dd3fc'],
    block_circuit: ['#134e4a', '#042f2e', '#2dd4bf'],
    block_move: ['#fde047', '#713f12', '#fef9c3'],
    block_drop: ['#fca5a5', '#450a0a', '#f87171'],
    block_rise: ['#fdba74', '#431407', '#fb923c']
};

// ---------- Описания новых объектов для редактора: подпись, раздел, параметры ----------
const TRIGGER_BADGES = {
    trig_move: ['#4ade80', 'Mv'], trig_rotate: ['#38bdf8', 'Rt'], trig_scale: ['#a3e635', 'Sc'], trig_alpha: ['#cbd5e1', 'A'], trig_toggle: ['#f87171', 'On'],
    trig_color: ['#e879f9', 'C'], trig_pulse: ['#fde047', 'P'], trig_zoom: ['#38bdf8', 'Z'], trig_shake: ['#fb7185', 'S'], trig_flash: ['#ffffff', 'F'],
    trig_camera: ['#fbbf24', 'Cm'], trig_bg: ['#818cf8', 'Bg'], trig_ground: ['#a78bfa', 'Gr'], trig_beat: ['#f472b6', 'Bt'], trig_tilt: ['#2dd4bf', 'Tl'],
    trig_appear: ['#fdba74', 'Ap'], trig_particles: ['#93c5fd', 'Pt'],
    trig_osc: ['#86efac', 'Os'], trig_follow: ['#67e8f9', 'Fo'], trig_spawn: ['#bef264', 'Sq'], trig_swap: ['#c4b5fd', 'Sw'], trig_emitter: ['#fda4af', 'Em'],
    trig_burst: ['#fcd34d', 'Bu'], trig_ring: ['#a5f3fc', 'Rg'], trig_trail: ['#f9a8d4', 'Tr'], trig_hide: ['#94a3b8', 'Hd'], trig_gravity: ['#c084fc', 'G'],
    trig_speed: ['#4ade80', 'Sp'], trig_flip: ['#facc15', 'Fl'], trig_warp: ['#22d3ee', 'Tw'], trig_static: ['#fdba74', 'St'], trig_dark: ['#64748b', 'Dk'],
    trig_blur: ['#e2e8f0', 'Bl'], trig_weather: ['#7dd3fc', 'We'], trig_counter: ['#fb923c', '123'], trig_lasers: ['#f472b6', 'Lz']
};

const OBJECT_META = (() => {
    const meta = {};
    const add = (type, label, category, params = [], defaults = {}, ranges = {}, valueLabel) => {
        meta[type] = { label, category, params, defaults, ranges, ...(valueLabel ? { valueLabel } : {}) };
    };
    const trigger = (type, label, params, defaults, value) => add(type, label, 'triggers', params, defaults, value ? { value: value.slice(1) } : {}, value?.[0]);
    trigger('trig_move', 'Движение', ['target', 'dx', 'dy', 'dur', 'ease'], { target: 1, dx: 0, dy: 2, dur: 1, ease: 'sineInOut' });
    trigger('trig_rotate', 'Поворот', ['target', 'value', 'dur', 'ease'], { target: 1, value: 90, dur: 1, ease: 'sineInOut' }, ['Угол, градусы', -720, 720, 15]);
    trigger('trig_scale', 'Масштаб', ['target', 'value', 'dur', 'ease'], { target: 1, value: 1.5, dur: 1, ease: 'sineInOut' }, ['Во сколько раз', 0.2, 3, 0.1]);
    trigger('trig_alpha', 'Прозрачность', ['target', 'value', 'dur'], { target: 1, value: 0.2, dur: 0.5 }, ['Непрозрачность', 0, 1, 0.05]);
    trigger('trig_toggle', 'Вкл / Выкл', ['target', 'value'], { target: 1, value: 0 }, ['Группа: 0 выкл, 1 вкл', 0, 1, 1]);
    trigger('trig_color', 'Цвет', ['target', 'color', 'dur'], { color: '#d946ef', dur: 1, target: 0 });
    trigger('trig_pulse', 'Пульс', ['target', 'color', 'value', 'dur'], { color: '#ffffff', value: 1, dur: 1, target: 0 }, ['Сила', 0, 1, 0.05]);
    trigger('trig_flash', 'Вспышка', ['color', 'value', 'dur'], { color: '#ffffff', value: 0.6, dur: 0.4 }, ['Яркость', 0, 1, 0.05]);
    trigger('trig_zoom', 'Зум', ['value', 'dur'], { value: 1.08, dur: 0.8 }, ['Приближение', 0.8, 1.25, 0.01]);
    trigger('trig_shake', 'Тряска', ['value', 'dur'], { value: 9, dur: 0.5 }, ['Сила', 1, 20, 1]);
    trigger('trig_camera', 'Камера', ['dx', 'dy', 'dur', 'ease'], { dx: 0, dy: 1.5, dur: 1, ease: 'sineInOut' });
    trigger('trig_tilt', 'Наклон кадра', ['value', 'dur'], { value: 3, dur: 1 }, ['Угол, градусы', -8, 8, 0.5]);
    trigger('trig_bg', 'Цвет неба', ['color', 'dur'], { color: '#3b0a45', dur: 1.5 });
    trigger('trig_ground', 'Цвет земли', ['color', 'dur'], { color: '#0e3a6b', dur: 1 });
    trigger('trig_beat', 'Бит-пульсация', ['color', 'dur'], { color: '#22d3ee', dur: 4 });
    trigger('trig_appear', 'Появление объектов', ['value'], { value: 1 }, ['0 нет, 1 снизу, 2 сверху, 3 проявление, 4 всплытие, 5 сбоку, 6 кручение', 0, 6, 1]);
    trigger('trig_particles', 'Частицы', ['value', 'dur'], { value: 0, dur: 4 }, ['0 искры, 1 дождь, 2 снег, 3 угли, 4 конфетти', 0, 4, 1]);
    trigger('trig_osc', 'Колебание', ['target', 'dx', 'dy', 'dur', 'value'], { target: 1, dx: 0, dy: 1, dur: 1, value: 3 }, ['Сколько раз', 1, 20, 1]);
    trigger('trig_follow', 'Следование', ['target', 'value'], { target: 1, value: 2 }, ['За какой группой', 1, 99, 1]);
    trigger('trig_spawn', 'Появление по очереди', ['target', 'dur'], { target: 1, dur: 1 });
    trigger('trig_swap', 'Обмен неба и земли', ['dur'], { dur: 0.5 });
    trigger('trig_emitter', 'Излучатель частиц', ['color', 'value', 'dur'], { color: '#22d3ee', value: 0, dur: 3 }, ['0 фонтан, 1 вихрь, 2 дождь искр, 3 пузыри', 0, 3, 1]);
    trigger('trig_burst', 'Фейерверк', ['color', 'value'], { color: '#facc15', value: 3 }, ['Залпов', 1, 8, 1]);
    trigger('trig_ring', 'Ударная волна', ['color', 'value'], { color: '#ffffff', value: 2 }, ['Колец', 1, 5, 1]);
    trigger('trig_trail', 'След игрока', ['color', 'value', 'dur'], { color: '#22d3ee', value: 1, dur: 3 }, ['1 включить, 0 выключить', 0, 1, 1]);
    trigger('trig_hide', 'Скрыть игрока', ['value'], { value: 1 }, ['1 скрыть, 0 показать', 0, 1, 1]);
    trigger('trig_gravity', 'Сила тяжести', ['value'], { value: 0.7 }, ['Множитель', 0.4, 2, 0.05]);
    trigger('trig_speed', 'Скорость', ['value'], { value: 1.25 }, ['Множитель', 0.8, 1.8, 0.05]);
    trigger('trig_flip', 'Направление гравитации', ['value'], { value: 1 }, ['1 вверх, 0 вниз', 0, 1, 1]);
    trigger('trig_warp', 'Течение времени', ['value'], { value: 0.8 }, ['Темп', 0.5, 1.5, 0.05]);
    trigger('trig_static', 'Неподвижная камера', ['value', 'dy', 'dur'], { value: 1, dy: 1, dur: 0.8 }, ['1 закрепить, 0 отпустить', 0, 1, 1]);
    trigger('trig_dark', 'Темнота', ['value', 'dur'], { value: 0.7, dur: 0.8 }, ['Густота', 0, 0.85, 0.05]);
    trigger('trig_blur', 'Скоростное размытие', ['value', 'dur'], { value: 0.7, dur: 0.6 }, ['Сила', 0, 1, 0.05]);
    trigger('trig_weather', 'Погода', ['value'], { value: 1 }, ['0 ясно, 1 дождь, 2 снег, 3 пепел, 4 туман', 0, 4, 1]);
    trigger('trig_counter', 'Счётчик', ['color', 'value', 'dur'], { color: '#facc15', value: 3, dur: 1.5 }, ['Считать с', 1, 99, 1]);
    trigger('trig_lasers', 'Лазеры', ['color', 'value', 'dur'], { color: '#f472b6', value: 4, dur: 3 }, ['Лучей', 1, 8, 1]);
    add('grav_low', 'Лунная гравитация', 'portals');
    add('grav_high', 'Тяжёлая гравитация', 'portals');
    add('grav_std', 'Обычная сила тяжести', 'portals');
    const deco = (type, label, size) => add(type, label, 'decor', Object.keys(size), size, { ...(size.w ? { w: [1, 48, 1] } : {}), ...(size.h ? { h: [1, 12, 1] } : {}) });
    deco('deco_bar', 'Неоновая балка', { w: 5 });
    deco('deco_block', 'Неоновая панель', { w: 3, h: 2 });
    deco('deco_strip', 'Полоса в грунте', { w: 5 });
    deco('deco_pillar', 'Неоновый столб', { h: 5 });
    deco('deco_chain', 'Длинная цепь', { h: 4 });
    deco('deco_window', 'Стена окон', { w: 4, h: 5 });
    deco('deco_ring', 'Орбита', { w: 2 });
    deco('deco_arch', 'Арка', { w: 7, h: 7 });
    deco('deco_ray', 'Луч света', { w: 2, h: 11 });
    deco('deco_cable', 'Гирлянда', { w: 8 });
    deco('deco_hex', 'Соты', { w: 2 });
    deco('deco_eq', 'Эквалайзер', { w: 6, h: 4 });
    deco('deco_crystal', 'Кристалл большой', { h: 4 });
    deco('deco_girder', 'Ферма', { w: 6 });
    return meta;
})();

function drawPolygon(g, points, close = true) {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    if (close) g.closePath();
}

function drawCircle(g, x, y, r) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
}

function drawStar(g, x, y, r, inner, spikes, angle = 0) {
    drawPolygon(g, Array.from({ length: spikes * 2 }, (_, i) => {
        const a = angle + i * Math.PI / spikes, d = i % 2 ? inner : r;
        return [x + Math.cos(a) * d, y + Math.sin(a) * d];
    }));
}

// ---------- МАТЕРИАЛЫ: объекты с освещением рисуются один раз во внеэкранные спрайты ----------
const materialCache = new Map();
const SPRITE_RES = 2;

function materialSprite(key, w, h, paint) {
    let sprite = materialCache.get(key);
    if (sprite) return sprite;
    if (materialCache.size > 900) materialCache.clear();
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * SPRITE_RES);
    canvas.height = Math.ceil(h * SPRITE_RES);
    const g = canvas.getContext('2d');
    g.setTransform(SPRITE_RES, 0, 0, SPRITE_RES, 0, 0);
    paint(g);
    materialCache.set(key, canvas);
    return canvas;
}

function linearFill(g, x1, y1, x2, y2, stops) {
    const grad = g.createLinearGradient(x1, y1, x2, y2);
    stops.forEach(([at, color]) => grad.addColorStop(at, color));
    return grad;
}

function radialFill(g, x, y, r0, r1, stops) {
    const grad = g.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach(([at, color]) => grad.addColorStop(at, color));
    return grad;
}

// Фактура материала внутри клетки
function blockTexture(g, type, c, edge) {
    const u = c / 8;
    const line = (...p) => { drawPolygon(g, p, false); g.stroke(); };
    // Зернистость: детерминированные крапинки
    let seed = type.length * 131 + type.charCodeAt(type.length - 1);
    for (let i = 0; i < 26; i++) {
        seed = (seed * 9301 + 49297) % 233280;
        const x = seed % 97 / 97 * (c - 3), y = (seed >> 5) % 89 / 89 * (c - 3);
        g.fillStyle = i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.18)';
        g.fillRect(x + 1, y + 1, 1.6, 1.6);
    }
    g.strokeStyle = edge;
    g.lineWidth = 1.2;
    g.globalAlpha = 0.55;
    if (type === 'block_brick') {
        g.strokeStyle = 'rgba(0,0,0,0.75)'; g.lineWidth = 2;
        line([0, 4 * u], [c, 4 * u]); line([4 * u, 0], [4 * u, 4 * u]); line([2 * u, 4 * u], [2 * u, c]);
        g.strokeStyle = 'rgba(255,220,180,0.45)'; g.lineWidth = 1;
        line([0, 4 * u + 1.5], [c, 4 * u + 1.5]);
    } else if (type === 'block_metal') {
        for (let i = 1; i < 8; i++) { g.globalAlpha = i % 2 ? 0.14 : 0.07; g.strokeStyle = '#ffffff'; line([0, i * u], [c, i * u - u * 0.4]); }
        g.globalAlpha = 0.9;
        for (const [a, b] of [[1.5, 1.5], [6.5, 1.5], [1.5, 6.5], [6.5, 6.5]]) {
            g.fillStyle = '#0f172a'; drawCircle(g, a * u + 0.6, b * u + 0.8, u * 0.55); g.fill();
            g.fillStyle = '#e2e8f0'; drawCircle(g, a * u, b * u, u * 0.45); g.fill();
        }
    } else if (type === 'block_ice' || type === 'block_glass') {
        g.fillStyle = linearFill(g, 0, 0, c, c, [[0, 'rgba(255,255,255,0.45)'], [0.35, 'rgba(255,255,255,0.05)'], [0.5, 'rgba(255,255,255,0.28)'], [0.62, 'rgba(255,255,255,0)']]);
        g.globalAlpha = 1; g.fillRect(0, 0, c, c);
    } else if (type === 'block_crystal') {
        g.fillStyle = 'rgba(255,255,255,0.22)'; drawPolygon(g, [[4 * u, u], [7 * u, 4 * u], [4 * u, 4 * u]]); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.28)'; drawPolygon(g, [[4 * u, 7 * u], [u, 4 * u], [4 * u, 4 * u]]); g.fill();
        drawPolygon(g, [[4 * u, u], [7 * u, 4 * u], [4 * u, 7 * u], [u, 4 * u]]); g.stroke();
    } else if (type === 'block_circuit' || type === 'block_matrix') {
        line([2 * u, c], [2 * u, 5 * u], [5 * u, 2 * u], [c, 2 * u]);
        g.fillStyle = edge; for (const [a, b] of [[2, 5], [5, 2], [6, 6]]) { drawCircle(g, a * u, b * u, u * 0.45); g.fill(); }
    } else if (type === 'block_candy') {
        g.strokeStyle = '#ffffff'; g.lineWidth = u * 1.2; g.globalAlpha = 0.6;
        line([0, 5 * u], [5 * u, 0]); line([3 * u, c], [c, 3 * u]);
    } else if (type === 'block_lava') {
        g.globalAlpha = 1; g.shadowColor = '#f97316'; g.shadowBlur = 6; g.strokeStyle = '#fdba74';
        line([u, 2 * u], [3 * u, 4 * u], [2 * u, 7 * u]); line([5 * u, u], [4.5 * u, 4 * u], [7 * u, 5 * u]);
        g.shadowBlur = 0;
    } else if (type === 'block_stone') {
        g.strokeStyle = 'rgba(0,0,0,0.7)'; line([u, 2 * u], [3 * u, 4 * u], [2 * u, 7 * u]); line([5 * u, u], [6 * u, 5 * u], [c, 6 * u]);
    } else if (type === 'block_move' || type === 'block_drop' || type === 'block_rise') {
        const up = type !== 'block_drop', down = type !== 'block_rise';
        g.globalAlpha = 1; g.strokeStyle = '#ffffff'; g.lineWidth = 2;
        if (up) line([2 * u, 3.5 * u], [4 * u, 1.5 * u], [6 * u, 3.5 * u]);
        if (down) line([2 * u, 4.5 * u], [4 * u, 6.5 * u], [6 * u, 4.5 * u]);
    } else {
        g.strokeRect(2 * u, 2 * u, 4 * u, 4 * u);
    }
    g.globalAlpha = 1;
}

// edges: какие грани открыты (1 верх, 2 право, 4 низ, 8 лево). Только они получают неоновую кромку
function blockSprite(type, cell, accent, edges) {
    const [top, bottom, own] = BLOCK_STYLES[type] || BLOCK_STYLES.block_dark_neon;
    const edge = own || accent;
    const pad = Math.ceil(cell * 0.4);
    return materialSprite(`b|${type}|${cell}|${edge}|${edges}`, cell + pad * 2, cell + pad * 2, g => {
        g.translate(pad, pad);
        // Свет падает сверху слева: открытые нижняя и правая грани отбрасывают мягкую тень
        if (edges & 4) {
            g.fillStyle = linearFill(g, 0, cell, 0, cell + pad, [[0, 'rgba(0,0,0,0.55)'], [0.4, 'rgba(0,0,0,0.22)'], [1, 'rgba(0,0,0,0)']]);
            drawPolygon(g, [[2, cell], [cell, cell], [cell + pad * 0.6, cell + pad], [pad * 0.7, cell + pad]]); g.fill();
        }
        if (edges & 2) {
            g.fillStyle = linearFill(g, cell, 0, cell + pad, 0, [[0, 'rgba(0,0,0,0.42)'], [1, 'rgba(0,0,0,0)']]);
            drawPolygon(g, [[cell, 2], [cell + pad, pad * 0.7], [cell + pad, cell + pad * 0.6], [cell, cell]]); g.fill();
        }
        g.fillStyle = linearFill(g, 0, 0, cell * 0.35, cell, [[0, top], [1, bottom]]);
        g.fillRect(0, 0, cell, cell);
        blockTexture(g, type, cell, edge);
        // Объём: свет сверху слева, тень снизу справа
        const b = Math.max(2, cell * 0.09);
        const face = (points, color) => { g.fillStyle = color; drawPolygon(g, points); g.fill(); };
        face([[0, 0], [cell, 0], [cell - b, b], [b, b]], `rgba(255,255,255,${edges & 1 ? 0.38 : 0.1})`);
        face([[0, 0], [b, b], [b, cell - b], [0, cell]], `rgba(255,255,255,${edges & 8 ? 0.2 : 0.05})`);
        face([[cell, 0], [cell, cell], [cell - b, cell - b], [cell - b, b]], 'rgba(0,0,0,0.32)');
        face([[0, cell], [b, cell - b], [cell - b, cell - b], [cell, cell]], 'rgba(0,0,0,0.5)');
        // Блик источника света и затенение в дальнем углу
        if (edges & 9) {
            g.fillStyle = radialFill(g, cell * 0.18, cell * 0.12, 1, cell * 0.8, [[0, 'rgba(255,255,255,0.22)'], [1, 'rgba(255,255,255,0)']]);
            g.fillRect(0, 0, cell, cell);
        }
        g.fillStyle = radialFill(g, cell, cell, cell * 0.1, cell * 1.05, [[0, 'rgba(0,0,10,0.3)'], [1, 'rgba(0,0,10,0)']]);
        g.fillRect(0, 0, cell, cell);
        // Глубина толщи стены: чем меньше открытых граней, тем темнее
        if (!edges) { g.fillStyle = 'rgba(1,3,12,0.5)'; g.fillRect(0, 0, cell, cell); }
        g.strokeStyle = edge;
        g.lineCap = 'square';
        const sides = [[1, 0, 1, cell, 1], [2, cell - 1, 0, cell - 1, cell], [4, 0, cell - 1, cell, cell - 1], [8, 1, 0, 1, cell]];
        for (const [bit, x1, y1, x2, y2] of sides) {
            if (!(edges & bit)) continue;
            g.globalAlpha = 0.35; g.lineWidth = 6; g.shadowColor = edge; g.shadowBlur = 8;
            drawPolygon(g, [[x1, y1], [x2, y2]], false); g.stroke();
            g.shadowBlur = 0; g.globalAlpha = 1; g.lineWidth = 2;
            drawPolygon(g, [[x1, y1], [x2, y2]], false); g.stroke();
        }
    });
}

function drawBlock(g, type, sx, sy, cell, edges = 15) {
    const pad = Math.ceil(cell * 0.4);
    g.drawImage(blockSprite(type, cell, neonAccent, edges), sx - pad, sy - cell - pad, cell + pad * 2, cell + pad * 2);
}

function spikeSprite(type, cell) {
    const down = type.endsWith('_down'), tall = type.startsWith('spike_small') ? 0.5 : 1;
    const pad = Math.ceil(cell * 0.35);
    return materialSprite(`s|${type}|${cell}`, cell + pad * 2, cell + pad * 2, g => {
        g.translate(pad, pad);
        if (down) { g.translate(0, cell); g.scale(1, -1); }
        const tip = cell - cell * tall + 3, half = cell / 2;
        // Отброшенная тень: смещена от источника света и размыта один раз, в спрайте
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = cell * 0.22 * SPRITE_RES;
        g.shadowOffsetX = cell * 0.16 * SPRITE_RES; g.shadowOffsetY = (down ? -1 : 1) * cell * 0.05 * SPRITE_RES;
        g.fillStyle = '#12040a';
        drawPolygon(g, [[4, cell - 1], [half, tip + 2], [cell - 4, cell - 1]]); g.fill();
        g.restore();
        // Красное свечение отделяет опасность от любого декора
        g.fillStyle = radialFill(g, half, cell, 2, cell * 0.8, [[0, 'rgba(244,63,94,0.55)'], [1, 'rgba(244,63,94,0)']]);
        g.fillRect(-pad, -pad, cell + pad * 2, cell + pad);
        // Две грани пирамиды: освещённая и теневая
        g.fillStyle = linearFill(g, 3, cell, half, tip, [[0, '#2a0b14'], [1, '#9f1239']]);
        drawPolygon(g, [[3, cell], [half, tip], [half, cell]]); g.fill();
        g.fillStyle = linearFill(g, half, cell, cell - 3, tip, [[0, '#07040a'], [1, '#4c0519']]);
        drawPolygon(g, [[half, cell], [half, tip], [cell - 3, cell]]); g.fill();
        g.strokeStyle = '#fb7185'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.shadowColor = '#f43f5e'; g.shadowBlur = 8;
        drawPolygon(g, [[3, cell - 1], [half, tip], [cell - 3, cell - 1]], false); g.stroke();
        g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.2;
        drawPolygon(g, [[cell * 0.3, cell - (cell - tip) * 0.45], [half, tip + 1]], false); g.stroke();
        g.fillStyle = '#ffffff'; drawCircle(g, half, tip + 1, 1.4); g.fill();
    });
}

function sawSprite(type, cell) {
    // Зубья чуть выходят за смертельный радиус: касание краем прощается
    const r = cell * (SAW_RADIUS[type] + 0.1), size = Math.ceil(r * 2 + cell * 0.6);
    return materialSprite(`w|${type}|${cell}`, size, size, g => {
        const c = size / 2, moving = type === 'saw_orbit' || type === 'saw_move';
        const rim = moving ? '#fbbf24' : '#fb7185';
        g.fillStyle = radialFill(g, c, c, r * 0.5, c, [[0, moving ? 'rgba(251,191,36,0.4)' : 'rgba(244,63,94,0.45)'], [1, 'rgba(244,63,94,0)']]);
        g.fillRect(0, 0, size, size);
        g.fillStyle = radialFill(g, c - r * 0.35, c - r * 0.35, r * 0.1, r * 1.2, [[0, '#e2e8f0'], [0.35, '#64748b'], [1, '#0b1020']]);
        drawStar(g, c, c, r, r * 0.74, type === 'saw_big' ? 14 : 9); g.fill();
        g.strokeStyle = rim; g.lineWidth = 2; g.shadowColor = rim; g.shadowBlur = 7; g.stroke(); g.shadowBlur = 0;
        g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = r * 0.07; drawCircle(g, c, c, r * 0.52); g.stroke();
        for (let i = 0; i < 3; i++) { g.fillStyle = '#0b1020'; drawCircle(g, c + Math.cos(i * 2.1) * r * 0.42, c + Math.sin(i * 2.1) * r * 0.42, r * 0.1); g.fill(); }
        g.fillStyle = radialFill(g, c - r * 0.07, c - r * 0.07, 1, r * 0.26, [[0, '#ffffff'], [0.4, rim], [1, '#3f0612']]);
        drawCircle(g, c, c, r * 0.24); g.fill();
    });
}

// Мягкое тёмное пятно: тени пил, орбов, игрока и предметов на дороге
function softShadow() {
    return materialSprite('shadow', 64, 64, g => {
        g.fillStyle = radialFill(g, 32, 32, 4, 32, [[0, 'rgba(0,0,0,0.85)'], [0.55, 'rgba(0,0,0,0.4)'], [1, 'rgba(0,0,0,0)']]);
        g.fillRect(0, 0, 64, 64);
    });
}

function drawDropShadow(g, cx, cy, w, h, alpha) {
    const keep = g.globalAlpha;
    g.globalAlpha = keep * alpha;
    g.drawImage(softShadow(), cx - w / 2, cy - h / 2, w, h);
    g.globalAlpha = keep;
}

function drawSaw(g, type, cx, cy, cell, time) {
    const img = sawSprite(type, cell), size = img.width / SPRITE_RES;
    // Тень не вращается вместе с диском
    const r = cell * (SAW_RADIUS[type] + 0.1);
    drawDropShadow(g, cx + cell * 0.18, cy + cell * 0.2, r * 2.5, r * 2.5, 0.7);
    g.save();
    g.translate(cx, cy);
    g.rotate(time * (type === 'saw_big' ? 4 : 7));
    g.drawImage(img, -size / 2, -size / 2, size, size);
    g.restore();
}

function orbSprite(type, cell) {
    const color = ORB_COLORS[type] || '#facc15', size = Math.ceil(cell * 2);
    return materialSprite(`o|${type}|${cell}`, size, size, g => {
        const c = size / 2, r = cell * 0.34;
        // Тень под шаром, затем ореол
        g.fillStyle = radialFill(g, c + cell * 0.16, c + cell * 0.2, r * 0.5, r * 1.8, [[0, 'rgba(0,0,0,0.55)'], [1, 'rgba(0,0,0,0)']]);
        g.fillRect(0, 0, size, size);
        g.fillStyle = radialFill(g, c, c, cell * 0.2, c, [[0, color], [0.45, color + '55'], [1, color + '00']]);
        g.fillRect(0, 0, size, size);
        // Объёмный шар: свет сверху слева, тёмный край, цветной отсвет снизу справа
        g.fillStyle = radialFill(g, c - r * 0.42, c - r * 0.48, 0, r * 1.75, [[0, '#ffffff'], [0.2, color], [0.68, color], [1, '#050816']]);
        drawCircle(g, c, c, r); g.fill();
        g.fillStyle = radialFill(g, c, c, r * 0.45, r, [[0, 'rgba(2,6,23,0)'], [1, 'rgba(2,6,23,0.55)']]);
        g.fill();
        g.save(); drawCircle(g, c, c, r); g.clip();
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = radialFill(g, c + r * 0.45, c + r * 0.72, 0, r * 0.8, [[0, color + 'dd'], [1, color + '00']]);
        g.fillRect(c - r, c - r, r * 2, r * 2);
        g.restore();
        // Стеклянное кольцо: яркое со стороны света
        const rim = type === 'orb_black' ? '#f43f5e' : '#ffffff';
        g.strokeStyle = linearFill(g, c - r, c - r, c + r, c + r, [[0, rim], [0.55, color], [1, rim + '88']]);
        g.lineWidth = 2.4;
        drawCircle(g, c, c, cell * 0.45); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(c - r * 0.36, c - r * 0.48, r * 0.3, r * 0.18, -0.65, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.6)'; drawCircle(g, c + r * 0.38, c + r * 0.42, r * 0.09); g.fill();
        if (type.startsWith('orb_dash')) {
            const dy = type === 'orb_dash_up' ? -0.16 : type === 'orb_dash_down' ? 0.16 : 0;
            g.strokeStyle = '#0f172a'; g.lineWidth = 3;
            drawPolygon(g, [[c - cell * 0.18, c - dy * cell], [c + cell * 0.18, c + dy * cell]], false); g.stroke();
        }
    });
}

// ---------- ДЕКОР: плоский, полупрозрачный, без белой кромки и красного — не путается с опасностями ----------
const DECO_ALPHA = [0.55, 0.34, 0.2];

function drawDeco(g, obj, sx, sy, cell, time) {
    const w = (obj.w || 4) * cell, h = (obj.h || 4) * cell;
    const c = obj.color || neonAccent;
    const type = obj.type;
    const base = g.globalAlpha * DECO_ALPHA[obj.depth || 0];
    const alpha = k => { g.globalAlpha = Math.min(1, base * k); };
    const rect = (x, y, rw, rh, k, color = c) => { alpha(k); g.fillStyle = color; g.fillRect(x, y, rw, rh); };
    const stroke = (points, width, k, close = false, color = c) => { alpha(k); g.strokeStyle = color; g.lineWidth = width; drawPolygon(g, points, close); g.stroke(); };
    const glow = (x, y, gw, gh, k) => { alpha(k); g.drawImage(glowSprite(c), x, y, gw, gh); };
    const top = sy - h;
    if (type === 'deco_bar') {
        const y = sy - cell * 0.62;
        glow(sx - cell, y - cell * 0.55, w + cell * 2, cell * 1.4, 0.55);
        rect(sx, y, w, cell * 0.28, 0.75);
        rect(sx + 3, y + cell * 0.11, w - 6, Math.max(1.5, cell * 0.05), 1.7, '#ffffff');
        rect(sx - 3, y - 3, 5, cell * 0.28 + 6, 1.2);
        rect(sx + w - 2, y - 3, 5, cell * 0.28 + 6, 1.2);
    } else if (type === 'deco_block') {
        rect(sx, top, w, h, 0.16);
        stroke([[sx, top], [sx + w, top], [sx + w, sy], [sx, sy]], 2, 0.9, true);
        stroke([[sx + cell * 0.25, top + cell * 0.25], [sx + w - cell * 0.25, top + cell * 0.25], [sx + w - cell * 0.25, sy - cell * 0.25], [sx + cell * 0.25, sy - cell * 0.25]], 1, 0.45, true);
        rect(sx, top, w, cell * 0.12, 0.9);
    } else if (type === 'deco_strip') {
        // Лежит в грунте, прямо под кромкой дороги
        for (let i = 0; i < (obj.w || 4); i++) rect(sx + i * cell + 3, sy + cell * 0.32, cell - 6, cell * 0.14, i % 2 ? 0.5 : 1.1);
        glow(sx, sy + cell * 0.1, w, cell * 0.7, 0.35);
    } else if (type === 'deco_pillar') {
        alpha(0.8);
        g.fillStyle = linearFill(g, sx, 0, sx + cell, 0, [[0, 'rgba(2,6,23,0.9)'], [0.45, c], [0.62, 'rgba(2,6,23,0.9)']]);
        g.fillRect(sx + cell * 0.15, top, cell * 0.7, h);
        for (let y = sy - cell; y > top; y -= cell) rect(sx + cell * 0.08, y, cell * 0.84, 2, 0.9);
        rect(sx, top - cell * 0.18, cell, cell * 0.18, 1.2);
        glow(sx - cell * 0.5, top - cell * 0.8, cell * 2, cell * 1.4, 0.5);
    } else if (type === 'deco_chain') {
        alpha(0.9); g.strokeStyle = c; g.lineWidth = 2;
        for (let y = top; y < sy; y += cell * 0.42) { g.beginPath(); g.ellipse(sx + cell / 2, y + cell * 0.21, cell * (Math.round(y / cell * 2.4) % 2 ? 0.07 : 0.14), cell * 0.25, 0, 0, Math.PI * 2); g.stroke(); }
        glow(sx, sy - cell * 0.5, cell, cell, 0.7);
    } else if (type === 'deco_window') {
        rect(sx, top, w, h, 0.28, '#020617');
        stroke([[sx, sy], [sx, top], [sx + w, top], [sx + w, sy]], 1.5, 0.6);
        let seed = (obj.x * 31 + obj.y * 7) % 97;
        for (let y = top + cell * 0.3; y < sy - cell * 0.4; y += cell * 0.65) for (let x = sx + cell * 0.25; x < sx + w - cell * 0.4; x += cell * 0.6) {
            seed = (seed * 53 + 17) % 97;
            if (seed > 42) rect(x, y, cell * 0.28, cell * 0.36, seed > 84 ? 1.5 : 0.55);
        }
    } else if (type === 'deco_ring') {
        const cx = sx + cell / 2, cy = sy - cell / 2, r = (obj.w || 2) * cell;
        glow(cx - r * 1.4, cy - r * 1.4, r * 2.8, r * 2.8, 0.28);
        for (let i = 0; i < 3; i++) { alpha(1 - i * 0.25); g.strokeStyle = c; g.lineWidth = 3 - i; g.beginPath(); const a = time * (i % 2 ? -0.7 : 0.5) + i * 2; g.arc(cx, cy, r * (1 - i * 0.24), a, a + Math.PI * (1.5 - i * 0.2)); g.stroke(); }
    } else if (type === 'deco_arch') {
        for (let i = 0; i < 2; i++) {
            const d = i * cell * 0.4;
            alpha(1 - i * 0.45); g.strokeStyle = c; g.lineWidth = i ? 1.5 : 4;
            g.beginPath(); g.moveTo(sx + d, sy); g.lineTo(sx + d, sy - h * 0.62); g.quadraticCurveTo(sx + w / 2, sy - h * 1.35 + d * 2, sx + w - d, sy - h * 0.62); g.lineTo(sx + w - d, sy); g.stroke();
        }
        glow(sx + w * 0.2, sy - h * 1.1, w * 0.6, cell * 2, 0.45);
    } else if (type === 'deco_ray') {
        const sway = Math.sin(time * 0.6 + obj.x) * cell * 0.5;
        alpha(0.75);
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = linearFill(g, 0, top, 0, sy, [[0, c + 'aa'], [1, c + '00']]);
        drawPolygon(g, [[sx, top], [sx + w * 0.5, top], [sx + w + cell + sway, sy], [sx - cell + sway, sy]]); g.fill();
        g.globalCompositeOperation = 'source-over';
    } else if (type === 'deco_cable') {
        const y = sy - cell;
        alpha(0.9); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(sx, y); g.quadraticCurveTo(sx + w / 2, y + cell * 2.2, sx + w, y); g.stroke();
        for (let i = 1; i < 6; i++) { const k = i / 6; glow(sx + w * k - cell * 0.3, y + cell * 4.4 * k * (1 - k) - cell * 0.3, cell * 0.6, cell * 0.6, 1.2 + Math.sin(time * 3 + i) * 0.5); }
    } else if (type === 'deco_hex') {
        const cx = sx + cell / 2, cy = sy - cell / 2, r = (obj.w || 1) * cell * 0.8;
        const pts = k => Array.from({ length: 6 }, (_, i) => [cx + Math.cos(i * Math.PI / 3) * r * k, cy + Math.sin(i * Math.PI / 3) * r * k]);
        alpha(0.18); g.fillStyle = c; drawPolygon(g, pts(1)); g.fill();
        stroke(pts(1), 2, 1, true); stroke(pts(0.55), 1.2, 0.7, true);
    } else if (type === 'deco_eq') {
        const beat = time * (activeLevel?.bpm || 138) / 60;
        for (let i = 0; i < (obj.w || 4) * 2; i++) {
            const k = 0.25 + 0.75 * Math.abs(Math.sin(beat * Math.PI + i * 1.7 + obj.x)) * (1 - (beat % 1) * 0.5);
            rect(sx + i * cell / 2 + 2, sy - h * k, cell / 2 - 4, h * k, 0.65);
            rect(sx + i * cell / 2 + 2, sy - h * k - 5, cell / 2 - 4, 3, 1.3);
        }
    } else if (type === 'deco_crystal') {
        // Тупые восьмигранники: остриёв, похожих на шипы, нет
        const mid = sx + cell / 2;
        const shape = [[mid - cell * 0.25, top], [mid + cell * 0.25, top], [mid + cell * 0.55, top + h * 0.3], [mid + cell * 0.38, sy], [mid - cell * 0.38, sy], [mid - cell * 0.55, top + h * 0.3]];
        alpha(0.4); g.fillStyle = linearFill(g, mid - cell, top, mid + cell, sy, [[0, c], [1, '#020617']]); drawPolygon(g, shape); g.fill();
        stroke(shape, 1.5, 0.9, true);
        stroke([[mid, top], [mid + cell * 0.12, sy]], 1, 0.7);
        glow(mid - cell, top - cell * 0.6, cell * 2, cell * 1.8, 0.4);
    } else if (type === 'deco_girder') {
        const y = sy - cell * 0.85;
        rect(sx, y, w, cell * 0.1, 1);
        rect(sx, y + cell * 0.62, w, cell * 0.1, 1);
        const zig = [];
        for (let i = 0; i <= (obj.w || 4) * 2; i++) zig.push([sx + i * cell / 2, y + (i % 2 ? cell * 0.66 : cell * 0.06)]);
        stroke(zig, 1.5, 0.75);
        glow(sx, y - cell * 0.3, w, cell * 1.3, 0.2);
    }
}

function drawPortalIcon(g, type, cx, cy, u) {
    g.beginPath();
    if (type === 'portal_cube') g.rect(cx - u, cy - u, u * 2, u * 2);
    else if (type === 'portal_ball') g.arc(cx, cy, u, 0, Math.PI * 2);
    else if (type === 'portal_ship') drawPolygon(g, [[cx - u, cy - u], [cx + u * 1.2, cy], [cx - u, cy + u]]);
    else if (type === 'portal_ufo') { g.ellipse(cx, cy + u * 0.3, u * 1.2, u * 0.5, 0, 0, Math.PI * 2); g.moveTo(cx + u * 0.6, cy); g.arc(cx, cy, u * 0.6, 0, Math.PI, true); }
    else if (type === 'portal_wave') drawPolygon(g, [[cx - u, cy + u], [cx - u * 0.3, cy - u], [cx + u * 0.3, cy + u], [cx + u, cy - u]], false);
    else for (const s of [-1, 1]) { g.moveTo(cx, cy); g.lineTo(cx + s * u, cy - u); g.moveTo(cx, cy); g.lineTo(cx + s * u * 1.2, cy); g.moveTo(cx, cy); g.lineTo(cx + s * u, cy + u); }
    g.stroke();
}

// Узкий портал-кольцо: скорость, гравитация, размер, телепорт
function drawGate(g, type, sx, sy, cell) {
    const cx = sx + cell / 2, cy = sy - cell * 0.9, u = cell * 0.2;
    const color = type.startsWith('speed_') ? { speed_slow: '#fb923c', speed_normal: '#38bdf8', speed_fast: '#4ade80', speed_faster: '#f472b6', speed_fastest: '#ef4444' }[type]
        : type.startsWith('grav_') ? (type === 'grav_flip' ? '#facc15' : '#38bdf8')
        : type.startsWith('size_') ? (type === 'size_mini' ? '#e879f9' : '#4ade80')
        : type === 'grav_low' ? '#c4b5fd' : type === 'grav_high' ? '#fb923c' : type === 'grav_std' ? '#e2e8f0' : '#2dd4bf';
    g.strokeStyle = color;
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(cx, cy, cell * 0.42, cell * 0.9, 0, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2.4;
    if (type.startsWith('speed_')) {
        const n = { speed_slow: 1, speed_normal: 1, speed_fast: 2, speed_faster: 3, speed_fastest: 4 }[type];
        const dir = type === 'speed_slow' ? -1 : 1;
        for (let i = 0; i < n; i++) {
            const x = cx + (i - (n - 1) / 2) * u * 0.9;
            drawPolygon(g, [[x - dir * u * 0.45, cy - u], [x + dir * u * 0.45, cy], [x - dir * u * 0.45, cy + u]], false);
            g.stroke();
        }
    } else if (type === 'grav_low' || type === 'grav_high' || type === 'grav_std') {
        // Груз на пружине: лёгкий, тяжёлый или обычный
        const r = type === 'grav_low' ? u * 0.55 : type === 'grav_high' ? u * 1.2 : u * 0.85;
        drawCircle(g, cx, cy + u * 0.4, r); g.stroke();
        for (const k of type === 'grav_low' ? [-1.6, -2.2] : type === 'grav_high' ? [2.1] : [-1.6]) { drawPolygon(g, [[cx - u * 0.7, cy + k * u], [cx + u * 0.7, cy + k * u]], false); g.stroke(); }
    } else if (type.startsWith('size_')) {
        const s = type === 'size_mini' ? u * 0.6 : u * 1.3;
        g.strokeRect(cx - s / 2, cy - s / 2, s, s);
    } else {
        const up = type === 'grav_flip' || type === 'tp_high' ? -1 : 1;
        drawPolygon(g, [[cx, cy - up * u * 1.4], [cx, cy + up * u * 1.4]], false); g.stroke();
        drawPolygon(g, [[cx - u, cy + up * u * 0.4], [cx, cy + up * u * 1.4], [cx + u, cy + up * u * 0.4]], false); g.stroke();
        if (type.startsWith('tp_')) { drawCircle(g, cx, cy - up * u * 2, u * 0.4); g.stroke(); }
    }
}

function drawDecor(g, obj, sx, sy, cell, time) {
    const cx = sx + cell / 2, cy = sy - cell / 2, u = cell / 8;
    const c = obj.color || neonAccent;
    g.strokeStyle = c;
    g.fillStyle = c;
    g.lineWidth = 2;
    g.globalAlpha *= 0.6;
    const line = (...p) => { drawPolygon(g, p, false); g.stroke(); };
    switch (obj.type) {
        case 'contour_line': case 'neon_beam_h': g.strokeStyle = '#ffffff'; line([sx, sy - cell], [sx + cell, sy - cell]); break;
        case 'neon_beam_v': line([cx, sy], [cx, sy - cell]); break;
        case 'decor_chain': for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(cx, sy - cell + (i * 3 + 1.2) * u, u * 0.9, u * 1.6, 0, 0, Math.PI * 2); g.stroke(); } break;
        case 'decor_tech_node': g.strokeRect(cx - u * 2, cy - u * 2, u * 4, u * 4); line([sx, cy], [cx - u * 2, cy]); line([cx + u * 2, cy], [sx + cell, cy]); drawCircle(g, cx, cy, u * 0.7); g.fill(); break;
        case 'decor_star': drawStar(g, cx, cy, u * 3.2, u * 1.3, 5, -Math.PI / 2); g.fill(); break;
        case 'decor_crystal': drawPolygon(g, [[cx, cy - u * 3.5], [cx + u * 2, cy], [cx, cy + u * 3.5], [cx - u * 2, cy]]); g.stroke(); line([cx, cy - u * 3.5], [cx, cy + u * 3.5]); break;
        case 'decor_lamp': line([cx, sy], [cx, cy - u]); drawCircle(g, cx, cy - u * 2.2, u * 1.4); g.fill(); break;
        case 'decor_arrow': line([cx - u * 2, cy - u * 2.5], [cx + u * 1.5, cy], [cx - u * 2, cy + u * 2.5]); break;
        case 'decor_cloud': for (const [a, b, r] of [[-2, 0.5, 1.6], [0, -0.5, 2.2], [2.2, 0.5, 1.5]]) { drawCircle(g, cx + a * u, cy + b * u, r * u); g.fill(); } break;
        case 'decor_torch': line([cx, sy], [cx, cy]); g.fillStyle = '#f97316'; drawPolygon(g, [[cx - u * 1.5, cy], [cx, cy - u * (3 + Math.sin(time * 11 + obj.x))], [cx + u * 1.5, cy]]); g.fill(); break;
        case 'decor_tree': drawPolygon(g, [[cx, sy - cell], [cx + u * 3, sy - u], [cx - u * 3, sy - u]]); g.stroke(); line([cx, sy - u], [cx, sy]); break;
        case 'decor_snowflake': for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; line([cx - Math.cos(a) * u * 3, cy - Math.sin(a) * u * 3], [cx + Math.cos(a) * u * 3, cy + Math.sin(a) * u * 3]); } break;
        case 'decor_gear': drawStar(g, cx, cy, u * 3.4, u * 2.6, 8, time * 1.5); g.stroke(); drawCircle(g, cx, cy, u); g.stroke(); break;
        case 'decor_planet': drawCircle(g, cx, cy, u * 2.2); g.fill(); g.beginPath(); g.ellipse(cx, cy, u * 4, u * 1.1, -0.4, 0, Math.PI * 2); g.stroke(); break;
        case 'decor_ring': drawCircle(g, cx, cy, u * 3); g.stroke(); drawCircle(g, cx, cy, u * 1.6); g.stroke(); break;
        case 'decor_bubble': drawCircle(g, cx, cy, u * 2.4); g.stroke(); drawCircle(g, cx - u * 0.8, cy - u * 0.8, u * 0.5); g.fill(); break;
    }
}

function drawWorldObject(g, obj, sx, sy, cell) {
    const half = cell / 2;
    const inEditor = g.canvas.id === 'editorCanvas' || g.canvas.dataset?.icon === '1';
    const live = !inEditor && gameState === 'PLAYING' && player;
    const time = live ? player.t || 0 : 0;
    // Положение подвижных объектов и групп уже учтено вызывающей сценой
    g.save();
    const type = obj.type;
    if (type.startsWith('block_')) {
        drawBlock(g, type, sx, sy, cell, live && obj.edges !== undefined ? obj.edges : 15);
    } else if (type === 'slope_45') {
        g.fillStyle = '#1e1b4b';
        drawPolygon(g, [[sx, sy], [sx + cell, sy - cell], [sx + cell, sy]]);
        g.fill();
        g.strokeStyle = neonAccent;
        g.lineWidth = 2.2;
        g.stroke();
    } else if (type.startsWith('spike')) {
        const pad = Math.ceil(cell * 0.35);
        g.drawImage(spikeSprite(type, cell), sx - pad, sy - cell - pad, cell + pad * 2, cell + pad * 2);
    } else if (type.startsWith('saw')) {
        drawSaw(g, type, sx + half, sy - half, cell, time);
    } else if (type.startsWith('orb_')) {
        if (live && obj.used && !obj.multi) g.globalAlpha *= 0.45;
        const beat = live ? 1 + 0.05 * Math.sin(time * 9) : 1, size = cell * 2 * beat;
        g.drawImage(orbSprite(type, cell), sx + half - size / 2, sy - half - size / 2, size, size);
    } else if (type.startsWith('pad_')) {
        const color = PAD_COLORS[type] || '#facc15';
        const top = obj.y >= 4 && type === 'pad_blue';
        const y = top ? sy - cell : sy - 8;
        g.drawImage(glowSprite(color), sx - cell * 0.2, (top ? y - cell * 0.4 : y - cell * 0.6), cell * 1.4, cell * 1.2);
        g.fillStyle = linearFill(g, 0, y, 0, y + 8, [[0, top ? '#0b1020' : '#ffffff'], [0.45, color], [1, top ? '#ffffff' : '#0b1020']]);
        g.beginPath(); g.ellipse(sx + half, top ? y : y + 8, half - 3, 9, 0, top ? 0 : Math.PI, top ? Math.PI : Math.PI * 2); g.fill();
    } else if (type.startsWith('portal_')) {
        const color = PORTAL_COLORS[type] || '#38bdf8';
        g.strokeStyle = color;
        g.lineWidth = 3.5;
        g.strokeRect(sx + 6, sy - cell * 1.8, cell - 12, cell * 1.8);
        g.globalAlpha = 0.22;
        g.fillStyle = color;
        g.fillRect(sx + cell * 0.4, 0, cell * 0.2, g.canvas.height);
        g.globalAlpha = 1;
        g.lineWidth = 2;
        g.strokeStyle = '#ffffff';
        drawPortalIcon(g, type, sx + half, sy - cell * 0.9, cell * 0.18);
    } else if (type.startsWith('deco_')) {
        drawDeco(g, obj, sx, sy, cell, live ? time : 0);
    } else if (type.startsWith('speed_') || type.startsWith('grav_') || type.startsWith('size_') || type.startsWith('tp_')) {
        drawGate(g, type, sx, sy, cell);
    } else if (type === 'coin') {
        if (!(live && obj.used)) {
            // Уже собранная раньше монета видна бледной
            if (live && userStats.levelCoins?.[activeLevel.id]?.includes(obj.coinIdx)) g.globalAlpha *= 0.4;
            const spin = Math.max(0.25, Math.abs(Math.cos(time * 3 + obj.x)));
            g.shadowBlur = 12;
            g.shadowColor = '#facc15';
            g.fillStyle = '#facc15';
            g.beginPath();
            g.ellipse(sx + half, sy - half, cell * 0.36 * spin, cell * 0.36, 0, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = '#fef9c3';
            g.lineWidth = 2;
            g.stroke();
            g.fillStyle = '#a16207';
            drawStar(g, sx + half, sy - half, cell * 0.19, cell * 0.08, 5, -Math.PI / 2);
            if (spin > 0.6) g.fill();
        }
    } else if (type.startsWith('trig_')) {
        // Триггеры видны только в редакторе
        if (inEditor) {
            const [color, letter] = TRIGGER_BADGES[type] || ['#ffffff', 'T'];
            g.fillStyle = 'rgba(2,6,23,0.75)';
            drawCircle(g, sx + half, sy - half, cell * 0.42);
            g.fill();
            g.strokeStyle = color;
            g.lineWidth = 2;
            g.stroke();
            g.fillStyle = color;
            g.font = `bold ${Math.floor(cell * (letter.length > 1 ? 0.34 : 0.45))}px sans-serif`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(letter, sx + half, sy - half);
        }
    } else if (type === 'neon_orb_glow') {
        g.globalCompositeOperation = 'lighter';
        // Свет на дальнем плане приглушён, чтобы не путаться с орбами
        g.globalAlpha *= obj.depth === 2 ? 0.34 : 0.75;
        g.drawImage(glowSprite(obj.color || neonAccent), sx + half - cell * 1.5, sy - half - cell * 1.5, cell * 3, cell * 3);
        g.drawImage(glowSprite('#ffffff'), sx + half - cell * 0.4, sy - half - cell * 0.4, cell * 0.8, cell * 0.8);
    } else {
        drawDecor(g, obj, sx, sy, cell, time);
    }
    g.restore();
}
