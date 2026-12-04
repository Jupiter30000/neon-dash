'use strict';
// =========================================================
// ЭКОНОМИКА: награды за прохождение, сферы, секретные монеты, сундуки, Daily/Weekly, квесты
// =========================================================
const MINUTE = 60000;

// gold, silver, orbs — диапазоны [от, до]
const CHESTS = {
    silver: { name: 'Малый сундук', cooldown: 8 * MINUTE, gold: [1, 3], silver: [8, 14], orbs: [20, 40] },
    gold: { name: 'Золотой сундук', cooldown: 20 * MINUTE, gold: [25, 40], silver: [30, 50], orbs: [150, 250] }
};

const PERIOD_REWARDS = {
    daily: { gold: 10, silver: 20, orbs: 150 },
    weekly: { gold: 40, silver: 60, orbs: 500 }
};

const COINS_PER_LEVEL = 3;
const SECRET_COIN_REWARD = { gold: 2, silver: 0, orbs: 20 };

function emptyReward() {
    return { gold: 0, silver: 0, orbs: 0 };
}

function addReward(target, r) {
    for (const k of ['gold', 'silver', 'orbs']) target[k] += r[k] || 0;
    return target;
}

function grantReward(r) {
    userStats.goldCoins += r.gold || 0;
    userStats.silverCoins += r.silver || 0;
    userStats.orbs += r.orbs || 0;
}

// «1 сфера», «2 сферы», «5 сфер»
function plural(n, one, few, many) {
    const tail = n % 100, last = n % 10;
    if (tail > 10 && tail < 15) return many;
    return last === 1 ? one : last > 1 && last < 5 ? few : many;
}
const orbWord = n => plural(n, 'сфера', 'сферы', 'сфер');
const starWord = n => plural(n, 'звезда', 'звезды', 'звёзд');

function rewardText(r) {
    return [r.gold && `+${r.gold} золота`, r.silver && `+${r.silver} серебра`, r.orbs && `+${r.orbs} ${orbWord(r.orbs)}`].filter(Boolean).join(', ');
}

function rewardHtml(r) {
    return [['gold', r.gold], ['silver', r.silver], ['orb', r.orbs]].filter(([, n]) => n)
        .map(([name, n]) => `<span class="reward-chip">${icon(name)} +${n}</span>`).join('');
}

// ---------- Сундуки ----------
// Часы перевели назад: время открытия оказалось «в будущем». Считаем, что сундук открыт сейчас,
// чтобы ожидание никогда не превышало один обычный перерыв.
function chestRemaining(kind, now = Date.now()) {
    let openedAt = userStats.chestOpenedAt[kind];
    if (!Number.isFinite(openedAt)) return 0;
    if (openedAt > now) {
        openedAt = userStats.chestOpenedAt[kind] = now;
        saveAllData();
    }
    return Math.max(0, openedAt + CHESTS[kind].cooldown - now);
}

function openChest(kind, now = Date.now(), rng = Math.random) {
    const chest = CHESTS[kind];
    if (!chest || chestRemaining(kind, now) > 0) return null;
    const roll = ([lo, hi]) => lo + Math.floor(rng() * (hi - lo + 1));
    const reward = { gold: roll(chest.gold), silver: roll(chest.silver), orbs: roll(chest.orbs) };
    grantReward(reward);
    userStats.chestOpenedAt[kind] = now;
    userStats.chestsOpened += 1;
    saveAllData();
    return reward;
}

// «1д 02:03:04» или «00:14:59»; округляем вверх, чтобы 00:00:00 означало «уже готово»
function formatCountdown(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const days = Math.floor(total / 86400);
    const two = n => String(n).padStart(2, '0');
    const clock = `${two(Math.floor(total / 3600) % 24)}:${two(Math.floor(total / 60) % 60)}:${two(total % 60)}`;
    return days ? `${days}д ${clock}` : clock;
}

// ---------- Секретные монеты и сферы ----------
function levelCoinObjects(lvl) {
    return (lvl.objects || []).filter(o => o.type === 'coin').sort((a, b) => a.x - b.x || a.y - b.y).slice(0, COINS_PER_LEVEL);
}

