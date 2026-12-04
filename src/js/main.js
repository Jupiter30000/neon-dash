'use strict';
// =========================================================
// 9. УПРАВЛЕНИЕ КЛАВИАТУРОЙ, МЫШЬЮ И КАСАНИЯМИ
// =========================================================
canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    pressInput(`pointer${e.pointerId}`);
});
// Долгое нажатие на телефоне не должно открывать меню браузера
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('pointerup', (e) => releaseInput(`pointer${e.pointerId}`));
window.addEventListener('pointercancel', (e) => releaseInput(`pointer${e.pointerId}`));
// Свернули вкладку или переключили окно: ставим паузу и «отпускаем» кнопки
function autoPause() {
    if (!mhState.noPauseOnBlur) pauseGame();
}
window.addEventListener('blur', () => { releaseAllInput(); autoPause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });

// Tab открывает и закрывает Mega Hack на любом экране и при любом фокусе.
// Перехват на фазе capture: ни поле ввода, ни галочка не получат клавишу, и браузер не уведёт фокус.
const isTab = e => e.code === 'Tab' || e.key === 'Tab';
window.addEventListener('keydown', (e) => {
    if (!isTab(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) toggleMegaHack();
}, true);
window.addEventListener('keyup', (e) => {
    if (!isTab(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
}, true);

const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];

window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
        const open = [...document.querySelectorAll('[id$="Modal"]:not(.hidden)')];
        // Mega Hack лежит поверх остальных окон, поэтому сначала закрывается он
        if (open.some(m => m.id === 'megaHackModal')) toggleMegaHack();
        else if (open.length) open.forEach(m => m.classList.add('hidden'));
        else if (gameState === 'PLAYING') togglePause();
        else goToMenu();
        return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Галочки и ползунки Mega Hack не должны «съедать» R и пробел, а поля ввода должны получать клавиши
    if (e.target?.matches?.('input:not([type="checkbox"]):not([type="range"]), select, textarea')) return;
    if (gameState !== 'PLAYING') return;
    if (e.code === 'KeyP') {
        togglePause();
    } else if (e.code === (mhState.restartKey || 'KeyR')) {
        e.preventDefault();
        if (!e.repeat) restartCurrentLevel();
    } else if (e.code === 'KeyC') {
        mhState.frameStepper = true;
        mhState.stepRequested = true;
        hackRefreshMenu();
    } else if (e.code === 'KeyV') {
        if (!isGameFrozen()) hackStepBack();
    } else if (e.code === 'KeyZ' && mhState.practice) {
        if (!e.repeat && !isGameFrozen()) hackPlaceCheckpoint();
    } else if (e.code === 'KeyX' && mhState.practice) {
        if (!e.repeat && !isGameFrozen()) hackRemoveCheckpoint();
    } else if (JUMP_KEYS.includes(e.code)) {
        e.preventDefault();
        if (e.repeat) return;
        if (paused) resumeGame();
        else pressInput(e.code);
    }
});

window.addEventListener('keyup', (e) => releaseInput(e.code));

// =========================================================
// КНОПКИ ИНТЕРФЕЙСА: data-click / data-input / data-change вместо inline-обработчиков (требование CSP)
// =========================================================
function parseArg(a) {
    if (a === 'null') return null;
    return /^-?\d+$/.test(a) ? Number(a) : a;
}

['click', 'input', 'change'].forEach(type => {
    document.addEventListener(type, (e) => {
        const el = e.target.closest?.(`[data-${type}]`);
        if (!el) return;
        const args = el.dataset.args ? el.dataset.args.split('|').map(parseArg) : [];
        window[el.dataset[type]](...args);
        if (type === 'change' && el.closest('#megaHackModal')) hackKeepFocus(el);
        // Иначе пробел в игре повторно «нажмёт» кнопку, оставшуюся в фокусе
        if (type === 'click' && el.tagName === 'BUTTON') el.blur();
    });
});

// Офлайн-режим. Открытая страница остаётся на старой версии, пока её не перезагрузят: говорим об этом
function registerOffline() {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (had) showToast('Игра обновилась. Перезагрузите страницу, чтобы играть в новую версию');
    });
    navigator.serviceWorker.register('sw.js').then((reg) => {
        // Вкладку могут держать открытой днями: при возвращении в неё проверяем, нет ли новой версии
        document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
}

// =========================================================
// 10. ИНИЦИАЛИЗАЦИЯ ПРИ ЗАГРУЗКЕ
// =========================================================
window.addEventListener('load', () => {
    loadAllData();
    loadEditorDraft();
    officialLevels = generateOfficialLevels().map(l => ({ ...l, rewarded: true }));
    updateHudCounters();
    goToMenu();
    requestAnimationFrame(gameLoop);
    loadCommunityLevels().then(openSharedLevel);
    if ('serviceWorker' in navigator && location.protocol === 'https:') registerOffline();
});
