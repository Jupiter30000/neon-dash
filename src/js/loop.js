'use strict';
// =========================================================
// 6. ГЛАВНЫЙ ИГРОВОЙ ЦИКЛ (60 FPS)
// =========================================================
const FIXED_DT = 1 / 60;
let lastFrameTime = performance.now();
let accumulator = 0;

function formatTime(s) {
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Физика идёт фиксированными шагами, поэтому прыжки одинаковы на любом мониторе.
// false — шаг не сделан: бот ещё ищет путь, и игра его ждёт
function physicsStep() {
    const hack = typeof Hack === 'undefined' ? null : Hack;
    if (player.dead) {
        deathRespawnTimer -= FIXED_DT;
        if (deathRespawnTimer <= 0) launchLevel(activeLevel);
        return;
    }
    if (mhState.noclip || mhState.botEnabled || mhState.macroPlay || mhState.frameStepper || mhState.speed !== 1) runUsedCheats = true;
    if (mhState.botEnabled && updateSmartBot() === false) return false;
    hack?.beforeStep();
    player.prevX = player.x;
    player.prevY = player.y;
    stepEntityPhysics(player, FIXED_DT, isHoldingInput);
    hack?.afterStep();
    if (player.dead) {
        triggerPlayerDeath();
        hack?.onDeath();
    } else if (player.x >= activeLevel.length) {
        const finished = hack?.beforeComplete();
        completeLevel();
        finished?.();
    }
}

function updateProgress() {
    if (!activeLevel || !player) return;
    const pct = Math.min(100, Math.max(0, Math.floor((player.x / activeLevel.length) * 100)));
    document.getElementById('progressBarFill').style.width = `${pct}%`;
    document.getElementById('playingProgressText').textContent =
        `${pct}% • ${formatTime(Math.floor(player.x / 10.8))} / ${formatTime(Math.floor(activeLevel.length / 10.8))}`;
}

function gameLoop(now) {
    const rawDt = Math.max(0, Math.min(0.05, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    for (const sf of snowflakes) {
        sf.x += sf.vx * rawDt;
        sf.y += sf.vy * rawDt;
        if (sf.x < 0) sf.x += viewW;
        if (sf.y > viewH) sf.y = 0;
    }
    const frozen = gameState === 'PLAYING' && isGameFrozen();
    const hack = typeof Hack === 'undefined' ? null : Hack;
    camShake = Math.max(0, camShake - 38 * rawDt);
    screenFlash = Math.max(0, screenFlash - 1.8 * rawDt);

    for (let i = particles.length - 1; i >= 0 && !frozen; i--) {
        const p = particles[i];
        p.x += p.vx * rawDt;
        p.y += p.vy * rawDt;
        p.vy -= 28 * rawDt;
        p.life -= rawDt;
        if (p.life <= 0) particles.splice(i, 1);
    }

    hack?.frame(now);
    if (typeof Bot !== 'undefined') Bot.frameStart();
    let waiting = false;

    if (frozen) {
        accumulator = 0;
        camShake = 0;
    } else if (gameState === 'PLAYING') {
        if (mhState.frameStepper) {
            accumulator = 0;
            if (mhState.stepRequested) { mhState.stepRequested = false; physicsStep(); }
        } else {
            accumulator += rawDt * mhState.speed;
            while (accumulator >= FIXED_DT && gameState === 'PLAYING') {
                accumulator -= FIXED_DT;
                if (physicsStep() === false) {
                    // Не копим долг по времени: иначе после раздумий игра рванёт вперёд
                    accumulator = 0;
                    waiting = true;
                }
            }
        }
        updateProgress();
    } else {
        accumulator = 0;
    }

    renderScene(now / 1000, mhState.frameStepper || frozen || waiting ? 1 : accumulator / FIXED_DT);
    requestAnimationFrame(gameLoop);
}
