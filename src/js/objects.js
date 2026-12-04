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
    block_rise: ['#fdba74', '#431407', '#fb923c'],
    block_neon: ['#161d42', '#070a1c', null],
    block_neon_fill: ['#22d3ee', '#0e7490', '#ecfeff'],
    block_neon_h: ['#121734', '#05071a', null],
    block_neon_bar: ['#1f1240', '#08051a', '#f472b6'],
    block_slab: ['#25334d', '#0b1120', null],
    block_white: ['#ffffff', '#ffffff', '#ffffff'],
    block_tile: ['#93a8cc', '#36456a', '#dbeafe'],
    block_panel: ['#414c6b', '#141a2b', '#67e8f9'],
    block_stripes: ['#2a3440', '#0b0f14', '#facc15'],
    block_gem: ['#f472b6', '#6b1046', '#fce7f3'],
    block_chrome: ['#f1f5f9', '#334155', '#ffffff'],
    block_grid: ['#0d1330', '#04060f', null],
    slope_45: ['#2a2668', '#131033', null]
};
// Сила зеркального блика материала; у остальных средняя
const BLOCK_GLOSS = { block_chrome: 1.7, block_glass: 1.5, block_ice: 1.4, block_gem: 1.4, block_tile: 1.3, block_metal: 1.2, block_candy: 1.2, block_neon_fill: 0.8, block_brick: 0.35, block_stone: 0.3, block_white: 0 };

// ---------- Описания новых объектов для редактора: подпись, раздел, параметры ----------
const TRIGGER_BADGES = {
    trig_move: ['#4ade80', 'Mv'], trig_rotate: ['#38bdf8', 'Rt'], trig_scale: ['#a3e635', 'Sc'], trig_alpha: ['#cbd5e1', 'A'], trig_toggle: ['#f87171', 'On'],
    trig_color: ['#e879f9', 'C'], trig_pulse: ['#fde047', 'P'], trig_zoom: ['#38bdf8', 'Z'], trig_shake: ['#fb7185', 'S'], trig_flash: ['#ffffff', 'F'],
    trig_camera: ['#fbbf24', 'Cm'], trig_bg: ['#818cf8', 'Bg'], trig_ground: ['#a78bfa', 'Gr'], trig_beat: ['#f472b6', 'Bt'], trig_tilt: ['#2dd4bf', 'Tl'],
    trig_appear: ['#fdba74', 'Ap'], trig_particles: ['#93c5fd', 'Pt'],
    trig_osc: ['#86efac', 'Os'], trig_follow: ['#67e8f9', 'Fo'], trig_spawn: ['#bef264', 'Sq'], trig_swap: ['#c4b5fd', 'Sw'], trig_emitter: ['#fda4af', 'Em'],
    trig_burst: ['#fcd34d', 'Bu'], trig_ring: ['#a5f3fc', 'Rg'], trig_trail: ['#f9a8d4', 'Tr'], trig_hide: ['#94a3b8', 'Hd'], trig_gravity: ['#c084fc', 'G'],
    trig_speed: ['#4ade80', 'Sp'], trig_flip: ['#facc15', 'Fl'], trig_warp: ['#22d3ee', 'Tw'], trig_static: ['#fdba74', 'St'], trig_dark: ['#64748b', 'Dk'],
    trig_blur: ['#e2e8f0', 'Bl'], trig_weather: ['#7dd3fc', 'We'], trig_counter: ['#fb923c', '123'], trig_lasers: ['#f472b6', 'Lz'],
    trig_channel: ['#f0abfc', 'Ch'], trig_chpulse: ['#fda4af', 'CP'], trig_chcycle: ['#a78bfa', 'RGB'], trig_wave: ['#5eead4', 'Wv'], trig_stop: ['#ef4444', 'St!'],
    trig_spin: ['#fcd34d', 'Spn'], trig_beatpop: ['#f472b6', 'BP'], trig_bloom: ['#fef08a', 'Blm'], trig_spotlight: ['#bae6fd', 'Spt'], trig_edge: ['#fb7185', 'Edg'], trig_glitch: ['#4ade80', 'Gl']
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
    trigger('trig_channel', 'Цвет канала', ['channel', 'color', 'dur', 'ease'], { channel: 1, color: '#f472b6', dur: 1, ease: 'sineInOut' });
    trigger('trig_chpulse', 'Пульс канала', ['channel', 'color', 'value', 'dur'], { channel: 1, color: '#ffffff', value: 2, dur: 1.2 }, ['Сколько пульсов', 1, 16, 1]);
    trigger('trig_chcycle', 'Радуга канала', ['channel', 'value', 'dur'], { channel: 1, value: 1, dur: 3 }, ['Полных кругов тона', 1, 8, 1]);
    trigger('trig_wave', 'Волна', ['target', 'dy', 'dur', 'value'], { target: 1, dy: 1, dur: 1, value: 3 }, ['Сколько волн', 1, 20, 1]);
    trigger('trig_stop', 'Стоп движения', ['target'], { target: 1 });
    trigger('trig_spin', 'Вращение на месте', ['target', 'value', 'dur'], { target: 1, value: 1, dur: 3 }, ['Оборотов в секунду (минус — обратно)', -3, 3, 0.25]);
    trigger('trig_beatpop', 'Прыжок в такт', ['target', 'value', 'dur'], { target: 1, value: 0.25, dur: 4 }, ['Насколько увеличивать', 0.05, 0.6, 0.05]);
    trigger('trig_bloom', 'Сияние кадра', ['value', 'dur'], { value: 0.8, dur: 1 }, ['Сила сияния', 0, 1, 0.05]);
    trigger('trig_spotlight', 'Прожекторы', ['color', 'value', 'dur'], { color: '#bae6fd', value: 3, dur: 4 }, ['Прожекторов', 1, 6, 1]);
    trigger('trig_edge', 'Свет по краям', ['color', 'value', 'dur'], { color: '#fb7185', value: 0.7, dur: 1.5 }, ['Яркость', 0, 1, 0.05]);
    trigger('trig_glitch', 'Помехи', ['value', 'dur'], { value: 0.5, dur: 0.6 }, ['Сила', 0.1, 1, 0.05]);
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
    deco('deco_neon_line', 'Неоновая полоса', { w: 8 });
    deco('deco_neon_frame', 'Неоновая рама', { w: 4, h: 3 });
    deco('deco_plate', 'Сплошная плита', { w: 3, h: 2 });
    deco('deco_stripes', 'Штрихованная панель', { w: 4, h: 2 });
    deco('deco_dots', 'Матрица огней', { w: 5, h: 3 });
    deco('deco_gear', 'Большая шестерня', { w: 2 });
    deco('deco_lantern', 'Подвесной фонарь', { h: 3 });
    deco('deco_pipes', 'Трубы', { w: 6 });
    deco('deco_screen', 'Экран с сигналом', { w: 5, h: 3 });
    deco('deco_stars', 'Россыпь искр', { w: 6, h: 4 });
    deco('deco_halo', 'Ореол', { w: 3 });
    for (const [type, label] of [['block_neon', 'Неоновый блок'], ['block_neon_fill', 'Светящийся блок'], ['block_neon_h', 'Неон: три полосы'], ['block_neon_bar', 'Неон: балка'],
        ['block_slab', 'Полублок'], ['block_white', 'Белый'], ['block_tile', 'Плитка'], ['block_panel', 'Панель'], ['block_stripes', 'Разметка'], ['block_gem', 'Самоцвет'],
        ['block_chrome', 'Хром'], ['block_grid', 'Решётка']]) add(type, label, 'blocks');
    return meta;
})();

