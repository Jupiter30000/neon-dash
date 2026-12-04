import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = n => fs.readFileSync(new URL(`../src/js/${n}.js`, import.meta.url), 'utf8').replace("'use strict';", '');

// Редактор без браузера: элементы-заглушки без querySelectorAll, поэтому интерфейс не перерисовывается
function loadEditor() {
    const elements = new Map();
    const element = id => {
        if (!elements.has(id)) elements.set(id, { id, value: '', textContent: '', dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } });
        return elements.get(id);
    };
    const storage = new Map();
    const context = vm.createContext({
        document: { getElementById: id => (id === 'editorPalette' || id === 'miniPaintCanvas' ? null : element(id)), querySelector: () => null },
        window: { addEventListener() {}, confirm: () => true, prompt: () => '3' },
        localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) },
        ResizeObserver: class { observe() {} },
        requestAnimationFrame() {}, cancelAnimationFrame() {},
        TextEncoder, TextDecoder, CompressionStream, DecompressionStream, Blob, Response, btoa, atob
    });
    const prelude = `
        const canvasStub = { width: 720, height: 360, parentElement: {}, addEventListener() {} };
        const editorCanvas = null, ectx = null;
        const userStats = { nickname: 'T', unlockedSkins: [] }; let gameState = 'MENU', savedCustomLevels = [];
        const showToast = () => {}; const readStored = k => JSON.parse(localStorage.getItem(k) || 'null'); const playSfx = () => {};`;
    const editor = read('editor').replace(/editorCanvas\.width/g, 'canvasStub.width').replace(/editorCanvas\.height/g, 'canvasStub.height');
    const api = `
        globalThis.run = code => eval(code);`;
    const code = [prelude, read('level-format'), read('objects'), read('physics'), editor, read('skins'), api].join('\n')
        .replace("if (typeof module !== 'undefined') module.exports = LevelFormat;", '');
    vm.runInContext(`(() => {${code}})();`, context);
    const run = code => context.run(code);
    // Объекты из чужого realm переводим в обычные, чтобы deepEqual сравнивал значения
    const json = code => JSON.parse(run(`JSON.stringify(${code})`));
    const reset = objects => run(`editorObjects = ${JSON.stringify(objects)}; resetEditorHistory(); editorMode = 'select'; editorClipboard = []; editorCamX = 0; editorHover = null;`);
    return { run, json, reset, context };
}

const E = loadEditor();
const block = (x, y, extra = {}) => ({ x, y, type: 'block_dark_neon', ...extra });
const positions = () => E.json('editorObjects.map(o => [o.x, o.y])');

test('стрелки двигают выделенное, не выходят за поле, серия отменяется одним шагом', () => {
    E.reset([block(3, 0), block(4, 1)]);
    E.run('selectAllEditor(); editorArrowStep(1, 0); editorArrowStep(0, 1, false); editorArrowStep(1, 0, true)');
    assert.deepEqual(positions(), [[9, 1], [10, 2]]);
    E.run('editorArrowStep(0, -1, true)');
    assert.deepEqual(positions(), [[9, 0], [10, 1]]);
    E.run('undoEditor()');
    assert.deepEqual(positions(), [[3, 0], [4, 1]]);
    assert.equal(E.run('editorSelection.size'), 2);
    E.run('redoEditor()');
    assert.deepEqual(positions(), [[9, 0], [10, 1]]);
});

test('без выделения стрелки листают уровень, а не меняют его', () => {
    E.reset([block(3, 0)]);
    E.run('editorArrowStep(1, 0, true)');
    assert.equal(E.run('editorCamX'), 5);
    assert.deepEqual(positions(), [[3, 0]]);
});

test('удаление, дублирование, копирование и вставка', () => {
    E.reset([block(3, 0), block(4, 0)]);
    E.run('selectAllEditor(); duplicateEditorSelection()');
    assert.deepEqual(positions(), [[3, 0], [4, 0], [5, 0], [6, 0]]);
    E.run('deleteEditorSelection()');
    assert.equal(positions().length, 2);
    E.run('selectAllEditor(); copyEditorSelection(); pasteEditorClipboard()');
    assert.equal(positions().length, 4);
    E.run('selectAllEditor(); cutEditorSelection()');
    assert.equal(positions().length, 0);
    E.run('undoEditor()');
    assert.equal(positions().length, 4);
});

