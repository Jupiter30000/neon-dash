'use strict';
// =========================================================
// 5. ОТРИСОВКА СЦЕНЫ, ИГРОКА И ЭФФЕКТОВ
// =========================================================

// Спрайт иконки (с готовым свечением) рисуется один раз: shadowBlur в каждом кадре слишком дорог
const avatarSprites = new Map();
function getAvatarSprite(mode, skin, size, pCol, sCol, frame) {
    const key = `${mode}|${skin}|${size}|${pCol}|${sCol}|${frame}|${avatarGlow ? 1 : 0}`;
    let sprite = avatarSprites.get(key);
    if (sprite) return sprite;
    if (avatarSprites.size > 600) avatarSprites.clear();
    const res = 2;
    const box = Math.ceil(size * 2);
    const [shape, s] = sceneCanvas(box, box, res);
    s.translate(box / 2, box / 2);
    const half = size / 2;
    if (mode === 'wave') drawWaveSkin(s, half, skin, pCol, sCol);
    else if (mode === 'ship') drawShipSkin(s, half, skin, pCol, sCol);
    else if (mode === 'ball') drawBallSkin(s, half, skin, pCol, sCol);
    else if (mode === 'ufo') drawUfoSkin(s, half, skin, pCol, sCol);
    else if (mode === 'spider') drawSpiderSkin(s, half, skin, pCol, sCol, frame);
    else drawCubeSkin(s, half, skin, pCol, sCol);

    const [img, g] = sceneCanvas(box, box, res);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (avatarGlow) {
        g.shadowColor = pCol;
        g.shadowBlur = size * 0.36 * res;
        g.drawImage(shape, 0, 0);
        g.shadowBlur = size * 0.16 * res;
    }
    g.drawImage(shape, 0, 0);
    sprite = { img, box };
    avatarSprites.set(key, sprite);
    return sprite;
}

function drawPlayerAvatar(g, size, mode, skin, pCol, sCol, rotDeg, grav, frame = 0) {
    const sprite = getAvatarSprite(mode, skin, Math.round(size), pCol, sCol, mode === 'spider' ? frame : 0);
    g.save();
    // Паук не кувыркается: он всегда стоит на лапах, на потолке — зеркально
    if (mode !== 'spider') g.rotate((rotDeg * Math.PI) / 180);
    g.scale(1, grav);
    g.drawImage(sprite.img, -sprite.box / 2, -sprite.box / 2, sprite.box, sprite.box);
    g.restore();
}

// ---------- состояние только для картинки (на физику не влияет) ----------
const PORTAL_FLASH = {
    cube: '#4ade80', ship: '#f472b6', ball: '#f87171', ufo: '#fbbf24', wave: '#38bdf8', spider: '#c084fc'
};
const view = { edge: 12, stage: null, orbs: new Set(), run: null, time: 0, camOff: 0, zoom: 1, ceil: 0, accent: [34, 211, 238], baseAccent: '', trail: [], fx: [], flash: null, prev: null, coins: new Set(), emit: 0 };

const HEX6 = /^#[0-9a-f]{6}$/i;
const hexRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
// Округление ограничивает число спрайтов свечения во время плавной смены цвета
const rgbHex = rgb => '#' + rgb.map(v => Math.min(255, Math.round(v / 12) * 12).toString(16).padStart(2, '0')).join('');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// =========================================================
// ТРИГГЕРЫ В КАДРЕ
// Всё, что видно на экране, вычисляется только по положению игрока: чекпоинты, стартпозиция
// и покадровая перемотка получают ту же картинку без какого-либо накопленного состояния.
// Частицы эффектов не хранятся — их положения считаются из времени (нет мусора для сборщика).
// =========================================================
const CELLS_PER_SECOND = 10.8;
const APPEAR_NAMES = ['none', 'rise', 'drop', 'fade', 'pop', 'slide', 'spin'];
const PARALLAX = [1, 0.86, 0.68];
const PARALLAX_FOCUS = 7;
const frac = v => v - Math.floor(v);
const noise = n => frac(Math.sin(n * 127.1 + 31.7) * 43758.5453);

function buildStage(level) {
    const triggers = new Map();
    const solid = new Set();
    for (const o of level.objects) {
        if (o.type.startsWith('trig_')) {
            if (!triggers.has(o.type)) triggers.set(o.type, []);
            triggers.get(o.type).push(o);
        } else if (isSolidSquare(o)) solid.add(o.x + ',' + o.y);
    }
    for (const list of triggers.values()) list.sort((a, b) => a.x - b.x);
    // Неоновая кромка только на открытых гранях: толща стены темнее и не рябит
    for (const o of level.objects) {
        if (!solid.has(o.x + ',' + o.y) || !isSolidSquare(o)) { delete o.edges; continue; }
        o.edges = (solid.has(o.x + ',' + (o.y + 1)) ? 0 : 1) | (solid.has((o.x + 1) + ',' + o.y) ? 0 : 2)
            | (o.y === 0 || solid.has(o.x + ',' + (o.y - 1)) ? 0 : 4) | (solid.has((o.x - 1) + ',' + o.y) ? 0 : 8);
    }
    // Высоты блоков по столбцам: на них ложится тень игрока
    const columns = new Map();
    for (const o of level.objects) {
        if (!o.type.startsWith('block_') || o.rig) continue;
        if (!columns.has(o.x)) columns.set(o.x, []);
        columns.get(o.x).push(o.y);
    }
    const layers = [[], [], []];
    for (const o of level.deco || []) layers[Math.max(0, Math.min(2, o.depth ?? (o.type.startsWith('decor_') ? 1 : 0)))].push(o);
    for (const list of layers) list.sort((a, b) => a.x - b.x);
    const objects = level.objects.filter(o => !o.type.startsWith('trig_'));
    // В уровне тысячи объектов, а в кадре сотня: неподвижные лежат по возрастанию x, движущиеся проверяются всегда
    const still = [], moving = [];
    objects.forEach((o, i) => (o.dyn || o.type === 'saw_orbit' ? moving : still).push(i));
    still.sort((a, b) => objects[a].x - objects[b].x);
    return { triggers, layers, columns, objects, still, moving, paint: paintTimeline(level.colors, level.objects) };
}

// Объекты от from до to и все движущиеся, в порядке уровня (от него зависит, кто кого перекрывает)
function objectsBetween(stage, from, to) {
    const { objects, still } = stage;
    let lo = 0, hi = still.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (objects[still[mid]].x < from) lo = mid + 1; else hi = mid; }
    const picked = stage.moving.slice();
    for (let i = lo; i < still.length && objects[still[i]].x <= to; i++) picked.push(still[i]);
    return picked.sort((a, b) => a - b).map(i => objects[i]);
}

// Целый квадрат на своём месте: только такие сливаются в стену с общими кромками
const isSolidSquare = o => o.type.startsWith('block_') && o.type !== 'block_slab' && !o.rig && !(o.rot % 90) && !/_(move|drop|rise)$/.test(o.type);

const stageList = (stage, type) => stage.triggers.get(type) || [];

// Значение, которое триггеры плавно меняют по очереди
function channel(list, x, initial, target, mix = (a, b, k) => a + (b - a) * k) {
    let value = initial;
    for (const t of list) {
        if (x < t.x) break;
        value = mix(value, target(t, value), easedProgress(t, x));
    }
    return value;
}

const lastBefore = (list, x) => {
    let found = null;
    for (const t of list) { if (t.x > x) break; found = t; }
    return found;
};

// Триггеры, чьё действие ещё идёт: fn(триггер, доля пройденного, секунды с пересечения)
function running(list, x, seconds, fn) {
    for (const t of list) {
        if (t.x > x) break;
        const length = typeof seconds === 'function' ? seconds(t) : seconds;
        const age = (x - t.x) / CELLS_PER_SECOND;
        if (age < length) fn(t, length ? age / length : 1, age);
    }
}

const mixRgb = (a, b, k) => a.map((v, i) => v + (b[i] - v) * clamp(k, 0, 1));
// Слой цвета: [r, g, b, насколько он заменяет цвет темы]
const tintChannel = (list, x) => channel(list, x, [0, 0, 0, 0], (t, from) => {
    const rgb = hexRgb(HEX6.test(t.color) ? t.color : '#22d3ee');
    if (!from[3]) from.splice(0, 3, ...rgb);
    return [...rgb, 1];
}, mixRgb);

