'use strict';
// =========================================================
// 1. ГЛОБАЛЬНОЕ СОСТОЯНИЕ, СОХРАНЕНИЕ И КОНСТАНТЫ
// =========================================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const editorCanvas = document.getElementById('editorCanvas');
const ectx = editorCanvas ? editorCanvas.getContext('2d') : null;

let viewW = 0;
let viewH = 0;

function resizeMainCanvas() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeMainCanvas);
resizeMainCanvas();

const DEMON_RANKS = [
    'Demon', 'Free Demon', 'Auto Demon', 'Simple Demon', 'Easy Demon', 'Medium Demon',
    'Hard Demon', 'Very Hard Demon', 'Harder Demon', 'Insane Demon', 'Extreme Demon',
    'Impossible Demon', 'Buffed Demon', 'Legendary Demon', 'Blood Demon', 'Corrupt Demon',
    'Silent Demon', 'Endpoint Demon', 'Infinite Demon', 'Ancient Demon', 'Erebus Demon',
    'Gauntlet Demon', 'Grandpa Demon', 'Tarsorado Demon', 'Yata Demon', 'Golden Demon',
    'Mega Demon', 'Super Demon', 'Ultra Demon', 'Final Boss'
];

let userStats = {
    nickname: 'NeonPlayer',
    stars: 0,
    goldCoins: 10,
    silverCoins: 25,
    selectedSkin: 'xmas_gift',
    selectedShipSkin: 'ship_xmas',
    selectedWaveSkin: 'wave_xmas',
    unlockedSkins: ['xmas_gift', 'classic', 'ship_classic', 'ship_xmas', 'wave_classic', 'wave_xmas'],
    primaryColor: '#22d3ee',
    secondaryColor: '#d946ef',
    completedIds: [],
    claimedMapPacks: [],
    chestDays: {}
};

let mhState = {
    noclip: false,
    botEnabled: false,
    showHitboxes: false,
    frameStepper: false,
    stepRequested: false,
    speed: 1.0,
    botTrajectory: []
};

let gameState = 'MENU'; // MENU | PLAYING
let officialLevels = [];
let savedCustomLevels = [];
let communityLevels = [];
let currentOfficialTab = 'xmas';
let selectedDemonRank = null;
let previewAvatarMode = 'cube';
let garageCategory = 'cube';
let hubSubTab = 'mappacks';

let toastTimer = null;
function showToast(msg) {
    const box = document.getElementById('toastBox');
    if (!box) return;
    box.textContent = msg;
    box.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.style.opacity = '0'; }, 2400);
}

// Возвращает false, если браузер не дал записать: тогда нельзя говорить игроку «сохранено»
function saveAllData() {
    try {
        localStorage.setItem('nd22_stats', JSON.stringify(userStats));
        localStorage.setItem('nd22_custom', JSON.stringify(savedCustomLevels));
        return true;
    } catch (e) {
        showToast('⚠️ Не удалось сохранить: хранилище браузера переполнено или отключено');
        return false;
    }
}

function readStored(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
}

// Повреждённое или чужое сохранение не должно ломать игру: берём только поля верного типа
function loadAllData() {
    const st = readStored('nd22_stats');
    if (st && typeof st === 'object') {
        for (const [key, def] of Object.entries(userStats)) {
            const val = st[key];
            if (val === undefined || val === null) continue;
            if (Array.isArray(def) ? Array.isArray(val) : typeof val === typeof def) userStats[key] = val;
        }
    }
    const hex = /^#[0-9a-f]{6}$/i;
    if (!hex.test(userStats.primaryColor)) userStats.primaryColor = '#22d3ee';
    if (!hex.test(userStats.secondaryColor)) userStats.secondaryColor = '#d946ef';
    const cu = readStored('nd22_custom');
    if (Array.isArray(cu)) {
        savedCustomLevels = cu.flatMap(raw => {
            try { return [{ ...LevelFormat.validate(raw), id: String(raw.id).replace(/\W/g, ''), author: userStats.nickname, diff: 'Custom', stars: 0 }]; }
            catch (e) { return []; }
        });
        // Не теряем то, что не прошло проверку: следующая запись затёрла бы оригинал
        if (savedCustomLevels.length < cu.length) {
            try { localStorage.setItem('nd22_custom_backup', JSON.stringify(cu)); } catch (e) {}
        }
    }
}

// Вторая вкладка с игрой не должна затирать прогресс первой
window.addEventListener('storage', (e) => {
    if (e.key !== 'nd22_stats' && e.key !== 'nd22_custom') return;
    loadAllData();
    updateHudCounters();
});

function updateHudCounters() {
    const nick = document.getElementById('hudNickname');
    const stars = document.getElementById('hudStars');
    const gold = document.getElementById('hudGoldCoins');
    const silver = document.getElementById('hudSilverCoins');
    if (nick) nick.textContent = userStats.nickname;
    if (stars) stars.textContent = userStats.stars;
    if (gold) gold.textContent = userStats.goldCoins;
    if (silver) silver.textContent = userStats.silverCoins;

    const qBot = document.getElementById('quickBotBtn');
    if (qBot) {
        qBot.textContent = mhState.botEnabled ? '🤖 БОТ: ВКЛ' : '🤖 БОТ: ВЫКЛ';
        qBot.className = mhState.botEnabled
            ? 'neon-btn px-3 py-1.5 rounded-2xl bg-emerald-600 border border-emerald-300 text-xs font-extrabold text-white shadow-lg'
            : 'neon-btn px-3 py-1.5 rounded-2xl bg-slate-900/90 border border-fuchsia-400/50 text-xs font-extrabold text-fuchsia-300 shadow-lg';
    }
}
