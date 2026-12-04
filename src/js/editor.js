'use strict';
// =========================================================
// 8. РЕДАКТОР УРОВНЕЙ 2.2 И МИНИ-PAINT
// =========================================================
// Палитра по разделам: [тип, подпись]
const EDITOR_CATEGORIES = [
    ['blocks', 'Блоки', [['block_dark_neon', 'Неон'], ['block_grad_sunset', 'Закат'], ['block_blue_pillar', 'Колонна'], ['block_1_0', 'Классика'], ['block_ice', 'Лёд'], ['block_brick', 'Кирпич'], ['block_metal', 'Металл'], ['block_lava', 'Лава'], ['block_matrix', 'Матрица'], ['block_candy', 'Конфета'], ['block_crystal', 'Кристалл'], ['block_stone', 'Камень'], ['block_glass', 'Стекло'], ['block_circuit', 'Схема'], ['slope_45', 'Склон']]],
    ['hazards', 'Опасности', [['spike', 'Шип'], ['spike_down', 'Шип вниз'], ['spike_small', 'Малый шип'], ['spike_small_down', 'Малый вниз'], ['saw_small', 'Пилка'], ['saw', 'Пила'], ['saw_big', 'Большая пила'], ['saw_move', 'Пила вверх-вниз'], ['saw_orbit', 'Пила по кругу'], ['saw_drop', 'Падающая пила'], ['saw_pop', 'Пила снизу'], ['block_move', 'Платформа'], ['block_drop', 'Пресс сверху'], ['block_rise', 'Пресс снизу']]],
    ['orbs', 'Орбы и батуты', [['orb_yellow', 'Жёлтый'], ['orb_pink', 'Розовый'], ['orb_red', 'Красный'], ['orb_blue', 'Голубой'], ['orb_green', 'Зелёный'], ['orb_black', 'Чёрный'], ['orb_spider', 'Паучий'], ['orb_dash', 'Dash'], ['orb_dash_up', 'Dash вверх'], ['orb_dash_down', 'Dash вниз'], ['pad_yellow', 'Батут'], ['pad_pink', 'Розовый батут'], ['pad_red', 'Красный батут'], ['pad_blue', 'Гравибатут'], ['coin', 'Монета']]],
    ['portals', 'Порталы', [['portal_cube', 'Куб'], ['portal_ship', 'Корабль'], ['portal_ball', 'Шар'], ['portal_ufo', 'НЛО'], ['portal_wave', 'Волна'], ['portal_spider', 'Паук'], ['speed_slow', 'x0.8'], ['speed_normal', 'x1'], ['speed_fast', 'x1.25'], ['speed_faster', 'x1.5'], ['speed_fastest', 'x1.8'], ['grav_flip', 'Гравитация вверх'], ['grav_normal', 'Гравитация вниз'], ['size_mini', 'Мини'], ['size_normal', 'Обычный размер'], ['tp_high', 'Телепорт вверх'], ['tp_low', 'Телепорт вниз']]],
    ['decor', 'Декор', [['neon_orb_glow', 'Свечение'], ['contour_line', 'Контур'], ['neon_beam_h', 'Луч'], ['neon_beam_v', 'Луч вертикальный'], ['decor_chain', 'Цепь'], ['decor_tech_node', 'Узел'], ['decor_star', 'Звезда'], ['decor_crystal', 'Кристалл'], ['decor_lamp', 'Фонарь'], ['decor_arrow', 'Стрелка'], ['decor_cloud', 'Облако'], ['decor_torch', 'Факел'], ['decor_tree', 'Ёлка'], ['decor_snowflake', 'Снежинка'], ['decor_gear', 'Шестерня'], ['decor_planet', 'Планета'], ['decor_ring', 'Кольцо'], ['decor_bubble', 'Пузырь']]],
    ['triggers', 'Триггеры', [['trig_pulse', 'Вспышка'], ['trig_color', 'Цвет'], ['trig_zoom', 'Зум'], ['trig_shake', 'Тряска']]]
];
const THEME_NAMES = { city: 'Город', winter: 'Зима', space: 'Космос', cave: 'Пещера', sunset: 'Закат', ocean: 'Океан', lava: 'Лава', matrix: 'Матрица', candy: 'Сладости', storm: 'Шторм' };

let editorObjects = [];
let editorLength = 120;
let editorCamX = 0;
let editorCamY = 0; // подъём камеры в клетках: нужен, когда при увеличении поле не влезает по высоте
let editorZoom = 1;
let selectedEditorTool = 'block_dark_neon';
let editorMode = 'build'; // build | select | erase
let editorSelection = new Set(); // ссылки на объекты из editorObjects
let editorClipboard = []; // x считается от левого края выделения
let editorClipboardX = 0;
let editorClipboardColors = {}; // каналы скопированных объектов: нужны при вставке в другой уровень
let editorColors = {}; // каналы уровня: { номер: { color, name? } }
let editorColorPart = 'base'; // base | detail — какую часть красит меню цвета
let editorChannel = null; // канал, открытый на редактирование
let editorColorClip = null; // { hex } или { base, detail }
let editorAdditive = false; // кнопка «К выбору» заменяет Shift на телефоне
let editorBigStep = false; // кнопка «Шаг 5» заменяет Shift для стрелок
let editorHover = null; // клетка под мышью
let editorDragPreview = null; // { dx, dy } при перетаскивании или { box } при выборе рамкой
let editorMultiOrb = false;
let editorBpm = 144; // 0 — сетка выключена
let editorTheme = 'city';
let editorLevelId = null; // какой сохранённый уровень сейчас редактируется
let undoStack = [];
let redoStack = [];
let lastEditKey = null; // серия однотипных правок (стрелки, ползунок) отменяется одним шагом
let lastEditAt = 0;
let editorPanelDismissed = false;
let editorPanel = null; // null | props | colors | edit | prefabs | groups | layers | stats
let editorPanelTab = 'props';
let editorPanelShape = '';
let editorBrush = 'point'; // point | paint | line | rect
let editorTemplate = null; // свойства, взятые «пипеткой» с объекта
let editorLayer = 0; // слой, на который ставятся новые объекты
let editorHiddenLayers = new Set();
let editorLockedLayers = new Set();
let editorGroupNames = {};
let editorSearch = '';
let editorPick = null; // { name: 'target' | 'point' }: следующее касание поля задаёт параметр
let editorPreviewT = 1; // положение ползунка предпросмотра движения, 0..1
let editorPreviewFrame = 0;

const EDITOR_ZOOMS = [0.5, 0.65, 0.8, 1, 1.25, 1.6, 2];
const EDITOR_MAX_OBJECTS = LevelFormat.MAX_OBJECTS || 9000; // столько принимает LevelFormat.validate
const EDITOR_TOP_Y = 11;

function openEditorScreen() {
    gameState = 'MENU';
    releaseAllInput();
    hideAllScreens();
    document.getElementById('editorScreen').classList.remove('hidden');
    document.getElementById('hudBackBtn').classList.remove('hidden');
    document.getElementById('hudBackBtn').textContent = 'Меню';
    document.getElementById('editorHelpModal').classList.add('hidden');
    document.getElementById('editorSettings').classList.add('hidden');
    editorDragPreview = null;
    // На большом экране панели видны сразу; на телефоне они закрыли бы поле и открываются кнопкой
    if (!editorPanelDismissed && window.innerWidth >= 1000 && window.innerHeight >= 600) editorPanel = editorPanelTab;
    renderEditorPalette();
    updateEditorUi();
    fitEditorCanvas();
    scrollEditor(0);
}

// Черновик пишется после каждого изменения и переживает перезагрузку страницы
function saveEditorDraft() {
    try {
        localStorage.setItem('nd22_draft', JSON.stringify({
            name: document.getElementById('editorLevelName').value,
            length: editorLength, camX: editorCamX, zoom: editorZoom, brush: editorBrush,
            layers: { active: editorLayer, hidden: [...editorHiddenLayers], locked: [...editorLockedLayers] }, groupNames: editorGroupNames, bpm: editorBpm, theme: editorTheme, id: editorLevelId, colors: editorColors, objects: editorObjects
        }));
    } catch (e) {
        showToast('Черновик не сохраняется: нет места в браузере');
    }
}

function loadEditorDraft() {
    const d = readStored('nd22_draft');
    if (!d || !Array.isArray(d.objects)) return;
    try {
        if (d.objects.length) editorObjects = LevelFormat.validate({ name: d.name, length: LevelFormat.MAX_LENGTH, objects: d.objects }).objects;
    } catch (e) { return; }
    editorColors = LevelFormat.cleanColors(d.colors) || {};
    if (Number.isInteger(d.length)) editorLength = Math.max(120, Math.min(LevelFormat.MAX_LENGTH, d.length));
    if (Number.isInteger(d.camX)) editorCamX = Math.max(0, Math.min(editorLength - 10, d.camX));
    if (EDITOR_ZOOMS.includes(d.zoom)) editorZoom = d.zoom;
    if (EDITOR_BRUSHES.some(b => b[0] === d.brush)) editorBrush = d.brush;
    const layers = d.layers || {};
    const layerList = list => new Set((Array.isArray(list) ? list : []).filter(isLayerNumber));
    editorLayer = isLayerNumber(layers.active) ? layers.active : 0;
    editorHiddenLayers = layerList(layers.hidden);
    editorLockedLayers = layerList(layers.locked);
    editorGroupNames = cleanGroupNames(d.groupNames);
    if (LevelFormat.BPMS.includes(d.bpm)) editorBpm = d.bpm;
    editorLevelId = typeof d.id === 'string' ? d.id : null;
    if (typeof d.name === 'string') document.getElementById('editorLevelName').value = d.name.slice(0, 40);
    document.getElementById('editorBpmSelect').value = String(editorBpm);
    setEditorThemeValue(d.theme);
}

function setEditorThemeValue(theme) {
    editorTheme = LevelFormat.THEMES.includes(theme) ? theme : 'city';
    document.getElementById('editorThemeSelect').value = editorTheme;
}

function setEditorTheme() {
    const select = document.getElementById('editorThemeSelect');
    setEditorThemeValue(select.value);
    select.blur?.(); // иначе стрелки продолжат листать список вместо уровня
    saveEditorDraft();
    drawEditorCanvas();
}

function setEditorBpm() {
    const select = document.getElementById('editorBpmSelect');
    const value = Number(select.value);
    editorBpm = LevelFormat.BPMS.includes(value) ? value : 0;
    select.blur?.();
    saveEditorDraft();
    drawEditorCanvas();
}

// ---------- отмена и повтор ----------
function editorSnapshot() {
    const selected = [];
    editorObjects.forEach((o, i) => { if (editorSelection.has(o)) selected.push(i); });
    return JSON.stringify({ objects: editorObjects, colors: editorColors, selected });
}

function restoreEditorSnapshot(snapshot) {
    const { objects, colors, selected } = JSON.parse(snapshot);
    editorObjects = objects;
    editorColors = colors || {};
    editorSelection = new Set(editorMode === 'erase' ? [] : selected.map(i => objects[i]));
    lastEditKey = null;
    commitEditor();
}

function pushUndo() {
    undoStack.push(editorSnapshot());
    if (undoStack.length > 100) undoStack.shift();
    redoStack = [];
    lastEditKey = null;
}

// Перед правкой: новый шаг отмены, если это не продолжение той же серии
function beginEditorEdit(key) {
    const now = Date.now();
    if (key !== lastEditKey || now - lastEditAt > 700) pushUndo();
    lastEditKey = key;
    lastEditAt = now;
    redoStack = [];
}

function undoEditor() {
    if (!undoStack.length) return showToast('Отменять нечего');
    redoStack.push(editorSnapshot());
    restoreEditorSnapshot(undoStack.pop());
}

function redoEditor() {
    if (!redoStack.length) return showToast('Возвращать нечего');
    undoStack.push(editorSnapshot());
    restoreEditorSnapshot(redoStack.pop());
}

function commitEditor() {
    saveEditorDraft();
    updateEditorUi();
    drawEditorCanvas();
}

function resetEditorHistory() {
    undoStack = [];
    redoStack = [];
    editorSelection = new Set();
    lastEditKey = null;
    editorPick = null;
    editorPanel = null;
    editorTemplate = null;
    editorLayer = 0;
    editorHiddenLayers = new Set();
    editorLockedLayers = new Set();
    editorGroupNames = {};
    editorColors = {};
    editorChannel = null;
}

function newEditorLevel() {
    if (editorObjects.length && !window.confirm('Очистить редактор и начать новый уровень? Несохранённые изменения пропадут.')) return;
    editorObjects = [];
    resetEditorHistory();
    editorLength = 120;
    editorCamX = 0;
    editorCamY = 0;
    editorLevelId = null;
    document.getElementById('editorLevelName').value = 'My Neona Level';
    document.getElementById('editorSettings').classList.add('hidden');
    saveEditorDraft();
    updateEditorUi();
    scrollEditor(0);
}

// Пиксели холста всегда равны его размеру на экране, иначе клики попадают не в ту клетку
function fitEditorCanvas() {
    if (!editorCanvas) return;
    const { clientWidth: w, clientHeight: h } = editorCanvas.parentElement;
    if (!w || !h) return;
    editorCanvas.width = w;
    editorCanvas.height = h;
    panEditorY(0);
}
// Высота холста меняется не только вместе с окном: перенос панелей, загрузка шрифтов
if (editorCanvas) new ResizeObserver(fitEditorCanvas).observe(editorCanvas.parentElement);

// ---------- палитра ----------
let editorCategory = 'blocks';

// Разделы палитры: встроенный список, уточнённый и дополненный описаниями OBJECT_META из objects.js
function editorPaletteSections() {
    const sections = EDITOR_CATEGORIES.map(([id, title, tools]) => [id, title, tools.map(t => [...t])]);
    if (typeof OBJECT_META !== 'object' || !OBJECT_META) return sections;
    const aliases = { block: 'blocks', hazard: 'hazards', orb: 'orbs', pad: 'orbs', pads: 'orbs', portal: 'portals', deco: 'decor', trigger: 'triggers' };
    for (const [type, meta] of Object.entries(OBJECT_META)) {
        // Тип, которого не знает формат уровня, нельзя было бы ни сохранить, ни отправить
        if (!LevelFormat.TYPES.includes(type)) continue;
        const wanted = String(meta?.category || '');
        const key = wanted.toLowerCase();
        const current = sections.find(s => s[2].some(t => t[0] === type));
        let target = sections.find(s => s[0].toLowerCase() === key || s[1].toLowerCase() === key || s[0] === aliases[key]) || current;
        if (!target) {
            target = [wanted || 'other', wanted || 'Прочее', []];
            const same = sections.find(s => s[0] === target[0]);
            if (same) target = same;
            else sections.push(target);
        }
        const old = current?.[2].find(t => t[0] === type);
        const entry = [type, meta?.label || old?.[1] || type];
        if (current === target) old[1] = entry[1];
        else {
            if (current) current[2].splice(current[2].indexOf(old), 1);
            target[2].push(entry);
        }
    }
    return sections.filter(s => s[2].length);
}

const escapeEditorText = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function setEditorCategory(id) {
    editorCategory = String(id);
    editorSearch = '';
    editorMode = 'build';
    editorSelection.clear();
    renderEditorPalette();
    updateEditorUi();
    drawEditorCanvas();
}

// Список разделов на низком экране
function setEditorCategoryFromList() {
    const select = document.getElementById('editorCategorySelect');
    select.blur?.();
    setEditorCategory(select.value);
}

const EDITOR_BRUSHES = [['point', 'Точка'], ['paint', 'Мазок'], ['line', 'Линия'], ['rect', 'Заливка']];

function cycleEditorBrush() {
    const i = EDITOR_BRUSHES.findIndex(b => b[0] === editorBrush);
    editorBrush = EDITOR_BRUSHES[(i + 1) % EDITOR_BRUSHES.length][0];
    saveEditorDraft();
    renderEditorPalette();
    updateEditorUi();
}

function editorToolList(section) {
    const query = editorSearch.trim().toLowerCase();
    if (!query) return section[2];
    return editorPaletteSections().flatMap(c => c[2]).filter(([type, label]) => label.toLowerCase().includes(query) || type.includes(query));
}

// Только ряд объектов: поле поиска при этом не теряет фокус
function renderEditorTools() {
    const row = document.getElementById('editorTools');
    if (!row) return;
    const sections = editorPaletteSections();
    const section = sections.find(c => c[0] === editorCategory) || sections[0];
    const key = editorSearch ? `?${editorSearch}` : section[0];
    const keep = row.dataset.section === key ? row.scrollLeft : 0;
    const e = escapeEditorText;
    const tools = editorToolList(section);
    row.dataset.section = key;
    const keepPaint = paintNow;
    paintNow = {};
    row.innerHTML = tools.map(([type, label]) => `<button data-click="selectEditorTool" data-args="${e(type)}" title="${e(label)}" class="ed-tool${selectedEditorTool === type ? ' ed-on' : ''}"><canvas data-icon="1" data-type="${e(type)}" width="36" height="36"></canvas><span>${e(label)}</span></button>`).join('') || '<span class="ed-note">Ничего не найдено</span>';
    for (const art of row.querySelectorAll('canvas[data-type]')) {
        const type = art.dataset.type;
        const g = art.getContext('2d');
        const size = editorMeta(type)?.defaults;
        if (size?.w || size?.h) {
            // Крупный декор уменьшается, чтобы поместиться в значок
            const round = type === 'deco_ring' || type === 'deco_hex';
            const cell = 30 / (round ? (size.w || 1) * 2.2 : Math.max(size.w || 1, size.h || 1));
            const left = round ? 18 - cell / 2 : 18 - (size.w || 1) * cell / 2;
            const bottom = round ? 18 + cell / 2 : 18 + (size.h || 1) * cell / 2;
            drawWorldObject(g, { type, x: 0, y: 0, ...size }, left, bottom, cell);
        } else {
            const tall = isTallType(type);
            drawWorldObject(g, { type, x: 0, y: 0 }, tall ? 8 : 4, tall ? 35 : 32, tall ? 19 : 28);
        }
    }
    paintNow = keepPaint;
    row.scrollLeft = keep;
}