function savedCoins(id) {
    return userStats.levelCoins[id] || [];
}

function collectedCoinIndices(lvl) {
    return levelCoinObjects(lvl).flatMap((o, i) => (o.used ? [i] : []));
}

function coinTotals(levels) {
    let have = 0, total = 0;
    for (const l of levels) {
        const n = levelCoinObjects(l).length;
        total += n;
        have += savedCoins(l.id).filter(i => i < n).length;
    }
    return { have, total };
}

function levelBestOf(id) {
    return userStats.completedIds.includes(id) ? 100 : userStats.levelBest[id] || 0;
}

// Три четверти запаса сфер выдаются по мере роста рекорда, остальное — за полное прохождение
function orbsForBest(stars, pct) {
    const pool = 40 + (stars || 0) * 20;
    return pct >= 100 ? pool : Math.floor(pool * 0.75 * pct / 100);
}

// Начисляет сферы только за улучшение рекорда. Возвращает, сколько начислено
function recordProgress(lvl, pct) {
    const best = levelBestOf(lvl.id);
    if (!lvl.rewarded || pct <= best) return 0;
    const orbs = orbsForBest(lvl.stars, pct) - orbsForBest(lvl.stars, best);
    userStats.levelBest[lvl.id] = pct;
    userStats.orbs += orbs;
    return orbs;
}

function recordRunProgress() {
    if (gameState !== 'PLAYING' || !activeLevel?.rewarded || !player || runUsedCheats) return;
    const pct = Math.min(99, Math.max(0, Math.floor((player.x / activeLevel.length) * 100)));
    if (pct <= levelBestOf(activeLevel.id)) return;
    const orbs = recordProgress(activeLevel, pct);
    saveAllData();
    updateHudCounters();
    if (orbs) showToast(`Новый рекорд: ${pct}% (+${orbs} ${orbWord(orbs)})`);
}

// ---------- Daily и Weekly ----------
function periodInfo(kind, now = Date.now()) {
    const d = new Date(now);
    // Номер местных суток: переход на летнее время и часовой пояс не сдвигают границу с полуночи
    const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    // 1 января 1970 — четверг, сдвиг на 3 дня делает границей недели понедельник
    const key = kind === 'daily' ? day : Math.floor((day + 3) / 7);
    const daysLeft = kind === 'daily' ? 1 : 7 - ((d.getDay() + 6) % 7);
    const endsAt = new Date(d.getFullYear(), d.getMonth(), d.getDate() + daysLeft).getTime();
    const pool = typeof WEEKLY_LEVELS === 'undefined' ? [] : WEEKLY_LEVELS.filter(l => l.kind === kind);
    const pick = k => (pool.length ? pool[k % pool.length] : null);
    return { kind, key, endsAt, level: pick(key), next: pool.length > 1 ? pick(key + 1) : null };
}

function periodClaimed(kind, key) {
    return (userStats.periodClaims[kind] || []).includes(key);
}

// Период берётся с запуска: начал до полуночи — награда засчитывается за тот день
function claimPeriodReward(lvl, now = Date.now()) {
    const kind = lvl.kind;
    if (!PERIOD_REWARDS[kind]) return null;
    let key = lvl.periodKey;
    if (!Number.isInteger(key)) {
        const info = periodInfo(kind, now);
        if (info.level?.id !== lvl.id) return null;
        key = info.key;
    }
    if (periodClaimed(kind, key)) return null;
    userStats.periodClaims[kind] = [...(userStats.periodClaims[kind] || []), key].slice(-60);
    userStats.periodWins[kind] = (userStats.periodWins[kind] || 0) + 1;
    grantReward(PERIOD_REWARDS[kind]);
    return PERIOD_REWARDS[kind];
}

