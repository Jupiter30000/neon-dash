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
        rot: 0,
        onGround: true,
        dead: false,
        trail: []
    };
}

function launchLevel(lvlObj) {
    activeLevel = JSON.parse(JSON.stringify(lvlObj));
    activeLevel.objects.forEach(o => { o.used = false; });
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
    bgTint = activeLevel.isXmas ? '#081b33' : '#090d24';
    neonAccent = activeLevel.isXmas ? '#38bdf8' : '#22d3ee';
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
        || communityLevels.find(l => l.id === id);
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
            if (targetDir === 1 && obj.y > ent.y + 0.5 && obj.y - 1 < bestY) bestY = obj.y - 1;
            if (targetDir === -1 && obj.y < ent.y - 0.5 && obj.y + 1 > bestY) bestY = obj.y + 1;
        }
    }
    ent.y = bestY;
    ent.grav *= -1;
    ent.vy = 0;
    ent.onGround = true;
}

function handleActionPress(isFromBot = false) {
    if (gameState !== 'PLAYING' || !player || player.dead) return;
    const nearby = getNearbyObjects(player.x);

    // Проверка орбов
    for (const obj of nearby) {
        if (!obj.type.startsWith('orb_')) continue;
        if (obj.used && !obj.multi) continue;
        if (Math.abs(player.x - obj.x) < 1.15 && Math.abs(player.y - obj.y) < 1.25) {
            obj.used = true;
            playSfx('orb');
            if (obj.type === 'orb_yellow') {
                player.vy = 14.8 * player.grav;
                player.onGround = false;
            } else if (obj.type === 'orb_pink') {
                player.vy = 11.2 * player.grav;
                player.onGround = false;
            } else if (obj.type === 'orb_blue') {
                player.grav *= -1;
                player.vy = 3.2 * player.grav;
                player.onGround = false;
            } else if (obj.type === 'orb_green') {
                player.grav *= -1;
                player.vy = 14.5 * player.grav;
                player.onGround = false;
            } else if (obj.type === 'orb_spider') {
                performSpiderTeleport(player);
            } else if (obj.type === 'orb_dash') {
                dashActive = true;
                player.vy = 0;
            }
            return;
        }
    }

    // Прыжок / действие по текущему режиму
    if (player.mode === 'cube' && player.onGround) {
        player.vy = 14.8 * player.grav;
        player.onGround = false;
        if (!isFromBot) playSfx('jump');
    } else if (player.mode === 'ball' && player.onGround) {
        player.grav *= -1;
        player.vy = 2.5 * player.grav;
        player.onGround = false;
        if (!isFromBot) playSfx('jump');
    } else if (player.mode === 'ufo') {
        player.vy = 10.5 * player.grav;
        player.onGround = false;
        if (!isFromBot) playSfx('jump');
    } else if (player.mode === 'spider' && player.onGround) {
        performSpiderTeleport(player);
        if (!isFromBot) playSfx('jump');
    }
}

