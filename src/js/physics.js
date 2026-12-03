'use strict';
// =========================================================
// 4. ФИЗИКА ИГРЫ, КОЛЛИЗИИ И УМНЫЙ PHYSICS TRAJECTORY BOT
// =========================================================
let activeLevel = null;
let player = null;
let isHoldingInput = false;
let dashActive = false;
let deathRespawnTimer = 0;
let runUsedCheats = false;
let particles = [];
let snowflakes = [];
let camX = 0;
let camShake = 0;
let camZoom = 1.0;
let screenFlash = 0;
let bgTint = '#090d24';
let neonAccent = '#22d3ee';

for (let i = 0; i < 65; i++) {
    snowflakes.push({
        x: Math.random() * 1600,
        y: Math.random() * 900,
        r: 1.5 + Math.random() * 3,
        vx: -25 - Math.random() * 30,
        vy: 45 + Math.random() * 55
    });
}

function createFreshEntity() {
    return {
        x: 0,
        y: 0,
        vy: 0,
        grav: 1,
        mode: 'cube',
        speedMult: 1.0,
        t: 0,
        mini: false,
        buffer: 0,
        dashVy: 0,
        rot: 0,
        onGround: true,
        dead: false,
        trail: []
    };
}

// Цвета темы: низ неба и неоновый контур
const THEME_COLORS = {
    city: ['#090d24', '#22d3ee'], winter: ['#081b33', '#38bdf8'], space: ['#120a2e', '#a78bfa'],
    cave: ['#1a1209', '#fbbf24'], sunset: ['#2b0f24', '#fb7185'], ocean: ['#04222e', '#2dd4bf'],
    lava: ['#2a0905', '#f97316'], matrix: ['#031a0c', '#4ade80'], candy: ['#2a0b2c', '#f472b6'],
    storm: ['#111827', '#93c5fd']
};

// Смещение подвижных объектов. Зависит только от положения игрока,
// поэтому бот и проверка проходимости видят ровно то же, что и игрок.
function objectOffsetY(obj, playerX) {
    const d = playerX - obj.x;
    switch (obj.type) {
        case 'saw_move': return 2 * Math.sin(d * 0.5);
        // Платформы из одной шестиклеточной секции движутся вместе
        case 'block_move': return 0.6 * Math.sin((playerX - Math.floor(obj.x / 6) * 6 - 3) * 0.4);
        case 'saw_drop': return Math.min(4, Math.max(0, (-d - 4) * 0.5));
        case 'saw_pop': return -Math.min(2, Math.max(0, (-d - 4) * 0.35));
        case 'saw_orbit': return 1.6 * Math.sin(d * 0.55);
        // Прессы: приезжают на место перед самым носом
        case 'block_drop': return Math.min(4, Math.max(0, (-d - 3) * 0.45));
        case 'block_rise': return -Math.min(4, Math.max(0, (-d - 3) * 0.45));
        default: return 0;
    }
}

function objectOffsetX(obj, playerX) {
    return obj.type === 'saw_orbit' ? 1.6 * Math.cos((playerX - obj.x) * 0.55) : 0;
}

// Где объект находится сейчас для данного игрока
function objectPosition(obj, ent) {
    return { x: obj.x + objectOffsetX(obj, ent.x), y: obj.y + objectOffsetY(obj, ent.x) };
}

const SAW_RADIUS = { saw_small: 0.3, saw: 0.5, saw_big: 1.0, saw_move: 0.5, saw_drop: 0.45, saw_pop: 0.45, saw_orbit: 0.45 };
// Шар: резкий толчок к другой поверхности и своя, более сильная гравитация
const BALL_FLIP = 12.0;
const BALL_GRAVITY = 76.0;
// Нажатие чуть раньше касания не пропадает: срабатывает при приземлении
const INPUT_BUFFER = 0.12;
const SPEED_PORTALS = { speed_slow: 0.8, speed_normal: 1.0, speed_fast: 1.25, speed_faster: 1.5, speed_fastest: 1.8 };