// ---------- параметры объектов: общие описания, уточнённые OBJECT_META ----------
const EDITOR_EASES = [['linear', 'Равномерно'], ['sineInOut', 'Плавно'], ['bounce', 'Отскок'], ['elastic', 'Пружина'], ['backInOut', 'С замахом']];
const EDITOR_PARAMS = {
    target: { label: 'Целевая группа', min: 1, max: 99, step: 1, def: 1 },
    dx: { label: 'Сдвиг по X, клеток', min: -50, max: 50, step: 1, def: 0 },
    dy: { label: 'Сдвиг по Y, клеток', min: -11, max: 11, step: 1, def: 0 },
    dur: { label: 'Длительность, с', min: 0, max: 10, step: 0.1, def: 0.5 },
    ease: { label: 'Характер движения', options: EDITOR_EASES, def: 'sineInOut' },
    color: { label: 'Цвет', isColor: true, def: '#22d3ee' },
    value: { label: 'Значение', min: 0, max: 1, step: 0.05 },
    channel: { label: 'Канал цвета', min: 1, max: 99, step: 1, def: 1 },
    w: { label: 'Ширина, клеток', min: 1, max: 48, step: 1, def: 1 },
    h: { label: 'Высота, клеток', min: 1, max: 12, step: 1, def: 1 }
};
const editorMeta = type => (typeof OBJECT_META === 'object' && OBJECT_META ? OBJECT_META[type] : null);