test('копия механизма получает свою группу, копия одного объекта остаётся в старой', () => {
    const trigger = { x: 1, y: 5, type: 'trig_move', target: 1, dx: 0, dy: 2, dur: 1, ease: 'linear' };
    E.reset([trigger, block(5, 0, { group: 1 })]);
    E.run('selectAllEditor(); duplicateEditorSelection()');
    const all = E.json('editorObjects');
    assert.deepEqual(all.slice(2).map(o => o.target ?? o.group), [2, 2]);
    assert.equal(all[0].target, 1);
    E.run('editorSelection = new Set([editorObjects[1]]); duplicateEditorSelection()');
    assert.equal(E.json('editorObjects').at(-1).group, 1);
});

test('готовые и свои заготовки вставляются с незанятыми группами', () => {
    E.reset([block(0, 0, { group: 1 })]);
    const count = E.run('BUILTIN_PREFABS.length');
    assert.ok(count >= 6);
    for (let i = 0; i < count; i++) E.run(`insertBuiltinPrefab(${i})`);
    const lift = E.json('[...editorSelection]');
    const trigger = lift.find(o => o.type === 'trig_move');
    // Группа вставленной заготовки не должна пересекаться с уже занятыми
    const others = () => E.json('editorObjects.filter(o => !editorSelection.has(o))').map(o => o.group).filter(Boolean);
    assert.ok(trigger.target > 1 && !others().includes(trigger.target));
    assert.equal(lift.filter(o => o.group === trigger.target).length, 4);
    E.run('saveEditorPrefab(); insertEditorPrefab(0)');
    const copy = E.json('[...editorSelection]').find(o => o.type === 'trig_move');
    assert.ok(copy.target !== trigger.target && !others().includes(copy.target));
    E.run('LevelFormat.validate(buildCurrentEditorLevelObj())');
});

test('отражение и поворот обратимы и не выводят объекты за поле', () => {
    const start = [block(10, 9), block(11, 9), block(12, 9), { x: 10, y: 10, type: 'spike' }];
    E.reset(start);
    E.run("selectAllEditor(); flipEditorSelection('x'); flipEditorSelection('x'); flipEditorSelection('y')");
    assert.equal(E.json('editorObjects[3]').type, 'spike_down');
    E.run("flipEditorSelection('y')");
    assert.deepEqual(E.json('editorObjects'), start);
    E.run('rotateEditorSelection()');
    assert.ok(positions().every(([, y]) => y >= 0 && y <= 11));
    E.run('rotateEditorSelection(); rotateEditorSelection(); rotateEditorSelection()');
    assert.equal(new Set(positions().map(String)).size, 4);
});

test('скрытые и закрытые слои нельзя выделить, сдвинуть и удалить', () => {
    E.reset([block(1, 0), block(2, 0, { layer: 3 })]);
    E.run('toggleLayerLocked(3); selectAllEditor(); editorArrowStep(0, 1); deleteEditorSelection()');
    assert.deepEqual(E.json('editorObjects'), [block(2, 0, { layer: 3 })]);
    E.run('toggleLayerLocked(3); toggleLayerHidden(3); selectAllEditor()');
    assert.equal(E.run('editorSelection.size'), 0);
    E.run('showAllLayers()');
});

test('параметры каждого объекта из OBJECT_META переживают код уровня', async () => {
    const types = E.json("Object.keys(OBJECT_META).filter(t => LevelFormat.TYPES.includes(t))");
    assert.ok(types.filter(t => t.startsWith('trig_')).length >= 15);
    const objects = types.map((type, i) => ({ x: i, y: 1, type, group: 1 + i % 99, layer: 1 + i % 9, ...E.json(`editorParamDefaults('${type}')`) }));
    E.reset(objects);
    E.run('globalThis.pending = LevelFormat.encode(buildCurrentEditorLevelObj()).then(LevelFormat.decode).then(l => JSON.stringify(l.objects))');
    assert.deepEqual(JSON.parse(await E.context.pending), objects);
});