function readStage(stage, x) {
    const plain = list => list.filter(t => !t.target);
    const state = {
        accent: tintChannel(plain(stageList(stage, 'trig_color')), x),
        bg: tintChannel(stageList(stage, 'trig_bg'), x),
        ground: tintChannel(stageList(stage, 'trig_ground'), x),
        camX: channel(stageList(stage, 'trig_camera'), x, 0, t => clamp(t.dx || 0, -6, 6)),
        camY: channel(stageList(stage, 'trig_camera'), x, 0, t => clamp(t.dy || 0, -5, 5)),
        lock: channel(stageList(stage, 'trig_static'), x, 0, t => (t.value ?? 1) >= 0.5 ? 1 : 0),
        lockY: lastBefore(stageList(stage, 'trig_static'), x)?.dy || 0,
        tilt: channel(stageList(stage, 'trig_tilt'), x, 0, t => clamp(t.value ?? 3, -8, 8)),
        dark: channel(stageList(stage, 'trig_dark'), x, 0, t => clamp(t.value ?? 0.7, 0, 0.85)),
        blur: channel(stageList(stage, 'trig_blur'), x, 0, t => clamp(t.value ?? 0.7, 0, 1)),
        swap: channel(stageList(stage, 'trig_swap'), x, 0, (t, from) => from > 0.5 ? 0 : 1),
        weather: lastBefore(stageList(stage, 'trig_weather'), x),
        bloom: channel(stageList(stage, 'trig_bloom'), x, 0, t => clamp(t.value ?? 0.8, 0, 1)),
        hidden: (lastBefore(stageList(stage, 'trig_hide'), x)?.value ?? 0) >= 0.5,
        beat: null, trail: null, flash: null, shake: 0
    };
    running(stageList(stage, 'trig_beat'), x, t => t.dur ?? 4, t => { state.beat = t; });
    running(stageList(stage, 'trig_trail'), x, t => t.dur ?? 3, t => { state.trail = (t.value ?? 1) >= 0.5 ? t : null; });
    const flashes = stageList(stage, 'trig_flash').concat(plain(stageList(stage, 'trig_pulse'))).sort((a, b) => a.x - b.x);
    running(flashes, x, t => Math.max(0.15, t.dur ?? 0.5), (t, k) => {
        const power = (t.value ?? (t.type === 'trig_flash' ? 0.6 : 1)) * (t.type === 'trig_flash' ? 0.5 : 0.24) * (1 - k) * (1 - k);
        if (power > 0.01 && t.color) state.flash = { color: t.color, a: power };
    });
    running(stageList(stage, 'trig_shake'), x, t => t.dur ?? 0.4, (t, k) => { state.shake = Math.max(state.shake, (t.value ?? 9) * 0.55 * (1 - k)); });
    return state;
}

// ---------- прорисовка объектов с учётом групп, появления и слоёв ----------
function appearAt(stage, obj, ahead) {
    const t = lastBefore(stageList(stage, 'trig_appear'), obj.x);
    const style = APPEAR_NAMES[Math.round(t?.value ?? 0)] || 'none';
    if (style === 'none') return null;
    const k = clamp((view.edge - ahead) / 3.6, 0, 1);
    return k >= 1 ? null : { style, k };
}

function drawStageObject(g, stage, obj, sx, sy, cell, playerX) {
    if (isToggledOff(obj, playerX)) return;
    const appear = obj.type === 'coin' ? null : appearAt(stage, obj, obj.x - playerX);
    const rig = obj.rig;
    if (!appear && !rig) return drawWorldObject(g, obj, sx, sy, cell);
    g.save();
    let item = obj;
    const cx = sx + cell / 2, cy = sy - cell / 2;
    if (rig) {
        const shift = groupShift(obj, playerX);
        if (rig.alpha.length) g.globalAlpha *= clamp(channel(rig.alpha, playerX, 1, t => t.value ?? 0.2), 0, 1);
        if (rig.spawn.length) {
            // Только что появившийся по очереди объект «вспыхивает»
            const born = rig.spawn[rig.spawn.length - 1];
            const since = playerX - born.x - CELLS_PER_SECOND * (born.dur ?? 1) * obj.order;
            if (since >= 0 && since < 4) { g.globalAlpha *= since / 4; g.translate(0, (1 - since / 4) * cell); }
        }
        if (shift.angle || shift.scale !== 1) {
            g.translate(cx, cy);
            g.rotate(shift.angle * Math.PI / 180);
            g.scale(shift.scale, shift.scale);
            g.translate(-cx, -cy);
        }
        // Вращение на месте и «прыжок в такт» крутят и увеличивают каждый объект вокруг его центра
        let pop = 1;
        running(rig.beatpop, playerX, t => t.dur ?? 4, (t, k) => {
            pop = 1 + (t.value ?? 0.25) * beatPulse(player.t || playerX / CELLS_PER_SECOND, activeLevel.bpm || 138) * Math.min(1, (1 - k) * 4);
        });
        if (shift.spin || pop !== 1) {
            const [ox, oy] = objectCenter(obj, sx, sy, cell);
            g.translate(ox, oy);
            g.rotate(shift.spin * Math.PI / 180);
            g.scale(pop, pop);
            g.translate(-ox, -oy);
        }
        const dye = lastBefore(rig.color, playerX);
        if (dye?.color) item = { ...obj, color: dye.color, base: colorParts(obj.type) === 1 ? undefined : obj.base, edges: obj.edges };
        running(rig.pulse, playerX, t => t.dur ?? 1, (t, k) => {
            const size = cell * 2.6;
            g.globalCompositeOperation = 'lighter';
            const keep = g.globalAlpha;
            g.globalAlpha = keep * (t.value ?? 1) * 0.55 * Math.sin(Math.PI * Math.min(1, k + 0.15));
            g.drawImage(glowSprite(t.color || '#ffffff'), cx - size / 2, cy - size / 2, size, size);
            g.globalAlpha = keep;
            g.globalCompositeOperation = 'source-over';
        });
    }
    if (appear) {
        const rest = 1 - appear.k;
        g.globalAlpha *= 0.15 + 0.85 * appear.k;
        if (appear.style === 'rise') g.translate(0, rest * rest * cell * 3);
        else if (appear.style === 'drop') g.translate(0, -rest * rest * cell * 3.5);
        else if (appear.style === 'slide') g.translate(rest * rest * cell * 3, 0);
        else if (appear.style === 'pop' || appear.style === 'spin') {
            g.translate(cx, cy);
            if (appear.style === 'spin') g.rotate(rest * Math.PI);
            const k = 0.25 + 0.75 * appear.k + Math.sin(appear.k * Math.PI) * 0.18;
            g.scale(k, k);
            g.translate(-cx, -cy);
        }
    }
    drawWorldObject(g, item, sx, sy, cell);
    g.restore();
}

// «Плотность декора»: часть украшений без групп не рисуется, всегда одна и та же
const decoSkipped = o => gfx.deco < 1 && !o.group && ((Math.round(o.x) * 7 + Math.round(o.y) * 13) % 10 + 10) % 10 >= gfx.deco * 10;

function drawDecoLayer(g, stage, depth, camCells, groundY, cell, W, playerX) {
    const list = stage.layers[depth], par = PARALLAX[depth];
    const from = camCells + PARALLAX_FOCUS - (PARALLAX_FOCUS + 4) / par - 52;
    const to = camCells + PARALLAX_FOCUS + (W / cell - PARALLAX_FOCUS + 4) / par + 6;
    let lo = 0, hi = list.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (list[mid].x < from) lo = mid + 1; else hi = mid; }
    for (let i = lo; i < list.length && list[i].x <= to; i++) {
        const o = list[i];
        const dx = o.rig ? objectOffsetX(o, playerX) : 0, dy = o.rig ? objectOffsetY(o, playerX) : 0;
        const sx = ((o.x + dx - camCells - PARALLAX_FOCUS) * par + PARALLAX_FOCUS) * cell;
        const wide = (o.w || 2) * cell + cell * 4;
        if (sx > W + cell * 4 || sx + wide < -cell * 4 || decoSkipped(o)) continue;
        drawStageObject(g, stage, o, sx, groundY - (o.y + dy) * cell, cell, playerX);
    }
}

// ---------- эффекты: частицы без состояния ----------
function drawWorldEffects(g, stage, x, camCells, groundY, cell, W, px, py, time) {
    if (particlesHidden()) return;
    const at = wx => (wx - camCells) * cell;
    g.save();
    g.globalCompositeOperation = 'lighter';
    // Излучатели: фонтан, вихрь, искры сверху, пузыри
    running(stageList(stage, 'trig_emitter'), x + 20, t => (t.dur ?? 3) + 4, t => {
        if (x > t.x + CELLS_PER_SECOND * (t.dur ?? 3)) return;
        const ex = at(t.x + 0.5), ey = groundY - t.y * cell, kind = Math.round(t.value || 0);
        if (ex < -cell * 6 || ex > W + cell * 6) return;
        const sprite = glowSprite(t.color || '#22d3ee');
        for (let i = 0; i < 26; i++) {
            const k = frac(time * (0.5 + noise(i) * 0.5) + noise(i + 40));
            let dx = (noise(i + 7) - 0.5) * 4 * k, dy = k * (4 + noise(i + 3) * 3) - k * k * 4;
            if (kind === 1) { const a = k * 9 + i; dx = Math.cos(a) * (0.4 + k * 1.8); dy = k * 7; }
            else if (kind === 2) { dx = (noise(i + 9) - 0.5) * 5; dy = 8 - k * 8; }
            else if (kind === 3) { dx = Math.sin(time * 2 + i) * 0.7 + (noise(i) - 0.5) * 2; dy = k * 8; }
            const size = cell * (0.55 - k * 0.4);
            g.globalAlpha = 0.85 * (1 - k);
            g.drawImage(sprite, ex + dx * cell - size / 2, ey - dy * cell - size / 2, size, size);
        }
        g.globalAlpha = 0.6;
        g.drawImage(sprite, ex - cell, ey - cell * 0.5, cell * 2, cell);
    });
    // Фейерверки
    running(stageList(stage, 'trig_burst'), x, 1.6, (t, k, age) => {
        const sprite = glowSprite(t.color || '#facc15');
        for (let s = 0; s < Math.round(t.value || 3); s++) {
            const a = age - s * 0.17;
            if (a < 0 || a > 1) continue;
            const bx = at(t.x + 5 + s * 2.4 + noise(t.x + s) * 3), by = groundY - (t.y + noise(s + t.x) * 2.5 - 1) * cell;
            for (let i = 0; i < 22; i++) {
                const angle = i / 22 * Math.PI * 2 + s, r = (1 - Math.pow(1 - a, 3)) * (2 + noise(i + s) * 1.6) * cell;
                const size = cell * 0.45 * (1 - a);
                g.globalAlpha = 1 - a;
                g.drawImage(sprite, bx + Math.cos(angle) * r - size / 2, by + Math.sin(angle) * r + a * a * cell * 2 - size / 2, size, size);
            }
        }
    });
    // Ударные волны от игрока
    running(stageList(stage, 'trig_ring'), x, 0.9, (t, k, age) => {
        for (let i = 0; i < Math.round(t.value || 2); i++) {
            const a = age * 1.6 - i * 0.16;
            if (a <= 0 || a >= 1) continue;
            g.globalAlpha = (1 - a) * 0.8;
            g.strokeStyle = t.color || '#ffffff';
            g.lineWidth = 1 + 5 * (1 - a);
            g.beginPath();
            g.arc(px, py, cell * (0.6 + a * 6), 0, Math.PI * 2);
            g.stroke();
        }
    });
    // Порталы и кольца затягивают частицы
    for (const o of stage.objects) {
        if (!o.type.startsWith('portal_') || Math.abs(o.x - camCells - 8) > 22) continue;
        const sprite = glowSprite(PORTAL_COLORS[o.type] || '#38bdf8'), ox = at(o.x + 0.5), oy = groundY - (o.y + 0.9) * cell;
        for (let i = 0; i < 12; i++) {
            const k = frac(time * 0.9 + i / 12), a = i * 2.4 + time * 2, r = (1 - k) * cell * 1.7, size = cell * 0.35 * k + 2;
            g.globalAlpha = k;
            g.drawImage(sprite, ox + Math.cos(a) * r * 0.7 - size / 2, oy + Math.sin(a) * r - size / 2, size, size);
        }
    }
    g.restore();
}

