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
    g.rotate((rotDeg * Math.PI) / 180);
    g.scale(1, grav);
    g.drawImage(sprite.img, -sprite.box / 2, -sprite.box / 2, sprite.box, sprite.box);
    g.restore();
}

// ---------- состояние только для картинки (на физику не влияет) ----------
const PORTAL_FLASH = {
    cube: '#4ade80', ship: '#f472b6', ball: '#f87171', ufo: '#fbbf24', wave: '#38bdf8', spider: '#c084fc'
};
const view = { run: null, time: 0, camOff: 0, zoom: 1, ceil: 0, accent: [34, 211, 238], baseAccent: '', trail: [], fx: [], flash: null, prev: null, coins: new Set(), emit: 0 };

const HEX6 = /^#[0-9a-f]{6}$/i;
const hexRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
// Округление ограничивает число спрайтов свечения во время плавной смены цвета
const rgbHex = rgb => '#' + rgb.map(v => Math.min(255, Math.round(v / 12) * 12).toString(16).padStart(2, '0')).join('');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function beatPulse(t, bpm) {
    const beat = Math.max(0, t) * bpm / 60;
    const k = 1 - (beat % 1);
    return k * k * k * (Math.floor(beat) % 4 === 0 ? 1 : 0.65);
}

function addFx(fx) {
    if (mhState.noParticles) return;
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
    view.fx = [];
    view.flash = null;
    view.prev = null;
    view.camOff = 0;
    view.zoom = 1;
    view.ceil = 0;
    view.coins = new Set();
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
    }
    view.prev = { mode: player.mode, y, vy: player.vy, grav: player.grav, onGround: player.onGround, air: player.onGround ? 0 : (prev ? prev.air : 0) + dt };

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

