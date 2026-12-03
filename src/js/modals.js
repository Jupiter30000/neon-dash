'use strict';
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