function drawWeather(g, kind, W, H, time, scroll) {
    if (particlesHidden() || !kind) return;
    const wrap = (v, m) => ((v % m) + m) % m;
    g.save();
    if (kind === 'fog') {
        const sprite = glowSprite('#94a3b8');
        for (let i = 0; i < 7; i++) {
            g.globalAlpha = 0.11;
            const w = W * 0.7;
            g.drawImage(sprite, wrap(noise(i) * W * 2 - scroll * 0.15 - time * (12 + i * 4), W + w) - w, H * (0.35 + noise(i + 3) * 0.45), w, H * 0.3);
        }
    } else if (kind === 'rain') {
        g.strokeStyle = 'rgba(186,230,253,0.5)'; g.lineWidth = 1.3; g.beginPath();
        for (let i = 0; i < 90; i++) {
            const y = wrap(noise(i) * H + time * (700 + noise(i + 5) * 400), H), x = wrap(noise(i + 11) * W - scroll * 0.25 - y * 0.25 - time * 120, W);
            g.moveTo(x, y); g.lineTo(x - 5, y + 18);
        }
        g.stroke();
    } else {
        const colors = kind === 'embers' ? ['#fb923c', '#fde047'] : kind === 'confetti' ? ['#fde68a', '#a5f3fc', '#fbcfe8', '#bbf7d0'] : kind === 'snow' ? ['#ffffff'] : ['#e0e7ff', '#67e8f9'];
        const rise = kind === 'embers' ? -1 : 1;
        for (let i = 0; i < 70; i++) {
            const speed = kind === 'sparks' ? 140 : 45 + noise(i + 2) * 70;
            const y = wrap(noise(i) * H + rise * time * speed, H);
            const x = wrap(noise(i + 17) * W - scroll * 0.2 + Math.sin(time * 1.7 + i) * 16, W);
            g.fillStyle = colors[i % colors.length];
            g.globalAlpha = 0.35 + 0.5 * noise(i + 23);
            const r = 1.5 + noise(i + 31) * (kind === 'confetti' ? 4 : 2.5);
            if (kind === 'sparks') g.fillRect(x, y, r * 4, 1.5);
            else if (kind === 'confetti') g.fillRect(x, y, r * 1.6 * Math.abs(Math.sin(time * 3 + i)) + 1, r * 0.8);
            else g.fillRect(x, y, r * 1.5, r * 1.5);
        }
    }
    g.restore();
}

