'use strict';
// Гараж и магазин иконок
// ГАРАЖ И МАГАЗИН ИКОНОК
const CURRENCIES = {
    gold: { stat: 'goldCoins', icon: 'gold', words: 'золотых монет' },
    silver: { stat: 'silverCoins', icon: 'silver', words: 'серебряных монет' },
    orbs: { stat: 'orbs', icon: 'orb', words: 'орбов' }
};
let pendingSkinId = null;
let garageAnimating = false;

const priceHtml = skin => `${skin.price} ${icon(CURRENCIES[skin.currency].icon)}`;

function openGarageScreen() {
    gameState = 'MENU';
    hideAllScreens();
    document.getElementById('garageScreen').classList.remove('hidden');
    document.getElementById('garageConfirmModal').classList.add('hidden');
    document.getElementById('hudBackBtn').classList.remove('hidden');
    renderGarage();
    animateGaragePreview();
}

function setPreviewMode(mode) {
    previewAvatarMode = mode;
    drawGaragePreview();
}

function setGarageCategory(cat) {
    garageCategory = cat;
    previewAvatarMode = cat;
    renderGarage();
    const grid = document.getElementById('garageSkinsGrid');
    if (grid) grid.scrollTop = 0;
}

function renderGarage() {
    const grid = document.getElementById('garageSkinsGrid');
    const pRow = document.getElementById('primaryColorsRow');
    const sRow = document.getElementById('secondaryColorsRow');
    if (!grid || !pRow || !sRow) return;

    document.querySelectorAll('[data-click="setGarageCategory"]').forEach(btn => {
        btn.classList.toggle('gg-tab-on', btn.dataset.args === garageCategory);
    });

    const skins = ALL_SKINS.filter(s => s.cat === garageCategory);
    const selected = selectedSkinFor(garageCategory);
    const scroll = grid.scrollTop;
    grid.innerHTML = skins.map(s => {
        const owned = isSkinOwned(s);
        const active = s.id === selected;
        return `<button data-click="selectOrBuySkin" data-args="${s.id}" title="${s.name}" class="gg-card${active ? ' gg-card-on' : ''}${owned ? '' : ' gg-card-locked'}">
            <canvas data-skin="${s.id}" width="128" height="112"></canvas>
            <span class="gg-name">${s.name}</span>
            <span class="gg-price">${active ? 'Выбрано' : owned ? 'Открыто' : priceHtml(s)}</span>
        </button>`;
    }).join('');
    grid.scrollTop = scroll;

    // Игрок должен видеть, за что платит, до покупки
    grid.querySelectorAll('canvas[data-skin]').forEach(c => {
        const g = c.getContext('2d');
        g.scale(2, 2);
        g.translate(32, 28);
        drawPlayerAvatar(g, 32, garageCategory, c.dataset.skin, userStats.primaryColor, userStats.secondaryColor, 0, 1);
    });

    const count = document.getElementById('garageCount');
    if (count) count.textContent = `${skins.filter(isSkinOwned).length} / ${skins.length}`;
    const wallet = document.getElementById('garageWallet');
    if (wallet) wallet.innerHTML = Object.values(CURRENCIES).map(c => `<span class="gg-coin">${icon(c.icon)} ${userStats[c.stat] || 0}</span>`).join('');

    const swatches = (which, current) => NEON_COLORS.map(c => `<button data-click="setPlayerColor" data-args="${which}|${c}" aria-label="${c}" class="gg-swatch${current === c ? ' gg-swatch-on' : ''}" style="background:${c}"></button>`).join('');
    pRow.innerHTML = swatches('primary', userStats.primaryColor);
    sRow.innerHTML = swatches('secondary', userStats.secondaryColor);
    const glow = document.getElementById('garageGlowBtn');
    if (glow) {
        glow.textContent = avatarGlow ? 'Свечение: вкл' : 'Свечение: выкл';
        glow.classList.toggle('gg-tab-on', avatarGlow);
    }
    drawGaragePreview();
}