function searchEditorPalette() {
    editorSearch = document.getElementById('editorSearch').value.slice(0, 30);
    renderEditorTools();
}

function renderEditorPalette() {
    const pal = document.getElementById('editorPalette');
    if (!pal) return;
    const sections = editorPaletteSections();
    const section = sections.find(c => c[0] === editorCategory) || sections[0];
    const e = escapeEditorText;
    const brush = EDITOR_BRUSHES.find(b => b[0] === editorBrush)[1];
    const old = document.getElementById('editorTools');
    const scroll = old ? [old.dataset.section, old.scrollLeft] : null;
    pal.innerHTML = `<div class="ed-palette-head">
            <button data-click="cycleEditorBrush" id="editorBrushBtn" title="Кисть: точка, мазок, линия, заливка" class="ed-cat ed-brush${editorBrush === 'point' ? '' : ' ed-on'}">${brush}</button>
            <select id="editorCategorySelect" class="ed-cat-select" data-change="setEditorCategoryFromList" aria-label="Раздел объектов">${sections.map(c => `<option value="${e(c[0])}"${c === section ? ' selected' : ''}>${e(c[1])}</option>`).join('')}</select>
            <input id="editorSearch" type="search" placeholder="Поиск" aria-label="Поиск объекта" data-input="searchEditorPalette" value="${e(editorSearch)}" class="ed-search">
            <div class="ed-cats">${sections.map(c => `<button data-click="setEditorCategory" data-args="${e(c[0])}" class="ed-cat${c === section && !editorSearch ? ' ed-on' : ''}">${e(c[1])}</button>`).join('')}</div>
        </div>
        <div id="editorTools" class="ed-tools custom-scroll"></div>`;
    if (scroll) Object.assign(document.getElementById('editorTools').dataset, { section: scroll[0] });
    if (scroll) document.getElementById('editorTools').scrollLeft = scroll[1];
    renderEditorTools();
    if (scroll && scroll[0] === (editorSearch ? `?${editorSearch}` : section[0])) document.getElementById('editorTools').scrollLeft = scroll[1];
}

const isTallType = type => /^(portal|speed|grav|size|tp)_/.test(type);

// Сколько клеток занимает объект: крупный декор задаёт это своими w и h (у кольца и сот w — радиус)
function editorSize(o) {
    if (o.type === 'deco_ring' || o.type === 'deco_hex') return [1, 1];
    const names = editorMeta(o.type)?.params || [];
    return [names.includes('w') ? editorParam(o, 'w') : 1, names.includes('h') ? editorParam(o, 'h') : isTallType(o.type) ? 1.8 : 1];
}

// Занимаемый прямоугольник в клетках с учётом поворота: [сдвиг по x, сдвиг по y, ширина, высота]
function editorBox(o) {
    const [w, h] = editorSize(o);
    if ((o.rot || 0) % 180 !== 90 || w === h) return [0, 0, w, h];
    return [(w - h) / 2, (h - w) / 2, h, w];
}

function selectEditorTool(type) {
    if (type === 'erase') return setEditorMode('erase');
    selectedEditorTool = String(type);
    editorTemplate = null;
    editorMode = 'build';
    editorSelection.clear();
    renderEditorPalette();
    updateEditorUi();
    drawEditorCanvas();
}

function setEditorMode(mode) {
    if (!['build', 'select', 'erase'].includes(mode)) return;
    editorMode = mode;
    if (mode !== 'select') editorSelection.clear();
    editorDragPreview = null;
    updateEditorUi();
    drawEditorCanvas();
}

function updateEditorUi() {
    const screen = document.getElementById('editorScreen');
    if (!screen?.querySelectorAll) return;
    const pressed = (el, on) => { el.classList.toggle('ed-on', on); el.setAttribute('aria-pressed', on); };
    for (const btn of screen.querySelectorAll('[data-mode]')) pressed(btn, btn.dataset.mode === editorMode);
    document.getElementById('editorPalette').classList.toggle('hidden', editorMode !== 'build');
    document.getElementById('editorSelectBar').classList.toggle('hidden', editorMode !== 'select');
    document.getElementById('editorEraseBar').classList.toggle('hidden', editorMode !== 'erase');
    const count = editorSelection.size;
    if (!count || editorMode !== 'select') editorPick = null;
    renderEditorPanel();
    document.getElementById('editorSelCount').textContent = `Выбрано: ${count}`;
    document.getElementById('editorLayerBadge').textContent = editorLayer || editorHiddenLayers.size || editorLockedLayers.size ? `Слой ${editorLayer}` : '';
    for (const btn of screen.querySelectorAll('[data-needs="selection"]')) btn.disabled = !count;
    document.getElementById('editorPanelBtn').classList.toggle('ed-on', !!editorPanel);
    document.getElementById('editorPasteBtn').disabled = !editorClipboard.length;
    document.getElementById('editorUndoBtn').disabled = !undoStack.length;
    document.getElementById('editorRedoBtn').disabled = !redoStack.length;
    pressed(document.getElementById('editorAdditiveBtn'), editorAdditive);
    const step = document.getElementById('editorStepBtn');
    pressed(step, editorBigStep);
    step.textContent = editorBigStep ? 'x5' : 'x1';
    document.getElementById('editorDpad').title = count ? 'Стрелки двигают выделенное' : 'Стрелки листают уровень';
    document.getElementById('editorDpad').classList.toggle('ed-moving', count > 0);
    pressed(document.getElementById('editorPropsBtn'), editorPanel === 'props');
    document.getElementById('editorHint').textContent = editorPick
        ? (editorPick.name === 'target' ? 'Коснитесь объекта нужной группы' : 'Коснитесь клетки, куда должна приехать группа')
        : editorMode === 'select'
        ? (count ? 'Тяните выделенное или жмите стрелки' : 'Коснитесь объекта или растяните рамку')
        : editorMode === 'erase' ? 'Коснитесь объекта, чтобы удалить'
        : count ? 'Стрелки двигают объект. Ещё касание заменит его'
        : editorBrush === 'point' ? 'Клетка — поставить, объект — выбрать' : 'Протяните, чтобы рисовать; два пальца листают';
    document.getElementById('editorQuick').classList.toggle('hidden', !(count && editorMode === 'build' && !editorPanel));
}

function toggleEditorAdditive() {
    editorAdditive = !editorAdditive;
    updateEditorUi();
}

function toggleEditorStep() {
    editorBigStep = !editorBigStep;
    updateEditorUi();
}

function toggleEditorSettings() {
    document.getElementById('editorSettings').classList.toggle('hidden');
}

function openEditorHelp() {
    document.getElementById('editorSettings').classList.add('hidden');
    document.getElementById('editorHelpModal').classList.remove('hidden');
}

function toggleEditorMultiOrb() {
    editorMultiOrb = !editorMultiOrb;
    const btn = document.getElementById('multiOrbToggleBtn');
    if (btn) btn.textContent = editorMultiOrb ? 'Multi-Orb: ВКЛ' : 'Multi-Orb: ВЫКЛ';
}

// ---------- камера ----------
// На низком экране клетки меньше, чтобы по высоте помещалась игровая зона
function editorCellSize() {
    return Math.round(Math.max(22, Math.min(36, Math.floor(editorCanvas.height / 12))) * editorZoom);
}

function editorGroundY() {
    return editorCanvas.height - editorCellSize() * (1.5 - editorCamY);
}

const editorColumns = () => Math.max(1, Math.floor(editorCanvas.width / editorCellSize()));

function updateEditorLabel() {
    const lbl = document.getElementById('editorCamPosLabel');
    if (lbl) lbl.textContent = `X: ${editorCamX} / ${editorLength} · ${Math.round(editorZoom * 100)}%`;
}

function scrollEditor(delta) {
    editorCamX = Math.max(0, Math.min(editorLength - 10, Math.round(editorCamX + delta)));
    updateEditorLabel();
    drawEditorCanvas();
}

function panEditorY(delta) {
    // 13.5: клетки 0..11, запас под высокие порталы и полоса земли
    const max = editorCanvas?.height ? Math.max(0, 13.5 - editorCanvas.height / editorCellSize()) : 0;
    editorCamY = Math.max(0, Math.min(max, editorCamY + delta));
    drawEditorCanvas();
}

// Масштаб меняется вокруг точки (px, py) на холсте, по умолчанию вокруг середины по ширине
function setEditorZoomValue(zoom, px = editorCanvas.width / 2, py = editorCanvas.height) {
    const before = editorCellSize();
    const worldX = editorCamX + px / before;
    const worldY = (editorGroundY() - py) / before;
    editorZoom = zoom;
    const cell = editorCellSize();
    editorCamY = (py + worldY * cell - editorCanvas.height) / cell + 1.5;
    editorCamX = worldX - px / cell;
    if (zoom <= 1 && editorCamY < 0.3) editorCamY = 0; // округление клетки не должно сдвигать землю
    panEditorY(0);
    scrollEditor(0);
}

function zoomEditor(direction, px, py) {
    const i = EDITOR_ZOOMS.indexOf(editorZoom);
    const next = direction === 0 ? 1 : EDITOR_ZOOMS[Math.max(0, Math.min(EDITOR_ZOOMS.length - 1, i + Math.sign(direction)))];
    if (direction === 0) editorCamY = 0;
    if (next !== editorZoom) setEditorZoomValue(next, px, py);
    if (direction === 0) { editorCamY = 0; drawEditorCanvas(); }
    saveEditorDraft();
}

function extendEditorLength(addCells) {
    editorLength = Math.min(LevelFormat.MAX_LENGTH, editorLength + addCells);
    scrollEditor(0);
    saveEditorDraft();
    showToast(`Длина уровня увеличена до ${editorLength} клеток!`);
}

function jumpEditorTo(where) {
    if (where === 'selection') {
        const objects = [...editorSelection];
        if (!objects.length) return;
        scrollEditor(editorBounds(objects).minX - 2 - editorCamX);
        return saveEditorDraft();
    }
    const last = editorObjects.reduce((m, o) => Math.max(m, o.x), 0);
    scrollEditor((where === 'end' ? last - editorColumns() + 3 : 0) - editorCamX);
    saveEditorDraft();
}

// ---------- выделение и действия над ним ----------
function editorBounds(objects) {
    const b = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    for (const o of objects) {
        b.minX = Math.min(b.minX, o.x); b.maxX = Math.max(b.maxX, o.x);
        b.minY = Math.min(b.minY, o.y); b.maxY = Math.max(b.maxY, o.y);
    }
    return b;
}

// Сдвиг, при котором всё выделение остаётся внутри поля
function clampEditorShift(objects, dx, dy) {
    if (!objects.length) return [0, 0];
    const b = editorBounds(objects);
    return [
        Math.max(-b.minX, Math.min(LevelFormat.MAX_LENGTH - 10 - b.maxX, dx)),
        Math.max(-b.minY, Math.min(EDITOR_TOP_Y - b.maxY, dy))
    ];
}

function revealEditorObjects(objects, dx = 0, dy = 0) {
    if (!objects.length || !editorCanvas.width) return;
    const b = editorBounds(objects);
    const cols = editorColumns();
    // При движении следим за передним краем, иначе показываем начало группы
    if (dx > 0 ? b.maxX >= editorCamX + cols : dx < 0 ? b.minX < editorCamX : b.minX < editorCamX || b.minX >= editorCamX + cols) {
        editorLength = Math.max(editorLength, Math.min(LevelFormat.MAX_LENGTH, b.maxX + 10));
        scrollEditor((dx > 0 ? b.maxX - cols + 2 : b.minX - 1) - editorCamX);
    }
    if (dy) {
        const cell = editorCellSize();
        const top = editorGroundY() / cell;
        const bottom = top - editorCanvas.height / cell;
        if (dy > 0 && b.maxY + 1 > top) panEditorY(b.maxY + 1 - top);
        else if (dy < 0 && b.minY < bottom) panEditorY(b.minY - bottom);
    }
}

function moveEditorSelection(dx, dy) {
    const objects = [...editorSelection];
    const [mx, my] = clampEditorShift(objects, dx, dy);
    if (!mx && !my) return false;
    beginEditorEdit('nudge');
    for (const o of objects) { o.x += mx; o.y += my; }
    revealEditorObjects(objects, mx, my);
    commitEditor();
    return true;
}

// Стрелки: двигают выделенное, а без выделения листают уровень
function editorArrowStep(dirX, dirY, big = editorBigStep) {
    const step = big ? 5 : 1;
    if (editorSelection.size) return void moveEditorSelection(dirX * step, dirY * step);
    if (dirX) { scrollEditor(dirX * step); saveEditorDraft(); }
    if (dirY) panEditorY(dirY * step);
}

let dpadRepeated = false;
function editorArrow(dirX, dirY) {
    if (dpadRepeated) { dpadRepeated = false; return; } // удержание уже отработало
    editorArrowStep(dirX, dirY);
}

function selectAllEditor() {
    editorMode = 'select';
    editorSelection = new Set(editorObjects.filter(isEditable));
    lastEditKey = null;
    updateEditorUi();
    drawEditorCanvas();
}

function deselectEditor() {
    editorSelection.clear();
    lastEditKey = null;
    updateEditorUi();
    drawEditorCanvas();
}

function deleteEditorSelection() {
    if (!editorSelection.size) return;
    pushUndo();
    editorObjects = editorObjects.filter(o => !editorSelection.has(o));
    editorSelection.clear();
    commitEditor();
}

// Добавляет копии и выделяет их; лишние монеты отбрасываются
function insertEditorCopies(copies, remapAll = false, colors = null) {
    for (const o of copies) {
        // Копия на скрытом или закрытом слое стала бы невидимой: переносим на активный
        if (!isEditable(o)) setObjectLayer(o, editorLayer);
        if (!isEditable(o)) setObjectLayer(o, 0);
    }
    let coins = editorObjects.filter(o => o.type === 'coin').length;
    const fitting = copies.filter(o => o.type !== 'coin' || coins++ < LevelFormat.MAX_COINS);
    if (fitting.length < copies.length) showToast(`Монеты сверх лимита (${LevelFormat.MAX_COINS}) не скопированы`);
    if (!fitting.length) return false;
    if (editorObjects.length + fitting.length > EDITOR_MAX_OBJECTS) {
        showToast(`В уровне не больше ${EDITOR_MAX_OBJECTS} объектов`);
        return false;
    }
    pushUndo();
    editorMode = 'select';
    remapEditorGroups(fitting, remapAll);
    mergeEditorChannels(fitting, colors);
    editorObjects.push(...fitting);
    editorSelection = new Set(fitting);
    revealEditorObjects(fitting);
    commitEditor();
    return true;
}

function duplicateEditorSelection() {
    const objects = editorObjects.filter(o => editorSelection.has(o));
    if (!objects.length) return;
    const b = editorBounds(objects);
    const width = b.maxX - b.minX + 1;
    // Копия встаёт вплотную справа, а у самого конца поля — слева
    const dx = b.maxX + width <= LevelFormat.MAX_LENGTH - 10 ? width : -Math.min(width, b.minX);
    insertEditorCopies(objects.map(o => ({ ...o, x: o.x + dx })));
}

function copyEditorSelection() {
    const objects = editorObjects.filter(o => editorSelection.has(o));
    if (!objects.length) return;
    editorClipboardX = editorBounds(objects).minX;
    editorClipboard = objects.map(o => ({ ...o, x: o.x - editorClipboardX }));
    editorClipboardColors = editorChannelsOf(objects);
    updateEditorUi();
    showToast(`Скопировано объектов: ${objects.length}`);
}

function cutEditorSelection() {
    if (!editorSelection.size) return;
    copyEditorSelection();
    deleteEditorSelection();
}

// Вставка под курсор мыши, без курсора — в середину видимой части на прежней высоте
function pasteEditorClipboard() {
    if (!editorClipboard.length) return showToast('Сначала скопируйте объекты');
    const b = editorBounds(editorClipboard);
    let x = editorHover ? editorHover.gx : editorCamX + Math.max(0, Math.floor((editorColumns() - b.maxX - 1) / 2));
    let dy = editorHover ? editorHover.gy - b.minY : 0;
    dy = Math.max(-b.minY, Math.min(EDITOR_TOP_Y - b.maxY, dy));
    if (!editorHover && x === editorClipboardX) x++;
    x = Math.max(0, Math.min(LevelFormat.MAX_LENGTH - 10 - b.maxX, x));
    insertEditorCopies(editorClipboard.map(o => ({ ...o, x: o.x + x, y: o.y + dy })), false, editorClipboardColors);
}