function launchLevel(lvlObj) {
    activeLevel = JSON.parse(JSON.stringify(lvlObj));
    activeLevel.objects.forEach(o => { o.used = false; });
    // Номера монет по порядку вдоль уровня: под ними они сохраняются при прохождении
    activeLevel.objects.filter(o => o.type === 'coin').sort((a, b) => a.x - b.x || a.y - b.y).forEach((o, i) => { o.coinIdx = i; });
    setPaused(false);
    player = createFreshEntity();
    dashActive = false;
    deathRespawnTimer = 0;
    particles = [];
    camX = 0;
    camZoom = 1.0;
    camShake = 0;
    screenFlash = 0;
    runUsedCheats = false;
    [bgTint, neonAccent] = THEME_COLORS[activeLevel.theme] || THEME_COLORS[activeLevel.isXmas ? 'winter' : 'city'];
    mhState.botTrajectory = [];

    hideAllScreens();
    gameState = 'PLAYING';
    document.getElementById('hudBackBtn').classList.remove('hidden');
    document.getElementById('playingHud').classList.remove('hidden');
    updateExitLabels();
    document.getElementById('playingLevelTitle').textContent = `${activeLevel.name} (${activeLevel.diff})`;
}

function restartCurrentLevel() {
    if (activeLevel) launchLevel(activeLevel);
}

function startLevelById(id) {
    if (!id) return;
    const found = officialLevels.find(l => l.id === id)
        || savedCustomLevels.find(l => l.id === id)
        || communityLevels.find(l => l.id === id)
        || (typeof WEEKLY_LEVELS !== 'undefined' ? WEEKLY_LEVELS.find(l => l.id === id) : null);
    if (found) launchLevel(found);
}

function triggerPlayerDeath() {
    // dead уже может быть выставлен физикой, поэтому эффекты отмечаем отдельным флагом
    if (!player || player.deathHandled) return;
    player.deathHandled = true;
    player.dead = true;
    dashActive = false;
    deathRespawnTimer = 0.38;
    camShake = 14;
    screenFlash = 0.65;
    playSfx('death');
    for (let i = 0; i < 32; i++) {
        const ang = (Math.PI * 2 * i) / 32 + Math.random() * 0.2;
        const spd = 4 + Math.random() * 14;
        particles.push({
            x: player.x + 0.5,
            y: player.y + 0.5,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.45 + Math.random() * 0.25,
            color: i % 2 === 0 ? userStats.primaryColor : userStats.secondaryColor
        });
    }
}

const PLAYER_MODES = ['cube', 'ship', 'ball', 'ufo', 'wave', 'spider'];

function getNearbyObjects(xPos) {
    if (!activeLevel) return [];
    return activeLevel.objects.filter(o => Math.abs(o.x - xPos) <= 3.0);
}

function performSpiderTeleport(ent) {
    const targetDir = ent.grav === 1 ? 1 : -1;
    let bestY = targetDir === 1 ? 8 : 0;
    const nearby = getNearbyObjects(ent.x);
    for (const obj of nearby) {
        if (obj.type.startsWith('block_') && Math.abs(ent.x - obj.x) < 0.85) {
            const oy = obj.y + objectOffsetY(obj, ent.x);
            if (targetDir === 1 && oy > ent.y + 0.5 && oy - 1 < bestY) bestY = oy - 1;
            if (targetDir === -1 && oy < ent.y - 0.5 && oy + 1 > bestY) bestY = oy + 1;
        }
    }
    ent.y = bestY;
    ent.grav *= -1;
    ent.vy = 0;
    ent.onGround = true;
}

