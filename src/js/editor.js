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
let selectedEditorTool = 'block_dark_neon';
let editorMultiOrb = false;
let editorBpm = 144; // 0 — сетка выключена
let editorTheme = 'city';
let editorLevelId = null; // какой сохранённый уровень сейчас редактируется
let undoStack = [];

function openEditorScreen() {
    gameState = 'MENU';
    releaseAllInput();
    hideAllScreens();
    document.getElementById('editorScreen').classList.remove('hidden');
    document.getElementById('hudBackBtn').classList.remove('hidden');
    document.getElementById('hudBackBtn').textContent = 'Меню';
    renderEditorPalette();
    fitEditorCanvas();
    scrollEditor(0);
}

// Черновик пишется после каждого изменения и переживает перезагрузку страницы
function saveEditorDraft() {
    try {
        localStorage.setItem('nd22_draft', JSON.stringify({
            name: document.getElementById('editorLevelName').value,
            length: editorLength, camX: editorCamX, bpm: editorBpm, theme: editorTheme, id: editorLevelId, objects: editorObjects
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
    if (Number.isInteger(d.length)) editorLength = Math.max(120, Math.min(LevelFormat.MAX_LENGTH, d.length));
    if (Number.isInteger(d.camX)) editorCamX = Math.max(0, Math.min(editorLength - 10, d.camX));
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
    setEditorThemeValue(document.getElementById('editorThemeSelect').value);
    saveEditorDraft();
    drawEditorCanvas();
}

function setEditorBpm() {
    const value = Number(document.getElementById('editorBpmSelect').value);
    editorBpm = LevelFormat.BPMS.includes(value) ? value : 0;
    saveEditorDraft();
    drawEditorCanvas();
}

function pushUndo() {
    undoStack.push(JSON.stringify(editorObjects));
    if (undoStack.length > 50) undoStack.shift();
}

function undoEditor() {
    if (!undoStack.length) return showToast('Отменять нечего');
    editorObjects = JSON.parse(undoStack.pop());
    saveEditorDraft();
    drawEditorCanvas();
}

function newEditorLevel() {
    if (editorObjects.length && !window.confirm('Очистить редактор и начать новый уровень? Несохранённые изменения пропадут.')) return;
    editorObjects = [];
    undoStack = [];
    editorLength = 120;
    editorCamX = 0;
    editorLevelId = null;
    document.getElementById('editorLevelName').value = 'My Neona Level';
    saveEditorDraft();
    scrollEditor(0);
}

// Пиксели холста всегда равны его размеру на экране, иначе клики попадают не в ту клетку
function fitEditorCanvas() {
    if (!editorCanvas) return;
    const { clientWidth: w, clientHeight: h } = editorCanvas.parentElement;
    if (!w || !h) return;
    editorCanvas.width = w;
    editorCanvas.height = h;
    drawEditorCanvas();
}
// Высота холста меняется не только вместе с окном: перенос панелей, загрузка шрифтов
if (editorCanvas) new ResizeObserver(fitEditorCanvas).observe(editorCanvas.parentElement);

let editorCategory = 'blocks';

function setEditorCategory(id) {
    editorCategory = id;
    renderEditorPalette();
}

function renderEditorPalette() {
    const pal = document.getElementById('editorPalette');
    if (!pal) return;
    const button = (action, arg, active, label, extra = '') => `<button data-click="${action}" data-args="${arg}" class="shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1 ${active ? 'bg-cyan-500 text-slate-950 border-white' : 'bg-slate-900 text-slate-200 border-slate-700'}">${extra}${label}</button>`;
    const tools = (EDITOR_CATEGORIES.find(c => c[0] === editorCategory) || EDITOR_CATEGORIES[0])[2];
    pal.innerHTML = `<div class="w-full flex gap-1 overflow-x-auto custom-scroll">${button('selectEditorTool', 'erase', selectedEditorTool === 'erase', 'Ластик')}${EDITOR_CATEGORIES.map(c => button('setEditorCategory', c[0], c[0] === editorCategory, c[1])).join('')}</div>
        <div class="w-full flex gap-1 overflow-x-auto custom-scroll">${tools.map(([type, label]) => button('selectEditorTool', type, selectedEditorTool === type, label, `<canvas data-icon="1" data-type="${type}" width="24" height="24" class="w-6 h-6"></canvas>`)).join('')}</div>`;
    for (const icon of pal.querySelectorAll('canvas[data-type]')) {
        const type = icon.dataset.type;
        const tall = type.startsWith('portal_') || /^(speed|grav|size|tp)_/.test(type);
        drawWorldObject(icon.getContext('2d'), { type, x: 0, y: 0 }, tall ? 5 : 2, tall ? 24 : 22, tall ? 13 : 20);
    }
}

function selectEditorTool(type) {
    selectedEditorTool = type;
    renderEditorPalette();
}

function toggleEditorMultiOrb() {
    editorMultiOrb = !editorMultiOrb;
    const btn = document.getElementById('multiOrbToggleBtn');
    if (btn) btn.textContent = editorMultiOrb ? 'Multi-Orb: ВКЛ' : 'Multi-Orb: ВЫКЛ';
}

function scrollEditor(delta) {
    editorCamX = Math.max(0, Math.min(editorLength - 10, editorCamX + delta));
    const lbl = document.getElementById('editorCamPosLabel');
    if (lbl) lbl.textContent = `X: ${editorCamX} / ${editorLength}`;
    drawEditorCanvas();
}

function extendEditorLength(addCells) {
    editorLength = Math.min(LevelFormat.MAX_LENGTH, editorLength + addCells);
    scrollEditor(0);
    saveEditorDraft();
    showToast(`Длина уровня увеличена до ${editorLength} клеток!`);
}

// На низком экране клетки меньше, чтобы по высоте помещалась игровая зона
function editorCellSize() {
    return Math.max(22, Math.min(36, Math.floor(editorCanvas.height / 12)));
}

function drawEditorCanvas() {
    if (!editorCanvas || !ectx) return;
    const W = editorCanvas.width;
    const H = editorCanvas.height;
    const cell = editorCellSize();
    const groundY = H - cell * 1.5;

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
                ectx.fillText(`такт ${beat / 4 + 1}`, bx + 3, 12);
            }
        }
    }

    // Земля
    ectx.strokeStyle = '#22d3ee';
    ectx.lineWidth = 3;
    ectx.beginPath(); ectx.moveTo(0, groundY); ectx.lineTo(W, groundY); ectx.stroke();

    for (const obj of editorObjects) {
        if (obj.x < editorCamX - 2 || obj.x > editorCamX + W / cell + 2) continue;
        const sx = (obj.x - editorCamX) * cell;
        const sy = groundY - obj.y * cell;
        drawWorldObject(ectx, obj, sx, sy, cell);
    }
}

function editorTap(clientX, clientY) {
    const rect = editorCanvas.getBoundingClientRect();
    const cell = editorCellSize();
    const groundY = editorCanvas.height - cell * 1.5;
    const gx = Math.floor((clientX - rect.left) / cell) + editorCamX;
    const gy = Math.floor((groundY - (clientY - rect.top)) / cell);
    if (gx < 0 || gx > LevelFormat.MAX_LENGTH - 10 || gy < 0 || gy > 11) return;

    const existingIdx = editorObjects.findIndex(o => o.x === gx && o.y === gy);
    if (selectedEditorTool === 'erase') {
        if (existingIdx === -1) return;
        pushUndo();
        editorObjects.splice(existingIdx, 1);
    } else {
        if (selectedEditorTool === 'coin' && editorObjects.filter((o, i) => o.type === 'coin' && i !== existingIdx).length >= LevelFormat.MAX_COINS) {
            return showToast(`В уровне не больше ${LevelFormat.MAX_COINS} монет`);
        }
        pushUndo();
        const newObj = { x: gx, y: gy, type: selectedEditorTool, multi: editorMultiOrb };
        if (existingIdx !== -1) editorObjects[existingIdx] = newObj;
        else editorObjects.push(newObj);
    }
    saveEditorDraft();
    drawEditorCanvas();
}

if (editorCanvas) {
    // Касание ставит объект, а протягивание листает уровень (на телефоне и мышью)
    const DRAG_THRESHOLD = 10;
    let gesture = null;
    editorCanvas.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || gesture) return;
        gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, camX: editorCamX, dragging: false };
        editorCanvas.setPointerCapture(e.pointerId);
    });
    editorCanvas.addEventListener('pointermove', (e) => {
        if (!gesture || e.pointerId !== gesture.id) return;
        const dx = e.clientX - gesture.x;
        if (!gesture.dragging && Math.hypot(dx, e.clientY - gesture.y) < DRAG_THRESHOLD) return;
        gesture.dragging = true;
        scrollEditor(gesture.camX - Math.round(dx / editorCellSize()) - editorCamX);
    });
    editorCanvas.addEventListener('pointerup', (e) => {
        if (!gesture || e.pointerId !== gesture.id) return;
        const { dragging } = gesture;
        gesture = null;
        if (dragging) saveEditorDraft();
        else editorTap(e.clientX, e.clientY);
    });
    editorCanvas.addEventListener('pointercancel', () => { gesture = null; });
    editorCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (delta) scrollEditor(Math.sign(delta) * 2);
    }, { passive: false });
    document.getElementById('editorLevelName').addEventListener('change', saveEditorDraft);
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
        objects: JSON.parse(JSON.stringify(editorObjects))
    };
}

function testEditorLevel() {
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
    undoStack = [];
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
    selectedEditorTool = 'neon_orb_glow';
    renderEditorPalette();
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
