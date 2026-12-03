'use strict';
// Собственные Daily и Weekly уровни: у каждого своя тема, зерно и сценарий секций
const WEEKLY_LEVELS = (() => {
    const roles = ['intro', 'build', 'drop', 'rest', 'build', 'drop'];
    // script: секции через пробел, «режим:фрагмент,фрагмент» (фрагменты идут первыми в секции)
    const sections = script => script.split(' ').map((part, i) => {
        const [mode, pats] = part.split(':');
        return { mode, role: roles[i % roles.length], ...(pats ? { pats: pats.split(',') } : {}) };
    });
    const make = (id, kind, name, diff, stars, theme, seed, length, script, demonRank = null) => ({
        id, kind, name, diff, demonRank, stars, theme, length, rewarded: true,
        tier: demonRank ? 'demon' : stars >= 5 ? 'hard' : 'easy',
        objects: LevelBuilder.build({ seed, theme, length, D: difficultyValue(diff, demonRank), sections: sections(script) })
    });
    const demon = (n, name, rank, theme, seed, script) => make(`weekly_${n}`, 'weekly', name, rank, 10, theme, seed, 900, script, rank);
    const day = (n, name, diff, stars, theme, seed, script) => make(`daily_${n}`, 'daily', name, diff, stars, theme, seed, 560, script);
    return [
        demon(1, 'Orbital Furnace', 'Hard Demon', 'lava', 9101, 'cube:orbStorm ship:buzzers ball:presses cube:pingPong wave:crushers spider:rush'),
        demon(2, 'Glacier Requiem', 'Insane Demon', 'winter', 9203, 'ship:crushers cube:highway ufo:inverted wave:mini cube:mini ball:flips'),
        demon(3, 'Void Cathedral', 'Extreme Demon', 'space', 9307, 'cube:dashClimb wave:warp spider:warp ship:needle cube:orbStorm ufo:buzzers'),
        demon(4, 'Toxic Mainframe', 'Legendary Demon', 'matrix', 9409, 'spider:buzzers cube:pingPong ship:warp ball:buzzers wave:inverted cube:crushers'),
        demon(5, 'Crimson Undertow', 'Blood Demon', 'ocean', 9511, 'wave:buzzers cube:surge ship:mini ufo:warp cube:highway spider:surge'),
        demon(6, 'Tempest Throne', 'Final Boss', 'storm', 9613, 'cube:orbStorm ship:surge wave:mini ball:rush spider:rush cube:dashClimb'),
        day(1, 'Morning Circuit', 'Normal', 3, 'city', 8101, 'cube ball cube ship'),
        day(2, 'Pine Run', 'Easy', 2, 'winter', 8203, 'cube ufo cube spider'),
        day(3, 'Harbor Lights', 'Hard', 5, 'ocean', 8307, 'ship:shelves cube:lift ball:greenOrbs wave'),
        day(4, 'Gum Drop Alley', 'Normal', 3, 'candy', 8409, 'cube:padPit spider cube:islands ufo'),
        day(5, 'Quartz Descent', 'Harder', 7, 'cave', 8511, 'ball:presses cube:crushers ship:tunnel spider:orbs'),
        day(6, 'Dust Highway', 'Hard', 5, 'sunset', 8613, 'cube:highway ship:inverted cube:slam wave'),
        day(7, 'Static Bloom', 'Insane', 8, 'matrix', 8719, 'wave:warp cube:dashClimb ufo:mini ball:surge')
    ];
})();