// ---------- рисование ----------
function drawEditorCanvas() {
    if (!editorCanvas || !ectx) return;
    const W = editorCanvas.width;
    const H = editorCanvas.height;
    const cell = editorCellSize();
    const groundY = editorGroundY();

    ectx.fillStyle = THEME_COLORS[editorTheme]?.[0] || '#060a1c';
    ectx.fillRect(0, 0, W, H);

    // Сетка
    ectx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ectx.lineWidth = 1;
    for (let gx = 0; gx < W; gx += cell) {
        ectx.beginPath(); ectx.moveTo(gx, 0); ectx.lineTo(gx, H); ectx.stroke();
    }
    for (let gy = groundY; gy > 0; gy -= cell) {
        ectx.beginPath(); ectx.moveTo(0, gy); ectx.lineTo(W, gy); ectx.stroke();
    }
    // Выше этой черты объекты ставить нельзя
    const ceiling = groundY - (EDITOR_TOP_Y + 1) * cell;
    if (ceiling > 0) {
        ectx.fillStyle = 'rgba(2, 6, 23, 0.6)';
        ectx.fillRect(0, 0, W, ceiling);
    }

    // BPM-сетка: на этих линиях игрок окажется ровно в долю музыки
    if (editorBpm) {
        const step = 648 / editorBpm; // клеток на долю: 10.8 клетки/с * 60 / BPM
        for (let beat = Math.max(0, Math.floor(editorCamX / step)); (beat * step - editorCamX) * cell < W; beat++) {
            const bx = (beat * step - editorCamX) * cell;
            const bar = beat % 4 === 0;
            ectx.strokeStyle = bar ? 'rgba(250, 204, 21, 0.8)' : 'rgba(217, 70, 239, 0.5)';
            ectx.lineWidth = bar ? 2 : 1;
            ectx.beginPath(); ectx.moveTo(bx, 0); ectx.lineTo(bx, H); ectx.stroke();
            if (bar) {
                ectx.fillStyle = '#facc15';
                ectx.font = '10px sans-serif';
                ectx.textAlign = 'left';
                ectx.fillText(`такт ${beat / 4 + 1}`, bx + 3, H - 4);
            }
        }
    }

    // Земля и номера клеток
    ectx.strokeStyle = '#22d3ee';
    ectx.lineWidth = 3;
    ectx.beginPath(); ectx.moveTo(0, groundY); ectx.lineTo(W, groundY); ectx.stroke();
    ectx.fillStyle = '#94a3b8';
    ectx.font = '10px sans-serif';
    ectx.textAlign = 'left';
    for (let x = Math.ceil(editorCamX / 5) * 5; (x - editorCamX) * cell < W; x += 5) {
        ectx.fillText(String(x), (x - editorCamX) * cell + 3, groundY + 13);
    }

    const drag = editorDragPreview;
    const shift = drag && drag.dx !== undefined ? drag : null;
    const visible = [], badges = [];
    paintNow = editorPaint();
    for (const obj of editorObjects) {
        const layer = obj.layer || 0;
        if (editorHiddenLayers.has(layer)) continue;
        const selected = editorSelection.has(obj);
        const x = obj.x + (selected && shift ? shift.dx : 0);
        const y = obj.y + (selected && shift ? shift.dy : 0);
        if (x < editorCamX - Math.max(2, (obj.w || 8) + 2, (obj.h || 0) + 2) || x > editorCamX + W / cell + 2 + (obj.h || 0)) continue;
        const sx = (x - editorCamX) * cell;
        const sy = groundY - y * cell;
        // Закрытые слои бледные, неактивные чуть приглушены
        ectx.globalAlpha = editorLockedLayers.has(layer) ? 0.35 : editorLayer && layer !== editorLayer && !selected ? 0.6 : 1;
        drawWorldObject(ectx, obj, sx, sy, cell);
        ectx.globalAlpha = 1;
        if (selected) {
            const [dx, dy, w, h] = editorBox(obj);
            visible.push([sx + dx * cell, sy - dy * cell, w, h]);
        }
        if (editorPanel === 'colors' && typeof obj[editorColorPart] === 'number' && cell >= 16) badges.push([sx + cell, sy, obj[editorColorPart]]);
    }

    // Рамки выделения поверх всех объектов
    for (const [sx, sy, w, h] of visible) {
        ectx.fillStyle = 'rgba(250, 204, 21, 0.22)';
        ectx.fillRect(sx, sy - h * cell, w * cell, h * cell);
        ectx.strokeStyle = '#facc15';
        ectx.lineWidth = 2;
        ectx.strokeRect(sx + 1, sy - h * cell + 1, w * cell - 2, h * cell - 2);
    }

    drawEditorLinks(cell, groundY, shift);

    // Номера каналов открытой части (основа или детали), пока открыто меню цвета
    if (badges.length) {
        ectx.font = `bold ${Math.max(9, Math.floor(cell * 0.3))}px sans-serif`;
        ectx.textAlign = 'right';
        for (const [right, bottom, id] of badges) {
            const text = String(id), width = ectx.measureText(text).width + 6;
            ectx.fillStyle = paintNow[id] || '#ffffff';
            ectx.fillRect(right - width - 1, bottom - Math.max(11, cell * 0.36), width, Math.max(10, cell * 0.34));
            ectx.fillStyle = '#020617';
            ectx.fillText(text, right - 4, bottom - 3);
        }
    }

    if (drag?.cells) {
        ectx.globalAlpha = 0.55;
        for (const { gx, gy } of drag.cells) drawWorldObject(ectx, newEditorObject(gx, gy), (gx - editorCamX) * cell, groundY - gy * cell, cell);
        ectx.globalAlpha = 1;
    }

    if (drag?.box) {
        const { x0, x1, y0, y1 } = drag.box;
        const left = (x0 - editorCamX) * cell, top = groundY - (y1 + 1) * cell;
        ectx.fillStyle = 'rgba(34, 211, 238, 0.16)';
        ectx.fillRect(left, top, (x1 - x0 + 1) * cell, (y1 - y0 + 1) * cell);
        ectx.setLineDash([6, 4]);
        ectx.strokeStyle = '#ffffff';
        ectx.lineWidth = 2;
        ectx.strokeRect(left, top, (x1 - x0 + 1) * cell, (y1 - y0 + 1) * cell);
        ectx.setLineDash([]);
    }

    // Подсказка под курсором мыши
    if (editorHover && !drag && editorHover.gy >= 0 && editorHover.gy <= EDITOR_TOP_Y && editorHover.gx >= 0) {
        const sx = (editorHover.gx - editorCamX) * cell, sy = groundY - editorHover.gy * cell;
        if (editorMode === 'build') {
            ectx.globalAlpha = 0.45;
            drawWorldObject(ectx, newEditorObject(editorHover.gx, editorHover.gy), sx, sy, cell);
            ectx.globalAlpha = 1;
        }
        ectx.strokeStyle = editorMode === 'erase' ? '#f43f5e' : 'rgba(255, 255, 255, 0.7)';
        ectx.lineWidth = editorMode === 'erase' ? 3 : 1;
        ectx.strokeRect(sx + 1, sy - cell + 1, cell - 2, cell - 2);
    }
}

// ---------- свойства объектов: группы и параметры триггеров ----------
const EDITOR_SWATCHES = ['#22d3ee', '#3b82f6', '#a855f7', '#ec4899', '#ef4444', '#fb923c', '#facc15', '#39ff14', '#10b981', '#ffffff', '#475569', '#050814'];
const MAX_GROUP = 99;

function editorParamDefaults(type) {
    return Object.fromEntries(editorParamNames(type).map(name => [name, editorParamSpec(type, name).def]).filter(([name, value]) => name !== 'target' || value));
}

const editorParam = (obj, name) => obj[name] ?? editorParamSpec(obj.type, name).def;

// Общий тип выделения: параметры правятся сразу у всех одинаковых объектов
function editorSharedType() {
    const types = new Set([...editorSelection].map(o => o.type));
    return types.size === 1 ? types.values().next().value : null;
}

const editorGroupMembers = group => editorObjects.filter(o => o.group === group);
const editorHasTarget = obj => !!(obj.target ?? (editorParamNames(obj.type).includes('target') && editorParamSpec(obj.type, 'target').def));
const editorIsMover = obj => ['trig_move', 'trig_rotate', 'trig_scale'].includes(obj.type) && editorHasTarget(obj);
const editorHasShift = obj => editorParamNames(obj.type).some(n => n === 'dx' || n === 'dy');

function nextFreeGroup() {
    const used = new Set();
    for (const o of editorObjects) {
        if (o.group) used.add(o.group);
        if (editorHasTarget(o)) used.add(editorParam(o, 'target'));
    }
    for (let g = 1; g <= MAX_GROUP; g++) if (!used.has(g)) return g;
    return null;
}

function showEditorPanel(panel) {
    editorPanel = panel;
    if (panel) editorPanelTab = panel;
    editorPick = null;
    editorPreviewT = 1;
    document.getElementById('editorSettings').classList.add('hidden');
    updateEditorUi();
    drawEditorCanvas();
    // Холст стал уже: выделенное должно остаться на виду
    if (panel === 'props') requestAnimationFrame(() => { fitEditorCanvas(); revealEditorObjects([...editorSelection]); });
}

function toggleEditorProps() {
    showEditorPanel(editorPanel === 'props' ? null : 'props');
}

function toggleEditorPanel() {
    if (editorPanel) return closeEditorPanel();
    editorPanelDismissed = false;
    showEditorPanel(editorPanelTab);
}

function closeEditorPanel() {
    editorPanelDismissed = true;
    showEditorPanel(null);
}

function setEditorGroupValue(group) {
    const objects = [...editorSelection];
    const value = Number.isFinite(group) && group >= 1 ? Math.min(MAX_GROUP, Math.round(group)) : 0;
    if (objects.every(o => (o.group || 0) === value)) return updateEditorUi();
    beginEditorEdit('group');
    for (const o of objects) {
        if (value) o.group = value;
        else delete o.group;
    }
    commitEditor();
}

function setEditorGroup() {
    const input = document.getElementById('edGroup');
    const text = input.value.trim();
    input.blur?.();
    setEditorGroupValue(text === '' ? 0 : Number(text));
}

function stepEditorGroup(direction) {
    const first = [...editorSelection][0];
    if (first) setEditorGroupValue(Math.max(0, Math.min(MAX_GROUP, (first.group || 0) + direction)));
}

function assignFreeGroup() {
    const group = nextFreeGroup();
    if (!group) return showToast('Все 99 групп уже заняты');
    setEditorGroupValue(group);
}

function clearEditorGroup() {
    setEditorGroupValue(0);
}

function selectEditorGroup() {
    const group = [...editorSelection].find(o => o.group)?.group;
    if (!group) return;
    editorSelection = new Set(editorGroupMembers(group));
    lastEditKey = null;
    updateEditorUi();
    revealEditorObjects([...editorSelection]);
    drawEditorCanvas();
}