test('палитра содержит все типы с описанием, каждый параметр получает поле', () => {
    const listed = new Set(E.json('editorPaletteSections().flatMap(s => s[2].map(t => t[0]))'));
    for (const type of E.json('Object.keys(OBJECT_META)')) {
        assert.ok(listed.has(type), type);
        for (const name of E.json(`editorParamNames('${type}')`)) {
            const html = E.run(`editorParamField('${type}', '${name}')`);
            assert.ok(html.includes(`ed_${name}_num`), `${type}.${name}`);
        }
    }
});

test('незнакомые параметры тоже получают подходящие поля', () => {
    E.run("OBJECT_META.trig_shake.params.push('axis', 'note'); OBJECT_META.trig_shake.ranges.axis = ['x', 'y']; OBJECT_META.trig_shake.defaults.note = 'abc'");
    assert.match(E.run("editorParamField('trig_shake', 'axis')"), /<select/);
    assert.match(E.run("editorParamField('trig_shake', 'note')"), /type="text"/);
    E.reset([{ x: 1, y: 1, type: 'trig_shake' }]);
    E.run("selectAllEditor(); setEditorParamValue('axis', 'y'); setEditorParamValue('axis', 'z'); setEditorParamValue('value', 999)");
    assert.equal(E.json('editorObjects[0]').axis, 'y');
    assert.equal(E.json('editorObjects[0]').value, 20);
});

test('иконок хватает, они рисуются, у пауков разные тела и две фазы шага', () => {
    const counts = E.json('ALL_SKINS.reduce((n, s) => ({ ...n, [s.cat]: (n[s.cat] || 0) + 1 }), {})');
    for (const cat of ['ship', 'ball', 'ufo', 'wave', 'spider']) assert.ok(counts[cat] >= 40, `${cat}: ${counts[cat]}`);
    assert.equal(E.run('SKIN_BY_ID.size'), E.run('ALL_SKINS.length'));
    // Холст, записывающий геометрию: одинаковые записи означали бы одинаковые иконки
    E.run(`globalThis.shot = (draw, id, frame) => {
        const log = [];
        const g = new Proxy({}, { get: (_, k) => (...a) => (log.push(k + a.map(v => typeof v === 'number' ? v.toFixed(2) : v).join()), g), set: (_, k, v) => (log.push(k + v), true) });
        draw(g, 20, id, '#0ff', '#f0f', frame);
        return log.join(';');
    }`);
    const draws = { ship: 'drawShipSkin', ball: 'drawBallSkin', ufo: 'drawUfoSkin', wave: 'drawWaveSkin', spider: 'drawSpiderSkin' };
    for (const [cat, fn] of Object.entries(draws)) {
        const shots = E.json(`ALL_SKINS.filter(s => s.cat === '${cat}').map(s => globalThis.shot(${fn}, s.id, 0))`);
        assert.equal(new Set(shots).size, shots.length, cat);
    }
    assert.ok(E.json("ALL_SKINS.filter(s => s.cat === 'spider').every(s => globalThis.shot(drawSpiderSkin, s.id, 0) !== globalThis.shot(drawSpiderSkin, s.id, 1))"));
    assert.equal(E.run('new Set(SHIP_UNIQUE.map(s => JSON.stringify(s[3]))).size'), E.run('SHIP_UNIQUE.length'));
});

test('в редакторе, гараже и иконках нет эмодзи и встроенных обработчиков', () => {
    const entry = ['../src/index.html', '../src/запускатель.html'].map(f => new URL(f, import.meta.url)).find(f => fs.existsSync(f));
    const html = fs.readFileSync(entry, 'utf8');
    const region = html.slice(html.indexOf('id="editorScreen"'), html.indexOf('id="megaHackModal"'));
    for (const text of [region, read('editor'), read('skins'), read('garage')]) {
        assert.doesNotMatch(text, /\p{Extended_Pictographic}/u);
        assert.doesNotMatch(text, /\son(click|input|change|pointerdown)=/);
    }
    // Каждая кнопка редактора ведёт на существующую функцию
    for (const [, name] of (region + read('editor')).matchAll(/data-(?:click|input|change)="([A-Za-z]+)"/g)) {
        assert.ok(name === 'closeModal' || name === 'openTriggerGuideModal' || E.run(`typeof ${name}`) === 'function', name);
    }
});

