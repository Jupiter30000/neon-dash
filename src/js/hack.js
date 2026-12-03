'use strict';
// Mega Hack
// МОДАЛКИ УПРАВЛЕНИЯ (MEGA HACK, СУНДУКИ, ПРОФИЛЬ, RATE)
function toggleQuickBot() {
    mhState.botEnabled = !mhState.botEnabled;
    releaseAllInput();
    const cb = document.getElementById('mhBot');
    if (cb) cb.checked = mhState.botEnabled;
    updateHudCounters();
    showToast(mhState.botEnabled ? '🤖 Physics Trajectory Bot ВКЛЮЧЁН' : '🤖 Бот ВЫКЛЮЧЕН');
}

function toggleMegaHack() {
    const m = document.getElementById('megaHackModal');
    if (!m) return;
    m.classList.toggle('hidden');
    document.getElementById('mhNoclip').checked = mhState.noclip;
    document.getElementById('mhBot').checked = mhState.botEnabled;
    document.getElementById('mhHitboxes').checked = mhState.showHitboxes;
    document.getElementById('mhFrameStepper').checked = mhState.frameStepper;
    document.getElementById('mhSpeedSlider').value = mhState.speed;
    document.getElementById('mhSpeedLabel').textContent = `${mhState.speed.toFixed(2)}x`;
}

function syncMegaHackUI() {
    mhState.noclip = document.getElementById('mhNoclip').checked;
    mhState.botEnabled = document.getElementById('mhBot').checked;
    mhState.showHitboxes = document.getElementById('mhHitboxes').checked;
    mhState.frameStepper = document.getElementById('mhFrameStepper').checked;
    mhState.speed = parseFloat(document.getElementById('mhSpeedSlider').value || '1');
    document.getElementById('mhSpeedLabel').textContent = `${mhState.speed.toFixed(2)}x`;
    updateHudCounters();
}

