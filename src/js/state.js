'use strict';
// =========================================================
// 1. ГЛОБАЛЬНОЕ СОСТОЯНИЕ, СОХРАНЕНИЕ И КОНСТАНТЫ
// =========================================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const editorCanvas = document.getElementById('editorCanvas');
const ectx = editorCanvas ? editorCanvas.getContext('2d') : null;

// Настройки экрана «Настройки»: частота кадров, качество картинки и громкость. Физики не касаются
const SETTINGS_STORE = 'nd22_settings';
// Ступени качества сверху вниз: по ним ходит «Авто»; первая, третья и последняя — готовые пресеты
const QUALITY_LEVELS = [
    { shadows: true, glow: true, particles: true, deco: 1, scale: 1 },
    { shadows: true, glow: true, particles: true, deco: 1, scale: 0.8 },
    { shadows: true, glow: false, particles: true, deco: 0.6, scale: 0.8 },
    { shadows: false, glow: false, particles: true, deco: 0.3, scale: 0.65 },
    { shadows: false, glow: false, particles: false, deco: 0, scale: 0.55 }
];
const GFX_DEFAULTS = { fpsCap: -1, auto: true, level: 0, ...QUALITY_LEVELS[0], music: 1, sfx: 1 };

function cleanSettings(saved) {
    const out = { ...GFX_DEFAULTS }, v = saved && typeof saved === 'object' ? saved : {};
    // 0 — как у экрана, -1 — без лимита, иначе число кадров в секунду (верхней границы нет)
    if (Number.isFinite(v.fpsCap)) out.fpsCap = v.fpsCap <= 0 ? (v.fpsCap < 0 ? -1 : 0) : Math.max(1, Math.round(v.fpsCap));
    for (const key of ['auto', 'shadows', 'glow', 'particles']) if (typeof v[key] === 'boolean') out[key] = v[key];
    for (const [key, min] of [['deco', 0], ['scale', 0.5], ['music', 0], ['sfx', 0]]) if (Number.isFinite(v[key])) out[key] = Math.max(min, Math.min(1, v[key]));
    if (Number.isInteger(v.level)) out.level = Math.max(0, Math.min(QUALITY_LEVELS.length - 1, v.level));
    if (out.auto) Object.assign(out, QUALITY_LEVELS[out.level]);
    return out;
}

const gfx = cleanSettings((() => {
    try { return JSON.parse(localStorage.getItem(SETTINGS_STORE) || 'null'); } catch (e) { return null; }
})());

// Частицы выключает и Mega Hack, и слабое качество картинки
const particlesHidden = () => mhState.noParticles || !gfx.particles;

function saveGfx() {
    try { localStorage.setItem(SETTINGS_STORE, JSON.stringify(gfx)); return true; } catch (e) { return false; }
}

function setQualityLevel(level) {
    const before = gfx.scale;
    gfx.level = Math.max(0, Math.min(QUALITY_LEVELS.length - 1, level));
    Object.assign(gfx, QUALITY_LEVELS[gfx.level]);
    if (gfx.scale !== before) resizeMainCanvas();
    saveGfx();
}

let viewW = 0;
let viewH = 0;

function resizeMainCanvas() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1) * gfx.scale;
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
    chestDays: {}, // старые сохранения: сундуки раз в день, больше не используется
    selectedBallSkin: 'ball_classic',
    selectedUfoSkin: 'ufo_classic',
    selectedSpiderSkin: 'spider_classic',
    orbs: 0,
    chestOpenedAt: {}, // { silver|gold: время открытия, мс }
    levelCoins: {}, // { id уровня: [номера собранных секретных монет по порядку x] }
    levelBest: {}, // { id уровня: лучший процент }
    periodClaims: {}, // { daily|weekly: [номера периодов с полученной наградой] }
    periodWins: {},
    claimedQuests: [],
    chestsOpened: 0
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
function showToast(msg, duration) {
    const box = document.getElementById('toastBox');
    if (!box) return;
    box.textContent = msg;
    box.style.opacity = '1';
    clearTimeout(toastTimer);
    // Длинное сообщение с наградами нужно успеть прочитать
    toastTimer = setTimeout(() => { box.style.opacity = '0'; }, duration || Math.min(6000, 2400 + Math.max(0, msg.length - 40) * 45));
}

