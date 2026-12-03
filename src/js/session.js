'use strict';
// =========================================================
// ПАУЗА, ВЫХОД ИЗ УРОВНЯ И УДЕРЖАНИЕ КНОПКИ
// =========================================================
let paused = false;
const heldSources = new Set(); // пальцы и клавиши, которые сейчас «держат» прыжок

// С включённой настройкой «игра идёт под меню» окно Mega Hack игру не останавливает
function isModalOpen() {
    const skip = mhState.liveMenu ? ':not(#megaHackModal)' : '';
    return !!document.querySelector(`[id$="Modal"]:not(.hidden)${skip}`);
}

// Игра стоит на паузе или поверх неё открыто окно
function isGameFrozen() {
    return paused || isModalOpen();
}

function pressInput(source) {
    // Пока играет бот, кнопкой управляет только он
    if (gameState !== 'PLAYING' || isGameFrozen() || mhState.botEnabled) return;
    heldSources.add(source);
    isHoldingInput = true;
    handleActionPress(false);
    if (typeof hackCountClick === 'function') hackCountClick();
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
    setIconLabel('hudBackBtn', toEditor ? 'tools' : 'home', toEditor ? 'В редактор' : 'Меню');
    setIconLabel('pauseExitBtn', toEditor ? 'tools' : 'home', toEditor ? 'Вернуться в редактор' : 'Выйти в меню');
}

function setIconLabel(id, name, text) {
    const el = document.getElementById(id);
    if (typeof icon === 'function') el.innerHTML = `${icon(name)} ${text}`;
    else el.textContent = text;
}

// Из теста редактора возвращаемся в редактор, из остальных мест — в меню
function exitLevel() {
    const toEditor = gameState === 'PLAYING' && activeLevel?.fromEditor;
    if (location.hash.startsWith('#level=')) history.replaceState(null, '', location.pathname + location.search);
    if (toEditor) openEditorScreen();
    else goToMenu();
}