// isSim: прогон бота «в будущее», он не должен менять триггеры и эффекты уровня
function stepEntityPhysics(ent, dt, holding, isSim = false) {
    const baseSpeed = 10.8 * ent.speedMult;
    ent.x += baseSpeed * dt;
    const ceilingTopY = 8.0;

    if (dashActive && holding) {
        ent.vy = 0;
    } else {
        dashActive = false;
        if (ent.mode === 'ship') {
            const thrust = holding ? 34.0 : -26.0;
            ent.vy += thrust * ent.grav * dt;
            ent.vy = Math.max(-11.5, Math.min(11.5, ent.vy));
        } else if (ent.mode === 'wave') {
            ent.vy = (holding ? 11.2 : -11.2) * ent.grav;
        } else {
            // Гравитация для Cube, Ball, UFO, Spider
            if (holding && ent.mode === 'cube' && ent.onGround) {
                ent.vy = 14.8 * ent.grav;
                ent.onGround = false;
            }
            ent.vy -= 44.0 * ent.grav * dt;
            ent.vy = Math.max(-22, Math.min(22, ent.vy));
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
        const dx = ent.x - obj.x;
        const dy = ent.y - obj.y;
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
            } else if (obj.type.startsWith('trig_') && !isSim && !obj.used) {
                obj.used = true;
                if (obj.type === 'trig_pulse') screenFlash = 0.28;
                else if (obj.type === 'trig_color') neonAccent = obj.color || '#d946ef';
                else if (obj.type === 'trig_zoom') camZoom = obj.zoom || 1.05;
            }
        }

        // Батуты
        if (adx < 0.85 && ady < 1.1) {
            if (obj.type === 'pad_yellow') {
                ent.vy = 18.2 * ent.grav;
                ent.onGround = false;
            } else if (obj.type === 'pad_pink') {
                ent.vy = 13.5 * ent.grav;
                ent.onGround = false;
            }
        }

        // Твёрдые коллизии (Склон 45°, Блоки и Шипы)
        if (obj.type === 'slope_45' && adx < 0.92) {
            const progress = Math.max(0, Math.min(1, ent.x - (obj.x - 0.5)));
            const slopeTop = obj.y + progress;
            if (ent.y <= slopeTop + 0.18 && ent.y >= obj.y - 0.45 && ent.vy <= 3.0) {
                ent.y = slopeTop;
                ent.vy = 0;
                ent.onGround = true;
            }
        } else if (obj.type.startsWith('block_') && adx < 0.92 && ady < 0.96) {
            const overlapX = 0.92 - adx;
            const overlapY = 0.96 - ady;
            if (overlapY <= overlapX + 0.14) {
                if (dy >= 0 && ent.grav === 1 && ent.vy <= 3.2) {
                    ent.y = obj.y + 1;
                    ent.vy = 0;
                    ent.onGround = true;
                } else if (dy <= 0 && ent.grav === -1 && ent.vy >= -3.2) {
                    ent.y = obj.y - 1;
                    ent.vy = 0;
                    ent.onGround = true;
                } else if (!mhState.noclip) {
                    ent.dead = true;
                }
            } else if (!mhState.noclip) {
                ent.dead = true;
            }
        } else if ((obj.type === 'spike' || obj.type === 'spike_down') && adx < 0.36 && ady < 0.44) {
            if (!mhState.noclip) ent.dead = true;
        }
    }

    // Чёткое вращение по режимам
    if (ent.mode === 'wave') {
        ent.rot = ent.vy > 0.1 ? -45 : ent.vy < -0.1 ? 45 : 0;
    } else if (ent.mode === 'ship' || ent.mode === 'ufo') {
        ent.rot = Math.max(-32, Math.min(32, -ent.vy * 2.5));
    } else {
        if (!ent.onGround) ent.rot += 380 * ent.grav * dt;
        else ent.rot = Math.round(ent.rot / 90) * 90;
    }
}

// Умный предиктивный Physics Trajectory Bot
function updateSmartBot() {
    if (!mhState.botEnabled || !player || player.dead || !activeLevel) return;
    const dtSim = 1 / 60;
    const evaluate = (pressNow, holdFuture) => {
        const sim = { ...player };
        const savedDash = dashActive;
        const pts = [];
        if (pressNow) {
            if (sim.mode === 'cube' && sim.onGround) { sim.vy = 14.8 * sim.grav; sim.onGround = false; }
            else if (sim.mode === 'ball' && sim.onGround) { sim.grav *= -1; sim.vy = 2.5 * sim.grav; sim.onGround = false; }
            else if (sim.mode === 'ufo') { sim.vy = 10.5 * sim.grav; }
            else if (sim.mode === 'spider' && sim.onGround) { performSpiderTeleport(sim); }
        }
        for (let s = 0; s < 55; s++) {
            stepEntityPhysics(sim, dtSim, holdFuture, true);
            if (s % 3 === 0) pts.push({ x: sim.x, y: sim.y });
            if (sim.dead) { dashActive = savedDash; return { score: s - 500, pts }; }
        }
        const centerBonus = (sim.mode === 'ship' || sim.mode === 'wave') ? -Math.abs(sim.y - 4.0) * 2 : 0;
        dashActive = savedDash;
        return { score: 100 + centerBonus, pts };
    };

    // Проверка ближайшего орба
    const nearby = getNearbyObjects(player.x);
    for (const obj of nearby) {
        if (obj.type.startsWith('orb_') && !obj.used && Math.abs(player.x - obj.x) < 0.75 && Math.abs(player.y - obj.y) < 1.1) {
            handleActionPress(true);
            isHoldingInput = obj.type === 'orb_dash';
            return;
        }
    }

    const optCoast = evaluate(false, false);
    const optHold = evaluate(false, true);
    const optJump = evaluate(true, false);

    if (optJump.score > optCoast.score && optJump.score >= optHold.score) {
        handleActionPress(true);
        isHoldingInput = false;
        mhState.botTrajectory = optJump.pts;
    } else if (optHold.score > optCoast.score) {
        isHoldingInput = true;
        mhState.botTrajectory = optHold.pts;
    } else {
        isHoldingInput = false;
        mhState.botTrajectory = optCoast.pts;
    }
}