// Эффекты поверх мира, в экранных координатах
function drawScreenEffects(g, stage, state, x, W, H, px, py, cell, time, scroll) {
    running(stageList(stage, 'trig_particles'), x, t => t.dur ?? 4, t => drawWeather(g, LevelFormat.PARTICLE_KINDS[Math.round(t.value || 0)], W, H, time, scroll));
    drawWeather(g, [null, 'rain', 'snow', 'embers', 'fog'][Math.round(state.weather?.value || 0)], W, H, time, scroll);
    if (!mhState.noFlash) running(stageList(stage, 'trig_lasers'), x, t => t.dur ?? 3, (t, k) => {
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.strokeStyle = t.color || '#f472b6';
        const count = Math.round(t.value || 4), fade = Math.min(1, k * 6, (1 - k) * 6);
        for (let i = 0; i < count; i++) {
            const base = W * (i + 0.5) / count, swing = Math.sin(time * (0.9 + noise(i) * 0.8) + i * 2) * W * 0.28;
            for (const [width, a] of [[9, 0.07], [2, 0.28]]) {
                g.globalAlpha = a * fade; g.lineWidth = width;
                g.beginPath(); g.moveTo(base, -10); g.lineTo(base + swing, H * 0.8); g.stroke();
            }
        }
        g.restore();
    });
    // Скоростные штрихи: триггер размытия или самые высокие скорости
    const rush = Math.max(state.blur, player.speedMult >= 1.5 || dashActive ? 0.35 : 0);
    if (rush > 0.02 && !particlesHidden()) {
        g.save();
        g.fillStyle = '#e0f2fe';
        for (let i = 0; i < 34 * rush; i++) {
            const speed = W * (1.6 + noise(i + 1) * 1.8), len = 40 + noise(i + 8) * 190 * rush;
            const lx = W - (((time * speed + noise(i) * (W + len)) % (W + len)));
            g.globalAlpha = 0.05 + 0.13 * noise(i + 4);
            g.fillRect(lx, noise(i + 13) * H, len, 1.5 + noise(i + 2) * 1.5);
        }
        if (state.blur > 0.05) {
            g.globalAlpha = state.blur * 0.16;
            g.globalCompositeOperation = 'lighter';
            g.drawImage(g.canvas, -cell * 0.35 * state.blur, 0, W, H);
        }
        g.restore();
    }
    if (!mhState.noFlash) {
        // Прожекторы: конусы света сверху медленно водят по уровню
        running(stageList(stage, 'trig_spotlight'), x, t => t.dur ?? 4, (t, k) => {
            const count = Math.round(t.value || 3), fade = Math.min(1, k * 6, (1 - k) * 6), color = HEX6.test(t.color) ? t.color : '#bae6fd';
            const beam = g.createLinearGradient(0, 0, 0, H * 0.85);
            beam.addColorStop(0, color + '80');
            beam.addColorStop(1, color + '00');
            g.save();
            g.globalCompositeOperation = 'lighter';
            g.fillStyle = beam;
            for (let i = 0; i < count; i++) {
                const top = W * (i + 0.5) / count, low = top + Math.sin(time * (0.7 + noise(i + 5) * 0.7) + i * 2.4) * W * 0.24, wide = W * 0.07;
                for (const [part, a] of [[1, 0.28], [0.45, 0.35]]) {
                    g.globalAlpha = a * fade;
                    drawPolygon(g, [[top - 6, -4], [top + 6, -4], [low + wide * part, H * 0.85], [low - wide * part, H * 0.85]]);
                    g.fill();
                }
            }
            g.restore();
        });
        // Свет по краям кадра
        running(stageList(stage, 'trig_edge'), x, t => Math.max(0.2, t.dur ?? 1.5), (t, k) => {
            const sprite = glowSprite(HEX6.test(t.color) ? t.color : '#fb7185'), depth = Math.min(W, H) * 0.32;
            g.save();
            g.globalCompositeOperation = 'lighter';
            g.globalAlpha = clamp((t.value ?? 0.7) * Math.min(1, k * 8, (1 - k) * 2.5), 0, 1) * 0.75;
            g.drawImage(sprite, -W * 0.2, -depth, W * 1.4, depth * 2);
            g.drawImage(sprite, -W * 0.2, H - depth, W * 1.4, depth * 2);
            g.drawImage(sprite, -depth, -H * 0.2, depth * 2, H * 1.4);
            g.drawImage(sprite, W - depth, -H * 0.2, depth * 2, H * 1.4);
            g.restore();
        });
    }
    // Помехи: горизонтальные полосы кадра ненадолго съезжают вбок
    if (!mhState.noShake && !mhState.noFlash) running(stageList(stage, 'trig_glitch'), x, t => t.dur ?? 0.6, (t, k) => {
        const power = (t.value ?? 0.5) * (1 - k), tick = Math.floor(time * 24);
        const ratio = g.canvas.height / H;
        g.save();
        for (let i = 0; i < 9; i++) {
            const y = noise(tick + i * 13) * H, h = 4 + noise(tick * 3 + i) * H * 0.07, shift = (noise(tick + i * 7) - 0.5) * cell * 3 * power;
            g.drawImage(g.canvas, 0, y * ratio, g.canvas.width, h * ratio, shift, y, W, h);
            g.globalAlpha = 0.25 * power;
            g.fillStyle = i % 2 ? '#22d3ee' : '#f472b6';
            g.fillRect(0, y, W, 2);
            g.globalAlpha = 1;
        }
        g.restore();
    });
    if (state.dark > 0.01) {
        // Темнота с прожектором: ближайшие препятствия всегда освещены
        const r = Math.max(cell * 13, W * 0.55);
        const grad = g.createRadialGradient(px + cell * 4.5, py, cell * 4, px + cell * 4.5, py, r);
        grad.addColorStop(0, 'rgba(1,2,8,0)');
        grad.addColorStop(0.55, `rgba(1,2,8,${state.dark * 0.55})`);
        grad.addColorStop(1, `rgba(1,2,8,${state.dark})`);
        g.fillStyle = grad;
        g.fillRect(0, 0, W, H);
    }
    if (state.flash && !mhState.noFlash) {
        g.globalAlpha = state.flash.a;
        g.fillStyle = state.flash.color;
        g.fillRect(0, 0, W, H);
        g.globalAlpha = 1;
    }
    running(stageList(stage, 'trig_counter'), x, t => t.dur ?? 1.5, (t, k) => {
        const from = Math.round(t.value || 3), left = Math.max(1, Math.ceil(from * (1 - k))), beat = 1 - frac(from * (1 - k));
        g.save();
        g.globalAlpha = 0.75 * Math.min(1, (1 - k) * 4);
        g.font = `900 ${Math.round(cell * (1.7 + 0.7 * (1 - beat)))}px Orbitron, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.shadowColor = t.color || '#facc15';
        g.shadowBlur = 24;
        g.fillStyle = '#ffffff';
        g.fillText(String(left), W / 2, H * 0.3);
        g.restore();
    });
}

let vignette = null;
function drawVignette(g, W, H) {
    if (!gfx.shadows) return;
    const key = `${W}x${H}`;
    if (vignette?.key !== key) {
        const [canvas, v] = sceneCanvas(W, H, 0.5);
        const grad = v.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.42, W / 2, H * 0.5, Math.max(W, H) * 0.72);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,6,0.5)');
        v.fillStyle = grad;
        v.fillRect(0, 0, W, H);
        // Направленный свет: тёплый блик из левого верхнего угла и тень в противоположном
        const sun = v.createRadialGradient(W * 0.08, -H * 0.15, 0, W * 0.08, -H * 0.15, Math.max(W, H) * 0.85);
        sun.addColorStop(0, 'rgba(255,244,214,0.17)');
        sun.addColorStop(0.5, 'rgba(190,220,255,0.05)');
        sun.addColorStop(1, 'rgba(190,220,255,0)');
        v.fillStyle = sun;
        v.fillRect(0, 0, W, H);
        const shade = v.createLinearGradient(W * 0.4, H * 0.35, W, H);
        shade.addColorStop(0, 'rgba(0,0,12,0)');
        shade.addColorStop(1, 'rgba(0,0,12,0.28)');
        v.fillStyle = shade;
        v.fillRect(0, 0, W, H);
        vignette = { key, canvas };
    }
    g.drawImage(vignette.canvas, 0, 0, W, H);
}

function beatPulse(t, bpm) {
    const beat = Math.max(0, t) * bpm / 60;
    const k = 1 - (beat % 1);
    return k * k * k * (Math.floor(beat) % 4 === 0 ? 1 : 0.65);
}

function addFx(fx) {
    if (particlesHidden()) return;
    if (view.fx.length > 170) view.fx.shift();
    fx.max = fx.life;
    view.fx.push(fx);
}

function burst(x, y, n, color, spread, up, size = 0.13) {
    for (let i = 0; i < n; i++) {
        addFx({ kind: 'sq', x: x + (Math.random() - 0.5) * 0.5, y, vx: (Math.random() - 0.65) * spread, vy: Math.random() * up, g: up > 0 ? 14 : -14, life: 0.22 + Math.random() * 0.25, color, size: size * (0.6 + Math.random() * 0.8) });
    }
}

// Тема из данных уровня уже задала neonAccent в physics.js; для выведенной темы берём свой цвет
function levelAccent() {
    return SCENE_NAMES.includes(activeLevel.theme) && HEX6.test(view.baseAccent) ? view.baseAccent : SCENE_THEMES[themeForLevel(activeLevel)].accent;
}

function resetRun() {
    view.run = player;
    view.baseAccent = neonAccent;
    view.accent = hexRgb(levelAccent());
    view.trail = [];
    // След волны начинается заново после возрождения
    if (player) player.trail = [];
    view.fx = [];
    view.flash = null;
    view.prev = null;
    view.camOff = 0;
    view.zoom = 1;
    view.punch = 0;
    view.ceil = 0;
    view.coins = new Set();
    view.orbs = new Set();
    view.stage = buildStage(activeLevel);
}

// Замечает события по изменению состояния игрока: прыжок, приземление, портал, телепорт паука
function watchPlayer(x, y, dt) {
    const p = userStats.primaryColor, s = userStats.secondaryColor;
    const cx = x + 0.5, cy = y + 0.5;
    const prev = view.prev;
    const feet = y + (player.grav === 1 ? 0.06 : 0.94);
    if (prev && !player.dead && dt > 0) {
        if (prev.mode !== player.mode) {
            const color = PORTAL_FLASH[player.mode] || p;
            view.flash = { color, a: 0.3 };
            view.trail = [];
            addFx({ kind: 'ring', x: cx, y: cy, life: 0.45, color, size: 2.8 });
            addFx({ kind: 'ring', x: cx, y: cy, life: 0.3, color: '#ffffff', size: 1.7 });
            burst(cx, cy, 14, color, 12, 8);
        } else if (player.mode === 'spider' && Math.abs(y - prev.y) > 1.2) {
            addFx({ kind: 'beam', x: cx, y: cy, y2: prev.y + 0.5, life: 0.28, color: s });
            burst(cx, feet, 8, p, 7, 5 * player.grav);
        } else if (player.mode === 'cube' || player.mode === 'ball') {
            if (!prev.onGround && player.onGround && prev.air > 0.08) burst(cx, feet, 7, '#ffffff', 6, 3.5 * player.grav);
            else if (prev.onGround && !player.onGround) burst(cx, feet, 5, p, 4, 2.5 * player.grav);
        }
        if (player.mode === 'ufo' && (player.vy - prev.vy) * player.grav > 5) addFx({ kind: 'ring', x: cx, y: cy - 0.4 * player.grav, life: 0.3, color: s, size: 1.2, flat: 0.35 });
        if (prev.grav !== player.grav && player.mode !== 'spider') addFx({ kind: 'ring', x: cx, y: cy, life: 0.25, color: p, size: 1.1 });
        punchEvents(prev, x, cx, cy, feet);
    }
    view.prev = { speed: player.speedMult, mode: player.mode, y, vy: player.vy, grav: player.grav, onGround: player.onGround, air: player.onGround ? 0 : (prev ? prev.air : 0) + dt };

    if (player.dead || dt <= 0) return;
    const last = view.trail[view.trail.length - 1];
    if (!last || x - last.x > 0.14) {
        view.trail.push({ x: cx, y: cy });
        if (view.trail.length > 150) view.trail.shift();
    }
    view.emit += dt;
    if (view.emit < 0.045) return;
    view.emit = 0;
    if (player.mode === 'ship') {
        addFx({ kind: 'sq', x: cx - 0.55, y: cy - 0.08 * player.grav, vx: -3 - Math.random() * 3, vy: (Math.random() - 0.5) * 2, g: 0, life: isHoldingInput ? 0.34 : 0.16, color: Math.random() > 0.5 ? '#facc15' : '#fb7185', size: isHoldingInput ? 0.22 : 0.12 });
    } else if (player.onGround && (player.mode === 'cube' || player.mode === 'ball')) {
        burst(cx - 0.4, feet, 1, p, 3, 2.4 * player.grav, 0.11);
    }
    if (dashActive) burst(cx - 0.4, cy, 3, s, 9, 3, 0.18);
}

// Толчок камеры: короткое приближение к игроку
function cameraPunch(strength) {
    if (!mhState.noShake) view.punch = Math.max(view.punch || 0, strength);
}

// Всплески на батутах, орбах, порталах и смене скорости. Только картинка: физика о них не знает
function punchEvents(prev, x, cx, cy, feet) {
    const particlesOn = !particlesHidden();
    if (prev.mode !== player.mode) cameraPunch(1);
    if (player.speedMult !== prev.speed) {
        const faster = player.speedMult > prev.speed;
        const color = faster ? '#fb923c' : '#38bdf8';
        cameraPunch(0.8);
        if (!mhState.noFlash) view.flash = { color, a: 0.22 };
        if (particlesOn) for (let i = 0; i < 22; i++) addFx({ kind: 'sq', x: cx + 1 + Math.random() * 9, y: cy - 3 + Math.random() * 6, vx: -(faster ? 28 : 12) - Math.random() * 14, vy: 0, g: 0, life: 0.2 + Math.random() * 0.25, color, size: 0.08 + Math.random() * 0.12 });
    }
    // Резкий толчок за кадр без опоры под рукой: батут или орб
    if (player.mode === 'wave' || player.mode === 'ship' || Math.abs(player.vy - prev.vy) < 7) return;
    const hit = view.stage?.objects.find(o => (o.type.startsWith('pad_') || o.type.startsWith('orb_')) && Math.abs(o.x - x) < 1.4);
    if (!hit) return;
    const color = (hit.type.startsWith('pad_') ? PAD_COLORS : ORB_COLORS)[hit.type] || '#facc15';
    cameraPunch(0.7);
    addFx({ kind: 'ring', x: cx, y: hit.type.startsWith('pad_') ? feet : cy, life: 0.35, color, size: 2.2, flat: hit.type.startsWith('pad_') ? 0.4 : 1 });
    if (particlesOn) burst(cx, feet, 14, color, 10, 9 * player.grav, 0.2);
}

// Удар бита: по кромке дороги пробегает свет
function drawBeatLine(g, accent, groundY, W, cell, pulse) {
    if (!gfx.glow || mhState.noFlash || pulse < 0.05) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(0.5, 0.3 * pulse);
    g.drawImage(glowSprite(accent), -W * 0.3, groundY - cell * 0.35, W * 1.6, cell * 0.7);
    g.restore();
}

function updateFx(dt) {
    view.punch = Math.max(0, (view.punch || 0) - dt * 4.5);
    for (let i = view.fx.length - 1; i >= 0; i--) {
        const f = view.fx[i];
        f.life -= dt;
        if (f.life <= 0) { view.fx.splice(i, 1); continue; }
        if (f.kind === 'sq') {
            f.x += f.vx * dt;
            f.y += f.vy * dt;
            f.vy -= f.g * dt;
        }
    }
    if (view.flash && (view.flash.a -= dt * 0.9) <= 0) view.flash = null;
}

function drawFx(g, camXCells, groundY, cell) {
    for (const f of view.fx) {
        const k = f.life / f.max;
        const x = (f.x - camXCells) * cell, y = groundY - f.y * cell;
        g.globalAlpha = Math.min(1, k * 1.4);
        if (f.kind === 'sq') {
            const r = f.size * cell * (0.4 + 0.6 * k);
            g.fillStyle = f.color;
            g.fillRect(x - r / 2, y - r / 2, r, r);
        } else if (f.kind === 'ring') {
            const r = f.size * cell * (1.05 - k);
            g.strokeStyle = f.color;
            g.lineWidth = 1 + 3.5 * k;
            g.beginPath();
            g.ellipse(x, y, r, r * (f.flat || 1), 0, 0, Math.PI * 2);
            g.stroke();
        } else {
            const y2 = groundY - f.y2 * cell;
            g.fillStyle = f.color;
            g.fillRect(x - cell * 0.3 * k, Math.min(y, y2), cell * 0.6 * k, Math.abs(y - y2));
            g.fillStyle = '#ffffff';
            g.fillRect(x - cell * 0.07 * k, Math.min(y, y2), cell * 0.14 * k, Math.abs(y - y2));
        }
    }
    g.globalAlpha = 1;
}

function strokeTrail(g, pts, color, width, alpha) {
    g.globalAlpha = alpha;
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
}

// След волны: вершины пройденного физикой пути плюс нынешнее (сглаженное по кадру) положение игрока
function wavePath(px, py, drawX, camXCells, groundY, cell) {
    const pts = [];
    for (const p of player.trail || []) {
        if (p.x >= drawX - 1e-6) break;
        pts.push([(p.x - camXCells + 0.5) * cell, groundY - (p.y + 0.5) * cell]);
    }
    pts.push([px, py]);
    return pts;
}

// Классический след: одна сплошная лента с острыми углами
function drawWaveBand(g, pts, p, s, width) {
    if (pts.length < 2) return;
    g.save();
    g.lineJoin = 'miter';
    g.miterLimit = 4;
    g.lineCap = 'butt';
    g.globalCompositeOperation = 'lighter';
    strokeTrail(g, pts, s, width * 2, 0.22);
    g.globalCompositeOperation = 'source-over';
    strokeTrail(g, pts, s, width * 1.3, 1);
    strokeTrail(g, pts, p, width, 1);
    strokeTrail(g, pts, '#ffffff', width * 0.34, 0.92);
    g.restore();
}

// У каждого режима свой след
function drawTrail(g, px, py, camXCells, groundY, cell, skin) {
    const mode = player.mode;
    if (mode === 'wave') {
        const drawX = camXCells + px / cell - 0.5;
        drawWaveBand(g, wavePath(px, py, drawX, camXCells, groundY, cell), userStats.primaryColor, userStats.secondaryColor, cell * (player.mini ? 0.18 : 0.3));
        return;
    }
    if (view.trail.length < 2 || particlesHidden()) return;
    const p = userStats.primaryColor, s = userStats.secondaryColor;
    const pts = view.trail.map(t => [(t.x - camXCells) * cell, groundY - t.y * cell]).filter(t => t[0] > -cell * 2 && t[0] < px);
    pts.push([px, py]);
    const n = pts.length;
    g.save();
    g.lineJoin = 'miter';
    g.lineCap = 'round';
    if (mode === 'ship' || mode === 'ufo') {
        // Лента сужается и гаснет к хвосту
        const from = Math.max(1, n - 26);
        for (let i = from; i < n; i++) {
            const k = (i - from + 1) / (n - from);
            const back = mode === 'ship' ? cell * 0.4 : 0;
            strokeTrail(g, [[pts[i - 1][0] - back, pts[i - 1][1]], [pts[i][0] - back, pts[i][1]]], mode === 'ship' ? p : s, cell * (mode === 'ship' ? 0.3 : 0.16) * k, 0.6 * k);
        }
    } else if (mode === 'ball') {
        for (let i = Math.max(0, n - 22); i < n - 3; i += 3) {
            const k = (i - n + 23) / 22;
            g.globalAlpha = 0.5 * k;
            g.strokeStyle = i % 2 ? p : s;
            g.lineWidth = 2;
            g.beginPath();
            g.arc(pts[i][0], pts[i][1], cell * 0.38 * k, 0, Math.PI * 2);
            g.stroke();
        }
    } else if (dashActive || player.speedMult > 1 || (mode === 'cube' && !player.onGround)) {
        // Куб и паук оставляют «послеобразы»
        for (let i = Math.max(0, n - 16); i < n - 3; i += 4) {
            const k = (i - n + 17) / 16;
            g.save();
            g.globalAlpha = (dashActive ? 0.55 : 0.3) * k;
            g.translate(pts[i][0], pts[i][1]);
            drawPlayerAvatar(g, cell * 0.92 * (0.55 + 0.45 * k), mode, skin, p, s, player.rot - (n - i) * 5 * player.grav, player.grav);
            g.restore();
        }
    } else if (mode === 'spider') {
        strokeTrail(g, pts.slice(-9), s, cell * 0.12, 0.5);
    }
    g.restore();
}

function drawCoinFallback(g, sx, sy, cell, time) {
    const x = sx + cell / 2, y = sy - cell / 2 + Math.sin(time * 3 + sx * 0.01) * cell * 0.06;
    const squeeze = 0.25 + 0.75 * Math.abs(Math.cos(time * 2.6));
    g.drawImage(glowSprite('#facc15'), x - cell * 0.8, y - cell * 0.8, cell * 1.6, cell * 1.6);
    g.fillStyle = '#facc15';
    g.strokeStyle = '#fff7cc';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(x, y, cell * 0.38 * squeeze, cell * 0.38, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = '#b45309';
    g.beginPath();
    g.ellipse(x, y, cell * 0.2 * squeeze, cell * 0.2, 0, 0, Math.PI * 2);
    g.stroke();
}

// Если objects.js сам умеет рисовать монеты, вторую поверх не накладываем
let objectsDrawCoins = null;

// Падающая звезда фона и погода живут по этому времени: на паузе оно стоит
let sceneClock = 0;

function renderScene(timeSec, alpha = 1) {
    const W = viewW;
    const H = viewH;
    // На узком (портретном) экране клетка меньше, иначе препятствия видно слишком поздно
    const cell = Math.max(22, Math.min(Math.max(34, Math.min(54, Math.floor(H / 12.5))), Math.floor(W / 16)));
    const groundY = Math.floor(H * 0.78);
    const playing = gameState === 'PLAYING' && !!activeLevel && !!player;
    const frozen = playing && typeof isGameFrozen === 'function' && isGameFrozen();
    const dt = frozen ? 0 : clamp(timeSec - view.time, 0, 0.1);
    view.time = timeSec;
    sceneClock += dt;

    if (playing) renderLevel(W, H, cell, groundY, alpha, dt);
    else renderMenuScene(W, H, cell, groundY);

    // Вспышки экрана
    if (!mhState.noFlash) {
        if (playing && view.flash) {
            ctx.globalAlpha = view.flash.a;
            ctx.fillStyle = view.flash.color;
            ctx.fillRect(0, 0, W, H);
            ctx.globalAlpha = 1;
        }
        if (screenFlash > 0.01) {
            ctx.fillStyle = `rgba(255, 255, 255, ${screenFlash})`;
            ctx.fillRect(0, 0, W, H);
        }
    }
}

// ---------- СВЕТ И ОБЪЁМ КАДРА ----------
// Какой свет отбрасывает объект на окружение (null — не светится)
function emitterColor(o) {
    const own = paintValue(o.detail) || paintValue(o.base);
    if (o.type.startsWith('orb_')) return paintValue(o.base) || ORB_COLORS[o.type];
    if (o.type.startsWith('portal_')) return paintValue(o.base) || PORTAL_COLORS[o.type];
    if (o.type.startsWith('saw')) return own || '#f43f5e';
    if (o.type === 'block_lava') return own || '#f97316';
    // В сплошной стене светит не каждый блок, иначе свет сливается в пятно
    if (o.type.startsWith('block_neon') || o.type === 'block_gem' || o.type === 'block_white') {
        return o.edges !== 0 && (o.x + o.y) % 2 === 0 ? own || (BLOCK_STYLES[o.type][2] ?? neonAccent) : null;
    }
    return null;
}

function drawLightSpill(g, objects, camCells, groundY, cell, W, playerX, pulse) {
    if (!gfx.glow) return;
    if (mhState.noBackground) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    let budget = 36;
    for (const o of objects) {
        if (!budget) break;
        if (o.dyn || o.x < camCells - 2 || o.x > camCells + W / cell + 2) continue;
        const color = emitterColor(o);
        if (!color || isToggledOff(o, playerX)) continue;
        budget--;
        const x = (o.x + 0.5 - camCells) * cell, y = groundY - (o.y + objectOffsetY(o, playerX) + 0.5) * cell;
        const size = cell * (o.type.startsWith('portal_') ? 4.6 : 3.2) * (1 + pulse * 0.06);
        const sprite = glowSprite(color);
        g.globalAlpha = 0.11 + 0.04 * pulse;
        g.drawImage(sprite, x - size / 2, y - size / 2, size, size);
        // Пятно света на дороге под низким источником
        if (o.y <= 3) {
            g.globalAlpha = 0.2 / (1 + o.y * 0.6);
            g.drawImage(sprite, x - cell * 1.5, groundY - cell * 0.16, cell * 3, cell * 0.7);
        }
    }
    g.restore();
}

// Столбы света из-за левого верхнего края, медленно плывущие за камерой. Рисуются один раз в буфер
let shafts = null;
function drawGodRays(g, W, groundY, scroll, time, pulse) {
    if (!gfx.glow) return;
    if (mhState.noBackground) return;
    const span = Math.ceil(W + 200), height = Math.ceil(groundY + 40);
    const key = `${span}x${height}`;
    if (shafts?.key !== key) {
        const [canvas, c] = sceneCanvas(span, height, 0.25);
        for (let i = 0; i < 6; i++) {
            const x = span * (i + 0.2 + noise(i + 211) * 0.6) / 6, width = span * (0.02 + noise(i + 212) * 0.05);
            const grad = c.createLinearGradient(0, 0, 0, height);
            grad.addColorStop(0, `rgba(225,238,255,${0.5 + noise(i + 213) * 0.4})`);
            grad.addColorStop(1, 'rgba(225,238,255,0)');
            c.fillStyle = grad;
            // Мягкий край: три вложенные полосы
            for (const k of [1.8, 1.2, 0.6]) {
                c.globalAlpha = 0.34;
                c.beginPath();
                c.moveTo(x - width * k / 2, 0);
                c.lineTo(x + width * k / 2, 0);
                c.lineTo(x + width * k * 1.3 + height * 0.42, height);
                c.lineTo(x - width * k * 1.3 + height * 0.42, height);
                c.fill();
            }
        }
        shafts = { key, canvas };
    }
    const shift = -((scroll * 0.06 + time * 5) % span);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.07 + 0.025 * pulse;
    for (let x = shift - height * 0.42; x < W; x += span) g.drawImage(shafts.canvas, x, groundY - height + 40, span, height);
    g.restore();
}

// Игрок — источник света: у ближних блоков загораются грани, повёрнутые к нему
function drawRimLight(g, blocks, hx, hy, cell, color) {
    if (!gfx.glow) return;
    if (!blocks.length) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = color;
    g.lineCap = 'round';
    for (const [sx, sy] of blocks) {
        const dx = hx - (sx + cell / 2), dy = hy - (sy - cell / 2);
        const near = 1 - Math.hypot(dx, dy) / (cell * 4.2);
        if (near <= 0) continue;
        g.beginPath();
        if (Math.abs(dx) > cell / 2) {
            const x = dx > 0 ? sx + cell - 1.5 : sx + 1.5;
            g.moveTo(x, sy - cell + 3);
            g.lineTo(x, sy - 3);
        }
        if (Math.abs(dy) > cell / 2) {
            const y = dy > 0 ? sy - 1.5 : sy - cell + 1.5;
            g.moveTo(sx + 3, y);
            g.lineTo(sx + cell - 3, y);
        }
        g.globalAlpha = 0.2 * near;
        g.lineWidth = cell * 0.2;
        g.stroke();
        g.globalAlpha = 0.8 * near;
        g.lineWidth = Math.max(1, cell * 0.035);
        g.stroke();
    }
    g.restore();
}

// Искра на полированной грани: у каждого блока своя фаза
function drawGlint(g, obj, sx, sy, cell, time) {
    if (!gfx.glow) return;
    const phase = (((obj.x * 7 + obj.y * 13) % 53) + time * 7) % 53;
    if (phase >= 4) return;
    const k = Math.sin(phase / 4 * Math.PI), r = cell * 0.34 * k;
    const x = sx + cell * (0.12 + phase * 0.06), y = sy - cell * 0.9;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.75 * k;
    g.fillStyle = '#ffffff';
    g.fillRect(x - r, y - 0.6, r * 2, 1.2);
    g.fillRect(x - 0.6, y - r * 0.7, 1.2, r * 1.4);
    g.drawImage(glowSprite('#ffffff'), x - r * 0.6, y - r * 0.6, r * 1.2, r * 1.2);
    g.restore();
}

// Дымка у горизонта отделяет игровой план от декораций
function drawHaze(g, accent, groundY, cell, W) {
    if (!gfx.glow) return;
    if (mhState.noBackground) return;
    const sprite = glowSprite(accent);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.13;
    g.drawImage(sprite, -W * 0.4, groundY - cell * 2.6, W * 1.8, cell * 5.2);
    g.restore();
}

// Пылинки перед камерой: крупные, размытые и быстрее мира. Положения считаются из прокрутки
function drawForeground(g, accent, W, H, scroll, time) {
    if (!gfx.glow || particlesHidden() || mhState.noBackground) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    const sprite = glowSprite(accent);
    for (let i = 0; i < 16; i++) {
        const size = 3 + noise(i + 61) * 15, speed = 1.15 + noise(i + 62) * 0.8, span = W + 80;
        const x = ((noise(i + 63) * span - scroll * speed - time * 14) % span + span) % span - 40;
        const y = noise(i + 64) * H + Math.sin(time * 0.8 + i) * 12;
        g.globalAlpha = 0.08 + 0.17 * noise(i + 65) * (20 - size) / 17;
        g.drawImage(sprite, x - size, y - size, size * 2, size * 2);
    }
    g.restore();
}

// Настоящее свечение ярких мест: кадр уменьшается, тёмное гасится возведением в степень и ложится обратно
let bloomBuffers = null;
function drawBloom(g, strength) {
    if (!gfx.glow) return;
    if (mhState.noBackground || strength <= 0) return;
    const src = g.canvas;
    const w = Math.max(2, Math.round(src.width / 6)), h = Math.max(2, Math.round(src.height / 6));
    if (!bloomBuffers || bloomBuffers.w !== w || bloomBuffers.h !== h) {
        const [a, ag] = sceneCanvas(w, h, 1), [b, bg] = sceneCanvas(w >> 1, h >> 1, 1);
        bloomBuffers = { w, h, a, ag, b, bg };
    }
    const { a, ag, b, bg } = bloomBuffers;
    ag.globalCompositeOperation = 'copy';
    ag.drawImage(src, 0, 0, w, h);
    ag.globalCompositeOperation = 'multiply';
    ag.drawImage(a, 0, 0);
    ag.drawImage(a, 0, 0);
    bg.globalCompositeOperation = 'copy';
    bg.drawImage(a, 0, 0, b.width, b.height);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(1, strength * 0.7);
    g.drawImage(a, 0, 0, src.width, src.height);
    g.globalAlpha = Math.min(1, strength);
    g.drawImage(b, 0, 0, src.width, src.height);
    g.restore();
}

// Мягкие отражения низких объектов в полированной кромке дороги
function drawReflections(g, objects, camCells, groundY, cell, W, playerX, hero) {
    if (!gfx.glow || mhState.noBackground) return;
    g.save();
    g.beginPath();
    g.rect(-cell, groundY + 2, W + cell * 2, cell * 2.2);
    g.clip();
    g.translate(0, groundY * 2 + 3);
    g.scale(1, -1);
    g.globalAlpha = 0.24;
    for (const o of objects) {
        if (o.y > 1 || o.rig || o.x < camCells - 2 || o.x > camCells + W / cell + 2 || !/^(block_|slope|spike|saw|orb_|pad_|portal_)/.test(o.type)) continue;
        drawWorldObject(g, o, (o.x - camCells) * cell, groundY - (o.y + objectOffsetY(o, playerX)) * cell, cell);
    }
    if (hero && hero.y < 2.5) {
        g.save();
        g.translate((hero.x - camCells + 0.5) * cell, groundY - (hero.y + 0.5) * cell);
        g.globalAlpha = 0.24 * (1 - hero.y / 2.5);
        drawPlayerAvatar(g, cell * 0.92, player.mode, selectedSkinFor(player.mode), userStats.primaryColor, userStats.secondaryColor, player.rot, player.grav);
        g.restore();
    }
    g.restore();
    // Чем глубже в полировке, тем слабее отражение
    const fade = g.createLinearGradient(0, groundY + 2, 0, groundY + cell * 2.2);
    fade.addColorStop(0, 'rgba(2,4,14,0)');
    fade.addColorStop(1, 'rgba(2,4,14,0.55)');
    g.fillStyle = fade;
    g.fillRect(-cell, groundY + 2, W + cell * 2, cell * 2.2);
}

// Контактные тени низких предметов на дороге
function drawContactShadows(g, stage, objects, camCells, groundY, cell, W, playerX) {
    if (!gfx.shadows) return;
    for (const o of objects) {
        if (o.y > 2 || o.dyn || o.x < camCells - 2 || o.x > camCells + W / cell + 2 || !/^(block_|spike|saw|orb_)/.test(o.type) || o.type.endsWith('_down')) continue;
        if ((o.y && stage.columns.get(o.x)?.includes(o.y - 1)) || isToggledOff(o, playerX)) continue;
        const height = Math.max(0, o.y + objectOffsetY(o, playerX));
        drawDropShadow(g, (o.x - camCells + 0.68) * cell, groundY + 4, cell * (1.7 + height * 0.3), cell * 0.42, 0.75 / (1 + height * 0.7));
    }
}

// Тень игрока на ближайшей опоре в сторону гравитации: по ней видно высоту
function drawSupportShadow(g, stage, drawX, drawY, camCells, groundY, cell, grav) {
    let surface = grav === 1 ? 0 : 9;
    for (const x of [Math.floor(drawX), Math.ceil(drawX)]) {
        for (const y of stage.columns.get(x) || []) {
            if (grav === 1 && y + 1 <= drawY + 0.25) surface = Math.max(surface, y + 1);
            else if (grav !== 1 && y >= drawY + 0.75) surface = Math.min(surface, y);
        }
    }
    const gap = Math.max(0, grav === 1 ? drawY - surface : surface - drawY - 1);
    if (gap > 5) return;
    const k = 1 - gap / 6;
    drawDropShadow(g, (drawX - camCells + 0.62) * cell, groundY - surface * cell + 2 * grav, cell * 1.5 * (0.5 + 0.5 * k), cell * 0.34, k);
}

// Игрок светится: ореол, тень и блик на дороге
function drawPlayerLight(g, px, py, groundY, cell, height, pulse) {
    const near = clamp(1 - height / 5, 0, 1);
    g.save();
    // Отброшенная тень позади, со стороны, противоположной свету
    drawDropShadow(g, px + cell * 0.2, py + cell * 0.2, cell * 1.5, cell * 1.5, 0.45);
    g.globalCompositeOperation = 'lighter';
    const sprite = glowSprite(userStats.primaryColor);
    g.globalAlpha = 0.2 + 0.1 * pulse;
    g.drawImage(sprite, px - cell * 1.5, py - cell * 1.5, cell * 3, cell * 3);
    g.globalAlpha = 0.35 * near;
    g.drawImage(sprite, px - cell * 1.8, groundY - cell * 0.15, cell * 3.6, cell * 0.8);
    g.restore();
}

function drawForcedTrail(g, color, camCells, groundY, cell, px, py) {
    // У волны свой точный путь; свечение триггера ложится ровно по нему
    if (player.mode === 'wave') {
        const pts = wavePath(px, py, camCells + px / cell - 0.5, camCells, groundY, cell);
        if (pts.length < 2) return;
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.lineJoin = 'miter';
        g.miterLimit = 4;
        for (const [w, a] of [[0.9, 0.14], [0.55, 0.24]]) strokeTrail(g, pts, color, cell * w, a);
        g.restore();
        return;
    }
    const pts = view.trail.slice(-60).map(t => [(t.x - camCells) * cell, groundY - t.y * cell]);
    if (!pts.length) return;
    pts.push([px, py]);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.lineJoin = 'round';
    for (const [w, a] of [[0.7, 0.18], [0.34, 0.4], [0.1, 0.8]]) strokeTrail(g, pts, color, cell * w, a);
    g.restore();
}

function renderLevel(W, H, cell, groundY, alpha, dt) {
    if (view.run !== player) resetRun();
    const scene = getScene(themeForLevel(activeLevel), W, H, cell, groundY);

    // Интерполяция между физическими шагами: плавно на 120/144 Гц
    const drawX = player.prevX === undefined ? player.x : player.prevX + (player.x - player.prevX) * alpha;
    const drawY = player.prevY === undefined || Math.abs(player.y - player.prevY) > 1 ? player.y : player.prevY + (player.y - player.prevY) * alpha;
    const viewCamX = Math.max(0, drawX - 4.2);
    camX = viewCamX;

    watchPlayer(drawX, drawY, dt);
    updateFx(dt);

    const stage = view.stage;
    paintNow = stage.paint(drawX);
    const state = readStage(stage, drawX);
    const t = player.t || player.x / 10.8;
    const pulse = player.dead ? 0 : Math.min(1.6, beatPulse(t, activeLevel.bpm || 138) * (mhState.noFlash ? 0.2 : state.beat ? 1.5 : 1));

    // Цвет неона плавно перетекает: тема уровня, а после триггера — его цвет
    const triggered = state.accent[3] > 0.01;
    const target = triggered ? mixRgb(hexRgb(levelAccent()), state.accent, state.accent[3]) : hexRgb(levelAccent());
    const ease = 1 - Math.exp(-dt * 12);
    view.accent = view.accent.map((v, i) => v + (target[i] - v) * ease);
    const accent = rgbHex(view.accent);

    // Камера по вертикали: следует за игроком и в полёте открывает потолок
    const flying = ['ship', 'ball', 'ufo', 'wave', 'spider'].includes(player.mode);
    const topSafe = W <= 640 ? 175 : 115;
    let camTarget = flying
        ? Math.max(0, 9 * cell + topSafe * 0.75 - groundY) * clamp((drawY - 0.5) / 6, 0, 1) + (drawY - 4) * cell * 0.13
        : Math.max(0, (drawY - 2.5) * cell * 0.42);
    const screenY = groundY - (drawY + 0.5) * cell + camTarget;
    if (screenY < topSafe) camTarget += topSafe - screenY;
    camTarget = clamp(camTarget, -cell * 0.6, H * 0.34);
    // «Неподвижная камера» держит заданную высоту, смещение камеры добавляется поверх
    camTarget += (state.lockY * cell - camTarget) * state.lock;
    camTarget += state.camY * cell;
    const reach = player.speedMult >= 1.5 ? 0.95 : 1; // на высоких скоростях видно чуть дальше
    view.camOff += (camTarget - view.camOff) * (1 - Math.exp(-dt * 5));
    // Игрок не должен уйти за край, как бы ни настроили камеру триггерами
    view.camOff = clamp(view.camOff, topSafe * 0.6 - (groundY - (drawY + 0.5) * cell), H - cell * 1.5 - (groundY - (drawY + 0.5) * cell));
    view.zoom += (camZoom * reach - view.zoom) * (1 - Math.exp(-dt * 4));
    view.ceil += ((flying ? 1 : 0) - view.ceil) * (1 - Math.exp(-dt * 6));

    const progress = clamp(drawX / activeLevel.length, 0, 1);
    const backdrop = {
        W, H, groundY, scroll: drawX * cell, camY: view.camOff, time: sceneClock, pulse,
        mix: 0.5 - 0.5 * Math.cos(progress * Math.PI * 3), tint: triggered ? accent : null,
        noSnow: mhState.noSnow, noBackground: mhState.noBackground, noFlash: mhState.noFlash
    };
    drawBackdrop(ctx, scene, backdrop);
    // Небо и грунт перекрашиваются триггерами; «обмен» меняет цвета местами
    const sky = state.swap > 0.5 ? state.ground : state.bg, soil = state.swap > 0.5 ? state.bg : state.ground;
    if (sky[3] > 0.01 && !mhState.noBackground) {
        const rgb = sky.slice(0, 3).map(Math.round).join(',');
        ctx.globalAlpha = sky[3];
        ctx.fillStyle = `rgba(${rgb},0.4)`;
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';
        const glow = ctx.createLinearGradient(0, H * 0.2, 0, groundY + view.camOff);
        glow.addColorStop(0, `rgba(${rgb},0)`);
        glow.addColorStop(1, `rgba(${rgb},${0.55 + 0.25 * pulse})`);
        ctx.fillStyle = glow;
        ctx.fillRect(0, H * 0.2, W, Math.max(0, groundY + view.camOff - H * 0.2));
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
    }
    drawAmbient(ctx, scene, backdrop);
    if (state.beat && !mhState.noFlash && !mhState.noBackground) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.07 + 0.13 * pulse;
        for (let i = 0; i < 4; i++) ctx.drawImage(glowSprite(state.beat.color || accent), (i + 0.2) * W / 4 - ((drawX * 6) % (W / 4)), -H * 0.1, W * 0.12, groundY + view.camOff);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
    }

    ctx.save();
    const shake = Math.max(camShake, state.shake);
    if (shake > 0.2 && !mhState.noShake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    ctx.translate(-state.camX * cell, view.camOff);
    if (Math.abs(state.tilt) > 0.02 && !mhState.noShake) {
        ctx.translate(W / 2, H / 2);
        ctx.rotate(state.tilt * Math.PI / 180);
        ctx.translate(-W / 2, -H / 2);
    }
    if (Math.abs(view.zoom - 1) > 0.001) {
        ctx.translate(W * 0.25, groundY);
        ctx.scale(view.zoom, view.zoom);
        ctx.translate(-W * 0.25, -groundY);
    }

    if (view.punch > 0.001 && !mhState.noShake) {
        const k = 1 + 0.045 * view.punch * view.punch;
        const fx = (drawX - viewCamX + 0.5) * cell, fy = groundY - (drawY + 0.5) * cell;
        ctx.translate(fx, fy);
        ctx.scale(k, k);
        ctx.translate(-fx, -fy);
    }

    const strip = { W, camPx: viewCamX * cell, accent, pulse, margin: 380 };
    // Объекты уровня берут общий neonAccent: на время отрисовки подставляем плавный цвет
    const realAccent = neonAccent;
    neonAccent = accent;
    // Правый край видимости: туда триггеры «появления» подводят объекты
    view.edge = W / cell - 5;
    if (!mhState.noBackground) drawDecoLayer(ctx, stage, 2, viewCamX, groundY, cell, W, drawX);
    drawDecoLayer(ctx, stage, 1, viewCamX, groundY, cell, W, drawX);
    drawGroundStrip(ctx, scene, { ...strip, groundY });
    if (soil[3] > 0.01) {
        const rgb = soil.slice(0, 3).map(Math.round).join(',');
        const grad = ctx.createLinearGradient(0, groundY, 0, groundY + cell * 4);
        grad.addColorStop(0, `rgba(${rgb},${0.75 * soil[3]})`);
        grad.addColorStop(1, `rgba(${rgb},${0.3 * soil[3]})`);
        ctx.fillStyle = grad;
        ctx.fillRect(-380, groundY + 2, W + 760, H);
    }
    if (view.ceil > 0.02) {
        ctx.globalAlpha = Math.min(1, view.ceil * 1.2);
        drawCeilingStrip(ctx, scene, { ...strip, ceilY: groundY - 9 * cell - (1 - view.ceil) * cell * 3 });
        ctx.globalAlpha = 1;
    }

    const minVisX = viewCamX - 12;
    const near = objectsBetween(stage, minVisX, viewCamX + W / cell + 12);
    drawReflections(ctx, near, viewCamX, groundY, cell, W, drawX, player.dead || state.hidden ? null : { x: drawX, y: drawY });
    drawHaze(ctx, accent, groundY, cell, W);
    drawBeatLine(ctx, accent, groundY, W, cell, pulse);
    drawGodRays(ctx, W, groundY, drawX * cell, sceneClock, pulse);
    const lit = [];
    drawDecoLayer(ctx, stage, 0, viewCamX, groundY, cell, W, drawX);
    drawContactShadows(ctx, stage, near, viewCamX, groundY, cell, W, drawX);
    if (objectsDrawCoins === null) objectsDrawCoins = /coin/.test(String(drawWorldObject));
    const maxVisX = viewCamX + W / cell + 12;
    for (const obj of near) {
        const moved = obj.dyn || obj.type === 'saw_orbit';
        if (!moved && (obj.x < minVisX || obj.x > maxVisX)) continue;
        // Движущиеся объекты рисуются там же, где их видит физика
        const ox = obj.x + objectOffsetX(obj, drawX);
        if (ox < minVisX || ox > maxVisX) continue;
        const sx = (ox - viewCamX) * cell;
        const sy = groundY - (obj.y + objectOffsetY(obj, drawX)) * cell;
        if (obj.type === 'coin') {
            if (obj.used) {
                if (!view.coins.has(obj)) {
                    view.coins.add(obj);
                    addFx({ kind: 'ring', x: obj.x + 0.5, y: obj.y + 0.5, life: 0.4, color: '#facc15', size: 1.8 });
                    burst(obj.x + 0.5, obj.y + 0.5, 10, '#fde68a', 9, 7);
                }
                if (!objectsDrawCoins) continue;
            } else if (!objectsDrawCoins) {
                drawCoinFallback(ctx, sx, sy, cell, sceneClock);
                continue;
            }
        } else if (obj.type.startsWith('orb_')) {
            // Сработавший орб разлетается кольцом и искрами
            if (!obj.used) view.orbs.delete(obj);
            else if (!view.orbs.has(obj)) {
                view.orbs.add(obj);
                const color = ORB_COLORS[obj.type] || '#facc15';
                addFx({ kind: 'ring', x: ox + 0.5, y: obj.y + 0.5, life: 0.35, color, size: 1.9 });
                burst(ox + 0.5, obj.y + 0.5, 12, color, 11, 8);
            }
        }
        if (!isDecoType(obj.type) || !decoSkipped(obj)) drawStageObject(ctx, stage, obj, sx, sy, cell, drawX);
        if (obj.type.startsWith('block_') && obj.type !== 'block_slab' && !obj.rig && !obj.rot) {
            if (Math.abs(ox - drawX) < 5) lit.push([sx, sy]);
            if (gfx.glow && (BLOCK_GLOSS[obj.type] || 0) > 1) drawGlint(ctx, obj, sx, sy, cell, sceneClock);
        }
    }
    drawLightSpill(ctx, near, viewCamX, groundY, cell, W, drawX, pulse);
    neonAccent = realAccent;
    const heroX = (drawX - viewCamX + 0.5) * cell, heroY = groundY - (drawY + 0.5) * cell;
    drawWorldEffects(ctx, stage, drawX, viewCamX, groundY, cell, W, heroX, heroY, sceneClock);

    // Траектория AI Бота
    if (mhState.botEnabled && mhState.botTrajectory.length > 1) {
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        mhState.botTrajectory.forEach((pt, idx) => {
            const tx = (pt.x - viewCamX + 0.5) * cell;
            const ty = groundY - (pt.y + 0.5) * cell;
            if (idx === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
        });
        ctx.stroke();
    }

    if (!player.dead && !state.hidden) {
        const px = heroX;
        const py = heroY;
        const skin = selectedSkinFor(player.mode);
        drawSupportShadow(ctx, stage, drawX, drawY, viewCamX, groundY, cell, player.grav);
        drawPlayerLight(ctx, px, py, groundY, cell, drawY, pulse);
        drawRimLight(ctx, lit, px, py, cell, userStats.primaryColor);
        if (state.trail && !particlesHidden()) drawForcedTrail(ctx, state.trail.color || userStats.primaryColor, viewCamX, groundY, cell, px, py);
        drawTrail(ctx, px, py, viewCamX, groundY, cell, skin);
        // Мини-режим: иконка меньше и прижата к опоре
        const scale = player.mini ? 0.62 : 1;
        // Волна не стоит на опоре: она остаётся ровно на конце своего следа
        const seat = player.mode === 'wave' ? py : py + (1 - scale) * 0.46 * cell * player.grav;
        ctx.save();
        ctx.translate(px, seat);
        const squash = scale * (1 + pulse * 0.04);
        ctx.scale(squash, squash);
        const frame = player.onGround ? Math.floor(drawX * 2.4) % 2 : 0;
        drawPlayerAvatar(ctx, cell * 0.92, player.mode, skin, userStats.primaryColor, userStats.secondaryColor, player.rot, player.grav, frame);
        ctx.restore();

        // Если подключён оверлей Mega Hack, хитбокс игрока рисует он
        if (mhState.showHitboxes && typeof drawHackOverlay !== 'function') {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2;
            ctx.strokeRect(px - cell * 0.42 * scale, seat - cell * 0.42 * scale, cell * 0.84 * scale, cell * 0.84 * scale);
        }
    }

    drawFx(ctx, viewCamX, groundY, cell);

    // Осколки взрыва
    if (!particlesHidden()) {
        for (const p of particles) {
            const px = (p.x - viewCamX) * cell;
            const py = groundY - p.y * cell;
            const r = cell * (0.1 + p.life * 0.28);
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(p.life * 14);
            ctx.globalAlpha = clamp(p.life * 3, 0, 1);
            ctx.fillStyle = p.color;
            ctx.fillRect(-r / 2, -r / 2, r, r);
            ctx.restore();
        }
        if (player.dead && particles.length) {
            const age = clamp((0.38 - deathRespawnTimer) / 0.38, 0, 1);
            ctx.globalAlpha = 1 - age;
            ctx.strokeStyle = userStats.primaryColor;
            ctx.lineWidth = 4 * (1 - age) + 1;
            ctx.beginPath();
            ctx.arc((player.x - viewCamX + 0.5) * cell, groundY - (player.y + 0.5) * cell, cell * (0.4 + age * 2.4), 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
    }

    if (typeof drawHackOverlay === 'function') drawHackOverlay(ctx, { camX: viewCamX, groundY, cell, W, H, drawX, drawY });
    ctx.restore();
    drawBloom(ctx, 0.42 + 0.55 * state.bloom + (state.bloom ? 0.12 * pulse : 0));
    drawForeground(ctx, accent, W, H, drawX * cell, sceneClock);
    drawVignette(ctx, W, H);
    drawScreenEffects(ctx, stage, state, drawX, W, H, heroX, heroY + view.camOff, cell, sceneClock, drawX * cell);
}

// Меню: куб бежит по неоновой дороге и перепрыгивает шипы в такт
function renderMenuScene(W, H, cell, groundY) {
    view.run = null;
    paintNow = {};
    const scene = getScene('menu', W, H, cell, groundY);
    const time = sceneClock;
    const period = 1.2;
    const speed = cell * 5.2;
    const pulse = beatPulse(time, 100) * (mhState.noFlash ? 0.2 : 0.7);
    const backdrop = {
        W, H, groundY, scroll: time * speed, camY: Math.sin(time * 0.35) * 8, time, pulse,
        mix: 0.5 - 0.5 * Math.cos(time * 0.16), tint: null,
        noSnow: mhState.noSnow, noBackground: mhState.noBackground, noFlash: mhState.noFlash
    };
    drawBackdrop(ctx, scene, backdrop);
    drawAmbient(ctx, scene, backdrop);
    drawGroundStrip(ctx, scene, { W, groundY, camPx: time * speed, accent: scene.th.accent, pulse, margin: 0 });

    const cubeX = W * 0.16;
    const first = Math.floor(time / period) - 2;
    for (let k = first; k < first + 3 + Math.ceil(W / (speed * period)); k++) {
        const sx = cubeX + ((k + 0.32) * period - time) * speed;
        if (sx > -cell && sx < W + cell) drawWorldObject(ctx, { type: 'spike', x: 0, y: 0 }, sx - cell / 2, groundY, cell);
    }

    const skin = selectedSkinFor('cube');
    const poseAt = at => {
        const phase = ((at % period) + period) % period / period;
        const air = phase < 0.64 ? phase / 0.64 : 0;
        const done = Math.floor(at / period) * 180;
        return { h: air ? 4 * air * (1 - air) * cell * 2 : 0, rot: done + (phase < 0.64 ? air * 180 : 180) };
    };
    for (let i = particlesHidden() ? 0 : 4; i >= 0; i--) {
        const pose = poseAt(time - i * 0.045);
        ctx.save();
        ctx.globalAlpha = i ? 0.28 * (1 - i / 5) : 1;
        ctx.translate(cubeX - i * speed * 0.045, groundY - cell * 0.48 - pose.h);
        drawPlayerAvatar(ctx, cell * 0.95, 'cube', skin, userStats.primaryColor, userStats.secondaryColor, pose.rot % 360, 1);
        ctx.restore();
    }
}
