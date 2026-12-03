'use strict';
// =========================================================
// 3. ГЕНЕРАТОР 155 УНИКАЛЬНЫХ УРОВНЕЙ (5 НОВОГОДНИХ + 150 NEONA)
// =========================================================
function seededRng(seed) {
    let s = (seed * 9301 + 49297) % 233280;
    return () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
    };
}

function buildLevelObjects(length, seed, tier, isXmas) {
    const rng = seededRng(seed + 17);
    const objs = [];
    const add = (x, y, type, extra = {}) => objs.push({ x, y, type, ...extra });

    // Стартовый декор и триггер цвета
    add(3, 4, 'neon_orb_glow', { color: isXmas ? '#38bdf8' : '#d946ef' });
    add(6, 2, 'trig_color', { color: isXmas ? '#0ea5e9' : '#d946ef' });

    let x = 14;
    const modes = ['cube', 'ship', 'ball', 'ufo', 'wave', 'spider', 'cube'];
    let secIdx = 0;

    while (x < length - 28) {
        const mode = modes[(secIdx + (seed % 3)) % modes.length];
        const secLen = 75 + Math.floor(rng() * 35);
        const secEnd = Math.min(length - 26, x + secLen);

        // Портал режима + триггеры пульса/цвета/зума
        if (secIdx > 0 || mode !== 'cube') {
            add(x, 2, `portal_${mode}`);
            add(x + 1, 5, 'trig_pulse', { color: isXmas ? '#f43f5e' : '#22d3ee' });
            if (secIdx % 2 === 0) add(x + 2, 6, 'trig_zoom', { zoom: tier === 'demon' ? 1.08 : 1.02 });
            x += 8;
        }

        if (mode === 'cube') {
            while (x < secEnd - 12) {
                const pattern = Math.floor(rng() * 4);
                if (pattern === 0) {
                    // Одиночный или двойной шип с честным запасом
                    add(x, 0, 'spike');
                    if (tier !== 'easy' && rng() > 0.45) add(x + 1, 0, 'spike');
                    add(x, 3, 'neon_orb_glow', { color: '#22d3ee' });
                    x += tier === 'easy' ? 12 : 9;
                } else if (pattern === 1) {
                    // Ступенька из блоков Neona с орбом
                    for (let b = 0; b < 4; b++) add(x + b, 0, isXmas ? 'block_1_0' : 'block_dark_neon');
                    add(x + 1, 1, 'contour_line');
                    add(x + 6, 2, 'orb_yellow');
                    for (let b = 0; b < 4; b++) add(x + 9 + b, 2, 'block_grad_sunset');
                    add(x + 10, 3, 'decor_chain');
                    x += 18;
                } else if (pattern === 2) {
                    // Батут и высокая платформа
                    add(x, 0, 'pad_yellow');
                    for (let b = 0; b < 5; b++) add(x + 4 + b, 2, 'block_blue_pillar');
                    add(x + 6, 3, 'neon_beam_h');
                    x += 14;
                } else {
                    // Склон 45° и голубой орб гравитации
                    add(x, 0, 'slope_45');
                    add(x + 1, 1, 'block_dark_neon');
                    add(x + 2, 1, 'block_dark_neon');
                    add(x + 5, 2, 'orb_blue');
                    add(x + 8, 7, 'block_dark_neon');
                    add(x + 9, 7, 'block_dark_neon');
                    add(x + 12, 5, 'orb_blue');
                    x += 18;
                }
            }
        } else if (mode === 'ship' || mode === 'ufo') {
            // Потолочные и напольные колонны с широким коридором и шипами строго на потолке/полу
            while (x < secEnd - 14) {
                const gapY = 2 + Math.floor(rng() * 3); // 2..4
                add(x, 0, 'block_blue_pillar');
                add(x, 1, 'spike');
                add(x, 8, 'block_blue_pillar');
                add(x, 7, 'spike_down');
                add(x + 4, gapY + 1, 'neon_orb_glow', { color: '#d946ef' });
                x += tier === 'easy' ? 15 : 11;
            }
        } else if (mode === 'ball' || mode === 'spider') {
            // Коридор для Шара и Паука с зеркальными шипами на полу и потолке
            // Паук телепортируется мгновенно. Шару перелёт пол↔потолок занимает 33 кадра (~6 клеток),
            // поэтому полный цикл «шип снизу — шип сверху» с запасом на реакцию не короче 14 клеток
            const step = mode === 'spider'
                ? (tier === 'easy' ? 14 : 11)
                : (tier === 'easy' ? 17 : tier === 'demon' ? 14 : 15);
            const ceilOffset = mode === 'spider' ? 6 : Math.floor(step / 2);
            while (x < secEnd - 14) {
                add(x, 0, 'spike');
                add(x + ceilOffset, 8, 'spike_down');
                add(x + 3, 4, 'decor_tech_node');
                x += step;
            }
        } else if (mode === 'wave') {
            // Волновой тоннель с зеркальными потолочными и напольными шипами
            while (x < secEnd - 14) {
                add(x, 0, 'spike');
                add(x + 6, 8, 'spike_down');
                add(x + 3, 4, 'neon_beam_v');
                x += tier === 'easy' ? 14 : 10;
            }
        }
        secIdx++;
    }

    // Финальный Dash Orb и финишная арка
    add(length - 20, 2, 'orb_dash');
    add(length - 10, 3, 'neon_orb_glow', { color: '#facc15' });
    return objs;
}

