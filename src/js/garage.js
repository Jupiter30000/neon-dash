'use strict';
// Гараж и магазин иконок
// ГАРАЖ И МАГАЗИН ИКОНОК
function openGarageScreen() {
    gameState = 'MENU';
    hideAllScreens();
    document.getElementById('garageScreen').classList.remove('hidden');
    document.getElementById('hudBackBtn').classList.remove('hidden');
    renderGarage();
}

function setPreviewMode(mode) {
    previewAvatarMode = mode;
    drawGaragePreview();
}

function setGarageCategory(cat) {
    garageCategory = cat;
    previewAvatarMode = cat;
    renderGarage();
}

function renderGarage() {
    const skinsGrid = document.getElementById('garageSkinsGrid');
    const pRow = document.getElementById('primaryColorsRow');
    const sRow = document.getElementById('secondaryColorsRow');
    if (!skinsGrid || !pRow || !sRow) return;

    document.querySelectorAll('[data-click="setGarageCategory"]').forEach(btn => {
        btn.className = btn.dataset.args === garageCategory
            ? 'px-2.5 py-1 rounded-lg bg-cyan-600/40 border border-cyan-400/50 font-bold text-white'
            : 'px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-600 font-bold text-slate-200';
    });

    const filteredSkins = ALL_SKINS.filter(s => s.cat === garageCategory);
    skinsGrid.innerHTML = filteredSkins.map(s => {
        const owned = userStats.unlockedSkins.includes(s.id);
        const active = (s.cat === 'cube' && userStats.selectedSkin === s.id)
            || (s.cat === 'ship' && userStats.selectedShipSkin === s.id)
            || (s.cat === 'wave' && userStats.selectedWaveSkin === s.id);
        return `
            <button data-click="selectOrBuySkin" data-args="${s.id}" class="p-3 rounded-2xl border text-left transition ${active ? 'bg-cyan-500/20 border-cyan-400' : 'bg-slate-950 border-slate-800 hover:border-slate-600'}">
                <canvas data-skin="${s.id}" width="56" height="56" class="block mx-auto mb-1"></canvas>
                <div class="font-bold text-xs text-white mb-1">${s.name}</div>
                <div class="text-[11px] ${owned ? 'text-emerald-400' : 'text-amber-300'} font-bold">
                    ${active ? '✔ Выбрано' : owned ? 'Открыто' : `Купить: ${s.price} ${s.currency === 'gold' ? '🪙' : '🥈'}`}
                </div>
            </button>
        `;
    }).join('');

    // Игрок должен видеть, за что платит, до покупки
    skinsGrid.querySelectorAll('canvas[data-skin]').forEach(c => {
        const g = c.getContext('2d');
        g.translate(28, 30);
        drawPlayerAvatar(g, 30, garageCategory, c.dataset.skin, userStats.primaryColor, userStats.secondaryColor, 0, 1);
    });

    pRow.innerHTML = NEON_COLORS.map(c => `<button data-click="setPlayerColor" data-args="primary|${c}" class="w-7 h-7 rounded-lg border-2 ${userStats.primaryColor === c ? 'border-white scale-110' : 'border-transparent'}" style="background:${c}"></button>`).join('');
    sRow.innerHTML = NEON_COLORS.map(c => `<button data-click="setPlayerColor" data-args="secondary|${c}" class="w-7 h-7 rounded-lg border-2 ${userStats.secondaryColor === c ? 'border-white scale-110' : 'border-transparent'}" style="background:${c}"></button>`).join('');
    drawGaragePreview();
}

function selectOrBuySkin(skinId) {
    const skin = ALL_SKINS.find(s => s.id === skinId);
    if (!skin) return;
    if (!userStats.unlockedSkins.includes(skinId)) {
        const coins = skin.currency === 'gold' ? userStats.goldCoins : userStats.silverCoins;
        const mark = skin.currency === 'gold' ? '🪙' : '🥈';
        if (coins >= skin.price && !window.confirm(`Купить «${skin.name}» за ${skin.price} ${mark}?`)) return;
        if (skin.currency === 'gold' && userStats.goldCoins >= skin.price) {
            userStats.goldCoins -= skin.price;
            userStats.unlockedSkins.push(skinId);
            showToast(`Куплена иконка: ${skin.name}!`);
        } else if (skin.currency === 'silver' && userStats.silverCoins >= skin.price) {
            userStats.silverCoins -= skin.price;
            userStats.unlockedSkins.push(skinId);
            showToast(`Куплена иконка: ${skin.name}!`);
        } else {
            return showToast('Недостаточно монет! Проходи уровни и Map Packs.');
        }
    }
    if (skin.cat === 'ship') userStats.selectedShipSkin = skinId;
    else if (skin.cat === 'wave') userStats.selectedWaveSkin = skinId;
    else userStats.selectedSkin = skinId;
    previewAvatarMode = skin.cat;
    saveAllData();
    updateHudCounters();
    renderGarage();
}

function setPlayerColor(which, hex) {
    if (which === 'primary') userStats.primaryColor = hex;
    else userStats.secondaryColor = hex;
    saveAllData();
    renderGarage();
}

function drawGaragePreview() {
    const c = document.getElementById('garagePreviewCanvas');
    if (!c) return;
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.save();
    g.translate(110, 110);
    const activeSkinId = previewAvatarMode === 'ship' ? userStats.selectedShipSkin
        : previewAvatarMode === 'wave' ? userStats.selectedWaveSkin
        : userStats.selectedSkin;
    const title = document.getElementById('garageSkinTitle');
    const activeSkin = ALL_SKINS.find(s => s.id === activeSkinId);
    if (title && activeSkin) title.textContent = activeSkin.name;
    drawPlayerAvatar(g, 84, previewAvatarMode, activeSkinId, userStats.primaryColor, userStats.secondaryColor, 0, 1);
    g.restore();
}

