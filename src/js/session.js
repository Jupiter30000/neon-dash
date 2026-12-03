'use strict';
// =========================================================
// ПАУЗА, ВЫХОД ИЗ УРОВНЯ И УДЕРЖАНИЕ КНОПКИ
// =========================================================
let paused = false;
const heldSources = new Set(); // пальцы и клавиши, которые сейчас «держат» прыжок

function isModalOpen() {
    return !!document.querySelector('[id$="Modal"]:not(.hidden)');
}

// Игра стоит на паузе или поверх неё открыто окно
function isGameFrozen() {
    return paused || isModalOpen();
}

function pressInput(source) {
    if (gameState !== 'PLAYING' || isGameFrozen()) return;
    heldSources.add(source);
    isHoldingInput = true;
    handleActionPress(false);
}

function releaseInput(source) {
    if (!heldSources.delete(source) || heldSources.size) return;
    isHoldingInput = false;
    dashActive = false;
}

function releaseAllInput() {
    heldSources.clear();
    isHoldingInput = false;
    dashActive = false;
}

function setPaused(value) {
    paused = value;
    if (value) releaseAllInput();
    document.getElementById('pauseOverlay').classList.toggle('hidden', !value);
}

function pauseGame() {
    if (gameState !== 'PLAYING' || paused) return;
    const level = activeLevel;
    document.getElementById('pauseSaveBtn').classList.toggle('hidden', !(level.id === 'shared' || String(level.id).startsWith('community_')));
    setPaused(true);
}

function resumeGame() {
    setPaused(false);
}

function togglePause() {
    if (paused) resumeGame();
    else pauseGame();
}

function startRhythmLevel() {
    launchLevel(RHYTHM_LEVEL);
}

function updateExitLabels() {
    const toEditor = !!activeLevel?.fromEditor;
    document.getElementById('hudBackBtn').textContent = toEditor ? '🛠️ В редактор' : '🏠 Меню';
    document.getElementById('pauseExitBtn').textContent = toEditor ? '🛠️ Вернуться в редактор' : '🏠 Выйти в меню';
}

// Из теста редактора возвращаемся в редактор, из остальных мест — в меню
function exitLevel() {
    const toEditor = gameState === 'PLAYING' && activeLevel?.fromEditor;
    if (location.hash.startsWith('#level=')) history.replaceState(null, '', location.pathname + location.search);
    if (toEditor) openEditorScreen();
    else goToMenu();
}