function setEditorParamValue(name, raw) {
    const type = editorSharedType();
    if (!type || !editorParamNames(type).includes(name)) return;
    const spec = editorParamSpec(type, name);
    let value = raw;
    if (spec.options) {
        const match = spec.options.find(o => String(o[0]) === String(value));
        if (!match) return;
        value = match[0];
    } else if (spec.isColor) {
        if (!/^#[0-9a-f]{6}$/i.test(value)) return updateEditorUi();
    } else if (typeof spec.def === 'number') {
        value = Number(raw);
        if (String(raw).trim() === '' || !Number.isFinite(value)) return updateEditorUi();
        if (spec.step) value = Math.round(value / spec.step) * spec.step;
        value = +Math.max(spec.min ?? -Infinity, Math.min(spec.max ?? Infinity, value)).toFixed(4);
    }
    const objects = [...editorSelection];
    if (objects.every(o => editorParam(o, name) === value)) return updateEditorUi();
    beginEditorEdit(`param:${name}`);
    for (const o of objects) {
        if (name === 'target' && !value) delete o.target;
        else o[name] = value;
    }
    commitEditor();
}

function editorFieldValue(id) {
    const el = document.getElementById(id);
    return el.type === 'checkbox' ? el.checked : el.value;
}

function setEditorProp(name, source) {
    const el = document.getElementById(`ed_${name}_${source}`);
    const value = editorFieldValue(`ed_${name}_${source}`);
    if (el.tagName === 'SELECT') el.blur();
    setEditorParamValue(String(name), value);
}

function blurEditorProp(name, source) {
    document.getElementById(`ed_${name}_${source}`).blur?.();
}

function stepEditorProp(name, direction) {
    const first = [...editorSelection][0];
    if (!first) return;
    const spec = editorParamSpec(first.type, name);
    setEditorParamValue(String(name), editorParam(first, name) + direction * (spec.step || 1));
}

function setEditorSwatch(color, name = 'color') {
    setEditorParamValue(String(name), String(color));
}

function startEditorPick(name) {
    editorPick = { name: String(name) };
    updateEditorUi();
    drawEditorCanvas();
}

function cancelEditorPick() {
    editorPick = null;
    updateEditorUi();
    drawEditorCanvas();
}

// Касание поля задаёт целевую группу или точку назначения выбранных триггеров
function applyEditorPick(at) {
    const triggers = [...editorSelection];
    if (editorPick.name === 'target') {
        const hit = editorObjectAt(at);
        if (!hit || editorSelection.has(hit)) return showToast('Коснитесь объекта, которым должен управлять триггер');
        const group = hit.group || nextFreeGroup();
        if (!group) return showToast('Все 99 групп уже заняты');
        pushUndo();
        const grouped = !hit.group;
        hit.group = group;
        for (const o of triggers) o.target = group;
        if (grouped) showToast(`Объект получил свободную группу ${group}`);
    } else {
        const trigger = triggers[0];
        const rig = editorGroupRig(trigger);
        const { members } = rig;
        if (!members.length) return showToast('Сначала укажите целевую группу с объектами');
        const shifts = rig.at(0);
        const corner = editorBounds(members.map((o, i) => ({ x: o.x + shifts[i].dx, y: o.y + shifts[i].dy })));
        const dxSpec = editorParamSpec(trigger.type, 'dx'), dySpec = editorParamSpec(trigger.type, 'dy');
        // Точка назначения — куда приедет левый нижний угол группы
        const dx = Math.max(dxSpec.min, Math.min(dxSpec.max, at.gx - Math.round(corner.minX)));
        const dy = Math.max(dySpec.min, Math.min(dySpec.max, at.gy - Math.round(corner.minY)));
        pushUndo();
        for (const o of triggers) { o.dx = dx; o.dy = dy; }
        editorPreviewT = 1;
    }
    editorPick = null;
    commitEditor();
}

function showEditorTarget() {
    const trigger = [...editorSelection][0];
    const members = trigger ? editorGroupMembers(editorParam(trigger, 'target')) : [];
    if (!members.length) return showToast('В этой группе пока нет объектов');
    revealEditorObjects(members);
    drawEditorCanvas();
}

// Положение группы считает сама физика на копиях объектов: предпросмотр совпадает с игрой
function editorGroupRig(trigger) {
    const group = editorParam(trigger, 'target');
    const members = editorGroupMembers(group).filter(o => !o.type.startsWith('trig_'));
    const triggers = editorObjects.filter(o => o.type.startsWith('trig_') && editorHasTarget(o) && editorParam(o, 'target') === group);
    const copies = members.map(o => ({ ...o }));
    linkLevel([...copies, ...triggers.map(o => ({ ...o, target: group }))]);
    const end = trigger.x + 10.8 * (Number(editorParam(trigger, 'dur')) || 0);
    return {
        members,
        // t: 0 — перед этим триггером, 1 — когда он отработал
        at: t => copies.map(o => (o.rig ? groupShift(o, t >= 1 ? end : trigger.x + (end - trigger.x) * t) : { dx: 0, dy: 0, angle: 0, scale: 1 }))
    };
}

function stopEditorPreview() {
    if (editorPreviewFrame) cancelAnimationFrame(editorPreviewFrame);
    editorPreviewFrame = 0;
}

function showEditorPreview(t) {
    editorPreviewT = t;
    const slider = document.getElementById('edPreview');
    if (slider) slider.value = Math.round(t * 100);
    drawEditorCanvas();
}

function scrubEditorPreview() {
    stopEditorPreview();
    showEditorPreview(Number(document.getElementById('edPreview').value) / 100);
}

function playEditorPreview() {
    stopEditorPreview();
    const trigger = [...editorSelection][0];
    if (!trigger) return;
    const length = Math.max(0.3, Number(editorParam(trigger, 'dur')) || 0) * 1000;
    let start = null;
    const tick = now => {
        start ??= now;
        const t = Math.min(1, (now - start) / length);
        showEditorPreview(t);
        editorPreviewFrame = t < 1 && editorPanel === 'props' ? requestAnimationFrame(tick) : 0;
    };
    editorPreviewFrame = requestAnimationFrame(tick);
}

function editorStepper(label, id, value, minus, plus, args, input) {
    return `<div class="ed-field"><label for="${id}">${label}</label><div class="ed-stepper"><button data-click="${minus}" data-args="${args}-1" class="ed-btn" aria-label="Меньше">&minus;</button>${input}<button data-click="${plus}" data-args="${args}1" class="ed-btn" aria-label="Больше">+</button></div></div>`;
}

function editorParamField(type, name) {
    const spec = editorParamSpec(type, name);
    const e = escapeEditorText;
    const n = e(name);
    const label = e(spec.label);
    if (spec.options) {
        return `<div class="ed-field"><label for="ed_${n}_num">${label}</label><select id="ed_${n}_num" data-change="setEditorProp" data-args="${n}|num" class="ed-input">${spec.options.map(([v, t]) => `<option value="${e(v)}">${e(t)}</option>`).join('')}</select></div>`;
    }
    if (spec.isColor) {
        return `<div class="ed-field"><label for="ed_${n}_num">${label}</label><input id="ed_${n}_num" type="color" data-input="setEditorProp" data-change="blurEditorProp" data-args="${n}|num" class="ed-input ed-color"><div class="ed-swatches">${EDITOR_SWATCHES.map(c => `<button data-click="setEditorSwatch" data-args="${c}|${n}" data-color="${c}" data-param="${n}" aria-label="${c}"></button>`).join('')}</div></div>`;
    }
    if (spec.isText) {
        return `<div class="ed-field"><label for="ed_${n}_num">${label}</label><input id="ed_${n}_num" type="text" maxlength="60" data-change="setEditorProp" data-args="${n}|num" class="ed-input"></div>`;
    }
    if (typeof spec.def === 'boolean') {
        return `<label class="ed-field ed-check"><input id="ed_${n}_num" type="checkbox" data-change="setEditorProp" data-args="${n}|num"> ${label}</label>`;
    }
    const attrs = `${spec.min !== undefined ? ` min="${spec.min}"` : ''}${spec.max !== undefined ? ` max="${spec.max}"` : ''} step="${spec.step || 'any'}"`;
    const slider = spec.min !== undefined && spec.max !== undefined && name !== 'target'
        ? `<input id="ed_${n}_range" type="range"${attrs} data-input="setEditorProp" data-change="blurEditorProp" data-args="${n}|range" aria-label="${label}" class="ed-range">` : '';
    let extra = '';
    if (name === 'channel') extra = '<div class="ed-row"><button data-click="openEditorChannel" class="ed-btn">Открыть этот канал в меню цвета</button></div>';
    if (name === 'target') extra = `<div id="edTargetInfo" class="ed-note"></div><div class="ed-row"><button data-click="startEditorPick" data-args="target" class="ed-btn">Указать на поле</button><button data-click="showEditorTarget" class="ed-btn">Показать группу</button></div>`;
    const field = editorStepper(label, `ed_${n}_num`, 0, 'stepEditorProp', 'stepEditorProp', `${n}|`, `<input id="ed_${n}_num" type="number" inputmode="decimal"${attrs} data-change="setEditorProp" data-args="${n}|num" class="ed-input">`);
    return field.replace(/<\/div>$/, `${slider}${extra}</div>`);
}

const EDITOR_PANELS = [['props', 'Свойства'], ['colors', 'Цвет'], ['edit', 'Правка'], ['prefabs', 'Заготовки'], ['groups', 'Группы'], ['layers', 'Слои'], ['stats', 'Сводка']];

// Панель перестраивается только при изменении содержимого, иначе ползунок убегал бы из-под пальца
function renderEditorPanel() {
    const panel = document.getElementById('editorProps');
    if (!panel?.querySelectorAll) return;
    const screen = document.getElementById('editorScreen');
    panel.classList.toggle('hidden', !editorPanel);
    screen.classList.toggle('ed-with-props', !!editorPanel);
    screen.classList.toggle('ed-picking', !!editorPick);
    if (editorPanel !== 'props') stopEditorPreview();
    if (!editorPanel) { editorPanelShape = ''; return; }
    const objects = [...editorSelection];
    const type = editorSharedType();
    const names = type ? editorParamNames(type) : [];
    let body = '', shape = '';
    if (editorPanel === 'props') {
        shape = `props|${objects.length}|${type}|${names.join()}|${editorPick?.name || ''}|${objects.some(canTurn)}`;
        if (shape !== editorPanelShape) body = editorPropsHtml(objects, type, names);
    } else if (editorPanel === 'colors') {
        // Значения не входят в форму панели: иначе системный выбор цвета закрывался бы при первом же движении
        shape = `colors|${objects.length}|${editorColorPart}|${editorChannel}|${Object.entries(editorColors).map(([id, c]) => id + (c.name || '')).join()}|${editorPartTargets('base').length > 0}|${editorPartTargets('detail').length > 0}`;
        if (shape !== editorPanelShape) body = editorColorsHtml();
    } else {
        body = { edit: editorEditHtml, prefabs: editorPrefabsHtml, groups: editorGroupsHtml, layers: editorLayersHtml, stats: editorStatsHtml }[editorPanel]();
        shape = `${editorPanel}|${body}`;
    }
    if (shape !== editorPanelShape) {
        const sameTab = editorPanelShape.split('|')[0] === editorPanel;
        const scroll = panel.scrollTop;
        editorPanelShape = shape;
        panel.innerHTML = `<div class="ed-props-head"><div class="ed-tabs">${EDITOR_PANELS.map(([id, t]) => `<button data-click="showEditorPanel" data-args="${id}" class="ed-cat${id === editorPanel ? ' ed-on' : ''}">${t}</button>`).join('')}</div><button data-click="${editorPick ? 'cancelEditorPick' : 'closeEditorPanel'}" class="ed-btn">${editorPick ? 'Отмена' : 'Закрыть'}</button></div>
            <div class="ed-props-body">${body}</div>`;
        panel.scrollTop = sameTab ? scroll : 0;
    }
    if (editorPanel === 'props' && objects.length) syncEditorProps(panel, objects, type, names);
    if (editorPanel === 'colors') syncEditorColors(panel);
}

function editorTypeLabel(type) {
    return editorMeta(type)?.label || editorPaletteSections().flatMap(c => c[2]).find(t => t[0] === type)?.[1] || type;
}

function editorPropsHtml(objects, type, names) {
    if (!objects.length) return `<div class="ed-title">Как менять объекты</div>
        <div class="ed-note">1. Коснитесь объекта на поле (или обведите рамкой в режиме «Выбрать»).</div>
        <div class="ed-note">2. Двигайте стрелками на клавиатуре или на поле, или тяните объект.</div>
        <div class="ed-note">3. Здесь появятся группа и настройки триггера. Копирование — на вкладке «Правка».</div>
        <div class="ed-row"><button data-click="setEditorMode" data-args="select" class="ed-btn">Режим «Выбрать»</button><button data-click="selectAllEditor" class="ed-btn">Выбрать всё</button></div>`;
    const mover = type && editorIsMover(objects[0]);
    const title = type ? `${editorTypeLabel(type)}${objects.length > 1 ? `: ${objects.length}` : ''}` : `Объектов: ${objects.length}`;
    return `<div class="ed-title">${escapeEditorText(title)}</div>
        ${type?.startsWith('trig_') ? `<div class="ed-row">${editorButton('openTriggerHelp', 'Как работает этот триггер', true, type)}</div>` : ''}
        ${names.map(name => editorParamField(type, name)).join('')}
        ${objects.some(canTurn) ? editorTurnHtml() : ''}
        ${mover ? `<div class="ed-field"><label for="edPreview">Предпросмотр: начало &ndash; конец</label><input id="edPreview" type="range" min="0" max="100" value="100" data-input="scrubEditorPreview" data-change="blurEditorPreview" class="ed-range"><div class="ed-row"><button data-click="playEditorPreview" class="ed-btn">Проиграть</button>${editorHasShift(objects[0]) ? '<button data-click="startEditorPick" data-args="point" class="ed-btn">Точка на поле</button>' : ''}</div></div>` : ''}
        ${editorStepper('Группа объекта (1–99)', 'edGroup', 0, 'stepEditorGroup', 'stepEditorGroup', '', '<input id="edGroup" type="number" inputmode="numeric" min="1" max="99" data-change="setEditorGroup" class="ed-input">')}
        <div class="ed-row"><button data-click="assignFreeGroup" class="ed-btn">Свободная</button><button data-click="clearEditorGroup" class="ed-btn">Без группы</button><button data-click="selectEditorGroup" id="edSelectGroup" class="ed-btn">Выбрать группу</button></div>
        <div id="edGroupInfo" class="ed-note"></div>`;
}

const editorButton = (action, label, enabled = true, args = '') => `<button data-click="${action}"${args !== '' ? ` data-args="${args}"` : ''} class="ed-btn"${enabled ? '' : ' disabled'}>${label}</button>`;

function editorEditHtml() {
    const has = editorSelection.size > 0;
    return `<div class="ed-title">Выбрано: ${editorSelection.size}</div>
        <div class="ed-row">${editorButton('copyEditorSelection', 'Копировать', has)}${editorButton('cutEditorSelection', 'Вырезать', has)}${editorButton('pasteEditorClipboard', 'Вставить', editorClipboard.length > 0)}${editorButton('duplicateEditorSelection', 'Дублировать', has)}</div>
        <div class="ed-note">В буфере объектов: ${editorClipboard.length}</div>
        <div class="ed-row">${editorButton('flipEditorSelection', 'Отразить расстановку по горизонтали', has, 'x')}${editorButton('flipEditorSelection', 'Отразить расстановку по вертикали', has, 'y')}${editorButton('rotateEditorSelection', 'Повернуть расстановку на 90°', has)}</div>
        <div class="ed-row">${editorButton('turnEditorObjects', 'Объекты: влево 45°', has, -45)}${editorButton('turnEditorObjects', 'Объекты: вправо 45°', has, 45)}${editorButton('openEditorColors', 'Цвет', has)}</div>
        <div class="ed-row">${editorButton('pickEditorType', 'Взять в кисть', has)}${editorButton('selectSameType', 'Выбрать такие же', has)}${editorButton('selectAllEditor', 'Выбрать всё', editorObjects.length > 0)}${editorButton('deleteEditorSelection', 'Удалить', has)}</div>
        <div class="ed-row">${editorButton('replaceSelectionType', `Заменить на: ${escapeEditorText(editorTypeLabel(selectedEditorTool))}`, has)}${editorButton('repeatEditorSelection', 'Размножить вправо', has)}${editorButton('dropEditorSelection', 'Опустить на землю', has)}</div>
        <div class="ed-title">Перейти</div>
        <div class="ed-row">${editorButton('jumpEditorTo', 'В начало', true, 'start')}${editorButton('jumpEditorTo', 'К последнему', true, 'end')}${editorButton('jumpEditorTo', 'К выделенному', has, 'selection')}${editorButton('askEditorPosition', 'К клетке X')}</div>`;
}

// ---------- действия панели «Правка» ----------
const FLIP_Y_TYPES = [['spike', 'spike_down'], ['spike_small', 'spike_small_down'], ['orb_dash_up', 'orb_dash_down'], ['block_drop', 'block_rise'], ['tp_high', 'tp_low']];

// Границы с учётом ширины и высоты крупного декора
function editorExtent(objects) {
    const b = editorBounds(objects);
    for (const o of objects) {
        const [w, h] = editorSize(o);
        b.maxX = Math.max(b.maxX, o.x + w - 1);
        b.maxY = Math.max(b.maxY, o.y + Math.floor(h) - 1);
    }
    return b;
}

function clampEditorParam(obj, name, value) {
    const spec = editorParamSpec(obj.type, name);
    return Math.max(spec.min ?? -Infinity, Math.min(spec.max ?? Infinity, value));
}

function flipEditorSelection(axis) {
    const objects = [...editorSelection];
    if (!objects.length) return;
    const b = editorExtent(objects);
    pushUndo();
    for (const o of objects) {
        let pair = null;
        if (axis === 'x') {
            o.x = b.minX + b.maxX - o.x - editorSize(o)[0] + 1;
            if (o.dx) o.dx = clampEditorParam(o, 'dx', -o.dx);
        } else {
            o.y = Math.max(0, Math.min(EDITOR_TOP_Y, b.minY + b.maxY - o.y - Math.floor(editorSize(o)[1]) + 1));
            if (o.dy) o.dy = clampEditorParam(o, 'dy', -o.dy);
            pair = FLIP_Y_TYPES.find(p => p.includes(o.type));
            if (pair) o.type = pair[pair[0] === o.type ? 1 : 0];
        }
        // Вместе с расстановкой зеркалится и сам объект. Симметричным слева направо это не нужно
        if (!canTurn(o) || (axis === 'x' && !o.rot && SYMMETRIC_X.test(o.type))) continue;
        if (pair) setOrientation(o, 360 - (o.rot || 0), o.flipX, o.flipY);
        else flipObject(o, axis);
    }
    commitEditor();
}

// Поворот расстановки по часовой стрелке вместе с самими объектами
function rotateEditorSelection() {
    const objects = [...editorSelection];
    if (!objects.length) return;
    const b = editorBounds(objects);
    const width = b.maxX - b.minX + 1, height = b.maxY - b.minY + 1;
    if (width > EDITOR_TOP_Y + 1) return showToast(`Повернуть можно группу не шире ${EDITOR_TOP_Y + 1} клеток`);
    if (b.minX + height - 1 > LevelFormat.MAX_LENGTH - 10) return;
    const bottom = Math.min(b.minY, EDITOR_TOP_Y + 1 - width);
    pushUndo();
    for (const o of objects) {
        const dx = o.x - b.minX, dy = o.y - b.minY;
        o.x = b.minX + dy;
        o.y = bottom + width - 1 - dx;
        if (o.dx || o.dy) {
            const mx = o.dx || 0, my = o.dy || 0;
            o.dx = clampEditorParam(o, 'dx', my);
            o.dy = clampEditorParam(o, 'dy', -mx);
        }
        if (canTurn(o)) setOrientation(o, (o.rot || 0) + 90, o.flipX, o.flipY);
    }
    revealEditorObjects(objects);
    commitEditor();
}

// ---------- поворот и отражение самих объектов ----------
const SYMMETRIC_X = /^(spike|saw|orb_(?!dash)|pad_|coin$|portal_|speed_|grav_|size_|tp_)/;
const canTurn = o => !o.type.startsWith('trig_');

// Записывает поворот в простейшем виде: два отражения сразу — это поворот на 180°
function setOrientation(o, rot, flipX, flipY) {
    if (flipX && flipY) { flipX = flipY = false; rot += 180; }
    rot = ((rot % 360) + 360) % 360;
    for (const [key, value] of [['rot', rot], ['flipX', !!flipX], ['flipY', !!flipY]]) {
        if (value) o[key] = value;
        else delete o[key];
    }
}

// Отражение на экране: зеркало меняет направление уже имеющегося поворота
function flipObject(o, axis) {
    setOrientation(o, -(o.rot || 0), axis === 'x' ? !o.flipX : o.flipX, axis === 'y' ? !o.flipY : o.flipY);
}

function changeOrientation(apply) {
    const objects = [...editorSelection].filter(canTurn);
    if (!objects.length) return showToast('Выделите объект: триггеры не поворачиваются');
    pushUndo();
    objects.forEach(apply);
    commitEditor();
}

// Каждый объект крутится на своём месте; положительный угол — по часовой стрелке
function turnEditorObjects(degrees) {
    changeOrientation(o => setOrientation(o, (o.rot || 0) + Number(degrees), o.flipX, o.flipY));
}

function flipEditorObjects(axis) {
    changeOrientation(o => flipObject(o, axis));
}

function resetEditorOrientation() {
    changeOrientation(o => setOrientation(o, 0, false, false));
}

// Честно о том, что поворот делает со столкновением
function editorTurnNote(type) {
    if (type.startsWith('spike')) return 'Зона гибели поворачивается вместе с шипом, в том числе на 45°.';
    if (type === 'slope_45' || type === 'block_slab') return 'Столкновение поворачивается шагами по 90°. Лишние 45° меняют только вид.';
    if (type.startsWith('block_')) return 'Квадратный блок сталкивается всегда одинаково: поворот на 45° меняет только вид.';
    if (type.startsWith('saw')) return 'Пила круглая: меняется только вид (отражение крутит её в другую сторону).';
    if (type.startsWith('pad_')) return 'Зона батута поворачивается; перевёрнутый вверх ногами гравибатут действует наоборот.';
    if (type.startsWith('orb_dash')) return 'Dash-орб несёт туда, куда смотрит черта, но не круче примерно 60°.';
    if (colorParts(type) === 1) return 'Декор ни с чем не сталкивается: поворот чисто визуальный.';
    return 'Поворот только визуальный: зона касания не меняется.';
}

function editorTurnText(objects) {
    if (!objects.length) return '';
    const first = objects[0];
    const same = key => objects.every(o => (o[key] || 0) === (first[key] || 0));
    const angle = same('rot') ? `${first.rot || 0}°` : 'разный';
    const mirror = same('flipX') && same('flipY') ? [first.flipX && 'зеркально по горизонтали', first.flipY && 'зеркально по вертикали'].filter(Boolean).join(', ') : 'отражения разные';
    const notes = [...new Set(objects.map(o => editorTurnNote(o.type)))];
    return `Угол: ${angle}${mirror ? `, ${mirror}` : ''}. ${notes.length > 2 ? 'Блоки на 45° меняют только вид; шипы поворачиваются вместе с зоной гибели.' : notes.join(' ')}`;
}

function editorTurnHtml() {
    return `<div class="ed-title">Поворот и отражение</div>
        <div class="ed-row ed-turn">${editorButton('turnEditorObjects', 'Влево 90°', true, -90)}${editorButton('turnEditorObjects', 'Влево 45°', true, -45)}${editorButton('turnEditorObjects', 'Вправо 45°', true, 45)}${editorButton('turnEditorObjects', 'Вправо 90°', true, 90)}</div>
        <div class="ed-row">${editorButton('flipEditorObjects', 'Зеркало по горизонтали', true, 'x')}${editorButton('flipEditorObjects', 'Зеркало по вертикали', true, 'y')}${editorButton('resetEditorOrientation', 'Ровно')}</div>
        <div id="edTurnInfo" class="ed-note"></div>`;
}

// ---------- цвета ----------
const EDITOR_COLOR_SWATCHES = ['#ffffff', '#cbd5e1', '#64748b', '#050814', '#ef4444', '#fb923c', '#facc15', '#a3e635', '#39ff14', '#10b981', '#2dd4bf', '#22d3ee', '#3b82f6', '#6366f1', '#a855f7', '#d946ef', '#ec4899', '#fb7185'];
const isHexColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const editorPaint = () => Object.fromEntries(Object.entries(editorColors).map(([id, c]) => [id, c.color]));
const editorPartTargets = part => [...editorSelection].filter(o => colorParts(o.type) >= (part === 'detail' ? 2 : 1));

function openEditorColors() {
    showEditorPanel('colors');
}

// Из параметров цветового триггера сразу к его каналу
function openEditorChannel() {
    const trigger = [...editorSelection][0];
    if (!trigger) return;
    const id = editorParam(trigger, 'channel');
    if (!editorColors[id]) {
        pushUndo();
        editorColors[id] = { color: '#ffffff' };
        saveEditorDraft();
    }
    editorChannel = id;
    showEditorPanel('colors');
}

function setEditorColorPart(part) {
    editorColorPart = part === 'detail' ? 'detail' : 'base';
    updateEditorUi();
    drawEditorCanvas();
}

function paintObject(o, part, value) {
    if (value === null || value === undefined) delete o[part];
    else o[part] = value;
    // Прежнее поле цвета декора заменяется основой
    if (part === 'base' && colorParts(o.type) === 1) delete o.color;
}

// value: номер канала, '#rrggbb' или null (вид по умолчанию). series — непрерывное изменение одним шагом отмены
function applyEditorColor(value, series = false) {
    if (typeof value === 'string') value = value.toLowerCase();
    if (value !== null && !isHexColor(value) && !(Number.isInteger(value) && value >= 1 && value <= LevelFormat.MAX_CHANNEL)) return updateEditorUi();
    const objects = editorPartTargets(editorColorPart);
    if (!objects.length) return showToast(editorSelection.size ? 'У декора есть только основа, а триггеры не красятся' : 'Сначала выделите объекты');
    if (series) beginEditorEdit(`paint:${editorColorPart}`);
    else pushUndo();
    if (typeof value === 'number' && !editorColors[value]) editorColors[value] = { color: '#ffffff' };
    for (const o of objects) paintObject(o, editorColorPart, value);
    commitEditor();
}

function setEditorDirectColor() {
    applyEditorColor(document.getElementById('edColorDirect').value, true);
}

function setEditorDirectHex() {
    const input = document.getElementById('edColorHex');
    const text = input.value.trim();
    input.blur?.();
    applyEditorColor(text.startsWith('#') ? text : `#${text}`);
}

function blurEditorColor(id) {
    document.getElementById(id)?.blur?.();
}

function resetEditorColor() {
    applyEditorColor(null);
}

function addEditorChannel() {
    let id = 1;
    while (editorColors[id]) id++;
    if (id > LevelFormat.MAX_CHANNEL) return showToast('Все 99 каналов уже заняты');
    pushUndo();
    editorColors[id] = { color: EDITOR_COLOR_SWATCHES[(id * 5 + 6) % EDITOR_COLOR_SWATCHES.length] };
    editorChannel = id;
    commitEditor();
}

function editEditorChannel(id) {
    editorChannel = editorChannel === id ? null : id;
    updateEditorUi();
    drawEditorCanvas();
}

function setChannelColor(color, series = false) {
    const channel = editorColors[editorChannel];
    if (!channel || !isHexColor(color)) return updateEditorUi();
    if (channel.color === color.toLowerCase()) return updateEditorUi();
    if (series) beginEditorEdit(`channel:${editorChannel}`);
    else pushUndo();
    editorColors[editorChannel] = { ...channel, color: color.toLowerCase() };
    commitEditor();
}

function setChannelPicker() {
    setChannelColor(document.getElementById('edChannelColor').value, true);
}

function setChannelHex() {
    const input = document.getElementById('edChannelHex');
    const text = input.value.trim();
    input.blur?.();
    setChannelColor(text.startsWith('#') ? text : `#${text}`);
}

function renameEditorChannel() {
    const channel = editorColors[editorChannel];
    if (!channel) return;
    const name = window.prompt(`Название канала ${editorChannel}`, channel.name || '');
    if (name === null) return;
    pushUndo();
    if (name.trim()) editorColors[editorChannel] = { color: channel.color, name: name.trim().slice(0, 24) };
    else editorColors[editorChannel] = { color: channel.color };
    commitEditor();
}

// Объекты удаляемого канала сохраняют его цвет напрямую
function deleteEditorChannel() {
    const id = editorChannel, channel = editorColors[id];
    if (!channel || !window.confirm(`Удалить канал ${id}? Объекты на нём сохранят нынешний цвет.`)) return;
    pushUndo();
    for (const o of editorObjects) for (const part of ['base', 'detail']) if (o[part] === id) o[part] = channel.color;
    delete editorColors[id];
    editorChannel = null;
    commitEditor();
}

function selectChannelObjects(id) {
    const objects = editorObjects.filter(o => (o.base === id || o.detail === id) && isEditable(o));
    if (!objects.length) return showToast('На этом канале пока нет доступных объектов');
    editorMode = 'select';
    editorSelection = new Set(objects);
    lastEditKey = null;
    updateEditorUi();
    revealEditorObjects(objects);
    drawEditorCanvas();
}

// Копирует оба цвета первого выделенного объекта
function copyEditorColor() {
    const source = editorObjects.find(o => editorSelection.has(o) && colorParts(o.type));
    if (!source) return showToast('Сначала выделите объект, с которого брать цвет');
    editorColorClip = { base: source.base ?? (colorParts(source.type) === 1 ? source.color : undefined), detail: source.detail };
    showToast('Цвет скопирован');
    updateEditorUi();
}

function copyChannelColor() {
    if (!editorColors[editorChannel]) return;
    editorColorClip = { hex: editorColors[editorChannel].color };
    showToast('Цвет канала скопирован');
    updateEditorUi();
}

function pasteEditorColor() {
    const clip = editorColorClip;
    if (!clip) return showToast('Сначала скопируйте цвет');
    if (clip.hex) return applyEditorColor(clip.hex);
    const objects = editorPartTargets('base');
    if (!objects.length) return showToast('Сначала выделите объекты');
    pushUndo();
    for (const value of [clip.base, clip.detail]) if (typeof value === 'number' && !editorColors[value]) editorColors[value] = { color: '#ffffff' };
    for (const o of objects) {
        paintObject(o, 'base', clip.base);
        if (colorParts(o.type) === 2) paintObject(o, 'detail', clip.detail);
    }
    commitEditor();
}

function pasteChannelColor() {
    const clip = editorColorClip;
    if (!clip) return showToast('Сначала скопируйте цвет');
    const value = clip.hex ?? clip[editorColorPart] ?? clip.base;
    const color = typeof value === 'number' ? editorColors[value]?.color : value;
    if (!color) return showToast('В буфере вид по умолчанию: копировать нечего');
    setChannelColor(color);
}

const colorGrid = action => `<div class="ed-swatches">${EDITOR_COLOR_SWATCHES.map(c => `<button data-click="${action}" data-args="${c}" data-color="${c}" aria-label="${c}"></button>`).join('')}</div>`;

function editorColorsHtml() {
    const part = editorColorPart;
    const can = editorPartTargets(part).length > 0;
    const channels = Object.keys(editorColors).map(Number).sort((a, b) => a - b);
    const open = editorColors[editorChannel] ? editorChannel : null;
    return `<div class="ed-title">Цвет объектов: выбрано ${editorSelection.size}</div>
        <div class="ed-row ed-parts">${[['base', 'База'], ['detail', 'Деталь']].map(([id, t]) => `<button data-click="setEditorColorPart" data-args="${id}" class="ed-btn${part === id ? ' ed-on' : ''}" aria-pressed="${part === id}">${t}</button>`).join('')}</div>
        <div id="edColorInfo" class="ed-note"></div>
        <div class="ed-field"><label for="edColorDirect">Прямой цвет выделенного</label>
            <div class="ed-color-row"><input id="edColorDirect" type="color" data-input="setEditorDirectColor" data-change="blurEditorColor" data-args="edColorDirect" class="ed-input ed-color"${can ? '' : ' disabled'}><input id="edColorHex" type="text" maxlength="7" spellcheck="false" aria-label="Цвет в виде #rrggbb" data-change="setEditorDirectHex" class="ed-input"${can ? '' : ' disabled'}></div>
            ${colorGrid('applyEditorColor')}</div>
        <div class="ed-row">${editorButton('copyEditorColor', 'Копировать цвет', editorSelection.size > 0)}${editorButton('pasteEditorColor', 'Вставить цвет', editorSelection.size > 0)}${editorButton('resetEditorColor', 'По умолчанию', can)}</div>
        <div class="ed-title">Каналы уровня</div>
        <div class="ed-note">Все объекты на канале перекрашиваются вместе, а триггеры «Цвет канала», «Пульс» и «Радуга» меняют его по ходу уровня.</div>
        ${channels.map(id => `<div class="ed-item ed-channel"><button data-click="editEditorChannel" data-args="${id}" class="ed-btn ed-chip${id === open ? ' ed-on' : ''}"><i data-channel="${id}"></i>${id}${editorColors[id].name ? `. ${escapeEditorText(editorColors[id].name)}` : ''} <small data-count="${id}"></small></button><div class="ed-row">${editorButton('applyEditorColor', 'Назначить', can, id)}${editorButton('selectChannelObjects', 'Объекты', true, id)}</div></div>`).join('')}
        <div class="ed-row">${editorButton('addEditorChannel', 'Новый канал', channels.length < LevelFormat.MAX_CHANNEL)}</div>
        ${open ? `<div class="ed-title">Канал ${open}</div>
        <div class="ed-field"><div class="ed-color-row"><input id="edChannelColor" type="color" data-input="setChannelPicker" data-change="blurEditorColor" data-args="edChannelColor" aria-label="Цвет канала" class="ed-input ed-color"><input id="edChannelHex" type="text" maxlength="7" spellcheck="false" aria-label="Цвет канала в виде #rrggbb" data-change="setChannelHex" class="ed-input"></div>
            ${colorGrid('setChannelColor')}</div>
        <div class="ed-row">${editorButton('copyChannelColor', 'Копировать')}${editorButton('pasteChannelColor', 'Вставить')}${editorButton('renameEditorChannel', 'Имя')}${editorButton('deleteEditorChannel', 'Удалить канал')}</div>` : ''}`;
}

function syncEditorColors(panel) {
    const objects = editorPartTargets(editorColorPart);
    const first = objects[0]?.[editorColorPart] ?? (editorColorPart === 'base' && objects[0] && colorParts(objects[0].type) === 1 ? objects[0].color : undefined);
    const mixed = objects.some(o => (o[editorColorPart] ?? (editorColorPart === 'base' && colorParts(o.type) === 1 ? o.color : undefined)) !== first);
    const hex = typeof first === 'number' ? editorColors[first]?.color : first;
    const info = document.getElementById('edColorInfo');
    if (info) {
        info.textContent = !editorSelection.size ? 'Выделите объекты на поле, чтобы покрасить их.'
            : !objects.length ? (editorColorPart === 'detail' ? 'У декора без столкновений есть только основа.' : 'Триггеры не красятся.')
            : mixed ? 'Сейчас: разные цвета.'
            : first === undefined ? 'Сейчас: вид по умолчанию.'
            : typeof first === 'number' ? `Сейчас: канал ${first}.` : `Сейчас: прямой цвет ${first}.`;
    }
    const put = (id, value) => {
        const el = document.getElementById(id);
        if (el && el !== document.activeElement) el.value = value;
    };
    put('edColorDirect', !mixed && isHexColor(hex) ? hex : '#ffffff');
    put('edColorHex', !mixed && isHexColor(hex) ? hex : '');
    put('edChannelColor', editorColors[editorChannel]?.color || '#ffffff');
    put('edChannelHex', editorColors[editorChannel]?.color || '');
    for (const b of panel.querySelectorAll('[data-color]')) b.style.background = b.dataset.color;
    for (const i of panel.querySelectorAll('[data-channel]')) i.style.background = editorColors[i.dataset.channel]?.color || '#ffffff';
    for (const el of panel.querySelectorAll('[data-count]')) {
        const id = Number(el.dataset.count);
        el.textContent = String(editorObjects.filter(o => o.base === id || o.detail === id).length);
    }
}

// Каналы, на которые ссылаются объекты и триггеры, с их нынешними цветами
function editorChannelsOf(objects) {
    const out = {};
    for (const o of objects) {
        for (const id of [o.base, o.detail, editorMeta(o.type)?.params.includes('channel') ? editorParam(o, 'channel') : null]) {
            if (typeof id === 'number' && editorColors[id]) out[id] = { ...editorColors[id] };
        }
    }
    return out;
}

// Каналы вставляемых объектов: свободные номера занимаются, занятые другим цветом получают новый номер
function mergeEditorChannels(copies, colors) {
    const map = new Map();
    for (const [key, channel] of Object.entries(colors || {})) {
        const id = Number(key);
        if (!editorColors[id]) editorColors[id] = { ...channel };
        else if (editorColors[id].color !== channel.color) {
            let next = Object.keys(editorColors).map(Number).find(n => editorColors[n].color === channel.color && !colors[n]);
            if (!next) {
                for (next = 1; next <= LevelFormat.MAX_CHANNEL && (editorColors[next] || colors[next]); next++);
                if (next > LevelFormat.MAX_CHANNEL) continue;
                editorColors[next] = { ...channel };
            }
            map.set(id, next);
        }
    }
    if (!map.size) return;
    for (const o of copies) {
        for (const part of ['base', 'detail']) if (map.has(o[part])) o[part] = map.get(o[part]);
        if (editorMeta(o.type)?.params.includes('channel') && map.has(editorParam(o, 'channel'))) o.channel = map.get(editorParam(o, 'channel'));
    }
}

// «Пипетка»: тип и свойства выделенного объекта переходят в кисть
function pickEditorType() {
    const source = editorObjects.find(o => editorSelection.has(o));
    if (!source) return showToast('Сначала выберите объект');
    const { x, y, type, layer, ...props } = source;
    selectedEditorTool = type;
    editorTemplate = { type, props };
    editorCategory = editorPaletteSections().find(c => c[2].some(t => t[0] === type))?.[0] || editorCategory;
    editorSearch = '';
    editorMode = 'build';
    editorSelection.clear();
    editorPanel = null;
    renderEditorPalette();
    updateEditorUi();
    drawEditorCanvas();
    showToast(`В кисти: ${editorTypeLabel(type)}`);
}

// Выделенные объекты превращаются в тот, что выбран в палитре
function replaceSelectionType() {
    const objects = [...editorSelection].filter(o => o.type !== selectedEditorTool);
    if (!objects.length) return showToast('Выделите объекты другого типа');
    if (selectedEditorTool === 'coin' && editorObjects.filter(o => o.type === 'coin').length + objects.length > LevelFormat.MAX_COINS) return showToast(`В уровне не больше ${LevelFormat.MAX_COINS} монет`);
    pushUndo();
    const params = ['color', 'target', 'dx', 'dy', 'dur', 'ease', 'value', 'w', 'h', 'channel'];
    const parts = colorParts(selectedEditorTool);
    for (const o of objects) {
        for (const key of params) delete o[key];
        Object.assign(o, editorParamDefaults(selectedEditorTool), { type: selectedEditorTool });
        // Цвета и поворот остаются, насколько новый тип их понимает
        if (parts < 2) delete o.detail;
        if (!parts) { delete o.base; setOrientation(o, 0, false, false); }
    }
    commitEditor();
}

// Несколько копий подряд вправо: быстрый способ тянуть ряды и узоры
function repeatEditorSelection() {
    const objects = editorObjects.filter(o => editorSelection.has(o));
    if (!objects.length) return;
    const text = window.prompt('Сколько копий добавить справа? (1–100)', '3');
    const count = Math.floor(Number(text));
    if (!(count >= 1 && count <= 100)) return;
    const b = editorExtent(objects);
    const width = b.maxX - b.minX + 1;
    const copies = [];
    for (let i = 1; i <= count && b.maxX + i * width <= LevelFormat.MAX_LENGTH - 10; i++) copies.push(...objects.map(o => ({ ...o, x: o.x + i * width })));
    if (copies.length) insertEditorCopies(copies);
}

function dropEditorSelection() {
    if (!editorSelection.size) return;
    const bottom = editorBounds([...editorSelection]).minY;
    if (!moveEditorSelection(0, -bottom)) showToast('Выделение уже стоит на земле');
}

function selectSameType() {
    const types = new Set([...editorSelection].map(o => o.type));
    editorSelection = new Set(editorObjects.filter(o => types.has(o.type) && isEditable(o)));
    editorMode = 'select';
    lastEditKey = null;
    updateEditorUi();
    drawEditorCanvas();
}

function askEditorPosition() {
    const text = window.prompt('К какой клетке X перейти?', String(editorCamX));
    const x = Number(text);
    if (text === null || !Number.isFinite(x)) return;
    editorLength = Math.max(editorLength, Math.min(LevelFormat.MAX_LENGTH, Math.round(x) + 10));
    scrollEditor(Math.round(x) - editorCamX);
    saveEditorDraft();
}

// ---------- заготовки ----------
const row = (x, y, n, type, extra = {}) => Array.from({ length: n }, (_, i) => ({ x: x + i, y, type, ...extra }));
const BUILTIN_PREFABS = [
    ['Лестница', () => [0, 1, 2, 3].flatMap(i => row(i * 3, i, 2, 'block_dark_neon'))],
    ['Тройной шип', () => row(0, 0, 3, 'spike')],
    ['Площадка над шипами', () => [...row(0, 0, 8, 'spike'), ...row(2, 2, 4, 'block_metal')]],
    ['Ворота', () => [...row(0, 0, 2, 'block_brick'), ...row(0, 1, 2, 'block_brick'), ...row(0, 6, 2, 'block_brick'), ...row(0, 7, 2, 'block_brick')]],
    ['Прыжок по сферам', () => [...row(0, 0, 10, 'spike'), { x: 2, y: 2, type: 'orb_yellow' }, { x: 7, y: 3, type: 'orb_yellow' }]],
    ['Коридор корабля', () => [{ x: 0, y: 3, type: 'portal_ship' }, ...row(2, 0, 8, 'block_dark_neon'), ...row(2, 8, 8, 'block_dark_neon'), { x: 11, y: 3, type: 'portal_cube' }]],
    ['Двойной шип', () => row(0, 0, 2, 'spike')],
    ['Батут через пилы', () => [{ x: 0, y: 0, type: 'pad_yellow' }, ...row(3, 0, 3, 'saw_small')]],
    ['Лестница вниз', () => [3, 2, 1, 0].flatMap((h, i) => row(i * 3, h, 2, 'block_stone'))],
    ['Туннель с пилами', () => [...row(0, 4, 12, 'block_metal'), { x: 3, y: 0, type: 'saw_small' }, { x: 9, y: 0, type: 'saw_small' }]],
    ['Смена гравитации', () => [{ x: 0, y: 1, type: 'grav_flip' }, ...row(2, 8, 10, 'block_crystal'), { x: 13, y: 6, type: 'grav_normal' }]],
    ['Разгон', () => [{ x: 0, y: 1, type: 'speed_faster' }, ...row(6, 0, 2, 'spike'), { x: 16, y: 1, type: 'speed_normal' }]],
    ['Мини-проход', () => [{ x: 0, y: 1, type: 'size_mini' }, ...row(3, 2, 7, 'block_glass'), { x: 12, y: 1, type: 'size_normal' }]],
    ['Коридор шара', () => [{ x: 0, y: 3, type: 'portal_ball' }, ...row(6, 0, 2, 'spike'), ...row(16, 8, 2, 'spike_down'), { x: 24, y: 3, type: 'portal_cube' }]],
    ['Волновые ворота', () => [{ x: 0, y: 3, type: 'portal_wave' }, ...row(6, 1, 2, 'block_matrix'), ...row(12, 7, 2, 'block_matrix'), { x: 18, y: 3, type: 'portal_cube' }]],
    ['Неоновая арка', () => [...[0, 1, 2, 3].map(y => ({ x: 0, y, type: 'neon_beam_v' })), ...[0, 1, 2, 3].map(y => ({ x: 6, y, type: 'neon_beam_v' })), ...row(0, 4, 7, 'neon_beam_h')]],
    ['Неоновые полосы', () => [3, 5, 7].flatMap((y, i) => row(i * 2, y, 6, 'deco_strip'))],
    ['Лесная опушка', () => [{ x: 0, y: 0, type: 'decor_tree' }, { x: 3, y: 0, type: 'decor_lamp' }, { x: 6, y: 0, type: 'decor_tree' }, { x: 2, y: 6, type: 'decor_cloud' }]],
    ['Космос', () => [{ x: 0, y: 6, type: 'decor_planet' }, { x: 4, y: 8, type: 'decor_star' }, { x: 8, y: 5, type: 'decor_ring' }, { x: 11, y: 7, type: 'decor_star' }]],
    ['Вращающийся крест', () => [{ x: 0, y: 5, type: 'trig_rotate', target: 2, value: 360, dur: 3, ease: 'linear' }, ...row(8, 5, 3, 'block_circuit', { group: 2 }), { x: 9, y: 4, type: 'block_circuit', group: 2 }, { x: 9, y: 6, type: 'block_circuit', group: 2 }]],
    ['Исчезающий декор', () => [{ x: 0, y: 5, type: 'trig_alpha', target: 3, value: 0, dur: 1 }, ...row(6, 6, 5, 'deco_block', { group: 3 })]],
    ['Вспышка и тряска', () => [{ x: 0, y: 6, type: 'trig_flash' }, { x: 0, y: 7, type: 'trig_shake' }, { x: 0, y: 8, type: 'trig_pulse' }]],
    ['Белая стена с неоном', () => [...row(0, 3, 5, 'block_white'), ...row(0, 2, 5, 'block_neon_bar', { detail: 1 }), ...row(0, 4, 5, 'block_neon_bar', { detail: 1 })], { 1: { color: '#22d3ee', name: 'Неон' } }],
    ['Дышащий цвет', () => [{ x: 0, y: 6, type: 'trig_chpulse', channel: 2, color: '#facc15', value: 4, dur: 4 }, ...row(2, 1, 6, 'block_neon_fill', { base: 2 })], { 2: { color: '#ec4899', name: 'Заливка' } }],
    ['Волна из блоков', () => [{ x: 0, y: 8, type: 'trig_wave', target: 4, dy: 1, dur: 1, value: 3 }, ...row(6, 6, 7, 'block_neon', { group: 4 })]],
    ['Крутящиеся шипы', () => [{ x: 0, y: 8, type: 'trig_spin', target: 5, value: 1, dur: 5 }, ...[6, 10, 14].map(x => ({ x, y: 3, type: 'spike', group: 5 }))]],
    ['Подъёмная платформа', () => [{ x: 0, y: 4, type: 'trig_move', target: 1, dx: 0, dy: 2, dur: 1, ease: 'sineInOut' }, ...row(5, 0, 4, 'block_circuit', { group: 1 })]]
].filter(([, build]) => build().every(o => LevelFormat.TYPES.includes(o.type)));

function readEditorPrefabs() {
    const stored = readStored('nd22_prefabs');
    if (!Array.isArray(stored)) return [];
    return stored.flatMap(p => {
        try {
            const { objects, colors } = LevelFormat.validate({ name: p.name, length: LevelFormat.MAX_LENGTH, objects: p.objects, colors: p.colors });
            return [{ name: LevelFormat.cleanName(p.name), objects, ...(colors ? { colors } : {}) }];
        } catch (e) { return []; }
    });
}

function writeEditorPrefabs(list) {
    try {
        localStorage.setItem('nd22_prefabs', JSON.stringify(list));
        return true;
    } catch (e) {
        showToast('Не удалось сохранить заготовку: хранилище переполнено');
        return false;
    }
}

function saveEditorPrefab() {
    const objects = editorObjects.filter(o => editorSelection.has(o));
    if (!objects.length) return showToast('Сначала выделите объекты');
    const list = readEditorPrefabs();
    const name = window.prompt('Название заготовки', `Моя заготовка ${list.length + 1}`)?.trim();
    if (!name) return;
    const left = editorBounds(objects).minX;
    const colors = editorChannelsOf(objects);
    const prefab = { name: LevelFormat.cleanName(name), objects: objects.map(o => ({ ...o, x: o.x - left })), ...(Object.keys(colors).length ? { colors } : {}) };
    if (writeEditorPrefabs([prefab, ...list.filter(p => p.name !== prefab.name)].slice(0, 60))) showToast(`Заготовка «${prefab.name}» сохранена`);
    updateEditorUi();
}

function placeEditorPrefab(objects, colors) {
    const copies = JSON.parse(JSON.stringify(objects));
    const b = editorBounds(copies);
    const start = editorCamX + Math.max(0, Math.floor((editorColumns() - (b.maxX - b.minX + 1)) / 2));
    const x = Math.max(0, Math.min(LevelFormat.MAX_LENGTH - 10 - (b.maxX - b.minX), start));
    for (const o of copies) {
        o.x += x - b.minX;
        setObjectLayer(o, editorLayer);
    }
    editorPanel = null; // чтобы сразу было видно и можно двигать
    if (!insertEditorCopies(copies, true, colors)) updateEditorUi();
}

function insertEditorPrefab(index) {
    const prefab = readEditorPrefabs()[index];
    if (prefab) placeEditorPrefab(prefab.objects, prefab.colors);
}

function insertBuiltinPrefab(index) {
    if (BUILTIN_PREFABS[index]) placeEditorPrefab(BUILTIN_PREFABS[index][1](), BUILTIN_PREFABS[index][2]);
}

function renameEditorPrefab(index) {
    const list = readEditorPrefabs();
    if (!list[index]) return;
    const name = window.prompt('Новое название', list[index].name)?.trim();
    if (!name) return;
    list[index].name = LevelFormat.cleanName(name);
    writeEditorPrefabs(list);
    updateEditorUi();
}

function deleteEditorPrefab(index) {
    const list = readEditorPrefabs();
    if (!list[index] || !window.confirm(`Удалить заготовку «${list[index].name}»?`)) return;
    list.splice(index, 1);
    writeEditorPrefabs(list);
    updateEditorUi();
}

function editorPrefabsHtml() {
    const own = readEditorPrefabs();
    return `<div class="ed-row">${editorButton('saveEditorPrefab', 'Сохранить выделенное как заготовку', editorSelection.size > 0)}</div>
        <div class="ed-title">Мои заготовки</div>
        ${own.map((p, i) => `<div class="ed-item"><span>${escapeEditorText(p.name)} <small>${p.objects.length}</small></span><div class="ed-row">${editorButton('insertEditorPrefab', 'Вставить', true, i)}${editorButton('renameEditorPrefab', 'Имя', true, i)}${editorButton('deleteEditorPrefab', 'Удалить', true, i)}</div></div>`).join('') || '<div class="ed-note">Пока пусто.</div>'}
        <div class="ed-title">Готовые</div>
        <div class="ed-row">${BUILTIN_PREFABS.map(([name], i) => editorButton('insertBuiltinPrefab', name, true, i)).join('')}</div>
        <div class="ed-note">Группы вставленной заготовки получают свободные номера, а её триггеры сразу целятся в новые.</div>`;
}

// ---------- группы ----------
// Новые номера для копий. all: все группы копий; иначе только те, чьи триггеры скопированы вместе с ними
function remapEditorGroups(copies, all) {
    const own = new Set(copies.map(o => o.group).filter(Boolean));
    const aimed = new Set(copies.filter(editorHasTarget).map(o => editorParam(o, 'target')));
    const chosen = [...own].filter(g => all || aimed.has(g));
    if (!chosen.length) return;
    const used = new Set();
    for (const o of editorObjects) {
        if (o.group) used.add(o.group);
        if (editorHasTarget(o)) used.add(editorParam(o, 'target'));
    }
    // Внешние цели копий тоже заняты
    for (const g of aimed) if (!own.has(g)) used.add(g);
    const map = new Map();
    let next = 1;
    for (const group of chosen) {
        while (used.has(next)) next++;
        if (next > MAX_GROUP) { showToast('Свободные группы кончились: номера сохранены'); break; }
        map.set(group, next);
        used.add(next);
    }
    for (const o of copies) {
        if (editorHasTarget(o)) {
            const target = editorParam(o, 'target');
            if (map.has(target)) o.target = map.get(target);
        }
        if (map.has(o.group)) o.group = map.get(o.group);
    }
}

function cleanGroupNames(names) {
    if (!names || typeof names !== 'object') return {};
    return Object.fromEntries(Object.entries(names).filter(([k, v]) => /^\d{1,2}$/.test(k) && typeof v === 'string').map(([k, v]) => [k, v.slice(0, 30)]));
}

function storeGroupNames(levelId) {
    try {
        const all = readStored('nd22_editor_meta') || {};
        all[levelId] = editorGroupNames;
        localStorage.setItem('nd22_editor_meta', JSON.stringify(all));
    } catch (e) {} // названия групп — удобство, уровень уже сохранён
}

function usedEditorGroups() {
    const groups = new Map();
    const at = g => { if (!groups.has(g)) groups.set(g, { objects: 0, triggers: 0 }); return groups.get(g); };
    for (const o of editorObjects) {
        if (o.group) at(o.group).objects++;
        if (editorHasTarget(o)) at(editorParam(o, 'target')).triggers++;
    }
    return [...groups].sort((a, b) => a[0] - b[0]);
}

function selectGroupByNumber(group) {
    const members = editorGroupMembers(group).filter(isEditable);
    if (!members.length) return showToast('В группе нет доступных объектов: проверьте слои');
    editorMode = 'select';
    editorSelection = new Set(members);
    lastEditKey = null;
    updateEditorUi();
    revealEditorObjects(members);
    drawEditorCanvas();
}

function selectGroupTriggers(group) {
    const triggers = editorObjects.filter(o => editorHasTarget(o) && editorParam(o, 'target') === group && isEditable(o));
    if (!triggers.length) return showToast('На эту группу не нацелен ни один триггер');
    editorMode = 'select';
    editorSelection = new Set(triggers);
    lastEditKey = null;
    updateEditorUi();
    revealEditorObjects(triggers);
    drawEditorCanvas();
}

function renameEditorGroup(group) {
    const name = window.prompt(`Название группы ${group}`, editorGroupNames[group] || '');
    if (name === null) return;
    if (name.trim()) editorGroupNames[group] = name.trim().slice(0, 30);
    else delete editorGroupNames[group];
    commitEditor();
}

function editorGroupsHtml() {
    const groups = usedEditorGroups();
    return `${groups.map(([g, n]) => `<div class="ed-item"><span>Группа ${g}${editorGroupNames[g] ? `: ${escapeEditorText(editorGroupNames[g])}` : ''} <small>объектов ${n.objects}, триггеров ${n.triggers}</small></span><div class="ed-row">${editorButton('selectGroupByNumber', 'Выбрать', n.objects > 0, g)}${editorButton('selectGroupTriggers', 'Триггеры', n.triggers > 0, g)}${editorButton('renameEditorGroup', 'Имя', true, g)}</div></div>`).join('') || '<div class="ed-note">Групп пока нет. Выделите объекты и на вкладке «Свойства» нажмите «Свободная».</div>'}`;
}

// ---------- слои ----------
const isLayerNumber = n => Number.isInteger(n) && n >= 0 && n <= 9;

function setObjectLayer(obj, layer) {
    if (layer) obj.layer = layer;
    else delete obj.layer;
}

// Скрытое и закрытое выпадает из выделения, чтобы его нельзя было случайно сдвинуть или удалить
function refreshEditorLayers() {
    editorSelection = new Set([...editorSelection].filter(isEditable));
    commitEditor();
}

function setActiveLayer(layer) {
    editorLayer = layer;
    editorHiddenLayers.delete(layer);
    editorLockedLayers.delete(layer);
    refreshEditorLayers();
}

function toggleLayerHidden(layer) {
    if (!editorHiddenLayers.delete(layer)) editorHiddenLayers.add(layer);
    refreshEditorLayers();
}

function toggleLayerLocked(layer) {
    if (!editorLockedLayers.delete(layer)) editorLockedLayers.add(layer);
    refreshEditorLayers();
}

function moveSelectionToLayer(layer) {
    if (!editorSelection.size) return;
    pushUndo();
    for (const o of editorSelection) setObjectLayer(o, layer);
    refreshEditorLayers();
}

function showAllLayers() {
    editorHiddenLayers.clear();
    editorLockedLayers.clear();
    refreshEditorLayers();
}

function editorLayersHtml() {
    const counts = Array(10).fill(0);
    for (const o of editorObjects) counts[o.layer || 0]++;
    return `<div class="ed-note">Новые объекты идут на активный слой. Слои нужны только редактору: в игре видно всё.</div>
        ${counts.map((n, i) => `<div class="ed-item ed-layer"><button data-click="setActiveLayer" data-args="${i}" class="ed-btn${i === editorLayer ? ' ed-on' : ''}" aria-pressed="${i === editorLayer}">Слой ${i} <small>${n}</small></button><div class="ed-row"><button data-click="toggleLayerHidden" data-args="${i}" class="ed-btn${editorHiddenLayers.has(i) ? ' ed-on' : ''}">${editorHiddenLayers.has(i) ? 'Скрыт' : 'Виден'}</button><button data-click="toggleLayerLocked" data-args="${i}" class="ed-btn${editorLockedLayers.has(i) ? ' ed-on' : ''}">${editorLockedLayers.has(i) ? 'Закрыт' : 'Открыт'}</button>${editorButton('moveSelectionToLayer', 'Сюда', editorSelection.size > 0, i)}</div></div>`).join('')}
        <div class="ed-row">${editorButton('showAllLayers', 'Показать и открыть все')}</div>`;
}

// ---------- сводка ----------
function editorStats() {
    const sections = editorPaletteSections().map(([, title, tools]) => [title, editorObjects.filter(o => tools.some(t => t[0] === o.type)).length]);
    const last = editorObjects.reduce((m, o) => Math.max(m, o.x), 0);
    return {
        total: editorObjects.length,
        sections: sections.filter(s => s[1]),
        coins: editorObjects.filter(o => o.type === 'coin').length,
        groups: usedEditorGroups().length,
        last,
        length: Math.max(80, editorLength, last + 10),
        // Обычная скорость — 10.8 клетки в секунду; порталы скорости здесь не учитываются
        seconds: Math.round(Math.max(80, editorLength, last + 10) / 10.8),
        idle: editorObjects.filter(o => editorHasTarget(o) && !editorGroupMembers(editorParam(o, 'target')).length).length
    };
}

function editorStatsHtml() {
    const st = editorStats();
    const line = (name, value) => `<div class="ed-stat"><span>${escapeEditorText(name)}</span><b>${value}</b></div>`;
    return `${line('Объектов', `${st.total} из ${EDITOR_MAX_OBJECTS}`)}${line('Монет', `${st.coins} из ${LevelFormat.MAX_COINS}`)}${line('Групп', st.groups)}${line('Последний объект, X', st.last)}${line('Длина уровня', st.length)}${line('Примерно секунд', st.seconds)}${st.idle ? line('Триггеров с пустой целью', st.idle) : ''}
        <div class="ed-title">По разделам</div>${st.sections.map(([t, n]) => line(t, n)).join('')}`;
}

function blurEditorPreview() {
    document.getElementById('edPreview')?.blur?.();
}

function syncEditorProps(panel, objects, type, names) {
    const first = objects[0];
    const put = (id, value, mixed) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (el.type === 'checkbox') el.checked = !mixed && !!value;
        else if (el !== document.activeElement || el.type === 'range') el.value = mixed && el.type !== 'range' && el.type !== 'color' ? '' : value;
        el.placeholder = mixed ? 'разные' : '';
    };
    for (const name of names) {
        const value = editorParam(first, name);
        const mixed = objects.some(o => editorParam(o, name) !== value);
        put(`ed_${name}_num`, value, mixed);
        put(`ed_${name}_range`, value, mixed);
        for (const b of panel.querySelectorAll(`[data-param="${name}"]`)) {
            b.style.background = b.dataset.color;
            b.classList.toggle('ed-on', !mixed && b.dataset.color === String(value).toLowerCase());
        }
    }
    const turnInfo = document.getElementById('edTurnInfo');
    if (turnInfo) turnInfo.textContent = editorTurnText(objects.filter(canTurn));
    const group = first?.group || 0;
    const mixed = objects.some(o => (o.group || 0) !== group);
    put('edGroup', group || '', mixed);
    if (!mixed && !group) document.getElementById('edGroup').placeholder = 'нет';
    document.getElementById('edSelectGroup').disabled = !objects.some(o => o.group);
    const users = group && !mixed ? editorObjects.filter(o => editorHasTarget(o) && editorParam(o, 'target') === group).length : 0;
    document.getElementById('edGroupInfo').textContent = !group || mixed ? 'Группа нужна, чтобы триггеры могли управлять объектом.'
        : `Объектов в группе: ${editorGroupMembers(group).length}. Триггеров, нацеленных на неё: ${users}.`;
    const info = document.getElementById('edTargetInfo');
    if (info) {
        const count = editorGroupMembers(editorParam(first, 'target')).length;
        info.textContent = count ? `Объектов в целевой группе: ${count}` : 'В целевой группе пусто: триггер ничего не сделает';
        info.classList.toggle('ed-warn', !count);
    }
}