// ---------- Прохождение уровня ----------
function applyCompletion(lvl, cheated, now = Date.now()) {
    const result = { cheated, stars: 0, newCoins: [], reward: emptyReward(), period: null };
    if (cheated || !lvl.rewarded) return result;

    const first = !userStats.completedIds.includes(lvl.id);
    // Сферы за рекорд считаются до отметки «пройден»
    result.reward.orbs += recordProgress(lvl, 100);

    const saved = savedCoins(lvl.id);
    result.newCoins = collectedCoinIndices(lvl).filter(i => !saved.includes(i));
    if (result.newCoins.length) {
        userStats.levelCoins[lvl.id] = [...saved, ...result.newCoins].sort((a, b) => a - b);
        for (let i = 0; i < result.newCoins.length; i++) {
            grantReward(SECRET_COIN_REWARD);
            addReward(result.reward, SECRET_COIN_REWARD);
        }
    }

    if (first) {
        userStats.completedIds.push(lvl.id);
        result.stars = lvl.stars || 0;
        userStats.stars += result.stars;
        const bonus = { gold: Math.ceil(result.stars / 2) + 1, silver: result.stars * 2, orbs: 0 };
        grantReward(bonus);
        addReward(result.reward, bonus);
    }

    result.period = claimPeriodReward(lvl, now);
    if (result.period) addReward(result.reward, result.period);
    saveAllData();
    return result;
}

function completeLevel() {
    const result = applyCompletion(activeLevel, runUsedCheats);
    let message = 'Уровень пройден!';
    if (result.cheated) message = 'Пройдено с читами: награда не начисляется';
    else {
        const parts = [
            result.stars && `+${result.stars} ${starWord(result.stars)}`,
            rewardText(result.reward),
            result.newCoins.length && `секретные монеты: +${result.newCoins.length}`,
            result.period && (activeLevel.kind === 'daily' ? 'награда дня получена' : 'награда недели получена')
        ].filter(Boolean);
        if (parts.length) message = `Уровень пройден! ${parts.join(', ')}`;
    }
    updateHudCounters();
    showToast(message);
    exitLevel();
}

// ---------- Квесты ----------
const QUESTS = [
    { id: 'q_first', name: 'Первые шаги', text: 'Пройди 1 уровень', goal: 1, value: () => userStats.completedIds.length, reward: { gold: 5, orbs: 50 } },
    { id: 'q_levels', name: 'Марафонец', text: 'Пройди 10 уровней', goal: 10, value: () => userStats.completedIds.length, reward: { gold: 30, orbs: 300 } },
    { id: 'q_stars', name: 'Звездочёт', text: 'Набери 50 звёзд', goal: 50, value: () => userStats.stars, reward: { gold: 25, silver: 50 } },
    { id: 'q_coins', name: 'Искатель тайн', text: 'Найди 9 секретных монет', goal: 9, value: () => Object.values(userStats.levelCoins).reduce((n, a) => n + a.length, 0), reward: { gold: 35, orbs: 250 } },
    { id: 'q_chests', name: 'Кладоискатель', text: 'Открой 10 сундуков', goal: 10, value: () => userStats.chestsOpened, reward: { gold: 20, silver: 40 } },
    { id: 'q_daily', name: 'Постоянство', text: 'Забери 3 награды Daily', goal: 3, value: () => userStats.periodWins.daily || 0, reward: { gold: 25, orbs: 200 } },
    { id: 'q_weekly', name: 'Недельное испытание', text: 'Забери награду Weekly', goal: 1, value: () => userStats.periodWins.weekly || 0, reward: { gold: 30, orbs: 300 } }
];

function claimQuest(id) {
    const quest = QUESTS.find(q => q.id === id);
    if (!quest || userStats.claimedQuests.includes(id)) return;
    if (quest.value() < quest.goal) return showToast('Квест ещё не выполнен');
    userStats.claimedQuests.push(id);
    grantReward(quest.reward);
    saveAllData();
    updateHudCounters();
    renderHubSubTab();
    showToast(`Квест выполнен: ${rewardText(quest.reward)}`);
}

// ---------- Рекорд при гибели и перезапуске ----------
// Физика и цикл игры не знают об экономике: оборачиваем их функции здесь
if (typeof triggerPlayerDeath === 'function') {
    const die = triggerPlayerDeath;
    triggerPlayerDeath = function () {
        const fresh = !!player && !player.deathHandled;
        die();
        if (fresh) recordRunProgress();
    };
}
if (typeof restartCurrentLevel === 'function') {
    const restart = restartCurrentLevel;
    restartCurrentLevel = function () {
        recordRunProgress();
        restart();
    };
}
