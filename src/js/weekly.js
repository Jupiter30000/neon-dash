'use strict';
// Собственные Daily и Weekly уровни: у каждого свой авторский сценарий (формат описан в levels.js)
const WEEKLY_LEVELS = (() => {
    const make = (id, kind, diff, stars, line, seed, demonRank = null) => {
        // Недельные демоны — все уровня Extreme и выше
        const spec = { ...parseScript(line), seed, D: difficultyValue(diff, demonRank, 0.82) };
        const meta = { id, kind, name: spec.name, diff: demonRank || diff, demonRank, stars, theme: spec.theme, rewarded: true, tier: demonRank ? 'demon' : stars >= 5 ? 'hard' : 'easy' };
        return LevelBuilder.lazy(meta, spec);
    };
    const demon = (n, rank, seed, line) => make(`weekly_${n}`, 'weekly', rank, 10, line, seed, rank);
    const day = (n, diff, stars, seed, line) => make(`daily_${n}`, 'daily', diff, stars, line, seed);
    return [
        demon(1, 'Hard Demon', 9101, 'Orbital Furnace|lava|oefz|girders,rings|rd|TPBC|c.spk!: @ j ok j oo j U ro D j / s.giants!: 4 2 6 3 5 1 6 / b.press: 2 2 1 2 w2 1 2 / c.orbit*: % g 2 j g y j W j / w.teeth!: 6 2 5 3 6 1 5 2 / p.saw: 2 1 1 2 1 1 / c.press^!: W j h B j w j'),
        demon(2, 'Insane Demon', 9203, 'Glacier Requiem|winter|nhwl|crystals,arches|sf|TPBA|s.doors!: 3 6 2 5 1 6 4 / c.spk: T j j2 j D s 2 j s j / u.needlei: 5 2 6 3 5 1 / w.crystaln*: % 6 2 5 3 6 1 5 3 / c.roof!: @ j o j k j U j D / b.rails: 1 w2 1 x1 2 v1 / s.pistons^: 3 5 2 6 4 1'),
        demon(3, 'Extreme Demon', 9307, 'Void Cathedral|space|spgxl|arches,windows|tt|TPBACZ|c.spk!: @ H j ok W j h oo j / w.spikes!: 6 2 7 1 5 3 6 2 5 / p.orbit: 1 q1 1 1 q1 1 / s.needle!: 4 6 2 5 1 6 3 / c.mine*: % g 2 w j g ro j B j / u.pendulum^: 3 6 1 5 2 7 / w.tunneln!: 5 3 6 2 5 4 6 / c.tow^!: W h W kk j'),
        demon(4, 'Legendary Demon', 9409, 'Toxic Mainframe|matrix|cvkyl|windows,eq|ps|TPBACZ|p.cage!: 1 1 1 2 1 1 1 / c.pop!: @ w ok w s 2 w s j W / s.doorsn!: 2 6 3 5 1 6 4 / b.big: 1 2 1 w1 1 2 1 / c.orbit*: % T j w j D g 2 j g H j / w.ringsi!: 6 2 5 1 6 3 7 / s.teeth^!: 3 6 2 5 1 7 / c.press^!: j h B W ok j / w.canyonn^: 5 2 6 3 5 1 6'),
        demon(5, 'Blood Demon', 9511, 'Crimson Undertow|ocean|ofhwl|cables,rings|st|TPBACZ|w.saws!: 6 2 7 1 6 2 5 3 7 / c.saw!: @ w W w ro U w B w / s.giantsn: 4 1 6 2 7 3 5 / u.drops!: 3 6 1 5 2 7 4 / c.hang*: % B j g 2 j j g kk j h j / p.pop^!: 1 1 2 1 1 1 / w.tunneln: 5 3 6 2 5 1 6 4 / b.rails!: 1 w1 1 v1 1 x2 / c.spk^!: j s 2 w s oko W j'),
        demon(6, 'Final Boss', 9613, 'Tempest Throne|storm|pwlfoz|arches,girders|dd|TPBACZ|c.press!: @ & W h W s 2 w s ro U D B j / w.teeth!: 7 1 6 2 7 1 5 3 6 2 / s.doorsn!: 1 6 2 7 1 5 3 / b.big^!: 1 1 w1 1 v1 1 1 / c.orbit*: % T w kk j D g 2 w j g H ro j / u.needlei^!: 6 1 5 2 7 1 / p.cage: 1 1 1 1 1 1 1 / w.tunnelni^!: 5 3 6 2 5 4 6 2 5 / s.giants^: 4 1 7 2 6 1 / c.tow^!: W h W B j s 2 j s oko W / w.spikes^!: 6 1 7 2 5 1 6'),
        day(1, 'Normal', 3, 8101, 'Morning Circuit|city|qak|cables,windows|rs|PB|c.spk: j j2 U j D o j / b.spk: 4 3 4 3 4 / c.hang*: % y j j L j D / s.ribbon: 4 5 6 4 3 2 4'),
        day(2, 'Easy', 2, 8203, 'Pine Run|winter|nak|crystals,hexes|pf|C|c.spk: 3 j j3 L j D j3 / u.ribbon: 4 5 5 3 3 4 / c.spk*: i j i U j D j / p.spk: 4 3 4 3'),
        day(3, 'Hard', 5, 8307, 'Harbor Lights|ocean|hqiy|windows,rays|sd|BA|s.bars: 4 4 6 3 2 5 / c.alt: j o j U j D w / b.orbit*: 3 q2 3 w3 3 / w.steps: 5 2 6 3 5 2'),
        day(4, 'Normal', 3, 8409, 'Gum Drop Alley|candy|mtbz|hexes,chains|tp|PZ|c.spk: y j yo j i j / p.spk: 3 3 3 2 3 / c.orbit*: & i i o j y j / u.pendulum: 4 5 3 4 6'),
        day(5, 'Harder', 7, 8511, 'Quartz Descent|cave|gisq|crystals,pillars|df|TAC|b.press: 3 2 3 2 3 / c.press*: % B j j U o D j / s.tunnel: 4 4 3 5 5 2 / p.orbit: 2 q2 2 2 q2'),
        day(6, 'Hard', 5, 8613, 'Dust Highway|sunset|ezmq|girders,cables|ss|PTZ|c.spk: T j j2 j D j / s.canyoni: 4 3 5 6 2 4 / c.gate*: > B j j h < j / w.ribbon: 5 3 6 2 6 3'),
        day(7, 'Insane', 8, 8719, 'Static Bloom|matrix|cjvy|eq,rings|ft|TPBA|w.rings: 6 2 5 3 6 1 5 / c.roof: ok j H j s 2 j s j / u.needlen*: % 3 5 2 6 4 2 / b.cage: 2 2 w2 1 2 2')
    ];
})();
