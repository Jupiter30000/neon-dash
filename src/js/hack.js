'use strict';
// =========================================================
// MEGA HACK: меню, настройки и всё, что меняет или показывает игру.
// Всё, что даёт преимущество, помечает попытку как читерскую (runUsedCheats).
// =========================================================
const MH_TABS = [['player', 'Игрок'], ['bot', 'Бот'], ['practice', 'Практика'], ['view', 'Вид'], ['info', 'Инфо'], ['game', 'Игра'], ['editor', 'Редактор']];

const mhToggle = (key, label, extra = {}) => ({ type: 'toggle', key, label, def: false, ...extra });
const mhRange = (key, label, min, max, step, def, unit, extra = {}) => ({ type: 'range', key, label, min, max, step, def, unit, ...extra });
const mhSelect = (key, label, options, def) => ({ type: 'select', key, label, options, def });
const mhButtons = (...list) => ({ type: 'buttons', list });
const mhNote = text => ({ type: 'note', text });
const mhStatus = id => ({ type: 'status', id });

// cheat: настройка даёт преимущество, награды за такую попытку не начисляются
const MH_MENU = {
    player: [
        mhToggle('noclip', 'Noclip (бессмертие)', { cheat: true }),
        mhToggle('noclipTint', 'Красная рамка при касании в noclip', { def: true }),
        mhRange('noclipLimit', 'Noclip: гибель при точности ниже (0 = выкл.)', 0, 100, 1, 0, '%'),
        mhRange('gravityMul', 'Гравитация (куб, шар, UFO, паук, корабль)', 0.6, 1.6, 0.05, 1, 'x', { cheat: true }),
        mhRange('jumpMul', 'Сила прыжков, орбов и батутов', 0.75, 1.35, 0.05, 1, 'x', { cheat: true }),
        mhToggle('autoClick', 'Автокликер, пока кнопка зажата', { cheat: true }),
        mhRange('autoClickCps', 'Частота автокликера', 4, 30, 1, 12, ' кл/с'),
        mhToggle('instantRespawn', 'Мгновенное возрождение'),
        mhToggle('pauseOnDeath', 'Пауза после смерти'),
        mhSelect('restartKey', 'Клавиша рестарта', [['KeyR', 'R'], ['Backspace', 'Backspace'], ['KeyQ', 'Q'], ['Enter', 'Enter']], 'KeyR')
    ],
    bot: [
        mhToggle('botEnabled', 'Бот проходит уровень', { cheat: true, persist: false }),
        mhToggle('botCoins', 'Собирать секретные монеты', { def: true }),
        mhToggle('botShowPath', 'Рисовать запланированный путь', { def: true }),
        mhRange('botHorizon', 'Насколько вперёд планировать', 1, 12, 0.5, 6, ' с'),
        mhStatus('mhBotStatus'),
        mhNote('Бот ищет путь на настоящей физике игры и перепланирует, если мир изменился. В трудных местах игра замирает, пока он думает. Пока он включён, ваши нажатия не учитываются.')
    ],
    practice: [
        mhToggle('practice', 'Режим практики', { cheat: true, persist: false }),
        mhToggle('autoCheckpoints', 'Автоматические чекпоинты', { def: true }),
        mhRange('autoCheckpointSec', 'Интервал авточекпоинтов', 0.5, 8, 0.5, 2, ' с'),
        mhButtons(['placeCheckpoint', 'Поставить чекпоинт (Z)'], ['removeCheckpoint', 'Удалить последний (X)'], ['clearCheckpoints', 'Удалить все']),
        mhButtons(['startHere', 'Стартпозиция здесь'], ['startClear', 'Убрать стартпозицию']),
        mhRange('startPercent', 'Стартпозиция по проценту уровня', 0, 99, 1, 50, '%', { persist: false }),
        mhButtons(['startPercent', 'Начать с этого процента']),
        mhStatus('mhPracticeStatus')
    ],
    view: [
        mhToggle('showHitboxes', 'Хитбоксы (зоны для центра игрока)'),
        mhToggle('hitboxesOnDeath', 'Хитбоксы в момент смерти'),
        mhToggle('trajectory', 'Прогноз траектории: зажать / отпустить', { cheat: true }),
        mhRange('trajectoryFrames', 'Длина прогноза', 20, 150, 10, 60, ' кадр.'),
        mhToggle('showTrail', 'Пройденный путь'),
        mhToggle('showGrid', 'Сетка клеток с номерами'),
        mhToggle('deathMarks', 'Отметки мест гибели'),
        mhToggle('layoutMode', 'Layout mode: только препятствия'),
        mhToggle('hideHud', 'Скрыть игровой HUD'),
        mhToggle('zoomLock', 'Свой масштаб камеры (без zoom-триггеров)'),
        mhRange('cameraZoom', 'Масштаб камеры', 0.7, 1.4, 0.05, 1, 'x'),
        mhToggle('noShake', 'Без тряски камеры'),
        mhToggle('noFlash', 'Без вспышек'),
        mhToggle('noParticles', 'Без частиц'),
        mhToggle('bgOff', 'Без фоновых декораций'),
        mhToggle('noSnow', 'Без снега и осадков')
    ],
    info: [
        mhToggle('showFps', 'FPS'),
        mhToggle('showCps', 'Клики в секунду (CPS)'),
        mhToggle('showAttempts', 'Номер попытки'),
        mhToggle('showPercent', 'Точный прогресс в процентах'),
        mhToggle('showBest', 'Лучший результат уровня'),
        mhToggle('showTime', 'Время попытки'),
        mhToggle('showLastDeath', 'Где была прошлая гибель'),
        mhToggle('showPos', 'Позиция, скорость и режим'),
        mhToggle('showAccuracy', 'Точность и смерти noclip', { def: true }),
        mhToggle('showCheatState', 'Индикатор читов'),
        mhStatus('mhLevelStatus')
    ],
    game: [
        mhRange('speed', 'Speedhack (скорость игры)', 0.1, 3, 0.05, 1, 'x', { cheat: true }),
        mhButtons(['speed25', '0.25x'], ['speed50', '0.5x'], ['speed100', '1x'], ['speed150', '1.5x'], ['speed200', '2x']),
        mhToggle('frameStepper', 'Покадровый режим', { cheat: true, persist: false }),
        mhButtons(['stepBack', 'Кадр назад (V)'], ['stepForward', 'Кадр вперёд (C)']),
        mhToggle('loopLevel', 'Начинать уровень заново после прохождения'),
        mhToggle('macroPlay', 'Макрос: повторять записанное прохождение', { cheat: true, persist: false }),
        mhNote('Макрос записывается сам: нажатия самой дальней попытки от старта уровня. Чекпоинты и стартпозиция в запись не входят.'),
        mhButtons(['macroForget', 'Забыть макрос этого уровня']),
        mhStatus('mhMacroStatus'),
        mhToggle('noPauseOnBlur', 'Не ставить паузу при потере фокуса'),
        mhToggle('liveMenu', 'Игра не останавливается под этим меню'),
        mhToggle('noSfx', 'Без звуковых эффектов'),
        mhToggle('autoSave', 'Автосохранение настроек Mega Hack', { def: true }),
        mhButtons(['saveNow', 'Сохранить сейчас'], ['resetAll', 'Сбросить настройки'], ['clearStats', 'Очистить статистику уровней']),
        mhNote('Tab: открыть и закрыть меню. P: пауза. Esc: закрыть окно. Z и X: чекпоинты в практике. C и V: кадр вперёд и назад.')
    ],
    editor: [
        mhNote('Действия с уровнем, который сейчас в редакторе.'),
        mhButtons(['editorVerify', 'Проверить проходимость ботом'], ['editorSpot', 'Показать место, где бот застрял']),
        mhStatus('mhEditorStatus'),
        mhButtons(['editorTestHere', 'Тест с места, видимого в редакторе'], ['editorBackHere', 'Из теста в редактор к этому месту'])
    ]
};