// Номера групп, связи «триггер — цель» и призраки конечного положения движения
function drawEditorLinks(cell, groundY, shift) {
    const where = o => {
        const moved = shift && editorSelection.has(o);
        const x = o.x + (moved ? shift.dx : 0), y = o.y + (moved ? shift.dy : 0);
        return { sx: (x - editorCamX) * cell, sy: groundY - y * cell };
    };
    const center = o => { const p = where(o); return [p.sx + cell / 2, p.sy - cell / 2]; };
    const W = editorCanvas.width;
    const near = o => o.x > editorCamX - 2 && o.x < editorCamX + W / cell + 2;
    if (cell >= 18) {
        ectx.font = `bold ${Math.max(9, Math.floor(cell * 0.3))}px sans-serif`;
        ectx.textAlign = 'left';
        for (const o of editorObjects) {
            if (!near(o)) continue;
            const aims = editorHasTarget(o);
            if (!o.group && !aims) continue;
            const text = [o.group ? `G${o.group}` : '', aims ? `>${editorParam(o, 'target')}` : ''].join(' ').trim();
            const { sx, sy } = where(o);
            ectx.fillStyle = 'rgba(2, 6, 23, 0.85)';
            ectx.fillRect(sx + 1, sy - Math.max(11, cell * 0.36), ectx.measureText(text).width + 4, Math.max(10, cell * 0.34));
            ectx.fillStyle = aims ? '#f0abfc' : '#a3e635';
            ectx.fillText(text, sx + 3, sy - 3);
        }
    }
    if (!editorSelection.size || editorSelection.size > 40) return;
    const links = new Map(); // цель -> триггеры
    const add = (group, trigger) => { if (!links.has(group)) links.set(group, new Set()); links.get(group).add(trigger); };
    const selectedGroups = new Set([...editorSelection].map(o => o.group).filter(Boolean));
    for (const o of editorObjects) {
        if (!editorHasTarget(o)) continue;
        const target = editorParam(o, 'target');
        if (editorSelection.has(o) || selectedGroups.has(target)) add(target, o);
    }
    let lines = 0;
    for (const [group, triggers] of links) {
        const members = editorGroupMembers(group);
        for (const o of members) {
            const { sx, sy } = where(o);
            ectx.strokeStyle = '#f0abfc';
            ectx.lineWidth = 2;
            ectx.strokeRect(sx - 1, sy - cell - 1, cell + 2, cell + 2);
        }
        for (const trigger of triggers) {
            ectx.strokeStyle = 'rgba(240, 171, 252, 0.65)';
            ectx.lineWidth = 1.5;
            for (const o of members) {
                if (++lines > 150) break;
                ectx.beginPath(); ectx.moveTo(...center(trigger)); ectx.lineTo(...center(o)); ectx.stroke();
            }
        }
    }
    const trigger = [...editorSelection][0];
    if (editorSelection.size === 1 && editorIsMover(trigger)) drawEditorMovePreview(trigger, cell, groundY);
}

