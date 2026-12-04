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

// Частота кадров. cap: 0 — кадр на каждое обновление экрана, -1 — без лимита, иначе столько кадров в секунду.
// Пока хватает экрана, кадры идут от requestAnimationFrame (лишние пропускаются). Выше его частоты — свой цикл
// на MessageChannel: он идёт только во время самой игры на видимой вкладке. Физика всегда шагает по 1/60 с
let nextFrameAt = 0;
let screenHz = 60;       // измеряется по интервалам requestAnimationFrame
let lastScreenAt = 0;
const screenGaps = [];
let freeRunning = false;
let freeChannel = null;

const fpsCap = () => (typeof gfx === 'undefined' ? 0 : gfx.fpsCap);

function wantsFreeLoop() {
    const cap = fpsCap();
    return (cap < 0 || cap > screenHz * 1.05) && gameState === 'PLAYING' && !document.hidden && !isGameFrozen();
}

function measureScreen(now) {
    const gap = now - lastScreenAt;
    lastScreenAt = now;
    if (!(gap > 1 && gap < 100)) return;
    screenGaps.push(gap);
    if (screenGaps.length > 30) screenGaps.shift();
    screenHz = 1000 / screenGaps.slice().sort((a, b) => a - b)[screenGaps.length >> 1];
}
function frameDue(now, cap) {
    if (!(cap > 0)) return true;
    const step = 1000 / cap;
    // Обновления экрана приходят с дрожанием в несколько миллисекунд: без допуска лимит 30 давал бы 25
    if (now < nextFrameAt - Math.min(4, step / 4)) return false;
    // Отставание не копится: после заминки отсчёт начинается заново
    nextFrameAt = now - nextFrameAt > step ? now + step : nextFrameAt + step;
    return true;
}

// ---------- «Авто»-качество ----------
// Смотрит на настоящее время кадра окнами по 1.5 с. Два медленных окна подряд — ступень вниз, долгий запас — вверх;
// после неудачного подъёма следующий ждёт вдвое дольше. Если даже на нижней ступени кадры идут ровно по 30
// при свободном процессоре, дело не в графике (энергосбережение): качество возвращается, игроку — подсказка.
function createAutoQuality({ level, setLevel, hint }) {
    const WINDOW = 1500;
    let gaps = [], works = [], span = 0;
    let slow = 0, good = 0, steady = 0, upWait = 4, sinceUp = 99, from = null, cappedAt = 0, skip = false;
    const at = (list, q) => list[Math.min(list.length - 1, Math.floor(list.length * q))];

    function reset() { gaps = []; works = []; span = 0; }

    function judge(auto, cap) {
        gaps.sort((a, b) => a - b);
        works.sort((a, b) => a - b);
        const gap = at(gaps, 0.5), work = at(works, 0.5);
        const target = cap > 0 && cap < 60 ? 1000 / cap : 1000 / 60;
        const locked30 = !(cap > 0 && cap <= 35) && gap > 30 && gap < 37 && at(gaps, 0.8) - at(gaps, 0.2) < 6 && work < 14;
        sinceUp++;
        if (!auto) {
            steady = locked30 ? steady + 1 : 0;
            if (steady >= 3) hint();
            return;
        }
        if (cappedAt && gap < cappedAt * 0.8) cappedAt = 0;
        if (gap > target * 1.25) {
            good = 0;
            if (cappedAt && gap > cappedAt * 0.9 && gap < cappedAt * 1.1) return;
            if (++slow < 2) return;
            slow = 0;
            if (sinceUp < 6) upWait = Math.min(64, upWait * 2);
            if (from === null) from = level();
            if (level() < QUALITY_LEVELS.length - 1) { setLevel(level() + 1); skip = true; }
            else if (locked30) { setLevel(from); from = null; cappedAt = gap; skip = true; hint(); }
            return;
        }
        slow = 0;
        from = null;
        if (gap <= target * 1.1 && work < target * 0.4) good++;
        else good = 0;
        if (good >= upWait && level() > 0) { setLevel(level() - 1); good = 0; sinceUp = 0; skip = true; }
    }

    // gap — время между кадрами, work — сколько из него заняла сама игра
    function sample(gap, work, auto, cap) {
        if (!(gap > 0 && gap < 500)) return reset();
        gaps.push(gap);
        works.push(work);
        span += gap;
        if (span < WINDOW || gaps.length < 6) return;
        // Первое окно после смены ступени не в счёт: холсты и спрайты строятся заново
        if (skip) skip = false;
        else judge(auto, cap);
        reset();
    }

    return { sample, reset };
}

const LOW_FPS_HINT = 'nd22_hint30';
function showLowFpsHint() {
    if (typeof showToast !== 'function' || localStorage.getItem(LOW_FPS_HINT)) return;
    try { localStorage.setItem(LOW_FPS_HINT, '1'); } catch (e) { return; }
    showToast('Игра идёт ровно на 30 кадрах в секунду. Похоже на энергосбережение: подключите зарядку или выключите «Энергосбережение» в Chrome и режим низкого энергопотребления в системе', 12000);
}

const autoQuality = createAutoQuality({
    level: () => gfx.level, setLevel: level => setQualityLevel(level), hint: showLowFpsHint
});

// Вызывается на каждое обновление экрана
function gameLoop(now) {
    measureScreen(now);
    if (wantsFreeLoop()) startFreeLoop();
    else if (frameDue(now, fpsCap())) runFrame(now);
    requestAnimationFrame(gameLoop);
}

function startFreeLoop() {
    if (freeRunning) return;
    if (!freeChannel) {
        freeChannel = new MessageChannel();
        freeChannel.port1.onmessage = freeStep;
    }
    freeRunning = true;
    freeChannel.port2.postMessage(0);
}

// Сообщения не ждут экрана, а ввод и отрисовка страницы всё равно проходят между ними
function freeStep() {
    if (!wantsFreeLoop()) { freeRunning = false; return; }
    const now = performance.now(), cap = fpsCap();
    if (frameDue(now, cap)) runFrame(now);
    // До следующего кадра далеко: не крутим процессор впустую
    const wait = cap > 0 ? nextFrameAt - performance.now() : 0;
    if (wait > 6) setTimeout(() => freeChannel.port2.postMessage(0), wait - 5);
    else freeChannel.port2.postMessage(0);
}

function runFrame(now) {
    // Долгая заминка не прокручивается разом; при очень низком лимите кадр законно длиннее
    // На медленном компьютере кадр длинный, но время идёт по-настоящему: физика догоняет шагами до 4 кадров/с.
    // Обрезаются только настоящие заминки
    const cap = fpsCap(), gap = now - lastFrameTime, began = performance.now();
    const rawDt = Math.max(0, Math.min(cap > 0 ? Math.max(0.25, 2 / cap) : 0.25, gap / 1000));
    lastFrameTime = Math.max(lastFrameTime, now);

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
    if (typeof gfx !== 'undefined' && gfx.particles === false) particles.length = 0;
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

    if (typeof gfx === 'undefined') return;
    if (gameState === 'PLAYING' && !frozen && !waiting && !document.hidden) autoQuality.sample(gap, performance.now() - began, gfx.auto, cap);
    else autoQuality.reset();
}