// Описание параметра: общее, уточнённое диапазонами и подписями из OBJECT_META
function editorParamSpec(type, name) {
    const meta = editorMeta(type) || {};
    const spec = { label: name, step: 1, ...EDITOR_PARAMS[name] };
    const range = meta.ranges?.[name];
    const options = meta.options?.[name] || (range && typeof range[0] !== 'number' ? range : null);
    // Список вариантов: ['a', 'b'] или [['a', 'Подпись'], ...]
    if (options) spec.options = options.map(o => (Array.isArray(o) ? o : [o, String(o)]));
    else if (range) [spec.min, spec.max, spec.step = spec.step] = range;
    if (meta.paramLabels?.[name]) spec.label = meta.paramLabels[name];
    if (name === 'value' && meta.valueLabel) spec.label = meta.valueLabel;
    const def = meta.defaults?.[name];
    spec.def = def !== undefined ? def : spec.def !== undefined ? spec.def : spec.options ? spec.options[0][0] : spec.min ?? 0;
    if (!spec.options && typeof spec.def === 'string') {
        if (/^#[0-9a-f]{6}$/i.test(spec.def)) spec.isColor = true;
        else spec.isText = true;
    }
    // Цель 0 — триггер действует на весь уровень (цвет, пульс)
    if (name === 'target' && spec.def === 0) { spec.min = 0; spec.label = 'Целевая группа (0 — весь уровень)'; }
    return spec;
}

const editorParamNames = type => (editorMeta(type)?.params || []).filter(n => n !== 'group');

// Подписи параметров, у которых общий смысл не подходит
Object.assign(OBJECT_META.trig_wave, { paramLabels: { dy: 'Высота волны, клеток', dur: 'Период волны, с' }, ranges: { ...OBJECT_META.trig_wave.ranges, dy: [-4, 4, 0.5] } });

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

// ---------- ЦВЕТА И ПОВОРОТ ОБЪЕКТОВ ----------
// Цвета каналов в текущем кадре: { номер: '#rrggbb' }. Задаёт сцена игры или редактор
let paintNow = {};

// Сколько красимых частей у объекта: с коллизией — основа и детали, у чистого декора только основа
const colorParts = type => (type.startsWith('trig_') ? 0 : isDecoType(type) ? 1 : 2);

function paintValue(v) {
    if (typeof v === 'number') return paintNow[v] || null;
    return typeof v === 'string' ? v.toLowerCase() : null;
}

// Вектор из собственных осей объекта в экранные (ось y вниз): отражение, затем поворот по часовой стрелке
function screenOrient(o, x, y) {
    if (o.flipX) x = -x;
    if (o.flipY) y = -y;
    if (!o.rot) return [x, y];
    const a = o.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return [x * c - y * s, x * s + y * c];
}

const orientKey = o => (o && isTurned(o) ? `${o.rot || 0}${o.flipX ? 'x' : ''}${o.flipY ? 'y' : ''}` : '');

function applyOrient(g, o, cx, cy) {
    g.translate(cx, cy);
    if (o.rot) g.rotate(o.rot * Math.PI / 180);
    if (o.flipX || o.flipY) g.scale(o.flipX ? -1 : 1, o.flipY ? -1 : 1);
    g.translate(-cx, -cy);
}

// ---------- МАТЕРИАЛЫ: объекты с освещением рисуются один раз во внеэкранные спрайты ----------
const materialCache = new Map();
const SPRITE_RES = 2;
const SPRITE_BUDGET = 22e6; // пикселей во всех спрайтах вместе (около 90 МБ)
let spritePixels = 0;

function materialSprite(key, w, h, paint) {
    let sprite = materialCache.get(key);
    if (sprite) return sprite;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * SPRITE_RES);
    canvas.height = Math.ceil(h * SPRITE_RES);
    // Самые старые спрайты уходят первыми: плавная смена цвета канала не раздувает память
    spritePixels += canvas.width * canvas.height;
    for (const [oldKey, old] of materialCache) {
        if (spritePixels <= SPRITE_BUDGET && materialCache.size < 1500) break;
        spritePixels -= old.width * old.height;
        materialCache.delete(oldKey);
    }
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

// Мелкое зерно поверхности: одна плитка шума на все материалы
let grainCanvas = null;
function grainTile() {
    if (grainCanvas) return grainCanvas;
    grainCanvas = document.createElement('canvas');
    grainCanvas.width = grainCanvas.height = 96;
    const g = grainCanvas.getContext('2d');
    let seed = 7;
    for (let y = 0; y < 96; y += 2) for (let x = 0; x < 96; x += 2) {
        seed = (seed * 9301 + 49297) % 233280;
        const v = Math.floor(seed / 233280 * 255);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(x, y, 2, 2);
    }
    return grainCanvas;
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
    } else if (type === 'block_neon') {
        neonStroke(g, edge, u * 0.42, () => g.rect(1.8 * u, 1.8 * u, 4.4 * u, 4.4 * u));
        g.fillStyle = edge; g.globalAlpha = 0.85; g.fillRect(3.5 * u, 3.5 * u, u, u);
    } else if (type === 'block_neon_fill') {
        g.globalAlpha = 1;
        g.fillStyle = radialFill(g, 4 * u, 4 * u, 0, 4.6 * u, [[0, 'rgba(255,255,255,0.92)'], [0.35, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]);
        g.fillRect(0, 0, c, c);
        neonStroke(g, edge, u * 0.35, () => g.rect(1.2 * u, 1.2 * u, 5.6 * u, 5.6 * u));
    } else if (type === 'block_neon_h') {
        for (const y of [1.9, 4, 6.1]) neonStroke(g, edge, u * 0.55, () => { g.moveTo(-u, y * u); g.lineTo(c + u, y * u); });
    } else if (type === 'block_neon_bar') {
        g.globalAlpha = 1;
        g.fillStyle = linearFill(g, 0, 2 * u, 0, 6 * u, [[0, 'rgba(0,0,0,0)'], [0.5, edge], [1, 'rgba(0,0,0,0)']]);
        g.fillRect(0, 2 * u, c, 4 * u);
        neonStroke(g, edge, u * 1.1, () => { g.moveTo(-u, 4 * u); g.lineTo(c + u, 4 * u); });
    } else if (type === 'block_slab') {
        neonStroke(g, edge, u * 0.4, () => { g.moveTo(u, 2 * u); g.lineTo(c - u, 2 * u); });
    } else if (type === 'block_white') {
        g.globalAlpha = 0.5; g.strokeStyle = edge; g.lineWidth = 1; g.strokeRect(u, u, 6 * u, 6 * u);
    } else if (type === 'block_tile') {
        g.globalAlpha = 1;
        for (const [a, b] of [[0, 0], [4, 0], [0, 4], [4, 4]]) {
            g.fillStyle = linearFill(g, a * u, b * u, (a + 4) * u, (b + 4) * u, [[0, 'rgba(255,255,255,0.42)'], [0.45, 'rgba(255,255,255,0.03)'], [1, 'rgba(0,0,20,0.34)']]);
            g.fillRect(a * u + 1, b * u + 1, 4 * u - 2, 4 * u - 2);
            g.strokeStyle = edge; g.lineWidth = 0.8; g.globalAlpha = 0.5; g.strokeRect(a * u + 2, b * u + 2, 4 * u - 4, 4 * u - 4); g.globalAlpha = 1;
        }
        g.strokeStyle = 'rgba(2,6,23,0.8)'; g.lineWidth = 1.6; line([4 * u, 0], [4 * u, c]); line([0, 4 * u], [c, 4 * u]);
    } else if (type === 'block_panel') {
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(0,0,12,0.45)'; g.fillRect(1.5 * u, 1.5 * u, 5 * u, 5 * u);
        g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(1.5 * u, 6.5 * u - 1, 5 * u, 1);
        for (const y of [2.6, 3.9, 5.2]) neonStroke(g, edge, u * 0.28, () => { g.moveTo(2.4 * u, y * u); g.lineTo(5.6 * u, y * u); });
        for (const [a, b] of [[0.9, 0.9], [7.1, 0.9], [0.9, 7.1], [7.1, 7.1]]) { g.fillStyle = '#e2e8f0'; drawCircle(g, a * u, b * u, u * 0.3); g.fill(); }
    } else if (type === 'block_stripes') {
        g.globalAlpha = 0.92; g.fillStyle = edge;
        for (let k = -8; k < 16; k += 4) { drawPolygon(g, [[k * u, c], [(k + 2) * u, c], [(k + 10) * u, 0], [(k + 8) * u, 0]]); g.fill(); }
        g.fillStyle = linearFill(g, 0, 0, 0, c, [[0, 'rgba(255,255,255,0.3)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.4)']]);
        g.fillRect(0, 0, c, c);
    } else if (type === 'block_gem') {
        g.globalAlpha = 1;
        const o = [[2.6, 0.6], [5.4, 0.6], [7.4, 2.6], [7.4, 5.4], [5.4, 7.4], [2.6, 7.4], [0.6, 5.4], [0.6, 2.6]].map(([a, b]) => [a * u, b * u]);
        const i = o.map(([a, b]) => [4 * u + (a - 4 * u) * 0.52, 4 * u + (b - 4 * u) * 0.52]);
        const shade = [0.5, 0.25, -0.15, -0.35, -0.45, -0.2, 0.15, 0.4];
        for (let k = 0; k < 8; k++) {
            g.fillStyle = shade[k] > 0 ? `rgba(255,255,255,${shade[k]})` : `rgba(0,0,15,${-shade[k]})`;
            drawPolygon(g, [o[k], o[(k + 1) % 8], i[(k + 1) % 8], i[k]]); g.fill();
        }
        g.strokeStyle = edge; g.lineWidth = 0.8; g.globalAlpha = 0.7;
        drawPolygon(g, o); g.stroke(); drawPolygon(g, i); g.stroke();
        for (let k = 0; k < 8; k++) line(o[k], i[k]);
        g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,0.85)'; drawStar(g, 3 * u, 2.9 * u, u * 1.1, u * 0.18, 4); g.fill();
    } else if (type === 'block_chrome') {
        g.globalAlpha = 1;
        g.fillStyle = linearFill(g, 0, 0, 0, c, [[0, 'rgba(255,255,255,0.55)'], [0.3, 'rgba(255,255,255,0.05)'], [0.47, 'rgba(255,255,255,0.75)'], [0.5, 'rgba(8,12,30,0.62)'], [0.72, 'rgba(8,12,30,0.18)'], [1, 'rgba(255,255,255,0.4)']]);
        g.fillRect(0, 0, c, c);
        g.strokeStyle = edge; g.lineWidth = 0.7; g.globalAlpha = 0.65; line([0, 3.76 * u], [c, 3.76 * u]);
    } else if (type === 'block_grid') {
        for (const k of [2, 4, 6]) { neonStroke(g, edge, 0.8, () => { g.moveTo(k * u, 0); g.lineTo(k * u, c); }, 0.55); neonStroke(g, edge, 0.8, () => { g.moveTo(0, k * u); g.lineTo(c, k * u); }, 0.55); }
    } else if (type !== 'slope_45') {
        g.strokeRect(2 * u, 2 * u, 4 * u, 4 * u);
    } else {
        line([3.4 * u, 7 * u], [7 * u, 7 * u], [7 * u, 3.4 * u], [3.4 * u, 7 * u]);
    }
    g.globalAlpha = 1;
}

// Светящаяся трубка: широкий ореол, цвет и белая сердцевина
function neonStroke(g, color, width, path, power = 1) {
    g.lineCap = 'round';
    for (const [w, a, stroke] of [[width * 3.4, 0.2, color], [width * 1.7, 0.75, color], [width * 0.55, 0.9, '#ffffff']]) {
        g.globalAlpha = a * power;
        g.lineWidth = w;
        g.strokeStyle = stroke;
        g.beginPath();
        path();
        g.stroke();
    }
    g.globalAlpha = 1;
}