test('цвет: канал и прямой цвет на выделенном, детали нет у декора, отмена возвращает и каналы', () => {
    E.reset([block(3, 0), { x: 5, y: 3, type: 'deco_bar', w: 3, color: '#22d3ee' }, { x: 8, y: 0, type: 'trig_flash' }]);
    E.run('editorColors = {}; selectAllEditor(); editorColorPart = "base"; addEditorChannel(); applyEditorColor(editorChannel)');
    assert.deepEqual(E.json('editorObjects.map(o => o.base ?? null)'), [1, 1, null]);
    assert.equal(E.run('editorObjects[1].color'), undefined);
    E.run('editorColorPart = "detail"; applyEditorColor("#FF0000")');
    assert.deepEqual(E.json('editorObjects.map(o => o.detail ?? null)'), ['#ff0000', null, null]);
    E.run('setChannelColor("#123456")');
    assert.equal(E.run('editorColors[1].color'), '#123456');
    E.run('undoEditor()');
    assert.notEqual(E.run('editorColors[1].color'), '#123456');
    E.run('undoEditor(); undoEditor(); undoEditor()');
    assert.deepEqual(E.json('[editorColors, editorObjects.map(o => o.base ?? null), editorObjects[1].color]'), [{}, [null, null, null], '#22d3ee']);
});

test('цвет: копирование и вставка, каналы переживают черновик, уровень и заготовку с занятым номером', () => {
    E.reset([block(3, 0, { base: 1, detail: '#00ff00' }), block(6, 0)]);
    E.run('editorColors = { 1: { color: "#111111", name: "A" } }; editorSelection = new Set([editorObjects[0]]); copyEditorColor(); editorSelection = new Set([editorObjects[1]]); pasteEditorColor()');
    assert.deepEqual(E.json('[editorObjects[1].base, editorObjects[1].detail]'), [1, '#00ff00']);
    assert.deepEqual(E.json('buildCurrentEditorLevelObj().colors'), { 1: { color: '#111111', name: 'A' } });
    E.run('saveEditorDraft(); editorColors = {}; editorObjects = []; loadEditorDraft()');
    assert.equal(E.run('editorColors[1].color'), '#111111');
    E.run('selectAllEditor(); copyEditorSelection(); editorColors = { 1: { color: "#999999" } }; pasteEditorClipboard()');
    assert.equal(E.run('editorColors[1].color'), '#999999');
    assert.deepEqual(E.json('[...editorSelection].map(o => o.base)'), [2, 2]);
    assert.equal(E.run('editorColors[2].color'), '#111111');
});

test('поворот объектов: на 45 и 90 градусов, зеркала, отмена; триггеры не крутятся', () => {
    E.reset([{ x: 3, y: 0, type: 'spike' }, { x: 5, y: 0, type: 'trig_flash' }]);
    E.run('selectAllEditor(); turnEditorObjects(90); turnEditorObjects(45)');
    assert.deepEqual(E.json('editorObjects.map(o => o.rot ?? 0)'), [135, 0]);
    E.run('flipEditorObjects("x")');
    assert.deepEqual(E.json('[editorObjects[0].rot, editorObjects[0].flipX]'), [225, true]);
    E.run('flipEditorObjects("x"); turnEditorObjects(-45); turnEditorObjects(-90)');
    assert.deepEqual(E.json('editorObjects[0]'), { x: 3, y: 0, type: 'spike' });
    E.run('undoEditor()');
    assert.equal(E.run('editorObjects[0].rot'), 90);
    E.run('resetEditorOrientation()');
    assert.equal(E.run('editorObjects[0].rot'), undefined);
});
