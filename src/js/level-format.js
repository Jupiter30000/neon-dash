'use strict';
// Общий формат уровня для игры (браузер) и модерации (Node в GitHub Actions).
// Всё, что приходит извне, проходит через validate().
const LevelFormat = (() => {
    const TYPES = [
        'block_dark_neon', 'block_grad_sunset', 'block_blue_pillar', 'block_1_0', 'slope_45',
        'spike', 'spike_down',
        'orb_yellow', 'orb_pink', 'orb_blue', 'orb_green', 'orb_spider', 'orb_dash',
        'pad_yellow', 'pad_pink',
        'portal_cube', 'portal_ship', 'portal_ball', 'portal_ufo', 'portal_wave', 'portal_spider',
        'neon_orb_glow', 'contour_line', 'neon_beam_h', 'neon_beam_v', 'decor_chain', 'decor_tech_node',
        'trig_pulse', 'trig_color', 'trig_zoom'
    ];
    const PREFIX = 'ND1.';
    const MIN_LENGTH = 80;
    const MAX_LENGTH = 40000;
    const MAX_OBJECTS = 5000;
    const MAX_CODE = 60000;
    const MAX_JSON = 600000;
    const BPMS = [108, 120, 135, 144, 162];

    function check(cond, message) {
        if (!cond) throw new Error(message);
    }

    function cleanName(name) {
        const s = String(name ?? '').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, '').trim().slice(0, 40);
        return s || 'Без названия';
    }

    function validate(level) {
        check(level && typeof level === 'object', 'Уровень повреждён');
        const { length, objects } = level;
        check(Number.isInteger(length) && length >= MIN_LENGTH && length <= MAX_LENGTH, 'Недопустимая длина уровня');
        check(Array.isArray(objects) && objects.length > 0 && objects.length <= MAX_OBJECTS, `В уровне должно быть от 1 до ${MAX_OBJECTS} объектов`);
        return {
            ...(BPMS.includes(level.bpm) ? { bpm: level.bpm } : {}),
            name: cleanName(level.name),
            length,
            objects: objects.map(o => {
                check(o && TYPES.includes(o.type), 'Неизвестный тип объекта');
                check(Number.isInteger(o.x) && o.x >= 0 && o.x <= length, 'Объект вне уровня');
                check(Number.isInteger(o.y) && o.y >= 0 && o.y <= 11, 'Объект вне уровня');
                return o.multi ? { x: o.x, y: o.y, type: o.type, multi: true } : { x: o.x, y: o.y, type: o.type };
            })
        };
    }

    async function pipe(bytes, transform, limit) {
        const reader = new Blob([bytes]).stream().pipeThrough(transform).getReader();
        const chunks = [];
        let size = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.length;
            if (size > limit) { await reader.cancel(); throw new Error('Уровень слишком большой'); }
            chunks.push(value);
        }
        return new Uint8Array(await new Blob(chunks).arrayBuffer());
    }

    async function encode(level) {
        const v = validate(level);
        const compact = { n: v.name, l: v.length, b: v.bpm, o: v.objects.map(o => [o.x, o.y, o.type, o.multi ? 1 : 0]) };
        const bytes = await pipe(new TextEncoder().encode(JSON.stringify(compact)), new CompressionStream('gzip'), MAX_JSON);
        let bin = '';
        for (const b of bytes) bin += String.fromCharCode(b);
        const code = PREFIX + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        check(code.length <= MAX_CODE, 'Уровень слишком большой, чтобы им поделиться');
        return code;
    }

    async function decode(code) {
        check(typeof code === 'string' && code.startsWith(PREFIX) && code.length <= MAX_CODE, 'Это не код уровня Neon Dash');
        const bin = atob(code.slice(PREFIX.length).replace(/-/g, '+').replace(/_/g, '/'));
        const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
        const json = await pipe(bytes, new DecompressionStream('gzip'), MAX_JSON);
        const c = JSON.parse(new TextDecoder().decode(json));
        check(c && Array.isArray(c.o), 'Уровень повреждён');
        return validate({ name: c.n, length: c.l, bpm: c.b, objects: c.o.map(a => ({ x: a?.[0], y: a?.[1], type: a?.[2], multi: a?.[3] === 1 })) });
    }

    return { TYPES, BPMS, MAX_LENGTH, validate, encode, decode, cleanName };
})();
if (typeof module !== 'undefined') module.exports = LevelFormat;