// Контур блока в экранных осях относительно центра клетки (по часовой стрелке)
function blockPolygon(type, cell, o) {
    const h = cell / 2;
    let points = type === 'slope_45' ? [[-h, h], [h, -h], [h, h]]
        : type === 'block_slab' ? [[-h, -h], [h, -h], [h, 0], [-h, 0]]
        : [[-h, -h], [h, -h], [h, h], [-h, h]];
    if (!o || !isTurned(o)) return points;
    points = points.map(([x, y]) => screenOrient(o, x, y).map(v => Math.round(v * 100) / 100));
    // Одно отражение меняет направление обхода
    return !!o.flipX !== !!o.flipY ? points.reverse() : points;
}

// Рёбра контура: наружная нормаль и бит открытой грани, если ребро смотрит строго в сторону
function polygonSides(points) {
    return points.map((p, i) => {
        const q = points[(i + 1) % points.length];
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const n = [(q[1] - p[1]) / len, -(q[0] - p[0]) / len];
        const bit = n[1] < -0.99 ? 1 : n[0] > 0.99 ? 2 : n[1] > 0.99 ? 4 : n[0] < -0.99 ? 8 : 0;
        return { p, q, n, bit };
    });
}

// Контур, сдвинутый внутрь на d: пересечения параллельных рёбер
function insetPolygon(sides, d) {
    return sides.map((side, i) => {
        const prev = sides[(i + sides.length - 1) % sides.length];
        const a = prev.n, b = side.n, p = side.p;
        const k = d / Math.max(0.2, 1 + a[0] * b[0] + a[1] * b[1]);
        return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k];
    });
}

// Тень блока не зависит от его цвета, поэтому лежит отдельным спрайтом. Свет падает сверху слева
function blockShadow(type, cell, edges, o) {
    const pad = Math.ceil(cell * 0.5);
    return materialSprite(`bs|${type === 'block_slab' || type === 'slope_45' ? type : ''}|${cell}|${edges & 6}|${orientKey(o)}`, cell + pad * 2, cell + pad * 2, g => {
        const points = blockPolygon(type, cell, o).map(([x, y]) => [x + pad + cell / 2, y + pad + cell / 2]);
        const off = cell * 4;
        g.shadowColor = 'rgba(0,0,6,0.62)';
        g.shadowBlur = cell * 0.26 * SPRITE_RES;
        g.shadowOffsetX = (off + cell * 0.17) * SPRITE_RES;
        g.shadowOffsetY = cell * 0.2 * SPRITE_RES;
        g.fillStyle = '#000';
        drawPolygon(g, points.map(([x, y]) => [x - off, y]));
        g.fill();
    });
}

// Цвета материала: свои у типа или заданные игроком (основа и детали)
function blockColors(type, accent, paint) {
    const [top, bottom, own] = BLOCK_STYLES[type] || BLOCK_STYLES.block_dark_neon;
    const base = paint?.[0], detail = paint?.[1];
    if (!base) return [top, bottom, detail || own || accent];
    const low = type === 'block_white' ? base : mixHex(base, '#02030c', type === 'block_neon_fill' ? 0.45 : 0.62);
    return type === 'block_glass' ? [base + '66', low + '99', detail || own || accent] : [base, low, detail || own || accent];
}

