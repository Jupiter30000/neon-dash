'use strict';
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

function openTriggerGuideModal() { document.getElementById('triggerGuideModal').classList.remove('hidden'); }
function openChestsModal() { document.getElementById('chestsModal').classList.remove('hidden'); }
function claimDailyChest(kind) {
    const today = new Date().toLocaleDateString('sv-SE');
    if (userStats.chestDays[kind] === today) return showToast('Этот сундук уже открыт сегодня. Возвращайся завтра!');
    userStats.chestDays[kind] = today;
    if (kind === 'silver') { userStats.silverCoins += 5; showToast('Открыт Малый Сундук: +5 🥈!'); }
    else { userStats.goldCoins += 3; showToast('Открыт Золотой Сундук: +3 🪙!'); }
    saveAllData();
    updateHudCounters();
}

function openProfileModal() {
    document.getElementById('profileNameInput').value = userStats.nickname;
    document.getElementById('profileModal').classList.remove('hidden');
}
function saveProfileName() {
    const val = document.getElementById('profileNameInput').value.trim().slice(0, 24);
    if (val) userStats.nickname = val;
    saveAllData();
    updateHudCounters();
    document.getElementById('profileModal').classList.add('hidden');
    showToast('Никнейм обновлён!');
}

function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
}