function drawEditorMovePreview(trigger, cell, groundY) {
    const rig = editorGroupRig(trigger);
    const members = rig.members.slice(0, 400);
    if (!members.length) return;
    const ghosts = (shifts, alpha, outline) => members.forEach((o, i) => {
        const m = shifts[i];
        const sx = (o.x + m.dx - editorCamX) * cell, sy = groundY - (o.y + m.dy) * cell;
        if (sx < -cell * 3 || sx > editorCanvas.width + cell * 2) return;
        ectx.save();
        ectx.translate(sx + cell / 2, sy - cell / 2);
        ectx.rotate(m.angle * Math.PI / 180);
        ectx.scale(m.scale, m.scale);
        ectx.globalAlpha = alpha;
        drawWorldObject(ectx, o, -cell / 2, cell / 2, cell);
        ectx.globalAlpha = 1;
        if (outline) {
            ectx.setLineDash([4, 3]);
            ectx.strokeStyle = '#4ade80';
            ectx.lineWidth = 2;
            ectx.strokeRect(-cell / 2 + 1, -cell / 2 + 1, cell - 2, cell - 2);
        }
        ectx.restore();
    });
    const from = rig.at(0), to = rig.at(1);
    ghosts(to, 0.3, true);
    if (editorPreviewT < 1) ghosts(rig.at(editorPreviewT), 0.8, false);
    const mean = shifts => members.reduce((s, o, i) => [s[0] + (o.x + shifts[i].dx) / members.length, s[1] + (o.y + shifts[i].dy) / members.length], [0, 0]);
    const point = ([x, y]) => [(x + 0.5 - editorCamX) * cell, groundY - (y + 0.5) * cell];
    const [x0, y0] = point(mean(from)), [x1, y1] = point(mean(to));
    if (Math.hypot(x1 - x0, y1 - y0) < 2) return;
    const a = Math.atan2(y1 - y0, x1 - x0);
    ectx.strokeStyle = '#4ade80';
    ectx.lineWidth = 3;
    ectx.beginPath();
    ectx.moveTo(x0, y0); ectx.lineTo(x1, y1);
    for (const side of [-0.5, 0.5]) { ectx.moveTo(x1, y1); ectx.lineTo(x1 - Math.cos(a + side) * 12, y1 - Math.sin(a + side) * 12); }
    ectx.stroke();
}