// Возвращает false, если браузер не дал записать: тогда нельзя говорить игроку «сохранено»
function saveAllData() {
    try {
        localStorage.setItem('nd22_stats', JSON.stringify(userStats));
        localStorage.setItem('nd22_custom', JSON.stringify(savedCustomLevels));
        return true;
    } catch (e) {
        showToast('Не удалось сохранить: хранилище браузера переполнено или отключено');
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
            if (Array.isArray(def) ? Array.isArray(val) : typeof val === typeof def && !Array.isArray(val)) userStats[key] = val;
        }
    }
    cleanEconomy();
    const hex = /^#[0-9a-f]{6}$/i;
    if (!hex.test(userStats.primaryColor)) userStats.primaryColor = '#22d3ee';
    if (!hex.test(userStats.secondaryColor)) userStats.secondaryColor = '#d946ef';
    const cu = readStored('nd22_custom');
    if (Array.isArray(cu)) {
        savedCustomLevels = cu.flatMap(loadCustomLevel);
        // Не теряем то, что не прошло проверку: следующая запись затёрла бы оригинал
        if (savedCustomLevels.length < cu.length) {
            try { localStorage.setItem('nd22_custom_backup', JSON.stringify(cu)); } catch (e) {}
        }
    }
    migrateServerLevels();
}

function loadCustomLevel(raw) {
    try {
        // Редактор первой версии разрешал ставить объекты дальше конца уровня: удлиняем уровень, а не теряем его
        const far = Array.isArray(raw.objects) ? raw.objects.reduce((m, o) => Math.max(m, Number.isInteger(o?.x) ? o.x : 0), 0) : 0;
        const level = far > raw.length ? { ...raw, length: far + 10 } : raw;
        return [{ ...LevelFormat.validate(level), id: String(raw.id).replace(/\W/g, ''), author: userStats.nickname, diff: 'Custom', stars: 0 }];
    } catch (e) { return []; }
}

// В первой версии «опубликованные на сервер» уровни лежали только в этом браузере, в отдельном списке.
// Свои уровни из него переносим в «Мои уровни», один раз; сам список не трогаем
function migrateServerLevels() {
    const old = readStored('nd22_server');
    if (!Array.isArray(old) || readStored('nd22_server_moved')) return;
    const known = new Set(savedCustomLevels.map(l => l.id));
    const moved = old.filter(raw => String(raw?.id).startsWith('custom_')).flatMap(loadCustomLevel)
        .filter(l => !known.has(l.id) && known.add(l.id));
    savedCustomLevels = [...savedCustomLevels, ...moved];
    try {
        if (moved.length) localStorage.setItem('nd22_custom', JSON.stringify(savedCustomLevels));
        localStorage.setItem('nd22_server_moved', '1');
    } catch (e) {}
}

// Числа и словари из сохранения: выбрасываем то, что не имеет смысла
function cleanEconomy() {
    for (const key of ['stars', 'goldCoins', 'silverCoins', 'orbs', 'chestsOpened']) {
        if (!Number.isFinite(userStats[key]) || userStats[key] < 0) userStats[key] = 0;
    }
    const filterMap = (map, fix) => Object.fromEntries(Object.entries(map).flatMap(([k, v]) => {
        const clean = fix(v);
        return clean === undefined ? [] : [[k, clean]];
    }));
    const ints = v => (Array.isArray(v) ? [...new Set(v.filter(Number.isInteger))] : undefined);
    userStats.chestOpenedAt = filterMap(userStats.chestOpenedAt, v => (Number.isFinite(v) ? v : undefined));
    userStats.levelCoins = filterMap(userStats.levelCoins, v => ints(v)?.filter(i => i >= 0 && i < 3));
    userStats.levelBest = filterMap(userStats.levelBest, v => (Number.isFinite(v) ? Math.min(100, Math.max(0, Math.floor(v))) : undefined));
    userStats.periodClaims = filterMap(userStats.periodClaims, ints);
    userStats.periodWins = filterMap(userStats.periodWins, v => (Number.isFinite(v) && v > 0 ? Math.floor(v) : undefined));
}

// Вторая вкладка с игрой не должна затирать прогресс первой
window.addEventListener('storage', (e) => {
    if (e.key !== 'nd22_stats' && e.key !== 'nd22_custom') return;
    loadAllData();
    updateHudCounters();
    refreshEconomyViews();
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
    const orbs = document.getElementById('hudOrbs');
    if (orbs) orbs.textContent = userStats.orbs;

    const qBot = document.getElementById('quickBotBtn');
    if (qBot) {
        qBot.textContent = mhState.botEnabled ? 'БОТ: ВКЛ' : 'БОТ: ВЫКЛ';
        qBot.className = mhState.botEnabled
            ? 'neon-btn px-3 py-1.5 rounded-2xl bg-emerald-600 border border-emerald-300 text-xs font-extrabold text-white shadow-lg'
            : 'neon-btn px-3 py-1.5 rounded-2xl bg-slate-900/90 border border-fuchsia-400/50 text-xs font-extrabold text-fuchsia-300 shadow-lg';
    }
}