function equipSkin(skin) {
    userStats[SKIN_SLOTS[skin.cat]] = skin.id;
    previewAvatarMode = skin.cat;
    saveAllData();
    updateHudCounters();
    renderGarage();
}

function selectOrBuySkin(skinId) {
    const skin = SKIN_BY_ID.get(String(skinId));
    if (!skin) return;
    if (isSkinOwned(skin)) return equipSkin(skin);
    const currency = CURRENCIES[skin.currency];
    const have = userStats[currency.stat] || 0;
    if (have < skin.price) return showToast(`Не хватает ${currency.words}: ${have} из ${skin.price}`);
    pendingSkinId = skin.id;
    document.getElementById('garageConfirmName').textContent = skin.name;
    document.getElementById('garageConfirmPrice').innerHTML = priceHtml(skin);
    const c = document.getElementById('garageConfirmCanvas');
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.save();
    g.translate(c.width / 2, c.height / 2);
    drawPlayerAvatar(g, 72, skin.cat, skin.id, userStats.primaryColor, userStats.secondaryColor, 0, 1);
    g.restore();
    document.getElementById('garageConfirmModal').classList.remove('hidden');
}

function confirmSkinPurchase() {
    const skin = SKIN_BY_ID.get(pendingSkinId);
    cancelSkinPurchase();
    if (!skin || isSkinOwned(skin)) return;
    const currency = CURRENCIES[skin.currency];
    if ((userStats[currency.stat] || 0) < skin.price) return showToast(`Не хватает ${currency.words}`);
    userStats[currency.stat] -= skin.price;
    userStats.unlockedSkins.push(skin.id);
    showToast(`Куплена иконка: ${skin.name}`);
    equipSkin(skin);
}

function cancelSkinPurchase() {
    pendingSkinId = null;
    document.getElementById('garageConfirmModal').classList.add('hidden');
}

function setPlayerColor(which, hex) {
    if (which === 'primary') userStats.primaryColor = hex;
    else userStats.secondaryColor = hex;
    saveAllData();
    renderGarage();
}

function toggleAvatarGlow() {
    avatarGlow = !avatarGlow;
    try { localStorage.setItem('nd22_glow', avatarGlow ? '1' : '0'); } catch (e) {}
    renderGarage();
}

function drawGaragePreview(time = 0) {
    const c = document.getElementById('garagePreviewCanvas');
    if (!c) return;
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    const mode = previewAvatarMode;
    const skinId = selectedSkinFor(mode);
    const title = document.getElementById('garageSkinTitle');
    const skin = SKIN_BY_ID.get(skinId);
    if (title && skin) title.textContent = skin.name;

    // Площадка под иконкой
    g.fillStyle = userStats.primaryColor;
    g.fillRect(20, 172, 180, 3);
    g.globalAlpha = 0.18;
    for (let x = 20 - (time * 60) % 30; x < 200; x += 30) g.fillRect(Math.max(20, x), 180, 16, 12);
    g.globalAlpha = 1;

    const bob = Math.sin(time * 2.6) * 5;
    const rot = mode === 'ball' ? (time * 90) % 360 : mode === 'cube' || mode === 'spider' ? 0 : Math.sin(time * 1.7) * 8;
    g.save();
    g.translate(110, mode === 'spider' ? 130 : 105 + bob);
    drawPlayerAvatar(g, 84, mode, skinId, userStats.primaryColor, userStats.secondaryColor, rot, 1, Math.floor(time * 5) % 2);
    g.restore();
}

function animateGaragePreview() {
    if (garageAnimating) return;
    garageAnimating = true;
    const tick = now => {
        if (document.getElementById('garageScreen').classList.contains('hidden')) { garageAnimating = false; return; }
        drawGaragePreview(now / 1000);
        requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}