function activateOrb(ent, obj, silent) {
    obj.used = true;
    ent.buffer = 0;
    if (!silent) playSfx('orb');
    const power = ent.mini ? 0.85 : 1;
    const launch = v => { ent.vy = v * power * ent.grav; ent.onGround = false; };
    if (obj.type === 'orb_red') launch(19.0);
    else if (obj.type === 'orb_black') launch(-20.0);
    else if (obj.type === 'orb_yellow') launch(14.8);
    else if (obj.type === 'orb_pink') launch(11.2);
    else if (obj.type === 'orb_blue') {
        ent.grav *= -1;
        launch(ent.mode === 'ball' ? -BALL_FLIP : 3.2);
    } else if (obj.type === 'orb_green') {
        ent.grav *= -1;
        launch(14.5);
    } else if (obj.type === 'orb_spider') {
        performSpiderTeleport(ent);
    } else {
        // Dash-орбы: прямо, вверх или вниз, пока кнопка зажата
        dashActive = true;
        ent.dashVy = (obj.type === 'orb_dash_up' ? 8 : obj.type === 'orb_dash_down' ? -8 : 0) * ent.grav;
        ent.vy = ent.dashVy;
    }
}

function touchingOrb(ent) {
    for (const obj of getNearbyObjects(ent.x)) {
        if (!obj.type.startsWith('orb_') || (obj.used && !obj.multi)) continue;
        if (Math.abs(ent.x - obj.x) < 1.15 && Math.abs(ent.y - obj.y) < 1.25) return obj;
    }
    return null;
}

// Действие кнопки по режиму; false, если сейчас оно невозможно
function modeAction(ent, silent) {
    if (ent.mode === 'cube' && ent.onGround) {
        ent.vy = (ent.mini ? 12.6 : 14.8) * ent.grav;
    } else if (ent.mode === 'ball' && ent.onGround) {
        ent.grav *= -1;
        ent.vy = -BALL_FLIP * ent.grav;
    } else if (ent.mode === 'ufo') {
        ent.vy = (ent.mini ? 9.2 : 10.5) * ent.grav;
    } else if (ent.mode === 'spider' && ent.onGround) {
        performSpiderTeleport(ent);
        if (!silent) playSfx('jump');
        return true;
    } else return false;
    ent.onGround = false;
    if (!silent) playSfx('jump');
    return true;
}

function handleActionPress(isFromBot = false) {
    if (gameState !== 'PLAYING' || !player || player.dead) return;
    const orb = touchingOrb(player);
    if (orb) return activateOrb(player, orb, isFromBot);
    // Прыжок / действие по текущему режиму; в воздухе нажатие запоминается
    if (modeAction(player, isFromBot)) player.buffer = 0;
    else if (player.mode !== 'ship' && player.mode !== 'wave') player.buffer = INPUT_BUFFER;
}

