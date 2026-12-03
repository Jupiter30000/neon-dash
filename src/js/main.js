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
window.addEventListener('blur', () => { releaseAllInput(); pauseGame(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });

const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];

window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
        const open = [...document.querySelectorAll('[id$="Modal"]:not(.hidden)')];
        if (open.length) open.forEach(m => m.classList.add('hidden'));
        else if (gameState === 'PLAYING') togglePause();
        else goToMenu();
        return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Галочки и ползунок Mega Hack не должны «съедать» Tab/R/пробел, а поля ввода должны получать клавиши
    if (e.target?.matches?.('input:not([type="checkbox"]):not([type="range"]), select, textarea')) return;
    const hackOpen = !document.getElementById('megaHackModal').classList.contains('hidden');
    if (e.code === 'Tab' && (gameState === 'PLAYING' || hackOpen)) {
        e.preventDefault();
        toggleMegaHack();
        return;
    }
    if (gameState !== 'PLAYING') return;
    if (e.code === 'KeyP') {
        togglePause();
    } else if (e.code === 'KeyR') {
        e.preventDefault();
        restartCurrentLevel();
    } else if (e.code === 'KeyC') {
        mhState.frameStepper = true;
        mhState.stepRequested = true;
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
        // Иначе пробел в игре повторно «нажмёт» кнопку, оставшуюся в фокусе
        if (type === 'click' && el.tagName === 'BUTTON') el.blur();
    });
});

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
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
        navigator.serviceWorker.register('sw.js').catch(() => {});
    }
});
