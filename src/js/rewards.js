'use strict';
// Награды за прохождение
function completeLevel() {
    const lvl = activeLevel;
    let message = '🎉 Уровень пройден!';
    if (runUsedCheats) {
        message = '🎉 Пройдено с читами: награда не начисляется';
    } else if (lvl.rewarded && !userStats.completedIds.includes(lvl.id)) {
        userStats.completedIds.push(lvl.id);
        userStats.stars += lvl.stars;
        userStats.goldCoins += 1;
        saveAllData();
        updateHudCounters();
        message = `🎉 Уровень пройден! +${lvl.stars} ⭐ и +1 🪙`;
    }
    showToast(message);
    exitLevel();
}

