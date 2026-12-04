'use strict';
// =========================================================
// РИТМ-УРОВЕНЬ «ПУЛЬС НЕОНА»
// 144 BPM: одна доля = 4.5 клетки при скорости 10.8, то есть ровно 25 кадров физики.
// Единственный источник таймингов — SCORE (в долях). Из него строятся и препятствия
// (здесь), и аранжировка (music.js читает RHYTHM_LEVEL.cues).
// =========================================================
const RHYTHM_LEVEL = (() => {
    const BPM = 144;
    const SPEED = 10.8;
    const CELLS_PER_BEAT = SPEED * 60 / BPM; // 4.5
    const END_BEAT = 136;                    // 34 такта, 56.7 с

    // j — прыжок куба (параметр — рисунок препятствия), o — второе нажатие по орбу в воздухе,
    // h / r — зажать / отпустить (корабль и волна), m — портал смены режима
    const SCORE = [
        // Такты 0–1: отсчёт. Такты 2–9: куб
        [8, 'j', 'one'], [12, 'j', 'one'], [16, 'j', 'one'], [20, 'j', 'two'],
        [24, 'j', 'one'], [26, 'j', 'one'], [28, 'j', 'two'],
        [32, 'j', 'stepUp'], [34, 'j', 'stepOff'], [36, 'j', 'one'], [38, 'j', 'two'],
        // Такты 10–15: корабль
        [40, 'm', 'ship'],
        [40, 'h'], [41.5, 'r'], [44, 'h'], [45.5, 'r'], [48, 'h'], [50, 'r'],
        [52, 'h'], [53.5, 'r'], [56, 'h'], [58, 'r'],
        // Такты 16–21: куб
        [64, 'm', 'cube'],
        [68, 'j', 'two'], [70, 'j', 'one'], [72, 'j', 'orb'], [73, 'o'],
        [76, 'j', 'stepUp'], [78, 'j', 'stepOff'], [80, 'j', 'one'], [84, 'j', 'two'], [86, 'j', 'one'],
        // Такты 22–25: волна, зигзаг по долям, в конце — по полудолям
        [88, 'm', 'wave'],
        [88, 'h'], [89, 'r'], [90, 'h'], [91, 'r'], [92, 'h'], [93, 'r'], [94, 'h'], [95, 'r'],
        [96, 'h'], [97, 'r'], [98, 'h'], [99, 'r'], [100, 'h'], [100.5, 'r'], [101, 'h'], [101.5, 'r'],
        [102, 'h'], [103, 'r'],
        // Такты 26–33: финал
        [104, 'm', 'cube'],
        [108, 'j', 'two'], [110, 'j', 'one'], [112, 'j', 'orb'], [113, 'o'],
        [116, 'j', 'stepUp'], [118, 'j', 'stepOff'], [120, 'j', 'one'], [122, 'j', 'one'],
        [124, 'j', 'orb'], [125, 'o'], [128, 'j', 'two'], [130, 'j', 'two'],
        [132, 'j', 'orb'], [133, 'o']
    ];

    // Ворота корабля и волны: [доля, 'floor' | 'ceil', клетка с шипом]
    const GATES = [
        [42.25, 'floor', 4], [45, 'ceil', 6], [46.5, 'floor', 2], [48, 'ceil', 6], [50.25, 'floor', 3],
        [52.5, 'ceil', 6], [54.5, 'floor', 3], [56.25, 'ceil', 5], [58.5, 'floor', 4], [61.5, 'ceil', 4],
        // Волна поворачивает плавно, поэтому её верхние и нижние точки чуть позже долей
        [89.15, 'floor', 4], [90.15, 'ceil', 3], [91.15, 'floor', 4], [92.15, 'ceil', 3], [93.15, 'floor', 4], [94.15, 'ceil', 3],
        [95.15, 'floor', 4], [96.15, 'ceil', 3], [97.15, 'floor', 4], [98.15, 'ceil', 3], [99.15, 'floor', 4], [100.15, 'ceil', 3],
        [100.65, 'floor', 2], [101.15, 'ceil', 4], [101.65, 'floor', 1], [102.15, 'ceil', 4], [103.15, 'floor', 4]
    ];

    const TYPE = { j: 'jump', o: 'orb', h: 'hold', r: 'release', m: 'mode' };
    const seconds = beat => beat * 60 / BPM;
    const cues = SCORE.map(([beat, code, arg]) => ({
        beat,
        t: seconds(beat),
        type: TYPE[code],
        ...(code === 'm' ? { mode: arg } : {})
    }));
    cues.push({ beat: END_BEAT, t: seconds(END_BEAT), type: 'end' });

    const length = Math.round(END_BEAT * CELLS_PER_BEAT);
    const markers = [];
    const objects = [];
    const add = (x, y, type, extra = {}) => objects.push({ x, y, type, ...extra });
    const spikes = (from, count) => { for (let i = 0; i < count; i++) add(from + i, 0, 'spike'); };

    for (const [beat, code, arg] of SCORE) {
        const at = beat * CELLS_PER_BEAT; // позиция игрока в момент нажатия
        const x = Math.round(at);
        if (code === 'm') {
            // Портал срабатывает за 0.85 клетки: ставим на клетку дальше, чтобы он сработал сразу после доли
            add(x + 1, 2, `portal_${arg}`);
            add(x + 1, 5, 'trig_pulse');
            add(x + 2, 6, 'trig_color', { color: { ship: '#f472b6', cube: '#22d3ee', wave: '#a78bfa' }[arg] });
        } else if (code === 'j') {
            markers.push({ x, y: 0, type: 'neon_orb_glow', color: '#0e7490' });
            if (arg === 'one') spikes(x + 4, 1);
            else if (arg === 'two') spikes(x + 3, 2);
            else if (arg === 'orb') {
                // Без второго нажатия куб приземляется прямо в шипы
                add(x + 4, 2, 'orb_yellow');
                spikes(x + 8, 4);
            } else if (arg === 'stepUp') {
                for (let i = 5; i <= 12; i++) add(x + i, 0, i % 2 ? 'block_dark_neon' : 'block_grad_sunset');
            } else if (arg === 'stepOff') spikes(x + 4, 3);
        }
    }

    for (const [beat, side, tip] of GATES) {
        const at = beat * CELLS_PER_BEAT;
        // Если доля попадает между клетками, ставим один столб в ближайшую
        const x = Math.round(at);
        if (side === 'floor') {
            for (let y = 0; y < tip; y++) add(x, y, 'block_blue_pillar');
            add(x, tip, 'spike');
        } else {
            add(x, tip, 'spike_down');
            for (let y = tip + 1; y <= 8; y++) add(x, y, 'block_blue_pillar');
        }
    }

    // Финал: вспышки на сильных долях и арка на финише
    add(2, 6, 'trig_color', { color: '#22d3ee' });
    for (const beat of [120, 124, 128, 130, 132]) add(Math.round(beat * CELLS_PER_BEAT) + 1, 6, 'trig_pulse');
    add(Math.round(120 * CELLS_PER_BEAT) + 2, 7, 'trig_color', { color: '#facc15' });
    add(Math.round(120 * CELLS_PER_BEAT) + 3, 7, 'trig_zoom', { zoom: 1.04 });
    add(length - 1, 3, 'neon_orb_glow', { color: '#facc15' });

    return {
        id: 'rhythm_1',
        name: 'Пульс Неона',
        diff: 'Normal',
        stars: 5,
        tier: 'easy',
        rewarded: true,
        bpm: BPM,
        length,
        // Метки на земле идут первыми, чтобы препятствия рисовались поверх них
        objects: [...markers, ...objects],
        cues
    };
})();