// isSim: прогон бота «в будущее», он не должен менять триггеры и эффекты уровня
function stepEntityPhysics(ent, dt, holding, isSim = false) {
    const baseSpeed = 10.8 * ent.speedMult;
    ent.x += baseSpeed * dt;
    ent.t = (ent.t || 0) + dt;
    const prevX = ent.x - baseSpeed * dt;
    const ceilingTopY = 8.0;

    if (dashActive && holding) {
        ent.vy = ent.dashVy || 0;
    } else {
        dashActive = false;
        if (ent.mode === 'ship') {
            const thrust = (holding ? 34.0 : -26.0) * (ent.mini ? 1.3 : 1);
            const limit = ent.mini ? 12.5 : 11.5;
            ent.vy += thrust * ent.grav * dt;
            ent.vy = Math.max(-limit, Math.min(limit, ent.vy));
        } else if (ent.mode === 'wave') {
            // Мини-волна летит круче
            ent.vy = (holding ? 1 : -1) * (ent.mini ? 19.0 : 11.2) * ent.grav;
        } else {
            // Гравитация для Cube, Ball, UFO, Spider
            if (holding && ent.mode === 'cube' && ent.onGround) {
                ent.vy = (ent.mini ? 12.6 : 14.8) * ent.grav;
                ent.onGround = false;
            }
            const ball = ent.mode === 'ball';
            const limit = ball ? 26 : 22;
            ent.vy -= (ball ? BALL_GRAVITY : 44.0) * ent.grav * dt;
            ent.vy = Math.max(-limit, Math.min(limit, ent.vy));
        }
    }

    ent.y += ent.vy * dt;
    ent.onGround = false;

    // ОСНОВНОЙ ПОЛ (Y = 0) И ВЕРХНИЙ ПОЛ / ПОТОЛОК (Y = 8)
    if (ent.y <= 0) {
        if (ent.mode === 'wave' && !mhState.noclip) ent.dead = true;
        ent.y = 0;
        if (ent.grav === 1 && ent.vy <= 0) { ent.vy = 0; ent.onGround = true; }
        else if (ent.grav === -1 && ent.vy < 0) { ent.vy = 0; ent.onGround = true; }
    }
    if (ent.y >= ceilingTopY) {
        if (ent.mode === 'wave' && !mhState.noclip) ent.dead = true;
        ent.y = ceilingTopY;
        if (ent.grav === -1 && ent.vy >= 0) { ent.vy = 0; ent.onGround = true; }
        else if (ent.grav === 1 && ent.vy > 0) { ent.vy = 0; }
    }

    const nearby = getNearbyObjects(ent.x);
    for (let i = 0; i < nearby.length; i++) {
        const obj = nearby[i];
        const dx = ent.x - obj.x - objectOffsetX(obj, ent.x);
        const dy = ent.y - obj.y - objectOffsetY(obj, ent.x);
        const adx = Math.abs(dx);
        const ady = Math.abs(dy);

        // Порталы и триггеры срабатывают по X на всю высоту уровня
        if (adx < 0.85) {
            if (obj.type.startsWith('portal_')) {
                const nextMode = obj.type.slice('portal_'.length);
                if (PLAYER_MODES.includes(nextMode) && ent.mode !== nextMode) {
                    ent.mode = nextMode;
                    ent.grav = 1;
                    // Волна гибнет на полу и потолке: даём запас на входе
                    if (nextMode === 'wave') ent.y = Math.max(1.5, Math.min(6.5, ent.y));
                }
            } else if (obj.type.startsWith('speed_')) {
                ent.speedMult = SPEED_PORTALS[obj.type] || 1;
            } else if (obj.type === 'size_mini') {
                ent.mini = true;
            } else if (obj.type === 'size_normal') {
                ent.mini = false;
            } else if (obj.type.startsWith('tp_')) {
                // Телепорт срабатывает один раз: в кадр пересечения центра
                if (prevX < obj.x && ent.x >= obj.x) {
                    ent.y = obj.type === 'tp_high' ? 6 : 1;
                    ent.vy = 0;
                }
            } else if (obj.type === 'grav_flip') {
                ent.grav = -1;
            } else if (obj.type === 'grav_normal') {
                ent.grav = 1;
            } else if (obj.type.startsWith('trig_') && !isSim && !obj.used) {
                obj.used = true;
                if (obj.type === 'trig_pulse') screenFlash = 0.28;
                else if (obj.type === 'trig_color') neonAccent = obj.color || '#d946ef';
                else if (obj.type === 'trig_zoom') camZoom = obj.zoom || 1.05;
                else if (obj.type === 'trig_shake') camShake = 9;
            }
        }

        // Монеты: в прогоне «в будущее» не собираются
        if (obj.type === 'coin') {
            if (!isSim && !obj.used && !ent.dead && adx < 0.75 && ady < 0.85) {
                obj.used = true;
                playSfx('coin');
            }
            continue;
        }

        // Батуты
        if (adx < 0.85 && ady < 1.1) {
            if (obj.type === 'pad_yellow') {
                ent.vy = 18.2 * ent.grav;
                ent.onGround = false;
            } else if (obj.type === 'pad_pink') {
                ent.vy = 13.5 * ent.grav;
                ent.onGround = false;
            } else if (obj.type === 'pad_red') {
                ent.vy = 21.5 * ent.grav;
                ent.onGround = false;
            } else if (obj.type === 'pad_blue') {
                // Батут на полу отправляет на потолок и наоборот
                const grav = obj.y < 4 ? -1 : 1;
                if (ent.grav !== grav) {
                    ent.grav = grav;
                    ent.vy = -(ent.mode === 'ball' ? BALL_FLIP : 8.0) * grav;
                    ent.onGround = false;
                }
            }
        }

        // Твёрдые коллизии (Склон 45°, Блоки, Шипы и Пилы)
        if (obj.type === 'slope_45' && adx < 0.92) {
            const progress = Math.max(0, Math.min(1, ent.x - (obj.x - 0.5)));
            const slopeTop = obj.y + progress;
            if (ent.y <= slopeTop + 0.18 && ent.y >= obj.y - 0.45 && ent.vy <= 3.0) {
                ent.y = slopeTop;
                ent.vy = 0;
                ent.onGround = true;
            }
        } else if (obj.type.startsWith('block_') && adx < 0.92 && ady < 0.96) {
            const top = ent.y - dy; // высота блока с учётом движения
            const overlapX = 0.92 - adx;
            const overlapY = 0.96 - ady;
            if (overlapY <= overlapX + 0.14) {
                if (dy >= 0 && ent.grav === 1 && ent.vy <= 3.2) {
                    ent.y = top + 1;
                    ent.vy = 0;
                    ent.onGround = true;
                } else if (dy <= 0 && ent.grav === -1 && ent.vy >= -3.2) {
                    ent.y = top - 1;
                    ent.vy = 0;
                    ent.onGround = true;
                } else if (!mhState.noclip) {
                    ent.dead = true;
                }
            } else if (!mhState.noclip) {
                ent.dead = true;
            }
        } else if ((obj.type === 'spike' || obj.type === 'spike_down') && adx < (ent.mini ? 0.28 : 0.36) && ady < (ent.mini ? 0.34 : 0.44)) {
            if (!mhState.noclip) ent.dead = true;
        } else if (obj.type === 'spike_small' && adx < 0.3 && dy < 0.15 && dy > -0.55) {
            if (!mhState.noclip) ent.dead = true;
        } else if (obj.type === 'spike_small_down' && adx < 0.3 && dy > -0.15 && dy < 0.55) {
            if (!mhState.noclip) ent.dead = true;
        } else if (SAW_RADIUS[obj.type]) {
            const reach = SAW_RADIUS[obj.type] + (ent.mini ? 0.18 : 0.3);
            if (dx * dx + dy * dy < reach * reach && !mhState.noclip) ent.dead = true;
        }
    }

    // Отложенное нажатие: орб или поверхность, до которых не хватило пары кадров
    if (ent.buffer > 0 && !ent.dead) {
        const orb = touchingOrb(ent);
        if (orb) activateOrb(ent, orb, isSim);
        else if (ent.onGround && ent.mode !== 'ufo' && modeAction(ent, isSim)) ent.buffer = 0;
        else ent.buffer = Math.max(0, ent.buffer - dt);
    }

    // Чёткое вращение по режимам
    if (ent.mode === 'wave') {
        ent.rot = ent.vy > 0.1 ? -45 : ent.vy < -0.1 ? 45 : 0;
    } else if (ent.mode === 'ship' || ent.mode === 'ufo') {
        ent.rot = Math.max(-32, Math.min(32, -ent.vy * 2.5));
    } else if (ent.mode === 'ball') {
        // Шар катится всегда, на потолке — в обратную сторону
        ent.rot += 560 * ent.speedMult * ent.grav * dt;
    } else if (!ent.onGround) ent.rot += 380 * ent.grav * dt;
    else ent.rot = Math.round(ent.rot / 90) * 90;
}

