'use strict';
// Общий формат уровня для игры (браузер) и модерации (Node в GitHub Actions).
// Всё, что приходит извне, проходит через validate().
const LevelFormat = (() => {
    const TYPES = [
        'block_dark_neon', 'block_grad_sunset', 'block_blue_pillar', 'block_1_0', 'slope_45',
        'block_ice', 'block_brick', 'block_metal', 'block_lava', 'block_matrix', 'block_candy',
        'block_crystal', 'block_stone', 'block_glass', 'block_circuit', 'block_move', 'block_drop', 'block_rise',
        'spike', 'spike_down', 'spike_small', 'spike_small_down',
        'saw_small', 'saw', 'saw_big', 'saw_move', 'saw_drop', 'saw_pop', 'saw_orbit',
        'orb_yellow', 'orb_pink', 'orb_blue', 'orb_green', 'orb_spider', 'orb_dash', 'orb_red', 'orb_black', 'orb_dash_up', 'orb_dash_down',
        'pad_yellow', 'pad_pink', 'pad_red', 'pad_blue',
        'portal_cube', 'portal_ship', 'portal_ball', 'portal_ufo', 'portal_wave', 'portal_spider',
        'speed_slow', 'speed_normal', 'speed_fast', 'speed_faster', 'speed_fastest',
        'grav_flip', 'grav_normal', 'size_mini', 'size_normal', 'tp_high', 'tp_low', 'coin',
        'neon_orb_glow', 'contour_line', 'neon_beam_h', 'neon_beam_v', 'decor_chain', 'decor_tech_node',
        'decor_star', 'decor_crystal', 'decor_lamp', 'decor_arrow', 'decor_cloud', 'decor_torch',
        'decor_tree', 'decor_snowflake', 'decor_gear', 'decor_planet', 'decor_ring', 'decor_bubble',
        'trig_pulse', 'trig_color', 'trig_zoom', 'trig_shake',
        'trig_move', 'trig_rotate', 'trig_scale', 'trig_alpha', 'trig_toggle', 'trig_flash', 'trig_camera',
        'trig_bg', 'trig_ground', 'trig_beat', 'trig_tilt', 'trig_appear', 'trig_particles',
        'trig_osc', 'trig_follow', 'trig_spawn', 'trig_swap', 'trig_emitter', 'trig_burst', 'trig_ring', 'trig_trail', 'trig_hide',
        'trig_gravity', 'trig_speed', 'trig_flip', 'trig_warp', 'trig_static', 'trig_dark', 'trig_blur', 'trig_weather', 'trig_counter', 'trig_lasers',
        'grav_low', 'grav_high', 'grav_std',
        'deco_bar', 'deco_block', 'deco_strip', 'deco_pillar', 'deco_chain', 'deco_window', 'deco_ring', 'deco_arch',
        'deco_ray', 'deco_cable', 'deco_hex', 'deco_eq', 'deco_crystal', 'deco_girder',
        'block_neon', 'block_neon_fill', 'block_neon_h', 'block_neon_bar', 'block_slab', 'block_white',
        'block_tile', 'block_panel', 'block_stripes', 'block_gem', 'block_chrome', 'block_grid',
        'deco_neon_line', 'deco_neon_frame', 'deco_plate', 'deco_stripes', 'deco_dots', 'deco_gear',
        'deco_lantern', 'deco_pipes', 'deco_screen', 'deco_stars', 'deco_halo',
        'trig_channel', 'trig_chpulse', 'trig_chcycle', 'trig_wave', 'trig_stop', 'trig_spin', 'trig_beatpop',
        'trig_bloom', 'trig_spotlight', 'trig_edge', 'trig_glitch'
    ];
    const PREFIX = 'ND1.';
    const MIN_LENGTH = 80;
    const MAX_LENGTH = 40000;
    const MAX_OBJECTS = 9000;
    const MAX_CODE = 60000;
    const MAX_JSON = 600000;
    const BPMS = [108, 120, 135, 144, 162];
    const THEMES = ['city', 'winter', 'space', 'cave', 'sunset', 'ocean', 'lava', 'matrix', 'candy', 'storm'];
    const MAX_COINS = 3;
    const MAX_CHANNEL = 99;
    const ROTATIONS = [45, 90, 135, 180, 225, 270, 315];
    const APPEAR_STYLES = ['none', 'rise', 'drop', 'fade', 'pop', 'slide', 'spin'];
    const PARTICLE_KINDS = ['sparks', 'rain', 'snow', 'embers', 'confetti'];
    const EASES = ['linear', 'sineInOut', 'bounce', 'elastic', 'backInOut'];
    const HEX = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    const num = (min, max) => v => typeof v === 'number' && v >= min && v <= max;
    const int = (min, max) => v => Number.isInteger(v) && v >= min && v <= max;
    // Необязательные свойства объектов и их допустимые значения
    const EXTRA = {
        color: HEX, zoom: num(0.8, 1.25), group: int(1, 99), target: int(1, 99), dx: num(-50, 50), dy: num(-11, 11),
        dur: num(0, 10), ease: v => EASES.includes(v), value: num(-720, 720), layer: int(0, 9),
        w: int(1, 48), h: int(1, 12), depth: int(0, 2),
        // Цвета объекта: номер канала уровня или прямой цвет. base — основа, detail — детали
        base: v => int(1, MAX_CHANNEL)(v) || HEX(v), detail: v => int(1, MAX_CHANNEL)(v) || HEX(v),
        rot: v => ROTATIONS.includes(v), flipX: v => v === true, flipY: v => v === true,
        channel: int(1, MAX_CHANNEL)
    };

    const stripText = text => String(text ?? '').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, '').trim();

    // Каналы уровня: { номер: { color, name? } }. Пустой набор не записывается вовсе
    function cleanColors(colors) {
        if (!colors || typeof colors !== 'object' || Array.isArray(colors)) return null;
        const out = {};
        let count = 0;
        for (const [key, value] of Object.entries(colors)) {
            if (!/^[1-9]\d?$/.test(key) || !value || !HEX(value.color)) continue;
            const name = typeof value.name === 'string' ? stripText(value.name).slice(0, 24) : '';
            out[key] = { color: value.color.toLowerCase(), ...(name ? { name } : {}) };
            count++;
        }
        return count ? out : null;
    }

    function check(cond, message) {
        if (!cond) throw new Error(message);
    }

    function cleanName(name) {
        return stripText(name).slice(0, 40) || 'Без названия';
    }

    function extras(o) {
        const out = {};
        for (const [key, ok] of Object.entries(EXTRA)) if (o[key] !== undefined && ok(o[key])) out[key] = o[key];
        return out;
    }

    function validate(level) {
        check(level && typeof level === 'object', 'Уровень повреждён');
        const { length } = level;
        // Запущенный уровень хранит декор отдельно: при копировании он возвращается в общий список
        const objects = Array.isArray(level.deco) && Array.isArray(level.objects) ? level.deco.concat(level.objects) : level.objects;
        check(Number.isInteger(length) && length >= MIN_LENGTH && length <= MAX_LENGTH, 'Недопустимая длина уровня');
        check(Array.isArray(objects) && objects.length > 0 && objects.length <= MAX_OBJECTS, `В уровне должно быть от 1 до ${MAX_OBJECTS} объектов`);
        check(objects.filter(o => o?.type === 'coin').length <= MAX_COINS, `В уровне может быть не больше ${MAX_COINS} монет`);
        const colors = cleanColors(level.colors);
        return {
            ...(colors ? { colors } : {}),
            ...(BPMS.includes(level.bpm) ? { bpm: level.bpm } : {}),
            ...(THEMES.includes(level.theme) ? { theme: level.theme } : {}),
            name: cleanName(level.name),
            length,
            objects: objects.map(o => {
                check(o && TYPES.includes(o.type), 'Неизвестный тип объекта');
                check(Number.isInteger(o.x) && o.x >= 0 && o.x <= length, 'Объект вне уровня');
                check(Number.isInteger(o.y) && o.y >= 0 && o.y <= 11, 'Объект вне уровня');
                return { x: o.x, y: o.y, type: o.type, ...(o.multi ? { multi: true } : {}), ...extras(o) };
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
        // Каналы пишутся списком [номер, цвет без решётки, имя?]
        const channels = v.colors && Object.entries(v.colors).map(([id, c]) => [Number(id), c.color.slice(1), ...(c.name ? [c.name] : [])]);
        const compact = { n: v.name, l: v.length, b: v.bpm, t: v.theme, c: channels, o: v.objects.map(o => {
            const e = extras(o);
            return Object.keys(e).length ? [o.x, o.y, o.type, o.multi ? 1 : 0, e] : [o.x, o.y, o.type, o.multi ? 1 : 0];
        }) };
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
        const colors = Array.isArray(c.c) ? Object.fromEntries(c.c.filter(Array.isArray).map(a => [a[0], { color: `#${a[1]}`, name: a[2] }])) : null;
        return validate({ name: c.n, length: c.l, bpm: c.b, theme: c.t, colors, objects: c.o.map(a => ({ ...(a?.[4] && typeof a[4] === 'object' ? extras(a[4]) : {}), x: a?.[0], y: a?.[1], type: a?.[2], multi: a?.[3] === 1 })) });
    }

    return { TYPES, BPMS, THEMES, MAX_COINS, MAX_CHANNEL, ROTATIONS, cleanColors, MIN_LENGTH, MAX_LENGTH, MAX_OBJECTS, APPEAR_STYLES, PARTICLE_KINDS, EASES, validate, encode, decode, cleanName };
})();
if (typeof module !== 'undefined') module.exports = LevelFormat;
