'use strict';
// =========================================================
// ЭКРАН «НАСТРОЙКИ» И ПРАКТИКА ИЗ МЕНЮ ПАУЗЫ
// Свои настройки (кадры, графика, громкость) лежат в nd22_settings. Тряска, вспышки, частицы и счётчик FPS —
// те же переключатели, что в Mega Hack, и сохраняются вместе с ними.
// =========================================================
const FPS_PRESETS = [0, -1, 30, 60, 75, 90, 120, 144, 165, 240];
const QUALITY_PRESETS = { high: 0, medium: 2, weak: 4 };

function currentQuality() {
    if (gfx.auto) return 'auto';
    const match = Object.entries(QUALITY_PRESETS).find(([, level]) => Object.entries(QUALITY_LEVELS[level]).every(([k, v]) => gfx[k] === v));
    return match ? match[0] : 'custom';
}

function applyGfx(changes) {
    const before = gfx.scale;
    Object.assign(gfx, cleanSettings({ ...gfx, ...changes }));
    if (gfx.scale !== before) resizeMainCanvas();
    if (sfxNodes.volume) sfxNodes.volume.gain.value = gfx.sfx;
    if (typeof Music !== 'undefined') Music.setVolume(gfx.music);
    if (!saveGfx()) showToast('Не удалось сохранить настройки: хранилище браузера недоступно');
    autoQuality.reset();
    refreshSettings();
}

function openSettings() {
    releaseAllInput();
    document.getElementById('settingsModal').classList.remove('hidden');
    refreshSettings();
}

function refreshSettings() {
    const modal = document.getElementById('settingsModal');
    if (!modal || modal.classList.contains('hidden')) return;
    const $ = id => document.getElementById(id);
    const cap = gfx.fpsCap;
    $('setFps').value = FPS_PRESETS.includes(cap) ? String(cap) : 'custom';
    if (document.activeElement !== $('setFpsCustom')) $('setFpsCustom').value = cap > 0 ? cap : '';
    $('setFpsNote').textContent = cap > 0 ? `Игра рисует до ${cap} кадров в секунду.`
        : cap < 0 ? 'Без лимита: игра рисует столько кадров, сколько успевает.' : 'Кадр на каждое обновление экрана.';
    $('setQuality').value = currentQuality();
    $('setShadows').checked = gfx.shadows;
    $('setGlow').checked = gfx.glow;
    $('setParticles').checked = !particlesHidden();
    $('setShake').checked = !mhState.noShake;
    $('setFlash').checked = !mhState.noFlash;
    $('setShowFps').checked = !!mhState.showFps;
    $('setQualityNote').textContent = gfx.auto ? `Авто следит за временем кадра и само меняет качество. Сейчас ступень ${gfx.level + 1} из ${QUALITY_LEVELS.length}${gfx.level ? ' (упрощено)' : ' (полное)'}.` : '';
    $('setDeco').value = String(gfx.deco);
    $('setScale').value = String(gfx.scale);
    for (const key of ['music', 'sfx']) {
        const input = $(key === 'music' ? 'setMusic' : 'setSfx');
        input.value = Math.round(gfx[key] * 100);
        $(`${input.id}Value`).textContent = `${input.value}%`;
    }
    $('setFullscreen').textContent = document.fullscreenElement ? 'Выйти из полного экрана' : 'На весь экран';
}

function setFpsPreset() {
    const value = document.getElementById('setFps').value;
    if (value === 'custom') return document.getElementById('setFpsCustom').focus();
    applyGfx({ fpsCap: Number(value) });
}

function setFpsCustom() {
    const input = document.getElementById('setFpsCustom');
    const value = Math.round(Number(input.value));
    input.blur();
    if (!Number.isFinite(value) || value <= 0) return refreshSettings();
    applyGfx({ fpsCap: value });
}

function setQualityPreset() {
    const value = document.getElementById('setQuality').value;
    if (value === 'auto') {
        Hack.setValue('noParticles', false);
        return applyGfx({ auto: true, level: 0 });
    }
    if (!(value in QUALITY_PRESETS)) return;
    const level = QUALITY_PRESETS[value];
    Hack.setValue('noParticles', false);
    applyGfx({ auto: false, level, ...QUALITY_LEVELS[level] });
}

// Любая ручная правка графики выключает «Авто»
function setGfxToggle(key) {
    const id = { shadows: 'setShadows', glow: 'setGlow', particles: 'setParticles' }[key];
    const checked = document.getElementById(id).checked;
    if (key === 'particles') Hack.setValue('noParticles', !checked);
    applyGfx({ auto: false, [key]: checked });
}

// Переключатели, общие с Mega Hack: в окне настроек они сформулированы как «включено»
function setSharedToggle(key) {
    const id = { noShake: 'setShake', noFlash: 'setFlash', showFps: 'setShowFps' }[key];
    const checked = document.getElementById(id).checked;
    Hack.setValue(key, key === 'showFps' ? checked : !checked);
    refreshSettings();
}

function setGfxNumber(key) {
    const id = { deco: 'setDeco', scale: 'setScale' }[key];
    applyGfx({ auto: false, [key]: Number(document.getElementById(id).value) });
}

function setVolumeLevel(key) {
    applyGfx({ [key]: Number(document.getElementById(key === 'music' ? 'setMusic' : 'setSfx').value) / 100 });
}

function toggleFullscreen() {
    const root = document.documentElement;
    if (document.fullscreenElement) return document.exitFullscreen();
    if (!root.requestFullscreen) return showToast('Этот браузер не умеет разворачивать страницу на весь экран');
    root.requestFullscreen().catch(() => showToast('Браузер не разрешил полный экран'));
}

function resetSettings() {
    for (const key of ['noParticles', 'noShake', 'noFlash', 'showFps']) Hack.setValue(key, false);
    applyGfx(GFX_DEFAULTS);
    showToast('Настройки сброшены');
}

// ---------- практика из паузы ----------
function updatePauseMenu() {
    const on = !!mhState.practice;
    document.getElementById('pausePracticeBtn').textContent = on ? 'Практика: включена' : 'Практика';
    document.getElementById('pauseCheckpoints').classList.toggle('hidden', !on);
    document.getElementById('pauseCheckpointCount').textContent = on ? `Чекпоинтов: ${Hack.state().checkpoints.length}. В игре: Z поставить, X убрать, или кнопки внизу экрана.` : '';
}

function togglePracticeMode() {
    Hack.setValue('practice', !mhState.practice);
    updatePauseMenu();
    showToast(mhState.practice ? 'Практика включена: награды за эту попытку не начисляются' : 'Практика выключена, чекпоинты удалены');
}

function pauseCheckpoint(action) {
    Hack.action(action);
    updatePauseMenu();
}

document.addEventListener('fullscreenchange', refreshSettings);