function generateOfficialLevels() {
    const list = [];
    const xmasNames = [
        { name: 'Winter Dash', diff: 'Easy', stars: 2, tier: 'easy', len: 680 },
        { name: 'Snowstorm Pulse', diff: 'Normal', stars: 3, tier: 'easy', len: 720 },
        { name: 'Candy Cane Clubstep', diff: 'Hard', stars: 5, tier: 'hard', len: 760 },
        { name: 'Frostbite Wave', diff: 'Insane', stars: 8, tier: 'hard', len: 820 },
        { name: "Santa's Extreme Gift", diff: 'Extreme Demon', stars: 10, tier: 'demon', demonRank: 'Extreme Demon', len: 880 }
    ];
    xmasNames.forEach((xl, idx) => {
        list.push({
            id: `xmas_${idx + 1}`,
            num: idx + 1,
            name: xl.name,
            diff: xl.diff,
            demonRank: xl.demonRank || null,
            stars: xl.stars,
            tier: xl.tier,
            isXmas: true,
            length: xl.len,
            objects: buildLevelObjects(xl.len, 100 + idx * 37, xl.tier, true)
        });
    });

    const baseNames = ['Stereo Madness', 'Back On Track', 'Polargeist', 'Dry Out', 'Base After Base', 'Can’t Let Go', 'Jumper', 'Time Machine', 'Cycles', 'xStep', 'Clutterfunk', 'Theory of Everything', 'Electroman Adventures', 'Clubstep', 'Electrodynamix', 'Hexagon Force', 'Blast Processing', 'TOE 2', 'Geometrical Dominator', 'Deadlocked', 'Fingerdash', 'Dash'];
    for (let i = 0; i < 150; i++) {
        const num = i + 6;
        const title = i < baseNames.length ? baseNames[i] : `Neona Pulse #${i + 1}`;
        let diff = 'Normal', stars = 3, tier = 'easy', demonRank = null;
        if (i % 5 === 1) { diff = 'Hard'; stars = 5; tier = 'hard'; }
        else if (i % 5 === 2) { diff = 'Harder'; stars = 7; tier = 'hard'; }
        else if (i % 5 === 3) { diff = 'Insane'; stars = 9; tier = 'hard'; }
        else if (i % 5 === 4) {
            demonRank = DEMON_RANKS[Math.floor(i / 5) % DEMON_RANKS.length];
            diff = demonRank;
            stars = 10;
            tier = 'demon';
        }
        const len = 700 + (i % 6) * 40;
        list.push({
            id: `off_${num}`,
            num,
            name: title,
            diff,
            demonRank,
            stars,
            tier,
            isXmas: false,
            length: len,
            objects: buildLevelObjects(len, 500 + i * 53, tier, false)
        });
    }
    return list;
}