const MH_SETTINGS = Object.values(MH_MENU).flat().filter(d => d.key);
const MH_STORE = 'nd22_mh';
const MH_LEVELS_STORE = 'nd22_mh_levels';
const MH_HISTORY = 900;
const MH_MACRO_STORE = 'nd22_mh_macros';

const Hack = (() => {
    const rawStep = stepEntityPhysics;
    const rawPress = handleActionPress;
    const rawLaunch = launchLevel;
    const rawSfx = playSfx;
    const rawDraw = typeof drawWorldObject === 'function' ? drawWorldObject : null;

    let tab = 'player';
    let levelStats = {};
    let checkpoints = [];
    let pending = null;       // авточекпоинт, который ещё должен «выжить»
    let sinceCheckpoint = 0;
    let startPos = null;
    let history = [];
    let trail = [];
    const deathMarks = new Map();
    const noclip = { frames: 0, hits: 0, deaths: 0, touching: false };
    let attempt = 0;
    let attemptSteps = 0;
    let autoPhase = 0;
    let clicks = [];
    const fps = { value: 0, frames: 0, since: 0 };
    let lastUi = 0;
    let previewCache = null;
    let prevFocus = null;
    let macros = {};          // { уровень: { x, steps: 'по символу на шаг физики' } }
    let tape = null;          // запись текущей попытки от старта
    let presses = 0;          // нажатия, случившиеся после прошлого шага
    let check = null;         // проверка уровня редактора: { text, spot }
    let checkRun = 0;
    let lastDeath = null;

    const $ = id => document.getElementById(id);
    // У всех уровней по ссылке один id: различаем их по названию и длине
    const levelKey = lvl => String(!lvl.id || lvl.id === 'shared' ? `${lvl.id || ''}${lvl.name}:${lvl.length}` : lvl.id);
    const percent = () => activeLevel && player ? Math.min(100, Math.max(0, player.x / activeLevel.length * 100)) : 0;
    const accuracy = () => noclip.frames ? 100 * (1 - noclip.hits / noclip.frames) : 100;
    const playing = () => gameState === 'PLAYING' && !!activeLevel && !!player;

    function record() {
        const key = levelKey(activeLevel);
        return levelStats[key] || (levelStats[key] = { attempts: 0, best: 0, cheatBest: 0 });
    }

    function store(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
    }

    function stored(key) {
        try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
    }

    // ---------- Настройки ----------
    function saveSettings(force) {
        const data = {};
        if (mhState.autoSave || force) {
            for (const d of MH_SETTINGS) if (d.persist !== false) data[d.key] = mhState[d.key];
        } else {
            data.autoSave = false;
        }
        return store(MH_STORE, data);
    }

    function loadSettings() {
        const saved = stored(MH_STORE) || {};
        for (const d of MH_SETTINGS) {
            let value = d.def;
            const v = saved[d.key];
            if (d.persist !== false && v !== undefined) {
                if (d.type === 'toggle' && typeof v === 'boolean') value = v;
                else if (d.type === 'range' && Number.isFinite(v)) value = Math.min(d.max, Math.max(d.min, v));
                else if (d.type === 'select' && d.options.some(o => o[0] === v)) value = v;
            }
            mhState[d.key] = value;
        }
        mhState.noBackground = mhState.bgOff || mhState.layoutMode;
        const levels = stored(MH_LEVELS_STORE);
        levelStats = levels && typeof levels === 'object' ? levels : {};
        const saved2 = stored(MH_MACRO_STORE);
        macros = saved2 && typeof saved2 === 'object' ? saved2 : {};
    }

    function altersPlay() {
        return mhState.noclip || mhState.botEnabled || mhState.frameStepper || mhState.practice || mhState.autoClick
            || mhState.macroPlay || mhState.trajectory || mhState.speed !== 1 || mhState.gravityMul !== 1 || mhState.jumpMul !== 1
            || (mhState.zoomLock && mhState.cameraZoom < 1);
    }

    function setValue(key, value) {
        const was = mhState[key];
        mhState[key] = value;
        if (key === 'botEnabled' && was !== value) {
            releaseAllInput();
            Bot.reset();
            updateHudCounters();
        }
        if (key === 'botCoins') Bot.reset();
        if (key === 'macroPlay' && was !== value) {
            releaseAllInput();
            isHoldingInput = false;
            dashActive = false;
            tape = null;
            if (value) {
                if (mhState.botEnabled) setValue('botEnabled', false);
                // Повтор имеет смысл только с самого начала
                if (playing()) {
                    if (macroFor()) { clearCheckpoints(); startPos = null; launchLevel(activeLevel); }
                    else showToast('Для этого уровня макрос ещё не записан');
                }
            }
        }
        if (key === 'botEnabled' && value && mhState.macroPlay) setValue('macroPlay', false);
        if (key === 'gravityMul' || key === 'jumpMul') Bot.reset();
        if (key === 'practice' && !value) clearCheckpoints();
        if (key === 'practice' && value) sinceCheckpoint = 0;
        if (key === 'frameStepper') { history = []; mhState.stepRequested = false; }
        if (key === 'noclip') resetNoclip();
        if (key === 'zoomLock' && !value) camZoom = 1;
        if (key === 'bgOff' || key === 'layoutMode') mhState.noBackground = mhState.bgOff || mhState.layoutMode;
        previewCache = null;
        saveSettings();
        refreshMenu();
    }

    // ---------- Снимки состояния: чекпоинты, стартпозиция, кадр назад ----------
    function snapshot() {
        const used = new Set();
        activeLevel.objects.forEach((o, i) => { if (o.used) used.add(i); });
        return { ent: Bot.cloneEntity(player), dash: dashActive, hold: isHoldingInput, used, accent: neonAccent, zoom: camZoom, steps: attemptSteps };
    }

    function restore(s) {
        player = Bot.cloneEntity(s.ent);
        player.dead = false;
        delete player.deathHandled;
        player.prevX = player.x;
        player.prevY = player.y;
        dashActive = s.dash;
        // У бота кнопка продолжается с того же положения, у игрока — по тому, держит ли он её сейчас
        isHoldingInput = mhState.botEnabled ? !!s.hold : heldSources.size > 0;
        activeLevel.objects.forEach((o, i) => { o.used = s.used.has(i); });
        neonAccent = s.accent;
        camZoom = s.zoom;
        attemptSteps = s.steps;
        deathRespawnTimer = 0;
        camShake = 0;
        screenFlash = 0;
        particles.length = 0;
        previewCache = null;
    }

    function clearCheckpoints() {
        checkpoints = [];
        pending = null;
        sinceCheckpoint = 0;
    }

    function placeCheckpoint() {
        if (!playing() || player.dead) return false;
        if (!mhState.practice) setValue('practice', true);
        checkpoints.push(snapshot());
        if (checkpoints.length > 200) checkpoints.shift();
        pending = null;
        sinceCheckpoint = 0;
        runUsedCheats = true;
        refreshMenu();
        return true;
    }

    function removeCheckpoint() {
        pending = null;
        sinceCheckpoint = 0;
        const removed = checkpoints.pop();
        refreshMenu();
        return !!removed;
    }

    // Стартпозиция по проценту: режим, скорость, гравитацию и ход времени берём из порталов и триггеров,
    // через которые игрок прошёл бы по дороге
    function entityAt(x) {
        const ent = createFreshEntity();
        const passed = activeLevel.objects.filter(o => o.x < x && (/^(portal_|speed_|grav_|size_)/.test(o.type) || PLAY_TRIGGERS.includes(o.type))).sort((a, b) => a.x - b.x);
        let at = 0, t = 0;
        Bot.sandbox(() => {
            for (const o of passed) {
                t += (o.x - at) / (10.8 * ent.speedMult);
                at = o.x;
                if (o.type.startsWith('trig_')) {
                    applyPlayTrigger(ent, o);
                    continue;
                }
                const probe = Bot.cloneEntity(ent);
                Object.assign(probe, { x: o.x - 0.2, y: o.y, vy: 0, t });
                player = probe;
                dashActive = false;
                rawStep(probe, FIXED_DT, false, true);
                for (const key in probe) {
                    if (!['x', 'y', 'vy', 't', 'rot', 'onGround', 'dead', 'trail'].includes(key)) ent[key] = probe[key];
                }
            }
        });
        t += (x - at) / (10.8 * ent.speedMult);
        const flying = ent.mode === 'ship' || ent.mode === 'wave' || ent.mode === 'ufo';
        Object.assign(ent, { x, vy: 0, t, onGround: !flying });
        const heights = flying ? [4, 3, 5, 2, 6] : ent.grav < 0 ? [8, 7, 6, 5, 4, 3, 2] : [0, 1, 2, 3, 4, 5, 6];
        ent.y = heights.find(y => Bot.sandbox(() => {
            const probe = Bot.cloneEntity({ ...ent, y });
            player = probe;
            dashActive = false;
            for (let i = 0; i < 12 && !probe.dead; i++) rawStep(probe, FIXED_DT, false, true);
            return !probe.dead;
        })) ?? heights[0];
        return ent;
    }

    function startAtPercent() {
        if (!playing()) return showToast('Сначала запустите уровень');
        startAt(activeLevel.length * mhState.startPercent / 100, `Стартпозиция: ${mhState.startPercent}%`);
    }

    // Ставит стартпозицию в клетке x и перезапускает уровень с неё
    function startAt(x, message) {
        const before = type => activeLevel.objects.filter(o => o.type === type && !o.target && o.x < x).sort((a, b) => a.x - b.x).pop();
        // Цветовой триггер с группой красит только её, а не весь уровень
        const color = before('trig_color'), zoom = before('trig_zoom');
        startPos = {
            ent: entityAt(x), dash: false, hold: false, used: new Set(), accent: color?.color || neonAccent, zoom: zoom?.value || zoom?.zoom || 1,
            steps: Math.round(x / 10.8 * 60)
        };
        clearCheckpoints();
        launchLevel(activeLevel);
        showToast(message);
    }

    function stepBack() {
        if (!playing()) return false;
        if (!mhState.frameStepper) {
            setValue('frameStepper', true);
            showToast('Покадровый режим включён: шаги назад копятся с этого момента');
            return false;
        }
        // После смерти верхний снимок и есть «кадр назад»
        if (!player.dead && history.length > 1) history.pop();
        else if (!player.dead || !history.length) return false;
        restore(history[history.length - 1]);
        runUsedCheats = true;
        return true;
    }

    function stepForward() {
        if (!playing() || paused) return;
        if (!mhState.frameStepper) setValue('frameStepper', true);
        physicsStep();
        updateProgress();
    }

    function resetNoclip() {
        Object.assign(noclip, { frames: 0, hits: 0, deaths: 0, touching: false });
    }

    // ---------- Макрос: запись и повтор нажатий ----------
    // Шаг физики кодируется символом: бит 0 — кнопка зажата, остальное — число нажатий перед шагом
    const macroKey = () => `${levelKey(activeLevel)}|${activeLevel.length}|${activeLevel.objects.length}`;
    const macroFor = () => (playing() ? macros[macroKey()] : null);

    function playMacro() {
        const m = macroFor();
        if (!m) return; // записи для этого уровня нет: играет человек
        const code = m.steps.charCodeAt(attemptSteps) - 48;
        if (!(code >= 0)) {
            isHoldingInput = false;
            dashActive = false;
            return;
        }
        const hold = !!(code & 1);
        for (let i = code >> 1; i > 0; i--) {
            isHoldingInput = true;
            handleActionPress(true);
            countClick();
        }
        isHoldingInput = hold;
        if (!hold) dashActive = false;
    }

    function recordStep() {
        const n = Math.min(3, presses);
        presses = 0;
        if (tape && tape.length === attemptSteps) tape.push(String.fromCharCode(48 + n * 2 + (isHoldingInput ? 1 : 0)));
        else tape = null;
    }

    // Сохраняется только попытка, которая зашла дальше уже записанной
    function keepMacro() {
        if (!tape || !tape.length || mhState.macroPlay || mhState.practice || startPos || mhState.noclip
            || mhState.gravityMul !== 1 || mhState.jumpMul !== 1) return;
        const key = macroKey();
        if (player.x <= (macros[key]?.x || 0)) return;
        delete macros[key];
        macros[key] = { x: player.x, steps: tape.join('') };
        const keys = Object.keys(macros);
        while (keys.length > 12) delete macros[keys.shift()];
        store(MH_MACRO_STORE, macros);
    }

    // ---------- Редактор: проверка проходимости и переходы между тестом и редактором ----------
    const onEditor = () => !$('editorScreen').classList.contains('hidden');

    function editorLevel() {
        if (typeof buildCurrentEditorLevelObj !== 'function') return null;
        const level = buildCurrentEditorLevelObj();
        if (!level.objects.length) return null;
        try { LevelFormat.validate(level); } catch (e) { showToast(e.message); return null; }
        return level;
    }

    function verifyEditorLevel() {
        if (!onEditor() && !(playing() && activeLevel.fromEditor)) return showToast('Сначала откройте редактор');
        const level = editorLevel();
        if (!level) return showToast('В редакторе нет уровня для проверки');
        const advance = Bot.verifier(level, mhState.botCoins);
        const run = ++checkRun;
        const gravity = { g: mhState.gravityMul, j: mhState.jumpMul };
        check = { text: 'Проверяю уровень...', spot: null };
        refreshMenu();
        const tick = () => {
            if (run !== checkRun) return;
            // Проверка всегда идёт на обычной физике, без множителей Mega Hack
            Object.assign(gravity, { g: mhState.gravityMul, j: mhState.jumpMul });
            mhState.gravityMul = mhState.jumpMul = 1;
            let r;
            try { r = advance(12); }
            finally { mhState.gravityMul = gravity.g; mhState.jumpMul = gravity.j; }
            if (r.state === 'running') {
                check.text = `Проверяю уровень: пройдено ${r.percent}%`;
                setTimeout(tick, 4);
            } else {
                const lost = r.missedCoins.length ? ` Недостижимы монеты: ${r.missedCoins.join(', ')}.` : '';
                check = r.state === 'passable'
                    ? { text: `Уровень проходим.${lost}`, spot: null }
                    : r.state === 'blocked'
                        ? { text: `Бот не нашёл пути дальше ${r.percent}% (x = ${Math.floor(r.x)}).`, spot: r.x }
                        : { text: `Проверка слишком долгая: дошёл до ${r.percent}% (x = ${Math.floor(r.x)}).`, spot: r.x };
                showToast(check.text);
            }
            updateStatus();
        };
        setTimeout(tick, 0);
    }

    function showInEditor(x) {
        if (!onEditor()) openEditorScreen();
        jumpEditorTo('start');
        scrollEditor(Math.max(0, Math.floor(x) - 6));
        if (!$('megaHackModal').classList.contains('hidden')) toggleMenu();
    }

    function testFromEditorView() {
        if (!onEditor()) return showToast('Откройте редактор и пролистайте к нужному месту');
        // Левый край видимого поля редактора
        const x = typeof editorCamX === 'number' ? editorCamX : 0;
        if (!editorLevel()) return showToast('В редакторе нет уровня для проверки');
        testEditorLevel();
        if (!playing()) return;
        if (!$('megaHackModal').classList.contains('hidden')) toggleMenu();
        if (x > 1) startAt(Math.min(x, activeLevel.length - 5), `Тест с x = ${Math.floor(x)}`);
    }

    // ---------- Жизнь попытки ----------
    function onLaunch(restarting) {
        if (!restarting) {
            clearCheckpoints();
            startPos = null;
            attempt = 0;
            history = [];
        }
        attempt++;
        attemptSteps = 0;
        autoPhase = 0;
        trail = [];
        pending = null;
        sinceCheckpoint = 0;
        previewCache = null;
        resetNoclip();
        Bot.reset();
        presses = 0;
        record().attempts++;
        store(MH_LEVELS_STORE, levelStats);
        const from = (mhState.practice && checkpoints[checkpoints.length - 1]) || startPos;
        if (from) {
            restore(from);
            runUsedCheats = true;
        }
        tape = from ? null : [];
        if (mhState.macroPlay && macroFor()) isHoldingInput = false;
        if (mhState.zoomLock) camZoom = mhState.cameraZoom;
    }

    function noteProgress() {
        const rec = record();
        const pct = Math.floor(percent());
        const key = runUsedCheats ? 'cheatBest' : 'best';
        if (pct > rec[key]) rec[key] = pct;
    }

    function beforeStep() {
        if (startPos || altersPlay()) runUsedCheats = true;
        if (mhState.autoClick && !mhState.botEnabled && heldSources.size) {
            autoPhase = (autoPhase + FIXED_DT * mhState.autoClickCps) % 1;
            const hold = autoPhase < 0.5;
            if (hold && !isHoldingInput) {
                isHoldingInput = true;
                handleActionPress(false);
                countClick();
            } else if (!hold) {
                isHoldingInput = false;
                dashActive = false;
            }
        } else {
            autoPhase = 0;
        }
        if (mhState.macroPlay) playMacro();
        recordStep();
        if (mhState.frameStepper && !history.length) history.push(snapshot());
        if (mhState.noclip) {
            const touching = Bot.wouldDie(isHoldingInput);
            noclip.frames++;
            if (touching) {
                noclip.hits++;
                if (!noclip.touching) noclip.deaths++;
            }
            noclip.touching = touching;
        } else {
            noclip.touching = false;
        }
    }

    function afterStep() {
        attemptSteps++;
        if (mhState.zoomLock) camZoom = mhState.cameraZoom;
        if (mhState.noclip && mhState.noclipLimit > 0 && noclip.frames > 30 && accuracy() < mhState.noclipLimit) player.dead = true;
        if (player.dead) return;
        noteProgress();
        if (attemptSteps % 2 === 0) {
            trail.push({ x: player.x, y: player.y });
            if (trail.length > 4000) trail.shift();
        }
        if (mhState.practice && mhState.autoCheckpoints) {
            sinceCheckpoint += FIXED_DT;
            // Снимок становится чекпоинтом, только если после него удалось прожить ещё 0.75 с
            if (pending) {
                pending.age += FIXED_DT;
                if (pending.age >= 0.75) {
                    checkpoints.push(pending.shot);
                    if (checkpoints.length > 200) checkpoints.shift();
                    sinceCheckpoint = pending.age;
                    pending = null;
                }
            } else if (sinceCheckpoint >= mhState.autoCheckpointSec) {
                pending = { shot: snapshot(), age: 0 };
            }
        }
        if (mhState.frameStepper) {
            history.push(snapshot());
            if (history.length > MH_HISTORY) history.shift();
        }
    }

    function onDeath() {
        keepMacro();
        lastDeath = { key: levelKey(activeLevel), pct: percent() };
        noteProgress();
        store(MH_LEVELS_STORE, levelStats);
        pending = null;
        const key = levelKey(activeLevel);
        const marks = deathMarks.get(key) || [];
        marks.push({ x: player.x, y: player.y });
        if (marks.length > 200) marks.shift();
        deathMarks.set(key, marks);
        if (mhState.instantRespawn) deathRespawnTimer = 0;
        if (mhState.hitboxesOnDeath) deathRespawnTimer = 1.4;
        if (mhState.pauseOnDeath) pauseGame();
        // Бот трижды погиб от одного чекпоинта: значит, чекпоинт стоит в тупике
        if (mhState.botEnabled && Bot.onDeath(player) >= 3 && mhState.practice && checkpoints.length) {
            checkpoints.pop();
            showToast('Бот откатился на предыдущий чекпоинт');
        }
    }

    // Возвращает действие, которое нужно выполнить после завершения уровня
    function beforeComplete() {
        keepMacro();
        const again = mhState.loopLevel ? JSON.parse(JSON.stringify(activeLevel)) : null;
        noteProgress();
        store(MH_LEVELS_STORE, levelStats);
        const practice = mhState.practice;
        return () => {
            clearCheckpoints();
            startPos = null;
            if (practice) showToast('Практика пройдена: награда не начисляется');
            if (again) launchLevel(again);
        };
    }

    function countClick() {
        presses++;
        const t = performance.now();
        clicks.push(t);
        while (clicks.length && t - clicks[0] > 1000) clicks.shift();
    }

    // ---------- Каждый кадр экрана: HUD и подавление эффектов ----------
    function frame(now) {
        fps.frames++;
        if (now - fps.since >= 500) {
            fps.value = Math.round(fps.frames * 1000 / (now - fps.since));
            fps.frames = 0;
            fps.since = now;
        }
        if (mhState.noShake) camShake = 0;
        if (mhState.noFlash) screenFlash = 0;
        if (mhState.noParticles) particles.length = 0;
        if (mhState.zoomLock && playing()) camZoom = mhState.cameraZoom;
        document.body.classList.toggle('mh-hidehud', mhState.hideHud && playing());
        $('mhTint').classList.toggle('hidden', !(playing() && mhState.noclip && mhState.noclipTint && noclip.touching));
        if (now - lastUi < 100) return;
        lastUi = now;
        updateOverlay();
        if (!$('megaHackModal').classList.contains('hidden')) updateStatus();
    }

    function overlayLines() {
        const lines = [];
        if (mhState.showFps) {
            // Если сам браузер обновляет экран реже обычного, показываем это рядом: иначе похоже на лимит в игре
            const hz = Math.round(screenHz);
            lines.push(hz < 45 ? `FPS ${fps.value} (браузер обновляет экран ${hz} раз в секунду: проверьте зарядку и энергосбережение)` : `FPS ${fps.value} · экран ${hz} Гц`);
        }
        if (!playing()) return lines;
        const rec = record();
        const t = performance.now();
        if (mhState.showCps) lines.push(`CPS ${clicks.filter(c => t - c <= 1000).length}`);
        if (mhState.showAttempts) lines.push(`Попытка ${attempt} (всего ${rec.attempts})`);
        if (mhState.showPercent) lines.push(`Прогресс ${percent().toFixed(2)}%`);
        if (mhState.showBest) lines.push(`Лучший ${rec.best}% / с читами ${rec.cheatBest}%`);
        if (mhState.showTime) lines.push(`Время ${(attemptSteps / 60).toFixed(2)} с`);
        if (mhState.showLastDeath && lastDeath?.key === levelKey(activeLevel)) lines.push(`Прошлая гибель ${lastDeath.pct.toFixed(1)}%`);
        if (mhState.macroPlay) lines.push(macroFor() ? 'Макрос: повтор' : 'Макрос: записи нет');
        if (mhState.showPos) lines.push(`x ${player.x.toFixed(2)} y ${player.y.toFixed(2)} vy ${player.vy.toFixed(2)} ${player.mode}`);
        if (mhState.noclip && mhState.showAccuracy) lines.push(`Noclip: точность ${accuracy().toFixed(2)}%, смертей ${noclip.deaths}`);
        if (mhState.botEnabled) lines.push(`Бот: ${Bot.info.status}`);
        if (mhState.practice) lines.push(`Практика: чекпоинтов ${checkpoints.length}`);
        else if (startPos) lines.push('Стартпозиция активна');
        if (mhState.frameStepper) lines.push('Покадрово: C вперёд, V назад');
        if (mhState.showCheatState) lines.push(runUsedCheats || altersPlay() ? 'ЧИТЫ: без наград' : 'ЧИСТАЯ попытка');
        return lines;
    }

    function updateOverlay() {
        const box = $('mhOverlay');
        const text = overlayLines().join('\n');
        if (box.textContent !== text) box.textContent = text;
        box.classList.toggle('hidden', !text);
        box.classList.toggle('mh-dirty', playing() && mhState.showCheatState && (runUsedCheats || altersPlay()));
        $('mhPracticeBar').classList.toggle('hidden', !(playing() && mhState.practice));
    }

    function updateStatus() {
        const put = (id, text) => { const el = $(id); if (el) el.textContent = text; };
        const i = Bot.info;
        put('mhBotStatus', mhState.botEnabled
            ? `Состояние: ${i.status}. Запас плана ${(i.lead / 60).toFixed(1)} с, проверено вариантов ${i.nodes}, расчёт за кадр ${i.frameMs.toFixed(1)} мс, перепланирований ${i.replans}, тупиков ${i.failures}.`
            : 'Бот выключен.');
        const m = macroFor();
        put('mhMacroStatus', !playing() ? `Записано уровней: ${Object.keys(macros).length}.` : m ? `Запись этого уровня доходит до ${Math.floor(Math.min(100, m.x / activeLevel.length * 100))}%.` : 'Для этого уровня записи нет.');
        put('mhEditorStatus', check ? check.text : 'Проверка ещё не запускалась.');
        put('mhPracticeStatus', `Чекпоинтов: ${checkpoints.length}. Стартпозиция: ${startPos ? `x = ${startPos.ent.x.toFixed(0)}` : 'не задана'}.`);
        if (playing()) {
            const rec = record();
            put('mhLevelStatus', `${activeLevel.name}: попыток ${rec.attempts}, лучший ${rec.best}%, с читами ${rec.cheatBest}%.`);
        } else {
            put('mhLevelStatus', `Уровней со статистикой: ${Object.keys(levelStats).length}.`);
        }
    }

    // ---------- Отрисовка поверх мира ----------
    function drawZone(g, v, obj) {
        const px = x => (x - v.camX + 0.5) * v.cell;
        const py = y => v.groundY - (y + 0.5) * v.cell;
        // Выключенные триггером группы не сталкиваются, увеличенные — задевают шире
        if (obj.rig && isToggledOff(obj, player.x)) return;
        const pos = objectPosition(obj, player);
        const size = obj.rig && !obj.type.startsWith('orb_') ? groupShift(obj, player.x).scale : 1;
        const box = (w, h, color) => {
            const hw = w * size, hh = h * size;
            g.strokeStyle = color;
            g.strokeRect(px(pos.x - hw), py(pos.y + hh), hw * 2 * v.cell, hh * 2 * v.cell);
        };
        const type = obj.type;
        const outline = (points, color) => {
            g.strokeStyle = color;
            g.beginPath();
            points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](px(pos.x + x * size), py(pos.y + y * size)));
            g.closePath();
            g.stroke();
        };
        // Зона в собственных осях объекта: поворот и вращение крутят её вместе с ним
        const spin = obj.rig && obj.rig.spin.length ? groupShift(obj, player.x).spin : 0;
        const local = (x0, y0, x1, y1, color) => outline([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => orientPoint(obj, x, y, (obj.rot || 0) + spin)), color);
        if (type === 'spike' || type === 'spike_down') {
            const w = player.mini ? 0.28 : 0.36, h = player.mini ? 0.34 : 0.44;
            local(-w, -h, w, h, '#ff3b3b');
        } else if (type === 'spike_small') local(-0.3, -0.55, 0.3, 0.15, '#ff3b3b');
        else if (type === 'spike_small_down') local(-0.3, -0.15, 0.3, 0.55, '#ff3b3b');
        else if (SAW_RADIUS[type]) {
            g.strokeStyle = '#ff3b3b';
            g.beginPath();
            g.arc(px(pos.x), py(pos.y), (SAW_RADIUS[type] * size + (player.mini ? 0.18 : 0.3)) * v.cell, 0, Math.PI * 2);
            g.stroke();
        }
        else if (type === 'block_slab') {
            const slab = slabShape(obj), w = 0.42 + slab.hw, h = 0.46 + slab.hh;
            outline([[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [x + slab.ox, y + slab.oy]), '#3b82f6');
        } else if (type.startsWith('block_')) box(0.92, 0.96, '#3b82f6');
        else if (type === 'slope_45' && isTurned(obj)) {
            const shape = slopeShape(obj), sign = shape.floor ? 1 : -1, over = shape.rising ? 0.18 : 0.26;
            const edge = [[-0.92, 0], [-0.5, 0], [0.5, 1], [0.92, 1]].map(([x, p]) => [shape.rising ? x : -x, (p + over) * sign]);
            outline([...edge, [shape.rising ? 0.92 : -0.92, -0.45 * sign], [shape.rising ? -0.92 : 0.92, -0.45 * sign]], '#22c55e');
        } else if (type === 'slope_45') {
            g.strokeStyle = '#22c55e';
            g.beginPath();
            const corner = [[-0.92, -0.45], [-0.92, 0.18], [-0.5, 0.18], [0.5, 1.18], [0.92, 1.18], [0.92, -0.45]];
            corner.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](px(pos.x + x * size), py(pos.y + y * size)));
            g.closePath();
            g.stroke();
        } else if (type.startsWith('orb_')) box(1.15, 1.25, '#facc15');
        else if (type.startsWith('pad_')) local(-0.85, -1.1, 0.85, 1.1, '#e879f9');
        else if (type === 'coin') box(0.75, 0.85, '#fde68a');
        else if (/^(portal_|speed_|grav_|size_|tp_)/.test(type)) {
            g.strokeStyle = 'rgba(74, 222, 128, 0.7)';
            for (const dx of [-0.85, 0.85]) {
                g.beginPath();
                g.moveTo(px(pos.x + dx), 0);
                g.lineTo(px(pos.x + dx), v.groundY);
                g.stroke();
            }
        }
    }

    function draw(g, v) {
        if (!playing()) return;
        const px = x => (x - v.camX + 0.5) * v.cell;
        const py = y => v.groundY - (y + 0.5) * v.cell;
        const line = (points, color, width = 2) => {
            if (points.length < 2) return;
            g.strokeStyle = color;
            g.lineWidth = width;
            g.beginPath();
            points.forEach((p, i) => i ? g.lineTo(px(p.x), py(p.y)) : g.moveTo(px(p.x), py(p.y)));
            g.stroke();
        };
        const cross = (p, color, r) => {
            g.strokeStyle = color;
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(px(p.x) - r, py(p.y) - r);
            g.lineTo(px(p.x) + r, py(p.y) + r);
            g.moveTo(px(p.x) + r, py(p.y) - r);
            g.lineTo(px(p.x) - r, py(p.y) + r);
            g.stroke();
        };
        const diamond = (p, color) => {
            const x = px(p.x), y = py(p.y), r = v.cell * 0.28;
            g.fillStyle = color;
            g.strokeStyle = '#ffffff';
            g.lineWidth = 1.5;
            g.beginPath();
            g.moveTo(x, y - r * 1.4);
            g.lineTo(x + r, y);
            g.lineTo(x, y + r * 1.4);
            g.lineTo(x - r, y);
            g.closePath();
            g.fill();
            g.stroke();
        };
        const from = v.camX - 4, to = v.camX + v.W / v.cell + 6;
        const visible = p => p.x > from && p.x < to;

        g.save();
        g.shadowBlur = 0;
        if (mhState.showGrid) {
            g.strokeStyle = 'rgba(148, 163, 184, 0.35)';
            g.font = '10px ui-monospace, Menlo, monospace';
            g.lineWidth = 1;
            g.beginPath();
            for (let x = Math.floor(from); x <= to; x++) { g.moveTo(px(x - 0.5), py(-0.5)); g.lineTo(px(x - 0.5), py(8.5)); }
            for (let y = 0; y <= 9; y++) { g.moveTo(px(from), py(y - 0.5)); g.lineTo(px(to), py(y - 0.5)); }
            g.stroke();
            for (let x = Math.ceil(from / 5) * 5; x <= to; x += 5) {
                g.fillStyle = 'rgba(2, 6, 23, 0.8)';
                g.fillRect(px(x) - 11, py(-0.5) - 14, 22, 13);
                g.fillStyle = '#e2e8f0';
                g.fillText(String(x), px(x) - g.measureText(String(x)).width / 2, py(-0.5) - 4);
            }
        }
        if (mhState.showHitboxes || (mhState.hitboxesOnDeath && player.dead)) {
            g.lineWidth = 1.5;
            // Триггеры могут увести объект далеко от исходного места: видимость по текущему положению
            for (const o of activeLevel.objects) if (visible(o.group ? objectPosition(o, player) : o)) drawZone(g, v, o);
            const x = player.dead ? player.x : v.drawX ?? player.x;
            const y = player.dead ? player.y : v.drawY ?? player.y;
            g.strokeStyle = '#ffffff';
            g.setLineDash([4, 3]);
            g.strokeRect(px(x - 0.5), py(y + 0.5), v.cell, v.cell);
            g.setLineDash([]);
            g.fillStyle = player.dead ? '#ff3b3b' : '#ffffff';
            g.beginPath();
            g.arc(px(x), py(y), 4, 0, Math.PI * 2);
            g.fill();
        }
        if (mhState.showTrail) line(trail, 'rgba(250, 204, 21, 0.85)');
        if (mhState.deathMarks) for (const m of deathMarks.get(levelKey(activeLevel)) || []) if (visible(m)) cross(m, '#fb7185', 7);
        if (mhState.trajectory && !player.dead) {
            const key = `${player.x},${player.y},${player.vy},${mhState.trajectoryFrames}`;
            if (previewCache?.key !== key || previewCache.owner !== player) {
                previewCache = { key, owner: player, hold: Bot.predict(true, mhState.trajectoryFrames), free: Bot.predict(false, mhState.trajectoryFrames) };
            }
            for (const [path, color] of [[previewCache.hold, '#4ade80'], [previewCache.free, '#fb923c']]) {
                line(path.points, color);
                if (path.dead) cross(path.points[path.points.length - 1], color, 6);
            }
        }
        if (mhState.practice) checkpoints.forEach((c, i) => { if (visible(c.ent)) diamond(c.ent, i === checkpoints.length - 1 ? '#22c55e' : '#166534'); });
        if (startPos && visible(startPos.ent)) diamond(startPos.ent, '#38bdf8');
        g.restore();
    }

    // Layout mode: декор не рисуется, блоки превращаются в простые контуры
    function drawObject(g, obj, sx, sy, cell, ...rest) {
        if (mhState.layoutMode && gameState === 'PLAYING' && g.canvas.id === 'gameCanvas') {
            if (isDecoType(obj.type)) return;
            if (obj.type.startsWith('block_')) {
                g.save();
                g.fillStyle = '#1e293b';
                g.fillRect(sx, sy - cell, cell, cell);
                g.strokeStyle = '#e2e8f0';
                g.lineWidth = 1.5;
                g.strokeRect(sx + 1, sy - cell + 1, cell - 2, cell - 2);
                g.restore();
                return;
            }
        }
        return rawDraw(g, obj, sx, sy, cell, ...rest);
    }

    // ---------- Меню ----------
    function settingHtml(d) {
        if (d.type === 'note') return `<p class="sm:col-span-2 text-[11px] leading-relaxed text-slate-400 px-1">${d.text}</p>`;
        if (d.type === 'status') return `<p id="${d.id}" class="sm:col-span-2 text-[11px] leading-relaxed text-cyan-200 px-3 py-2 rounded-xl bg-slate-900/60"></p>`;
        if (d.type === 'buttons') {
            return `<div class="sm:col-span-2 flex flex-wrap gap-2">${d.list.map(([action, label]) =>
                `<button data-click="hackAction" data-args="${action}" class="mh-btn">${label}</button>`).join('')}</div>`;
        }
        const mark = d.cheat ? '<span class="mh-cheat" title="Отключает награды">чит</span>' : '';
        if (d.type === 'toggle') {
            return `<label class="mh-row cursor-pointer"><span>${d.label} ${mark}</span><input type="checkbox" id="mh_${d.key}" data-change="hackInput" data-args="${d.key}" class="mh-check"></label>`;
        }
        if (d.type === 'select') {
            return `<label class="mh-row"><span>${d.label}</span><select id="mh_${d.key}" data-change="hackInput" data-args="${d.key}" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1">${d.options.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>`;
        }
        return `<div class="mh-row sm:col-span-2 flex-col items-stretch"><div class="flex justify-between gap-2"><span>${d.label} ${mark}</span><b id="mhv_${d.key}" class="text-cyan-300 whitespace-nowrap"></b></div><input type="range" id="mh_${d.key}" min="${d.min}" max="${d.max}" step="${d.step}" data-input="hackInput" data-args="${d.key}" class="w-full"></div>`;
    }

    function buildMenu() {
        $('mhTabs').innerHTML = MH_TABS.map(([id, label]) => `<button id="mhTab_${id}" data-click="hackTab" data-args="${id}" role="tab" class="mh-tab">${label}</button>`).join('');
        $('mhBody').innerHTML = MH_TABS.map(([id]) => `<div id="mhPage_${id}" class="grid grid-cols-1 sm:grid-cols-2 gap-2">${MH_MENU[id].map(settingHtml).join('')}</div>`).join('');
        const add = (id, cls, html = '') => {
            const el = document.createElement('div');
            el.id = id;
            el.className = cls;
            el.innerHTML = html;
            document.body.appendChild(el);
        };
        add('mhTint', 'hidden mh-tint');
        add('mhOverlay', 'hidden mh-overlay');
        add('mhPracticeBar', 'hidden mh-practice', '<button data-click="hackAction" data-args="placeCheckpoint" class="mh-btn">Чекпоинт (Z)</button><button data-click="hackAction" data-args="removeCheckpoint" class="mh-btn">Убрать (X)</button>');
    }

    function refreshMenu() {
        for (const d of MH_SETTINGS) {
            const el = $(`mh_${d.key}`);
            if (!el) continue;
            if (d.type === 'toggle') el.checked = !!mhState[d.key];
            else el.value = String(mhState[d.key]);
            if (d.type === 'range') $(`mhv_${d.key}`).textContent = `${+mhState[d.key].toFixed(2)}${d.unit}`;
        }
        for (const [id] of MH_TABS) {
            $(`mhPage_${id}`).classList.toggle('hidden', id !== tab);
            $(`mhTab_${id}`).classList.toggle('mh-tab-on', id === tab);
            $(`mhTab_${id}`).setAttribute('aria-selected', String(id === tab));
        }
        $('megaHackModal').classList.toggle('mh-live', !!mhState.liveMenu);
        updateStatus();
    }

    function selectTab(id) {
        if (!MH_MENU[id]) return;
        tab = id;
        refreshMenu();
        $('mhBody').scrollTop = 0;
    }

    function input(key) {
        const d = MH_SETTINGS.find(s => s.key === key);
        const el = $(`mh_${key}`);
        if (!d || !el) return;
        setValue(key, d.type === 'toggle' ? el.checked : d.type === 'range' ? Number(el.value) : el.value);
    }

    function toggleMenu() {
        const modal = $('megaHackModal');
        const opening = modal.classList.contains('hidden');
        releaseAllInput();
        if (opening) {
            prevFocus = document.activeElement;
            modal.classList.remove('hidden');
            refreshMenu();
            // Фокус на самом окне: клавиши не уходят в поля под ним
            $('mhPanel').focus({ preventScroll: true });
        } else {
            modal.classList.add('hidden');
            document.activeElement?.blur?.();
            // Возвращаем курсор только в поле ввода: кнопка или галочка в фокусе перехватили бы пробел
            if (prevFocus?.isConnected && prevFocus.matches?.('textarea, input:not([type="checkbox"]):not([type="range"])') && prevFocus.offsetParent) prevFocus.focus();
            prevFocus = null;
        }
    }

    const ACTIONS = {
        placeCheckpoint: () => { if (!placeCheckpoint()) showToast('Чекпоинт можно поставить только живым на уровне'); },
        removeCheckpoint,
        clearCheckpoints: () => { clearCheckpoints(); refreshMenu(); },
        startHere: () => {
            if (!playing() || player.dead) return showToast('Стартпозицию можно поставить только живым на уровне');
            startPos = snapshot();
            runUsedCheats = true;
            showToast('Стартпозиция сохранена');
            refreshMenu();
        },
        startClear: () => { startPos = null; refreshMenu(); },
        startPercent: startAtPercent,
        macroForget: () => {
            if (!macroFor()) return showToast('Для этого уровня записи нет');
            delete macros[macroKey()];
            tape = null;
            store(MH_MACRO_STORE, macros);
            refreshMenu();
        },
        editorVerify: verifyEditorLevel,
        editorSpot: () => (check?.spot == null ? showToast('Сначала проверьте уровень: места, где бот застрял, пока нет') : showInEditor(check.spot)),
        editorTestHere: testFromEditorView,
        editorBackHere: () => {
            if (!playing() || !activeLevel.fromEditor) return showToast('Работает во время теста уровня из редактора');
            showInEditor(player.x);
        },
        speed25: () => setValue('speed', 0.25),
        speed50: () => setValue('speed', 0.5),
        speed100: () => setValue('speed', 1),
        speed150: () => setValue('speed', 1.5),
        speed200: () => setValue('speed', 2),
        stepBack,
        stepForward,
        saveNow: () => showToast(saveSettings(true) ? 'Настройки Mega Hack сохранены' : 'Не удалось сохранить настройки'),
        resetAll: () => {
            for (const d of MH_SETTINGS) setValue(d.key, d.def);
            showToast('Настройки Mega Hack сброшены');
        },
        clearStats: () => {
            levelStats = {};
            deathMarks.clear();
            lastDeath = null;
            store(MH_LEVELS_STORE, levelStats);
            refreshMenu();
            showToast('Статистика уровней очищена');
        }
    };

    // ---------- Подключение к игре ----------
    stepEntityPhysics = function (ent, dt, holding, ...rest) {
        const g = mhState.gravityMul ?? 1, j = mhState.jumpMul ?? 1;
        if (g === 1 && j === 1) return rawStep(ent, dt, holding, ...rest);
        const scale = ent.gscale || 1;
        // Тяга корабля не зависит от колец гравитации, поэтому добавляется отдельно
        if (g !== 1 && ent.mode === 'ship' && !(dashActive && holding)) ent.vy += (holding ? SHIP.up : -SHIP.down) * (g - 1) * ent.grav * dt;
        const before = ent.vy * ent.grav;
        ent.gscale = scale * g;
        const result = rawStep(ent, dt, holding, ...rest);
        // Если за этот шаг пройдено кольцо гравитации, остаётся его значение
        if (ent.gscale === scale * g) ent.gscale = scale;
        const after = ent.vy * ent.grav;
        // Резкий толчок вверх за один шаг — это прыжок или батут
        if (j !== 1 && !dashActive && ent.mode !== 'ship' && ent.mode !== 'wave' && after > 7 && after - before > 7) ent.vy *= j;
        return result;
    };

    handleActionPress = function (...args) {
        const before = player?.vy;
        const result = rawPress(...args);
        const j = mhState.jumpMul ?? 1;
        if (j !== 1 && player && !dashActive && player.vy !== before && player.vy * player.grav > 7 && player.mode !== 'wave') player.vy *= j;
        return result;
    };

    launchLevel = function (lvl) {
        const restarting = playing() && levelKey(activeLevel) === levelKey(lvl);
        rawLaunch(lvl);
        onLaunch(restarting);
    };

    playSfx = function (...args) {
        if (!mhState.noSfx) rawSfx(...args);
    };

    if (rawDraw) {
        // render.js смотрит в исходник, чтобы понять, умеет ли функция рисовать монеты
        drawObject.toString = () => String(rawDraw);
        drawWorldObject = drawObject;
    }

    loadSettings();
    buildMenu();
    refreshMenu();

    return {
        beforeStep, afterStep, onDeath, beforeComplete, frame, draw, countClick, toggleMenu, selectTab, input, refreshMenu,
        setValue, placeCheckpoint, removeCheckpoint, stepBack, stepForward,
        macros: () => macros, check: () => check, replaying: () => !!macroFor(),
        action: name => ACTIONS[name]?.(),
        state: () => ({ checkpoints, startPos, history, noclip: { ...noclip, accuracy: accuracy() }, attempt, attemptSteps, levelStats, deathMarks, fps: fps.value, altersPlay: altersPlay() })
    };
})();

// ---------- Имена для data-атрибутов, клавиатуры, отрисовки и других модулей ----------
function toggleMegaHack() { Hack.toggleMenu(); }
function hackTab(id) { Hack.selectTab(id); }
function hackInput(key) { Hack.input(key); }
function hackAction(name) { Hack.action(name); }
function hackRefreshMenu() { Hack.refreshMenu(); }
function hackCountClick() { if (typeof Hack !== 'undefined') Hack.countClick(); }
function hackPlaceCheckpoint() { Hack.placeCheckpoint(); }
function hackRemoveCheckpoint() { Hack.removeCheckpoint(); }
function hackStepBack() { Hack.stepBack(); }
function drawHackOverlay(g, view) { if (typeof Hack !== 'undefined') Hack.draw(g, view); }

// Галочка или список в фокусе перехватывали бы пробел: возвращаем фокус окну
function hackKeepFocus(el) {
    if (el.type !== 'range') document.getElementById('mhPanel').focus({ preventScroll: true });
}

function toggleQuickBot() {
    Hack.setValue('botEnabled', !mhState.botEnabled);
    showToast(mhState.botEnabled ? 'Бот включён' : 'Бот выключен');
}