// ---------- касания и мышь ----------
function editorCellAt(clientX, clientY) {
    const rect = editorCanvas.getBoundingClientRect();
    const cell = editorCellSize();
    return {
        gx: Math.floor((clientX - rect.left) / cell) + editorCamX,
        gy: Math.floor((editorGroundY() - (clientY - rect.top)) / cell)
    };
}

// Объект в клетке; высокие порталы ловятся и по верхней половине. Выделенный важнее лежащего под ним.
function editorObjectAt({ gx, gy }) {
    const find = test => editorObjects.findLast(o => test(o) && editorSelection.has(o)) || editorObjects.findLast(o => test(o) && isEditable(o));
    const covers = o => { const [dx, dy, w, h] = editorBox(o); return gx + 0.5 >= o.x + dx && gx + 0.5 < o.x + dx + w && gy + 0.5 >= o.y + dy && gy + 0.5 < o.y + dy + h; };
    return find(o => o.x === gx && o.y === gy) || find(o => o.x === gx && o.y === gy - 1 && isTallType(o.type)) || find(covers) || null;
}

function editorTap(clientX, clientY, additive = false) {
    const at = editorCellAt(clientX, clientY);
    const { gx, gy } = at;
    if (editorPick) return applyEditorPick(at);
    const inside = gx >= 0 && gx <= LevelFormat.MAX_LENGTH - 10 && gy >= 0 && gy <= EDITOR_TOP_Y;

    if (editorMode === 'select') {
        const hit = editorObjectAt(at);
        if (!additive) editorSelection = new Set(hit ? [hit] : []);
        else if (hit && !editorSelection.delete(hit)) editorSelection.add(hit);
        lastEditKey = null;
        updateEditorUi();
        return drawEditorCanvas();
    }
    if (editorMode === 'erase') {
        const hit = editorObjectAt(at);
        if (!hit) return;
        pushUndo();
        editorObjects.splice(editorObjects.indexOf(hit), 1);
        return commitEditor();
    }
    if (!inside) return;
    // Касание объекта сначала выбирает его (и стрелки сразу двигают), повторное — заменяет выбранным в палитре
    const hit = editorObjects.findLast(o => o.x === gx && o.y === gy && (o.layer || 0) === editorLayer && isEditable(o));
    if (additive && hit) {
        if (!editorSelection.delete(hit)) editorSelection.add(hit);
    } else if (hit && !(editorSelection.size === 1 && editorSelection.has(hit))) editorSelection = new Set([hit]);
    else {
        editorSelection.clear();
        placeEditorCells([at]);
    }
    lastEditKey = null;
    updateEditorUi();
    drawEditorCanvas();
}

const isEditable = o => !editorHiddenLayers.has(o.layer || 0) && !editorLockedLayers.has(o.layer || 0);

function newEditorObject(gx, gy) {
    const template = editorTemplate?.type === selectedEditorTool ? editorTemplate.props : null;
    const obj = { x: gx, y: gy, type: selectedEditorTool, multi: editorMultiOrb, ...editorParamDefaults(selectedEditorTool), ...template };
    setObjectLayer(obj, editorLayer);
    return obj;
}

// Ставит выбранный объект в клетки; в клетке заменяется объект того же слоя. Всё вместе — один шаг отмены.
function placeEditorCells(cells) {
    if (editorHiddenLayers.has(editorLayer) || editorLockedLayers.has(editorLayer)) return showToast(`Слой ${editorLayer} скрыт или закрыт`);
    const taken = new Map();
    editorObjects.forEach((o, i) => { if ((o.layer || 0) === editorLayer) taken.set(`${o.x},${o.y}`, i); });
    let coins = editorObjects.filter(o => o.type === 'coin').length;
    let total = editorObjects.length;
    const changes = [];
    let refused = '';
    for (const { gx, gy } of cells) {
        const index = taken.get(`${gx},${gy}`);
        const old = index === undefined ? null : editorObjects[index];
        const obj = newEditorObject(gx, gy);
        const same = old && old.type === obj.type && !!old.multi === !!obj.multi && (!editorTemplate || JSON.stringify(old) === JSON.stringify(obj));
        if (same) continue;
        if (obj.type === 'coin' && old?.type !== 'coin' && coins >= LevelFormat.MAX_COINS) { refused = `В уровне не больше ${LevelFormat.MAX_COINS} монет`; continue; }
        if (!old && total >= EDITOR_MAX_OBJECTS) { refused = `В уровне не больше ${EDITOR_MAX_OBJECTS} объектов`; break; }
        if (obj.type === 'coin') coins += old?.type === 'coin' ? 0 : 1;
        else if (old?.type === 'coin') coins--;
        if (!old) total++;
        changes.push([index, obj]);
    }
    if (refused) showToast(refused);
    if (!changes.length) return;
    pushUndo();
    editorSelection.clear();
    for (const [index, obj] of changes) {
        if (index === undefined) editorObjects.push(obj);
        else editorObjects[index] = obj;
    }
    commitEditor();
}

// Клетки отрезка (Брезенхэм) и прямоугольника
function editorLineCells(a, b) {
    const cells = [];
    const dx = Math.abs(b.gx - a.gx), dy = -Math.abs(b.gy - a.gy), sx = Math.sign(b.gx - a.gx), sy = Math.sign(b.gy - a.gy);
    let { gx, gy } = a, error = dx + dy;
    for (let i = 0; i < 1000; i++) {
        cells.push({ gx, gy });
        if (gx === b.gx && gy === b.gy) break;
        const e2 = 2 * error;
        if (e2 >= dy) { error += dy; gx += sx; }
        if (e2 <= dx) { error += dx; gy += sy; }
    }
    return cells;
}

function editorRectCells(a, b) {
    const { x0, x1, y0, y1 } = editorBoxFrom(a, b);
    const cells = [];
    for (let gx = x0; gx <= x1 && cells.length < 2000; gx++) for (let gy = y0; gy <= y1; gy++) cells.push({ gx, gy });
    return cells;
}

const clampCell = ({ gx, gy }) => ({ gx: Math.max(0, Math.min(LevelFormat.MAX_LENGTH - 10, gx)), gy: Math.max(0, Math.min(EDITOR_TOP_Y, gy)) });

const DRAG_THRESHOLD = 10;
const editorPointers = new Map(); // активные пальцы на холсте
let editorGesture = null;
let editorSpaceHeld = false;
let editorEdgeTimer = null;

// Выбранные рамкой клетки: от точки нажатия до текущей
function editorBoxFrom(start, end) {
    return {
        x0: Math.min(start.gx, end.gx), x1: Math.max(start.gx, end.gx),
        y0: Math.min(start.gy, end.gy), y1: Math.max(start.gy, end.gy)
    };
}

function editorDragTo(g, clientX, clientY) {
    const cell = editorCellSize();
    if (g.kind === 'pan') {
        scrollEditor(g.camX - Math.round((clientX - g.x) / cell) - editorCamX);
        return panEditorY(g.camY + (clientY - g.y) / cell - editorCamY);
    }
    const now = editorCellAt(clientX, clientY);
    if (g.kind === 'draw') {
        const end = clampCell(now), start = clampCell(g.start);
        if (editorBrush === 'paint') {
            for (const c of editorLineCells(g.last || start, end)) g.painted.set(`${c.gx},${c.gy}`, c);
            g.last = end;
            editorDragPreview = { cells: [...g.painted.values()] };
        } else editorDragPreview = { cells: editorBrush === 'line' ? editorLineCells(start, end) : editorRectCells(start, end) };
    } else if (g.kind === 'box') editorDragPreview = { box: editorBoxFrom(g.start, now) };
    else {
        const [dx, dy] = clampEditorShift([...editorSelection], now.gx - g.start.gx, now.gy - g.start.gy);
        editorDragPreview = { dx, dy };
    }
    drawEditorCanvas();
}

function startEditorDrag(g) {
    g.dragging = true;
    if (g.kind === 'move' && !editorSelection.has(g.hit)) {
        editorSelection = new Set(g.additive ? [...editorSelection, g.hit] : [g.hit]);
        updateEditorUi();
    }
    if (g.kind === 'pan') return;
    // У самого края холста уровень листается сам, чтобы тянуть дальше экрана
    editorEdgeTimer = setInterval(() => {
        const rect = editorCanvas.getBoundingClientRect();
        const dir = g.lastX < rect.left + 28 ? -1 : g.lastX > rect.right - 28 ? 1 : 0;
        if (!dir) return;
        scrollEditor(dir);
        editorDragTo(g, g.lastX, g.lastY);
    }, 90);
}

