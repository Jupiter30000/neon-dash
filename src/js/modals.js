'use strict';
function openTriggerGuideModal(query) {
    const search = document.getElementById('triggerGuideSearch');
    if (search) search.value = query || '';
    renderTriggerGuide();
    document.getElementById('triggerGuideModal').classList.remove('hidden');
}
function openChestsModal() {
    renderChests();
    document.getElementById('chestsModal').classList.remove('hidden');
}

function renderChests() {
    const grid = document.getElementById('chestsGrid');
    if (!grid) return;
    document.getElementById('chestReward').innerHTML = '';
    grid.innerHTML = Object.entries(CHESTS).map(([kind, c]) => `
        <div id="chestCard-${kind}" class="chest-card p-3 rounded-2xl bg-slate-900 border ${kind === 'gold' ? 'border-amber-500/60' : 'border-slate-600'} flex flex-col items-center gap-1">
            ${chestSvg(kind)}
            <div class="font-bold text-xs ${kind === 'gold' ? 'text-amber-300' : 'text-slate-200'}">${c.name}</div>
            <div class="text-[11px] text-slate-300">${icon('gold')} ${c.gold.join('–')} &nbsp;${icon('silver')} ${c.silver.join('–')} &nbsp;${icon('orb')} ${c.orbs.join('–')}</div>
            <div class="text-[10px] text-slate-500">раз в ${c.cooldown / MINUTE} мин</div>
            <div id="chestTimer-${kind}" class="font-display text-lg font-black tabular-nums text-cyan-300"></div>
            <button id="chestBtn-${kind}" data-click="claimChest" data-args="${kind}" class="neon-btn w-full py-2 rounded-xl text-xs font-black"></button>
        </div>`).join('');
    updateChestTimers();
}

// Обновляет только таймеры и кнопки, чтобы не сбивать анимацию открытия
function updateChestTimers() {
    let ready = 0, soonest = Infinity;
    for (const kind of Object.keys(CHESTS)) {
        const left = chestRemaining(kind);
        if (left) soonest = Math.min(soonest, left);
        else ready++;
        const timer = document.getElementById(`chestTimer-${kind}`);
        const btn = document.getElementById(`chestBtn-${kind}`);
        if (!timer || !btn) continue;
        timer.textContent = left ? formatCountdown(left) : 'ГОТОВ';
        btn.disabled = left > 0;
        btn.textContent = left ? 'Закрыт' : 'Открыть';
        btn.className = `neon-btn w-full py-2 rounded-xl text-xs font-black ${left ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950'}`;
        const card = document.getElementById(`chestCard-${kind}`);
        card.classList.toggle('chest-ready', !left);
        if (!left) card.classList.remove('chest-open');
    }
    const badge = document.getElementById('chestMenuStatus');
    if (badge) badge.textContent = ready ? `готово: ${ready}` : formatCountdown(soonest);
}

function claimChest(kind) {
    const reward = openChest(kind);
    if (!reward) return updateChestTimers();
    updateHudCounters();
    updateChestTimers();
    // Награда уже сохранена: анимация только показывает её
    document.getElementById(`chestCard-${kind}`).classList.add('chest-open');
    document.getElementById('chestReward').innerHTML = `
        <div class="text-xs font-bold text-slate-300 mb-1.5">${CHESTS[kind].name}: получено</div>
        <div class="reward-reveal flex flex-wrap justify-center gap-2">${rewardHtml(reward)}</div>`;
}

// Секретные монеты текущей попытки в игровом HUD
let runCoinsShown = '';
function updateRunCoins() {
    const box = document.getElementById('playingCoins');
    if (!box) return;
    let html = '';
    if (gameState === 'PLAYING' && activeLevel) {
        const saved = savedCoins(activeLevel.id);
        html = levelCoinObjects(activeLevel).map((o, i) => o.used ? icon('secret') : icon(saved.includes(i) ? 'secret' : 'secretEmpty', saved.includes(i) ? 'opacity-50' : '')).join('');
    }
    if (html !== runCoinsShown) box.innerHTML = runCoinsShown = html;
}

function economyTick() {
    updateChestTimers();
    updatePeriodCountdown();
    updateRunCoins();
}
window.addEventListener('load', () => {
    economyTick();
    setInterval(economyTick, 200);
});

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