// edges: какие грани открыты (1 верх, 2 право, 4 низ, 8 лево). Только они получают неоновую кромку
function blockSprite(type, cell, accent, edges, paint, o) {
    const [top, bottom, edge] = blockColors(type, accent, paint);
    const pad = Math.ceil(cell * 0.4);
    return materialSprite(`b|${type}|${cell}|${top}|${bottom}|${edge}|${edges}|${orientKey(o)}`, cell + pad * 2, cell + pad * 2, g => {
        const half = cell / 2, flat = type === 'block_white';
        g.translate(pad + half, pad + half);
        const points = blockPolygon(type, cell, o);
        const sides = polygonSides(points);
        const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const w = x1 - x0, h = y1 - y0;
        g.save();
        drawPolygon(g, points);
        g.clip();
        g.fillStyle = linearFill(g, x0, y0, x0 + w * 0.35, y1, [[0, top], [1, bottom]]);
        g.fillRect(x0, y0, w, h);
        // Узор поворачивается вместе с объектом, а освещение ниже всегда идёт сверху слева
        g.save();
        if (o && isTurned(o)) applyOrient(g, o, 0, 0);
        g.translate(-half, -half);
        blockTexture(g, type, cell, edge);
        g.restore();
        if (!flat) {
            g.globalCompositeOperation = 'overlay';
            g.globalAlpha = 0.11;
            g.drawImage(grainTile(), x0, y0, w, h);
            g.globalCompositeOperation = 'source-over';
            g.globalAlpha = 1;
        }
        // Фаска: каждая грань освещена по своей нормали
        const bevel = Math.max(2, cell * 0.11) * (flat ? 0.7 : 1);
        const inner = insetPolygon(sides, bevel);
        sides.forEach(({ p, q, n, bit }, i) => {
            const lit = n[0] * -0.5 + n[1] * -0.87;
            const open = !bit || edges & bit ? 1 : 0.28;
            const r = inner[i], t = inner[(i + 1) % inner.length];
            const k = flat ? 0.3 : 1;
            g.fillStyle = lit > 0 ? `rgba(255,255,255,${(0.06 + 0.42 * lit) * open * k})` : `rgba(0,0,10,${(0.14 - 0.46 * lit) * (flat ? 0.45 : 1)})`;
            drawPolygon(g, [p, q, t, r]);
            g.fill();
            if (lit > 0.2 && open === 1) {
                g.strokeStyle = `rgba(255,255,255,${0.75 * lit})`; g.lineWidth = 1.4;
                drawPolygon(g, [[p[0] - n[0] * 0.8, p[1] - n[1] * 0.8], [q[0] - n[0] * 0.8, q[1] - n[1] * 0.8]], false); g.stroke();
            }
            // Внутренняя канавка фаски
            g.strokeStyle = lit > 0 ? 'rgba(0,0,10,0.28)' : 'rgba(255,255,255,0.17)'; g.lineWidth = 0.8;
            drawPolygon(g, [r, t], false); g.stroke();
        });
        const gloss = BLOCK_GLOSS[type] ?? 0.8;
        if (gloss && edges & 9) {
            // Отражение окружения: мягкая косая полоса и точечный блик у светлого угла
            g.fillStyle = linearFill(g, x0, y0, x1, y1, [[0, `rgba(255,255,255,${0.17 * gloss})`], [0.27, `rgba(255,255,255,${0.03 * gloss})`], [0.4, `rgba(255,255,255,${0.12 * gloss})`], [0.47, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']]);
            g.fillRect(x0, y0, w, h);
            g.fillStyle = radialFill(g, x0 + w * 0.2, y0 + h * 0.15, 0, cell * 0.36, [[0, `rgba(255,255,255,${Math.min(0.75, 0.34 * gloss)})`], [0.35, `rgba(255,255,255,${0.1 * gloss})`], [1, 'rgba(255,255,255,0)']]);
            g.fillRect(x0, y0, w, h);
        }
        if (!flat) {
            // Затенение в дальнем углу и холодный отражённый свет снизу
            g.fillStyle = radialFill(g, x1, y1, cell * 0.08, cell * 1.1, [[0, 'rgba(0,0,12,0.36)'], [1, 'rgba(0,0,12,0)']]);
            g.fillRect(x0, y0, w, h);
            if (edges & 4) {
                g.globalCompositeOperation = 'lighter';
                g.fillStyle = linearFill(g, 0, y1, 0, y1 - h * 0.28, [[0, 'rgba(70,120,220,0.2)'], [1, 'rgba(70,120,220,0)']]);
                g.fillRect(x0, y0, w, h);
                g.globalCompositeOperation = 'source-over';
            }
        }
        // Глубина толщи стены: чем меньше открытых граней, тем темнее
        if (!edges) { g.fillStyle = flat ? 'rgba(1,3,12,0.14)' : 'rgba(1,3,12,0.5)'; g.fillRect(x0, y0, w, h); }
        g.restore();
        g.strokeStyle = edge;
        g.lineCap = 'square';
        for (const { p, q, n, bit } of sides) {
            if (bit && !(edges & bit)) continue;
            const line = [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]]];
            g.globalAlpha = 0.32; g.lineWidth = 6; g.shadowColor = edge; g.shadowBlur = 10 * SPRITE_RES;
            drawPolygon(g, line, false); g.stroke();
            g.shadowBlur = 0; g.globalAlpha = 1; g.lineWidth = 2;
            drawPolygon(g, line, false); g.stroke();
            if (!flat) { g.globalAlpha = 0.65; g.lineWidth = 0.7; g.strokeStyle = '#ffffff'; drawPolygon(g, line, false); g.stroke(); g.strokeStyle = edge; g.globalAlpha = 1; }
        }
    });
}

function drawBlock(g, type, sx, sy, cell, edges = 15, paint = null, o = null) {
    const pad = Math.ceil(cell * 0.4), wide = Math.ceil(cell * 0.5);
    if ((edges & 6 || type === 'block_slab' || type === 'slope_45') && shadowsOn()) g.drawImage(blockShadow(type, cell, edges, o), sx - wide, sy - cell - wide, cell + wide * 2, cell + wide * 2);
    g.drawImage(blockSprite(type, cell, neonAccent, edges, paint, o), sx - pad, sy - cell - pad, cell + pad * 2, cell + pad * 2);
}

function spikeSprite(type, cell, paint, o) {
    const down = type.endsWith('_down'), tall = type.startsWith('spike_small') ? 0.5 : 1;
    const pad = Math.ceil(cell * 0.35);
    const base = paint?.[0], detail = paint?.[1];
    return materialSprite(`s|${type}|${cell}|${base || ''}|${detail || ''}|${orientKey(o)}`, cell + pad * 2, cell + pad * 2, g => {
        const h = cell / 2;
        g.translate(pad + h, pad + h);
        // Точки в собственных осях шипа (центр клетки), затем отражение и поворот
        const at = (x, y) => screenOrient(o || {}, x, down ? -y : y);
        const tipY = h - cell * tall + 3;
        const left = at(-h + 3, h), tip = at(0, tipY), right = at(h - 3, h), mid = at(0, h);
        const rim = detail || '#fb7185', glow = detail || '#f43f5e';
        // Отброшенная тень: смещена от источника света и размыта один раз, в спрайте
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = cell * 0.22 * SPRITE_RES;
        g.shadowOffsetX = cell * 0.16 * SPRITE_RES; g.shadowOffsetY = cell * 0.07 * SPRITE_RES;
        g.fillStyle = '#12040a';
        drawPolygon(g, [left, tip, right]); g.fill();
        g.restore();
        // Свечение у основания отделяет опасность от любого декора
        g.fillStyle = radialFill(g, mid[0], mid[1], 2, cell * 0.8, [[0, glow + '8c'], [1, glow + '00']]);
        g.fillRect(-h - pad, -h - pad, cell + pad * 2, cell + pad * 2);
        // Две грани пирамиды: та, что повёрнута к свету, ярче
        const lit = base || '#be123c', dark = base ? mixHex(base, '#030105', 0.8) : '#07040a';
        const face = (points, nx, ny) => {
            const n = screenOrient(o || {}, nx, down ? -ny : ny);
            const k = Math.max(0, Math.min(1, 0.5 + 0.55 * (n[0] * -0.7 + n[1] * -0.7)));
            g.fillStyle = linearFill(g, mid[0], mid[1], tip[0], tip[1], [[0, mixHex(dark, lit, k * 0.45)], [1, mixHex(dark, lit, 0.25 + k * 0.75)]]);
            drawPolygon(g, points); g.fill();
        };
        face([left, tip, mid], -0.9, -0.45);
        face([mid, tip, right], 0.9, -0.45);
        g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 1;
        drawPolygon(g, [mid, tip], false); g.stroke();
        g.strokeStyle = rim; g.lineWidth = 2.4; g.lineJoin = 'round'; g.shadowColor = glow; g.shadowBlur = 9 * SPRITE_RES;
        drawPolygon(g, [left, tip, right], false); g.stroke();
        g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.1;
        const along = k => [left[0] + (tip[0] - left[0]) * k, left[1] + (tip[1] - left[1]) * k];
        drawPolygon(g, [along(0.45), along(0.97)], false); g.stroke();
        g.fillStyle = '#ffffff'; drawStar(g, tip[0], tip[1], cell * 0.11, cell * 0.022, 4); g.fill();
    });
}

function sawSprite(type, cell, paint) {
    // Зубья чуть выходят за смертельный радиус: касание краем прощается
    const r = cell * (SAW_RADIUS[type] + 0.1), size = Math.ceil(r * 2 + cell * 0.6);
    const base = paint?.[0], detail = paint?.[1];
    return materialSprite(`w|${type}|${cell}|${base || ''}|${detail || ''}`, size, size, g => {
        const c = size / 2, moving = type === 'saw_orbit' || type === 'saw_move';
        const rim = detail || (moving ? '#fbbf24' : '#fb7185');
        g.fillStyle = radialFill(g, c, c, r * 0.5, c, [[0, rim + '70'], [1, rim + '00']]);
        g.fillRect(0, 0, size, size);
        const metal = base ? [mixHex(base, '#ffffff', 0.55), base, mixHex(base, '#030510', 0.8)] : ['#f1f5f9', '#64748b', '#0b1020'];
        g.fillStyle = radialFill(g, c - r * 0.35, c - r * 0.35, r * 0.1, r * 1.2, [[0, metal[0]], [0.35, metal[1]], [1, metal[2]]]);
        drawStar(g, c, c, r, r * 0.74, type === 'saw_big' ? 14 : 9); g.fill();
        g.strokeStyle = rim; g.lineWidth = 2; g.shadowColor = rim; g.shadowBlur = 9 * SPRITE_RES; g.stroke(); g.shadowBlur = 0;
        // Круговая шлифовка металла
        for (let k = 0; k < 5; k++) { g.strokeStyle = k % 2 ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.25)'; g.lineWidth = 0.7; drawCircle(g, c, c, r * (0.34 + k * 0.08)); g.stroke(); }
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

const shadowsOn = () => typeof gfx === 'undefined' || gfx.shadows;

function drawDropShadow(g, cx, cy, w, h, alpha) {
    if (!shadowsOn()) return;
    const keep = g.globalAlpha;
    g.globalAlpha = keep * alpha;
    g.drawImage(softShadow(), cx - w / 2, cy - h / 2, w, h);
    g.globalAlpha = keep;
}

// Неподвижный блик поверх крутящегося диска: свет не вращается вместе с металлом
function sawSheen(radius) {
    return materialSprite(`sheen|${radius}`, radius * 2, radius * 2, g => {
        g.fillStyle = radialFill(g, radius * 0.55, radius * 0.5, 0, radius * 0.9, [[0, 'rgba(255,255,255,0.42)'], [0.45, 'rgba(255,255,255,0.08)'], [1, 'rgba(255,255,255,0)']]);
        drawCircle(g, radius, radius, radius * 0.8); g.fill();
    });
}

function drawSaw(g, type, cx, cy, cell, time, paint, mirrored) {
    const img = sawSprite(type, cell, paint), size = img.width / SPRITE_RES;
    // Тень не вращается вместе с диском
    const r = cell * (SAW_RADIUS[type] + 0.1);
    drawDropShadow(g, cx + cell * 0.18, cy + cell * 0.2, r * 2.5, r * 2.5, 0.7);
    g.save();
    g.translate(cx, cy);
    if (mirrored) g.scale(-1, 1);
    g.rotate(time * (type === 'saw_big' ? 4 : 7));
    g.drawImage(img, -size / 2, -size / 2, size, size);
    g.restore();
    g.drawImage(sawSheen(Math.ceil(r)), cx - Math.ceil(r), cy - Math.ceil(r), Math.ceil(r) * 2, Math.ceil(r) * 2);
}

function orbSprite(type, cell, paint) {
    const color = paint?.[0] || ORB_COLORS[type] || '#facc15', size = Math.ceil(cell * 2);
    const ring = paint?.[1];
    return materialSprite(`o|${type}|${cell}|${paint?.[0] || ''}|${ring || ''}`, size, size, g => {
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
        const rim = ring || (type === 'orb_black' ? '#f43f5e' : '#ffffff');
        g.strokeStyle = linearFill(g, c - r, c - r, c + r, c + r, [[0, rim], [0.55, ring || color], [1, rim + '88']]);
        g.lineWidth = 2.4;
        drawCircle(g, c, c, cell * 0.45); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(c - r * 0.36, c - r * 0.48, r * 0.3, r * 0.18, -0.65, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.6)'; drawCircle(g, c + r * 0.38, c + r * 0.42, r * 0.09); g.fill();
    });
}

// Черта Dash-орба показывает, куда он несёт; поворачивается вместе с объектом, а свет на шаре — нет
function drawDashMark(g, obj, cx, cy, cell) {
    const dy = obj.type === 'orb_dash_up' ? -0.16 : obj.type === 'orb_dash_down' ? 0.16 : 0;
    const [ax, ay] = screenOrient(obj, -0.18 * cell, -dy * cell), [bx, by] = screenOrient(obj, 0.18 * cell, dy * cell);
    g.strokeStyle = '#0f172a'; g.lineWidth = 3; g.lineCap = 'round';
    drawPolygon(g, [[cx + ax, cy + ay], [cx + bx, cy + by]], false); g.stroke();
    g.fillStyle = '#0f172a'; drawCircle(g, cx + bx, cy + by, 3); g.fill();
}

// ---------- ДЕКОР: плоский, полупрозрачный, без белой кромки и красного — не путается с опасностями ----------
const DECO_ALPHA = [0.55, 0.34, 0.2];

function drawDeco(g, obj, sx, sy, cell, time) {
    const w = (obj.w || 4) * cell, h = (obj.h || 4) * cell;
    const c = paintValue(obj.base) || obj.color || neonAccent;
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
    } else if (type === 'deco_neon_line') {
        const y = sy - cell * 0.5;
        glow(sx - cell * 0.5, y - cell * 0.5, w + cell, cell, 0.8);
        rect(sx, y - cell * 0.09, w, cell * 0.18, 1.2);
        rect(sx + 2, y - 1, w - 4, 2, 1.8, '#ffffff');
    } else if (type === 'deco_neon_frame') {
        const frame = d => [[sx + d, top + d], [sx + w - d, top + d], [sx + w - d, sy - d], [sx + d, sy - d]];
        stroke(frame(2), 9, 0.22, true); stroke(frame(2), 4, 1.1, true); stroke(frame(2), 1.2, 1.8, true, '#ffffff');
        stroke(frame(cell * 0.28), 1, 0.55, true);
    } else if (type === 'deco_plate') {
        // Плита почти непрозрачна даже в дальних слоях: ею можно сделать чисто белую стену
        const solid = (1 - (obj.depth || 0) * 0.28) / DECO_ALPHA[obj.depth || 0];
        rect(sx, top, w, h, solid);
        alpha(1); g.fillStyle = linearFill(g, sx, top, sx + w * 0.4, sy, [[0, 'rgba(255,255,255,0.35)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,20,0.35)']]); g.fillRect(sx, top, w, h);
        rect(sx, top, w, 2, 1.2, '#ffffff'); rect(sx, sy - 2, w, 2, 0.7, '#020617');
    } else if (type === 'deco_stripes') {
        rect(sx, top, w, h, 0.3, '#020617');
        g.save(); g.beginPath(); g.rect(sx, top, w, h); g.clip();
        for (let k = -h; k < w; k += cell * 0.7) { alpha(0.65); g.fillStyle = c; drawPolygon(g, [[sx + k, sy], [sx + k + cell * 0.3, sy], [sx + k + cell * 0.3 + h, top], [sx + k + h, top]]); g.fill(); }
        g.restore();
        stroke([[sx, top], [sx + w, top], [sx + w, sy], [sx, sy]], 1.5, 0.9, true);
    } else if (type === 'deco_dots') {
        rect(sx, top, w, h, 0.18, '#020617');
        const beat = Math.floor(time * (activeLevel?.bpm || 138) / 60);
        for (let i = 0; i < (obj.w || 5) * 2; i++) for (let j = 0; j < (obj.h || 3) * 2; j++) {
            const on = ((i * 7 + j * 13 + beat * 5 + obj.x) % 11) < 4;
            rect(sx + i * cell / 2 + cell * 0.17, top + j * cell / 2 + cell * 0.17, cell * 0.16, cell * 0.16, on ? 1.6 : 0.35);
        }
    } else if (type === 'deco_gear') {
        const cx = sx + cell / 2, cy = sy - cell / 2, r = (obj.w || 2) * cell;
        const turn = time * (obj.x % 2 ? -0.5 : 0.5);
        alpha(0.35); g.fillStyle = radialFill(g, cx - r * 0.3, cy - r * 0.3, 0, r * 1.2, [[0, c], [1, '#050816']]); drawStar(g, cx, cy, r, r * 0.82, 11, turn); g.fill();
        alpha(1); g.strokeStyle = c; g.lineWidth = 2; g.stroke();
        drawCircle(g, cx, cy, r * 0.5); g.stroke(); drawCircle(g, cx, cy, r * 0.14); g.stroke();
        for (let i = 0; i < 5; i++) { const a = turn + i * Math.PI * 0.4; stroke([[cx + Math.cos(a) * r * 0.14, cy + Math.sin(a) * r * 0.14], [cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5]], 2, 0.8); }
        glow(cx - r * 0.5, cy - r * 0.5, r, r, 0.5);
    } else if (type === 'deco_lantern') {
        // Свисает сверху вниз и бросает конус света
        const mid = sx + cell / 2, bottom = sy - h * 0.12;
        const swing = Math.sin(time * 1.4 + obj.x) * cell * 0.16;
        stroke([[mid, top], [mid + swing, bottom - cell * 0.5]], 1.5, 0.9);
        alpha(0.5); g.globalCompositeOperation = 'lighter';
        g.fillStyle = linearFill(g, 0, bottom, 0, bottom + cell * 3, [[0, c + '99'], [1, c + '00']]);
        drawPolygon(g, [[mid + swing - cell * 0.2, bottom], [mid + swing + cell * 0.2, bottom], [mid + swing * 1.6 + cell * 1.3, bottom + cell * 3], [mid + swing * 1.6 - cell * 1.3, bottom + cell * 3]]); g.fill();
        g.globalCompositeOperation = 'source-over';
        rect(mid + swing - cell * 0.22, bottom - cell * 0.55, cell * 0.44, cell * 0.5, 1.3);
        rect(mid + swing - cell * 0.1, bottom - cell * 0.47, cell * 0.2, cell * 0.34, 1.8, '#ffffff');
        glow(mid + swing - cell, bottom - cell * 1.3, cell * 2, cell * 2, 1.2);
    } else if (type === 'deco_pipes') {
        for (const [k, thick] of [[0.78, 0.3], [0.34, 0.18]]) {
            const y = sy - cell * k;
            alpha(1); g.fillStyle = linearFill(g, 0, y - cell * thick / 2, 0, y + cell * thick / 2, [[0, '#020617'], [0.3, '#ffffff'], [0.45, c], [1, '#020617']]);
            g.fillRect(sx, y - cell * thick / 2, w, cell * thick);
            for (let x = sx + cell * 0.8; x < sx + w; x += cell * 1.7) rect(x, y - cell * thick * 0.68, cell * 0.14, cell * thick * 1.36, 1.2);
        }
    } else if (type === 'deco_screen') {
        rect(sx, top, w, h, 1.3, '#020617');
        stroke([[sx, top], [sx + w, top], [sx + w, sy], [sx, sy]], 2.5, 1.3, true);
        const wave = [];
        for (let i = 0; i <= 24; i++) wave.push([sx + 4 + (w - 8) * i / 24, top + h / 2 + Math.sin(i * 0.9 + time * 6 + obj.x) * Math.sin(i * 0.31 + time * 1.7) * h * 0.32]);
        stroke(wave, 5, 0.35); stroke(wave, 1.5, 1.7);
        for (let y = top + 4; y < sy; y += 5) rect(sx + 2, y, w - 4, 1, 0.16);
    } else if (type === 'deco_stars') {
        let seed = (obj.x * 17 + obj.y * 29) % 101;
        for (let i = 0; i < (obj.w || 6) * (obj.h || 4) / 2; i++) {
            seed = (seed * 57 + 31) % 101; const x = sx + seed / 101 * w;
            seed = (seed * 57 + 31) % 101; const y = top + seed / 101 * h;
            const twinkle = Math.max(0, Math.sin(time * (1.5 + i % 4 * 0.6) + seed));
            alpha(0.4 + twinkle * 1.4); g.fillStyle = i % 3 ? c : '#ffffff';
            drawStar(g, x, y, cell * (0.07 + 0.13 * twinkle), cell * 0.025, 4); g.fill();
        }
    } else if (type === 'deco_halo') {
        const cx = sx + cell / 2, cy = sy - cell / 2, r = (obj.w || 3) * cell;
        glow(cx - r, cy - r, r * 2, r * 2, 0.8);
        alpha(0.55); g.strokeStyle = c; g.lineWidth = 1.5; drawCircle(g, cx, cy, r * (0.62 + 0.04 * Math.sin(time * 2))); g.stroke();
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
function drawGate(g, type, sx, sy, cell, paint) {
    const cx = sx + cell / 2, cy = sy - cell * 0.9, u = cell * 0.2;
    const color = paint?.[0] ? paint[0] : type.startsWith('speed_') ? { speed_slow: '#fb923c', speed_normal: '#38bdf8', speed_fast: '#4ade80', speed_faster: '#f472b6', speed_fastest: '#ef4444' }[type]
        : type.startsWith('grav_') ? (type === 'grav_flip' ? '#facc15' : '#38bdf8')
        : type.startsWith('size_') ? (type === 'size_mini' ? '#e879f9' : '#4ade80')
        : type === 'grav_low' ? '#c4b5fd' : type === 'grav_high' ? '#fb923c' : type === 'grav_std' ? '#e2e8f0' : '#2dd4bf';
    // Кольцо с объёмом: ореол, тёмная толща и яркая кромка
    g.strokeStyle = color;
    const solid = g.globalAlpha;
    for (const [width, a, k] of [[9, 0.18, 1], [4.5, 1, 1], [1.2, 0.8, 0]]) {
        g.globalAlpha = solid * a;
        g.lineWidth = width;
        g.strokeStyle = k ? color : '#ffffff';
        g.beginPath();
        g.ellipse(cx, cy, cell * 0.42, cell * 0.9, 0, k ? 0 : 3.3, k ? Math.PI * 2 : 5.3);
        g.stroke();
    }
    g.globalAlpha = solid;
    g.strokeStyle = paint?.[1] || color;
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
    const painted = paintValue(obj.base);
    const c = painted || obj.color || neonAccent;
    g.strokeStyle = c;
    g.fillStyle = c;
    g.lineWidth = 2;
    g.globalAlpha *= 0.6;
    const line = (...p) => { drawPolygon(g, p, false); g.stroke(); };
    switch (obj.type) {
        case 'contour_line': case 'neon_beam_h': g.strokeStyle = painted || '#ffffff'; line([sx, sy - cell], [sx + cell, sy - cell]); break;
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

// Точка, вокруг которой объект поворачивается и отражается
function objectCenter(obj, sx, sy, cell) {
    const type = obj.type;
    if (/^(portal|speed|grav|size|tp)_/.test(type)) return [sx + cell / 2, sy - cell * 0.9];
    const size = OBJECT_META[type]?.defaults;
    if (type.startsWith('deco_') && type !== 'deco_ring' && type !== 'deco_hex' && type !== 'deco_gear' && type !== 'deco_halo') {
        return [sx + (obj.w || size?.w || 1) * cell / 2, sy - (obj.h || size?.h || 1) * cell / 2];
    }
    return [sx + cell / 2, sy - cell / 2];
}

function drawWorldObject(g, obj, sx, sy, cell) {
    const half = cell / 2;
    const inEditor = g.canvas.id === 'editorCanvas' || g.canvas.dataset?.icon === '1';
    const live = !inEditor && gameState === 'PLAYING' && player;
    const time = live ? player.t || 0 : 0;
    // Положение подвижных объектов и групп уже учтено вызывающей сценой
    g.save();
    const type = obj.type;
    const parts = obj.base || obj.detail ? [paintValue(obj.base), paintValue(obj.detail)] : null;
    const paint = parts && (parts[0] || parts[1]) ? parts : null;
    const turned = isTurned(obj);
    // Блоки, склоны, шипы, пилы и орбы поворачиваются внутри спрайта, чтобы свет всегда шёл с одной стороны
    if (turned && !/^(block_|slope|spike|saw|orb_|trig_)/.test(type)) applyOrient(g, obj, ...objectCenter(obj, sx, sy, cell));
    if (type.startsWith('block_') || type === 'slope_45') {
        const full = type !== 'slope_45' && type !== 'block_slab' && !(obj.rot % 90);
        drawBlock(g, type, sx, sy, cell, full && live && obj.edges !== undefined ? obj.edges : 15, paint, turned ? obj : null);
    } else if (type.startsWith('spike')) {
        const pad = Math.ceil(cell * 0.35);
        g.drawImage(spikeSprite(type, cell, paint, turned ? obj : null), sx - pad, sy - cell - pad, cell + pad * 2, cell + pad * 2);
    } else if (type.startsWith('saw')) {
        drawSaw(g, type, sx + half, sy - half, cell, time, paint, !!obj.flipX !== !!obj.flipY);
    } else if (type.startsWith('orb_')) {
        if (live && obj.used && !obj.multi) g.globalAlpha *= 0.45;
        const beat = live ? 1 + 0.05 * Math.sin(time * 9) : 1, size = cell * 2 * beat;
        g.drawImage(orbSprite(type, cell, paint), sx + half - size / 2, sy - half - size / 2, size, size);
        if (type.startsWith('orb_dash')) drawDashMark(g, obj, sx + half, sy - half, cell);
    } else if (type.startsWith('pad_')) {
        const color = paint?.[0] || PAD_COLORS[type] || '#facc15', shine = paint?.[1] || '#ffffff';
        const top = obj.y >= 4 && type === 'pad_blue';
        const y = top ? sy - cell : sy - 8;
        g.drawImage(glowSprite(color), sx - cell * 0.2, (top ? y - cell * 0.4 : y - cell * 0.6), cell * 1.4, cell * 1.2);
        g.fillStyle = linearFill(g, 0, y, 0, y + 8, [[0, top ? '#0b1020' : shine], [0.45, color], [1, top ? shine : '#0b1020']]);
        g.beginPath(); g.ellipse(sx + half, top ? y : y + 8, half - 3, 9, 0, top ? 0 : Math.PI, top ? Math.PI : Math.PI * 2); g.fill();
        g.strokeStyle = shine; g.lineWidth = 1.2;
        g.beginPath(); g.ellipse(sx + half, top ? y : y + 8, half - 7, 5.5, 0, top ? 0.3 : Math.PI + 0.3, top ? 1.6 : Math.PI + 1.6); g.stroke();
    } else if (type.startsWith('portal_')) {
        const color = paint?.[0] || PORTAL_COLORS[type] || '#38bdf8';
        const top = sy - cell * 1.8;
        const solid = g.globalAlpha;
        g.globalAlpha = solid * 0.2;
        g.fillStyle = color;
        g.fillRect(sx + cell * 0.4, 0, cell * 0.2, g.canvas.height);
        g.globalAlpha = solid;
        g.fillStyle = linearFill(g, sx + 6, 0, sx + cell - 6, 0, [[0, color + '66'], [0.5, color + '14'], [1, color + '66']]);
        g.fillRect(sx + 6, top, cell - 12, cell * 1.8);
        for (const [width, a, stroke] of [[8, 0.2, color], [3.5, 1, color], [1, 0.75, '#ffffff']]) {
            g.globalAlpha = solid * a;
            g.lineWidth = width;
            g.strokeStyle = stroke;
            g.strokeRect(sx + 6, top, cell - 12, cell * 1.8);
        }
        g.globalAlpha = solid;
        g.lineWidth = 2;
        g.strokeStyle = paint?.[1] || '#ffffff';
        drawPortalIcon(g, type, sx + half, sy - cell * 0.9, cell * 0.18);
    } else if (type.startsWith('deco_')) {
        drawDeco(g, obj, sx, sy, cell, live ? time : 0);
    } else if (type.startsWith('speed_') || type.startsWith('grav_') || type.startsWith('size_') || type.startsWith('tp_')) {
        drawGate(g, type, sx, sy, cell, paint);
    } else if (type === 'coin') {
        if (!(live && obj.used)) {
            // Уже собранная раньше монета видна бледной
            if (live && userStats.levelCoins?.[activeLevel.id]?.includes(obj.coinIdx)) g.globalAlpha *= 0.4;
            const spin = Math.max(0.25, Math.abs(Math.cos(time * 3 + obj.x)));
            const gold = paint?.[0] || '#facc15';
            g.shadowBlur = 12;
            g.shadowColor = gold;
            g.fillStyle = gold;
            g.beginPath();
            g.ellipse(sx + half, sy - half, cell * 0.36 * spin, cell * 0.36, 0, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = '#fef9c3';
            g.lineWidth = 2;
            g.stroke();
            g.fillStyle = paint?.[1] || '#a16207';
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
        g.drawImage(glowSprite(paintValue(obj.base) || obj.color || neonAccent), sx + half - cell * 1.5, sy - half - cell * 1.5, cell * 3, cell * 3);
        g.drawImage(glowSprite('#ffffff'), sx + half - cell * 0.4, sy - half - cell * 0.4, cell * 0.8, cell * 0.8);
    } else {
        drawDecor(g, obj, sx, sy, cell, time);
    }
    g.restore();
}