function finishEditorGesture(apply) {
    const g = editorGesture;
    editorGesture = null;
    clearInterval(editorEdgeTimer);
    const preview = editorDragPreview;
    editorDragPreview = null;
    if (!g) return;
    if (!apply) return drawEditorCanvas();
    if (!g.dragging) {
        if (g.button === 0) editorTap(g.x, g.y, g.additive);
        return;
    }
    if (g.kind === 'pan') return saveEditorDraft();
    if (g.kind === 'draw' && preview?.cells) return placeEditorCells(preview.cells);
    if (g.kind === 'box' && preview) {
        const { x0, x1, y0, y1 } = preview.box;
        const inside = editorObjects.filter(o => isEditable(o) && o.x >= x0 && o.x <= x1 && o.y <= y1 && o.y + (isTallType(o.type) ? 1 : 0) >= y0);
        editorSelection = new Set(g.additive ? [...editorSelection, ...inside] : inside);
        lastEditKey = null;
    } else if (g.kind === 'move' && preview && (preview.dx || preview.dy)) {
        pushUndo();
        for (const o of editorSelection) { o.x += preview.dx; o.y += preview.dy; }
        editorLength = Math.max(editorLength, Math.min(LevelFormat.MAX_LENGTH, editorBounds(editorSelection).maxX + 10));
        return commitEditor();
    }
    updateEditorUi();
    drawEditorCanvas();
}

// Два пальца: листание и масштаб щипком
function editorPinchState() {
    const [a, b] = [...editorPointers.values()];
    const rect = editorCanvas.getBoundingClientRect();
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top };
}

function startEditorPinch() {
    finishEditorGesture(false);
    const p = editorPinchState();
    const cell = editorCellSize();
    editorGesture = { kind: 'pinch', zoom: editorZoom, dist: Math.max(20, p.dist), worldX: editorCamX + p.x / cell, worldY: (editorGroundY() - p.y) / cell };
}

function updateEditorPinch() {
    const g = editorGesture;
    const p = editorPinchState();
    const wanted = g.zoom * p.dist / g.dist;
    editorZoom = EDITOR_ZOOMS.reduce((best, z) => (Math.abs(z - wanted) < Math.abs(best - wanted) ? z : best));
    const cell = editorCellSize();
    editorCamX = g.worldX - p.x / cell;
    editorCamY = (p.y + g.worldY * cell - editorCanvas.height) / cell + 1.5;
    panEditorY(0);
    scrollEditor(0);
}

function onEditorPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button > 2) return;
    document.getElementById('editorSettings').classList.add('hidden');
    document.activeElement?.blur?.(); // чтобы стрелки сразу работали после ввода названия
    editorPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    editorCanvas.setPointerCapture?.(e.pointerId);
    editorHover = null;
    if (editorPointers.size === 2) return startEditorPinch();
    if (editorPointers.size > 2 || editorGesture) return;
    const start = editorCellAt(e.clientX, e.clientY);
    const additive = editorAdditive || e.shiftKey || e.ctrlKey || e.metaKey;
    let kind = 'pan', hit = null;
    if (editorMode === 'select' && e.button === 0 && !editorSpaceHeld && !editorPick) {
        hit = editorObjectAt(start);
        kind = hit ? 'move' : 'box';
    } else if (editorMode === 'build' && e.button === 0 && !editorSpaceHeld && !editorPick) {
        const under = editorObjectAt(start);
        if (under && editorSelection.has(under)) { hit = under; kind = 'move'; }
    }
    if (editorMode === 'build' && kind === 'pan' && editorBrush !== 'point' && e.button === 0 && !editorSpaceHeld && !editorPick) kind = 'draw';
    editorGesture = { painted: new Map(), id: e.pointerId, button: editorSpaceHeld ? -1 : e.button, kind, hit, start, additive, x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, camX: editorCamX, camY: editorCamY, dragging: false };
}

function onEditorPointerMove(e) {
    const point = editorPointers.get(e.pointerId);
    if (!point) {
        if (e.pointerType !== 'mouse') return;
        const at = editorCellAt(e.clientX, e.clientY);
        if (editorHover?.gx === at.gx && editorHover?.gy === at.gy) return;
        editorHover = at;
        return drawEditorCanvas();
    }
    point.x = e.clientX;
    point.y = e.clientY;
    const g = editorGesture;
    if (!g) return;
    if (g.kind === 'pinch') { if (editorPointers.size === 2) updateEditorPinch(); return; }
    if (e.pointerId !== g.id) return;
    g.lastX = e.clientX;
    g.lastY = e.clientY;
    if (!g.dragging) {
        if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < DRAG_THRESHOLD) return;
        startEditorDrag(g);
    }
    editorDragTo(g, e.clientX, e.clientY);
}

function onEditorPointerEnd(e) {
    if (!editorPointers.delete(e.pointerId)) return;
    const g = editorGesture;
    if (!g) return;
    if (g.kind === 'pinch') {
        // Оставшийся палец не должен ничего поставить или выделить
        if (!editorPointers.size) { editorGesture = null; saveEditorDraft(); }
        return;
    }
    if (e.pointerId === g.id) finishEditorGesture(e.type === 'pointerup');
}

function onEditorWheel(e) {
    e.preventDefault();
    const rect = editorCanvas.getBoundingClientRect();
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (!delta) return;
    if (e.ctrlKey || e.metaKey) zoomEditor(-delta, e.clientX - rect.left, e.clientY - rect.top);
    else if (e.altKey) panEditorY(-Math.sign(delta));
    else scrollEditor(Math.sign(delta) * (e.shiftKey ? 10 : 2));
}

// ---------- клавиатура ----------
const EDITOR_ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

// e.key выручает, когда стрелки приходят с цифрового блока или экранной клавиатуры
const editorArrowKey = e => EDITOR_ARROWS[e.code] || EDITOR_ARROWS[e.key];

function onEditorKey(e) {
    if (gameState !== 'MENU' || document.getElementById('editorScreen').classList.contains('hidden')) return;
    const done = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    const help = document.getElementById('editorHelpModal');
    if (!help.classList.contains('hidden')) {
        if (e.code === 'Escape' || e.code === 'KeyH' || e.key === '?') { help.classList.add('hidden'); done(); }
        return;
    }
    if (document.querySelector('[id$="Modal"]:not(.hidden)')) return;
    // В поле названия и списках клавиши работают как обычно
    // Список, оставшийся в фокусе, не должен забирать стрелки и Delete у редактора
    if (e.target?.matches?.('select') && (editorArrowKey(e) || e.code === 'Delete')) e.target.blur();
    else if (e.target?.matches?.('input:not([type="checkbox"]):not([type="range"]):not([type="color"]), select, textarea')) {
        if (e.code === 'Escape' || e.code === 'Enter') { e.target.blur(); done(); }
        return;
    }
    const code = e.code;
    if (e.ctrlKey || e.metaKey) {
        const action = {
            KeyA: selectAllEditor, KeyC: copyEditorSelection, KeyX: cutEditorSelection, KeyV: pasteEditorClipboard,
            KeyD: duplicateEditorSelection, KeyZ: e.shiftKey ? redoEditor : undoEditor, KeyY: redoEditor
        }[code];
        if (action) { done(); action(); }
        return;
    }
    if (e.altKey) return;
    const arrow = editorArrowKey(e);
    if (arrow) {
        done();
        return editorArrowStep(...arrow, e.shiftKey || editorBigStep);
    }
    const settings = document.getElementById('editorSettings');
    const action = {
        Delete: deleteEditorSelection, Backspace: deleteEditorSelection,
        KeyB: () => setEditorMode('build'), Digit1: () => setEditorMode('build'),
        KeyV: () => setEditorMode('select'), Digit2: () => setEditorMode('select'),
        KeyE: () => setEditorMode('erase'), Digit3: () => setEditorMode('erase'),
        Equal: () => zoomEditor(1), NumpadAdd: () => zoomEditor(1),
        Minus: () => zoomEditor(-1), NumpadSubtract: () => zoomEditor(-1),
        Digit0: () => zoomEditor(0), Numpad0: () => zoomEditor(0),
        Home: () => jumpEditorTo('start'), End: () => jumpEditorTo('end'),
        PageUp: () => scrollEditor(-20), PageDown: () => scrollEditor(20),
        KeyH: openEditorHelp, Slash: openEditorHelp, KeyT: testEditorLevel, KeyP: toggleEditorProps, KeyI: pickEditorType, KeyF: () => flipEditorSelection(e.shiftKey ? 'y' : 'x'), KeyR: rotateEditorSelection, KeyG: cycleEditorBrush, KeyQ: () => turnEditorObjects(e.shiftKey ? -45 : -90), KeyW: () => turnEditorObjects(e.shiftKey ? 45 : 90), KeyC: () => (editorPanel === 'colors' ? closeEditorPanel() : openEditorColors()),
        Space: () => { editorSpaceHeld = true; },
        Escape: !settings.classList.contains('hidden') ? toggleEditorSettings : editorPick ? cancelEditorPick : editorPanel ? closeEditorPanel : editorSelection.size ? deselectEditor : null
    }[code];
    if (action) { done(); action(); }
}

if (editorCanvas) {
    editorCanvas.addEventListener('pointerdown', onEditorPointerDown);
    editorCanvas.addEventListener('pointermove', onEditorPointerMove);
    editorCanvas.addEventListener('pointerup', onEditorPointerEnd);
    editorCanvas.addEventListener('pointercancel', onEditorPointerEnd);
    editorCanvas.addEventListener('lostpointercapture', onEditorPointerEnd);
    editorCanvas.addEventListener('pointerleave', () => {
        if (!editorHover) return;
        editorHover = null;
        drawEditorCanvas();
    });
    editorCanvas.addEventListener('contextmenu', e => e.preventDefault());
    editorCanvas.addEventListener('dblclick', () => {
        if (editorMode === 'select' && editorSelection.size && editorPanel !== 'props') toggleEditorProps();
    });
    editorCanvas.addEventListener('wheel', onEditorWheel, { passive: false });
    document.getElementById('editorLevelName').addEventListener('change', saveEditorDraft);
    // Колесо мыши над длинным рядом объектов или разделов листает его вбок
    document.getElementById('editorPalette').addEventListener('wheel', e => {
        const row = e.target.closest('.ed-tools, .ed-cats');
        if (!row || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        e.preventDefault();
        row.scrollLeft += e.deltaY;
    }, { passive: false });
    // Перехват раньше общих обработчиков: Esc сначала снимает выделение и лишь потом выходит в меню
    window.addEventListener('keydown', onEditorKey, true);
    window.addEventListener('keyup', e => { if (e.code === 'Space') editorSpaceHeld = false; });
    window.addEventListener('blur', () => { editorSpaceHeld = false; });

    // Удержание экранной стрелки повторяет шаг
    const dpad = document.getElementById('editorDpad');
    let holdTimer = null;
    const stopHold = () => { clearTimeout(holdTimer); holdTimer = null; };
    dpad.addEventListener('pointerdown', e => {
        const btn = e.target.closest('[data-click="editorArrow"]');
        stopHold();
        dpadRepeated = false;
        if (!btn) return;
        const dir = btn.dataset.args.split('|').map(Number);
        const repeat = delay => { holdTimer = setTimeout(() => { dpadRepeated = true; editorArrowStep(...dir); repeat(90); }, delay); };
        repeat(380);
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) dpad.addEventListener(type, stopHold);
    dpad.addEventListener('contextmenu', e => e.preventDefault());
}

function buildCurrentEditorLevelObj() {
    const name = (document.getElementById('editorLevelName')?.value || '').trim().slice(0, 40) || 'My Neona Level';
    return {
        id: editorLevelId || `custom_${Date.now()}`,
        bpm: editorBpm || undefined,
        theme: editorTheme,
        name,
        author: userStats.nickname,
        diff: 'Custom',
        stars: 0,
        length: Math.min(LevelFormat.MAX_LENGTH, Math.max(80, editorLength, ...editorObjects.map(o => o.x + 10))),
        ...(Object.keys(editorColors).length ? { colors: JSON.parse(JSON.stringify(editorColors)) } : {}),
        objects: JSON.parse(JSON.stringify(editorObjects))
    };
}

function testEditorLevel() {
    finishEditorGesture(false);
    editorPointers.clear();
    editorHover = null;
    document.getElementById('editorHelpModal').classList.add('hidden');
    saveEditorDraft();
    launchLevel({ ...buildCurrentEditorLevelObj(), fromEditor: true });
}

// Кладёт уровень в «Мои уровни»; true, только если он действительно записан
function storeCustomLevel(lvl) {
    // Уровень, не прошедший проверку, пропал бы при следующей загрузке
    try { LevelFormat.validate(lvl); }
    catch (e) { showToast(e.message); return false; }
    const before = savedCustomLevels.slice();
    savedCustomLevels = [lvl, ...savedCustomLevels.filter(l => l.id !== lvl.id)];
    if (saveAllData()) return true;
    savedCustomLevels = before;
    return false;
}

function saveEditorLevelLocal() {
    const lvl = buildCurrentEditorLevelObj();
    if (!lvl.objects.length) return showToast('Сначала поставь хотя бы один объект');
    const namesake = savedCustomLevels.find(l => l.name === lvl.name && l.id !== lvl.id);
    if (namesake) {
        if (!window.confirm(`Уровень «${lvl.name}» уже есть. Заменить его?`)) return;
        savedCustomLevels = savedCustomLevels.filter(l => l !== namesake);
    }
    if (!storeCustomLevel(lvl)) return;
    editorLevelId = lvl.id;
    storeGroupNames(lvl.id);
    saveEditorDraft();
    showToast(`Уровень «${lvl.name}» сохранён!`);
}

function saveActiveLevelCopy() {
    const copy = { ...LevelFormat.validate(activeLevel), id: `custom_${Date.now()}`, author: userStats.nickname, diff: 'Custom', stars: 0 };
    if (storeCustomLevel(copy)) showToast(`«${copy.name}» добавлен в «Мои уровни»`);
}

function publishEditorLevel() {
    openPublishModal(buildCurrentEditorLevelObj());
}

function publishSavedById(id) {
    const found = savedCustomLevels.find(l => l.id === id);
    if (found) openPublishModal(found);
}

function editSavedById(id) {
    const found = savedCustomLevels.find(l => l.id === id);
    if (!found) return;
    if (editorLevelId !== id && editorObjects.length && !window.confirm('Открыть этот уровень? Текущий черновик в редакторе будет заменён.')) return;
    editorObjects = JSON.parse(JSON.stringify(found.objects));
    editorLength = found.length;
    editorCamX = 0;
    editorLevelId = found.id;
    editorBpm = found.bpm || editorBpm;
    editorCamY = 0;
    resetEditorHistory();
    editorColors = LevelFormat.cleanColors(found.colors) || {};
    editorGroupNames = cleanGroupNames(readStored('nd22_editor_meta')?.[found.id]);
    document.getElementById('editorBpmSelect').value = String(editorBpm);
    setEditorThemeValue(found.theme);
    document.getElementById('editorLevelName').value = found.name;
    openEditorScreen();
    saveEditorDraft();
}

function deleteSavedById(id) {
    const i = savedCustomLevels.findIndex(l => l.id === id);
    if (i === -1 || !window.confirm(`Удалить уровень «${savedCustomLevels[i].name}»?`)) return;
    savedCustomLevels.splice(i, 1);
    saveAllData();
    renderHubSubTab();
}

// МИНИ-PAINT
let paintTool = 'brush';
let paintColor = '#ffffff';
let isPainting = false;
const paintCanvas = document.getElementById('miniPaintCanvas');
const pctx = paintCanvas ? paintCanvas.getContext('2d') : null;

function openMiniPaintModal() {
    document.getElementById('miniPaintModal').classList.remove('hidden');
}
function setPaintTool(t) { paintTool = t; }
function setPaintColor(c) { paintColor = c; }
function clearMiniPaint() { if (pctx) pctx.clearRect(0, 0, paintCanvas.width, paintCanvas.height); }
function saveMiniPaintStamp() {
    editorCategory = 'decor';
    selectEditorTool('neon_orb_glow');
    document.getElementById('miniPaintModal').classList.add('hidden');
    showToast('Кастомный декор готов к установке на уровень!');
}

if (paintCanvas && pctx) {
    paintCanvas.addEventListener('pointerdown', (e) => {
        isPainting = true;
        const r = paintCanvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        pctx.fillStyle = paintColor;
        pctx.strokeStyle = paintColor;
        if (paintTool === 'rect') pctx.strokeRect(x - 16, y - 16, 32, 32);
        else if (paintTool === 'circle') { pctx.beginPath(); pctx.arc(x, y, 16, 0, Math.PI * 2); pctx.stroke(); }
        else pctx.fillRect(x - 3, y - 3, 6, 6);
    });
    paintCanvas.addEventListener('pointermove', (e) => {
        if (!isPainting) return;
        const r = paintCanvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        pctx.fillStyle = paintColor;
        if (paintTool === 'spray') {
            for (let i = 0; i < 10; i++) pctx.fillRect(x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 18, 2, 2);
        } else if (paintTool === 'brush') {
            pctx.beginPath(); pctx.arc(x, y, 5, 0, Math.PI * 2); pctx.fill();
        }
    });
    window.addEventListener('pointerup', () => { isPainting = false; });
}