function updateFx(dt) {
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

// У каждого режима свой след
function drawTrail(g, px, py, camXCells, groundY, cell, skin) {
    if (view.trail.length < 2) return;
    const mode = player.mode;
    if (mode !== 'wave' && mhState.noParticles) return;
    const p = userStats.primaryColor, s = userStats.secondaryColor;
    const pts = view.trail.map(t => [(t.x - camXCells) * cell, groundY - t.y * cell]).filter(t => t[0] > -cell * 2 && t[0] < px);
    pts.push([px, py]);
    const n = pts.length;
    g.save();
    g.lineJoin = 'miter';
    g.lineCap = 'round';
    if (mode === 'wave') {
        strokeTrail(g, pts, s, cell * 0.46, 0.28);
        strokeTrail(g, pts, p, cell * 0.24, 0.9);
        strokeTrail(g, pts, '#ffffff', cell * 0.07, 0.9);
    } else if (mode === 'ship' || mode === 'ufo') {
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
    const dt = frozen ? 0 : clamp(timeSec - view.time, 0, 0.05);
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

    const t = player.t || player.x / 10.8;
    const pulse = player.dead ? 0 : beatPulse(t, activeLevel.bpm || 138) * (mhState.noFlash ? 0.2 : 1);

    // Цвет неона плавно перетекает: тема уровня, а после триггера — его цвет
    const triggered = neonAccent !== view.baseAccent && HEX6.test(neonAccent);
    const target = hexRgb(triggered ? neonAccent : levelAccent());
    const ease = 1 - Math.exp(-dt * 3.5);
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
    view.camOff += (camTarget - view.camOff) * (1 - Math.exp(-dt * 5));
    view.zoom += (camZoom - view.zoom) * (1 - Math.exp(-dt * 4));
    view.ceil += ((flying ? 1 : 0) - view.ceil) * (1 - Math.exp(-dt * 6));

    const progress = clamp(drawX / activeLevel.length, 0, 1);
    const backdrop = {
        W, H, groundY, scroll: drawX * cell, camY: view.camOff, time: sceneClock, pulse,
        mix: 0.5 - 0.5 * Math.cos(progress * Math.PI * 3), tint: triggered ? accent : null,
        noSnow: mhState.noSnow, noBackground: mhState.noBackground, noFlash: mhState.noFlash
    };
    drawBackdrop(ctx, scene, backdrop);
    drawAmbient(ctx, scene, backdrop);

    ctx.save();
    if (camShake > 0.2 && !mhState.noShake) ctx.translate((Math.random() - 0.5) * camShake, (Math.random() - 0.5) * camShake);
    ctx.translate(0, view.camOff);
    if (Math.abs(view.zoom - 1) > 0.001) {
        ctx.translate(W * 0.25, groundY);
        ctx.scale(view.zoom, view.zoom);
        ctx.translate(-W * 0.25, -groundY);
    }

    const strip = { W, camPx: viewCamX * cell, accent, pulse, margin: 140 };
    drawGroundStrip(ctx, scene, { ...strip, groundY });
    if (view.ceil > 0.02) {
        ctx.globalAlpha = Math.min(1, view.ceil * 1.2);
        drawCeilingStrip(ctx, scene, { ...strip, ceilY: groundY - 9 * cell - (1 - view.ceil) * cell * 3 });
        ctx.globalAlpha = 1;
    }

    // Объекты уровня берут общий neonAccent: на время отрисовки подставляем плавный цвет
    const realAccent = neonAccent;
    neonAccent = accent;
    if (objectsDrawCoins === null) objectsDrawCoins = /coin/.test(String(drawWorldObject));
    const minVisX = viewCamX - 5;
    const maxVisX = viewCamX + W / cell + 5;
    for (const obj of activeLevel.objects) {
        if (obj.x < minVisX || obj.x > maxVisX) continue;
        const sx = (obj.x - viewCamX) * cell;
        // Движущиеся объекты рисуются там же, где их видит физика
        const offset = typeof objectOffsetY === 'function' ? objectOffsetY(obj, drawX) : 0;
        const sy = groundY - (obj.y + offset) * cell;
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
        }
        drawWorldObject(ctx, obj, sx, sy, cell);
    }
    neonAccent = realAccent;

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

    if (!player.dead) {
        const px = (drawX - viewCamX + 0.5) * cell;
        const py = groundY - (drawY + 0.5) * cell;
        const skin = selectedSkinFor(player.mode);
        drawTrail(ctx, px, py, viewCamX, groundY, cell, skin);
        // Мини-режим: иконка меньше и прижата к опоре
        const scale = player.mini ? 0.62 : 1;
        const seat = py + (1 - scale) * 0.46 * cell * player.grav;
        ctx.save();
        ctx.translate(px, seat);
        const squash = scale * (1 + pulse * 0.04);
        ctx.scale(squash, squash);
        const frame = player.onGround ? Math.floor(drawX * 2.4) % 2 : 0;
        drawPlayerAvatar(ctx, cell * 0.92, player.mode, skin, userStats.primaryColor, userStats.secondaryColor, player.rot, player.grav, frame);
        ctx.restore();

        if (mhState.showHitboxes) {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2;
            ctx.strokeRect(px - cell * 0.42 * scale, seat - cell * 0.42 * scale, cell * 0.84 * scale, cell * 0.84 * scale);
        }
    }

    drawFx(ctx, viewCamX, groundY, cell);

    // Осколки взрыва
    if (!mhState.noParticles) {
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
}

// Меню: куб бежит по неоновой дороге и перепрыгивает шипы в такт
function renderMenuScene(W, H, cell, groundY) {
    view.run = null;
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
    for (let i = mhState.noParticles ? 0 : 4; i >= 0; i--) {
        const pose = poseAt(time - i * 0.045);
        ctx.save();
        ctx.globalAlpha = i ? 0.28 * (1 - i / 5) : 1;
        ctx.translate(cubeX - i * speed * 0.045, groundY - cell * 0.48 - pose.h);
        drawPlayerAvatar(ctx, cell * 0.95, 'cube', skin, userStats.primaryColor, userStats.secondaryColor, pose.rot % 360, 1);
        ctx.restore();
    }
}
