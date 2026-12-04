'use strict';
// =========================================================
// ЭКРАН ЗАВЕРШЕНИЯ УРОВНЯ: табличка на цепях с попытками, прыжками, временем и чекпоинтами.
// Подключается поверх готовых функций игры, поэтому грузится после loop.js, rewards.js и hack.js.
// =========================================================
const LevelComplete = (() => {
    const STEP = 1 / 60;
    let session = null;
    let root = null;

    const freshSession = key => ({ key, attempts: 0, steps: 0, jumps: 0 });
    const isOpen = () => !!root;

    function formatDuration(seconds) {
        const s = Math.floor(seconds);
        const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = String(s % 60).padStart(2, '0');
        return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
    }

    const originalLaunch = launchLevel;
    launchLevel = function (level) {
        const key = `${level.id}:${level.name}`;
        // Новый заход (из меню, редактора или другой уровень) начинает счёт заново, смерть и «Заново» продолжают
        if (isOpen() || gameState !== 'PLAYING' || !session || session.key !== key) session = freshSession(key);
        close();
        session.attempts++;
        return originalLaunch.apply(this, arguments);
    };

    const originalPress = handleActionPress;
    handleActionPress = function (isFromBot) {
        if (session && !isFromBot && gameState === 'PLAYING' && player && !player.dead) session.jumps++;
        return originalPress.apply(this, arguments);
    };

    const originalStep = physicsStep;
    physicsStep = function () {
        if (isOpen()) return false;
        if (session && player && !player.dead) session.steps++;
        return originalStep.apply(this, arguments);
    };

    const originalComplete = completeLevel;
    completeLevel = function () {
        const level = activeLevel;
        const practice = !!mhState.practice;
        const checkpoints = practice && typeof Hack !== 'undefined' ? Hack.state().checkpoints.length : 0;
        const cheated = runUsedCheats;
        const coins = level.objects.filter(o => o.type === 'coin').sort((a, b) => a.x - b.x).map(o => !!o.used);
        const wallet = () => [userStats.stars, userStats.goldCoins, userStats.silverCoins, userStats.orbs || 0];
        const before = wallet();

        // Награды начисляет обычный код, но в меню игрока не выбрасываем: сначала показываем итог
        const leave = exitLevel;
        exitLevel = () => {};
        try { originalComplete.apply(this, arguments); }
        finally { exitLevel = leave; }

        if (mhState.loopLevel) return; // Mega Hack сам перезапустит уровень
        const gained = wallet().map((v, i) => v - before[i]);
        open({ level, practice, checkpoints, cheated, coins, gained });
    };

    const originalHide = hideAllScreens;
    hideAllScreens = function () {
        close();
        return originalHide.apply(this, arguments);
    };

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function open({ level, practice, checkpoints, cheated, coins, gained }) {
        releaseAllInput();
        const s = session || freshSession('');
        // id на «Modal» замораживает игру тем же правилом, что и остальные окна
        root = el('div', `lc-backdrop${practice ? ' lc-practice' : ''}`);
        root.id = 'levelCompleteModal';
        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-modal', 'true');

        const board = el('div', 'lc-board');
        board.append(el('span', 'lc-chain lc-left'), el('span', 'lc-chain lc-right'));
        board.append(el('h2', 'lc-title', practice ? 'PRACTICE COMPLETE!' : 'LEVEL COMPLETE!'));
        board.append(el('div', 'lc-name', level.name));

        if (coins.length) {
            const row = el('div', 'lc-coins');
            row.setAttribute('aria-label', `Секретных монет: ${coins.filter(Boolean).length} из ${coins.length}`);
            coins.forEach((got, i) => {
                const coin = el('span', `lc-coin${got ? ' lc-got' : ''}`);
                coin.style.animationDelay = `${0.7 + i * 0.18}s`;
                row.append(coin);
            });
            board.append(row);
        }

        const stats = el('dl', 'lc-stats');
        const line = (name, value) => stats.append(el('dt', '', name), el('dd', '', String(value)));
        line('Попытки', s.attempts);
        line('Прыжки', s.jumps);
        line('Время', formatDuration(s.steps * STEP));
        if (practice) line('Чекпоинты', checkpoints);
        board.append(stats);

        const rewards = [['звёзды', gained[0]], ['золото', gained[1]], ['серебро', gained[2]], ['сферы', gained[3]]].filter(([, v]) => v > 0);
        const note = practice ? 'Тренировка окончена. Пройди без чекпоинтов, чтобы получить награду.'
            : cheated ? 'Пройдено с читами: награда не начисляется.'
            : rewards.length ? `Награда: ${rewards.map(([n, v]) => `+${v} ${n}`).join(', ')}` : 'Уровень уже был пройден.';
        board.append(el('p', 'lc-note', note));

        const buttons = el('div', 'lc-buttons');
        const button = (label, action, primary) => {
            const b = el('button', `lc-button${primary ? ' lc-primary' : ''}`, label);
            b.type = 'button';
            b.addEventListener('click', action);
            buttons.append(b);
        };
        button('Заново (R)', () => replay(level));
        button(level.fromEditor ? 'В редактор' : 'В меню', leaveLevel, true);
        board.append(buttons);

        const sparks = el('div', 'lc-sparks');
        for (let i = 0; i < 60; i++) {
            const p = el('i');
            p.style.cssText = `left:${Math.random() * 100}%;background:hsl(${Math.floor(Math.random() * 360)} 95% 62%);animation-delay:${Math.random() * 1.6}s;animation-duration:${2 + Math.random() * 2}s`;
            sparks.append(p);
        }
        root.append(sparks, board);
        document.body.append(root);
    }

    function close() {
        if (!root) return;
        root.remove();
        root = null;
    }

    function replay(level) {
        const copy = JSON.parse(JSON.stringify(level));
        session = null;
        launchLevel(copy);
    }

    function leaveLevel() {
        close();
        exitLevel();
    }

    window.addEventListener('keydown', (e) => {
        if (!isOpen() || e.code === 'Tab') return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.repeat) return;
        if (e.code === 'Escape') leaveLevel();
        else if (e.code === 'KeyR') replay(activeLevel);
    }, true);

    const style = document.createElement('style');
    style.textContent = `
/* Сообщение о награде уже написано на табличке */
body:has(#levelCompleteModal) #toastBox{visibility:hidden}
.lc-backdrop{position:fixed;inset:0;z-index:55;display:flex;justify-content:center;align-items:flex-start;overflow:hidden auto;background:radial-gradient(circle at 50% 35%,#0ea5e933,#020617e6 70%);pointer-events:auto;animation:lc-fade .35s both}
.lc-board{position:relative;margin:min(13vh,110px) 12px 20px;width:min(520px,calc(100vw - 24px));padding:22px 24px 20px;text-align:center;border-radius:22px;border:4px solid #7dd3fc;background:linear-gradient(180deg,#1e3a8a,#0b1230 70%);box-shadow:0 0 0 3px #020617,0 24px 60px #000c,inset 0 2px 0 #ffffff55,0 0 45px #22d3ee66;animation:lc-drop 1.1s cubic-bezier(.3,.7,.4,1) both;transform-origin:50% -140px}
.lc-chain{position:absolute;bottom:100%;width:18px;height:70vh;background:radial-gradient(ellipse 7px 13px at 50% 50%,transparent 52%,#cbd5e1 56%,#64748b 82%,transparent 86%) 0 0/18px 24px repeat-y;filter:drop-shadow(0 3px 3px #000a)}
.lc-left{left:44px}.lc-right{right:44px}
.lc-title{margin:0;font:900 clamp(24px,6vw,40px)/1.15 Orbitron,sans-serif;color:#fde047;text-shadow:0 3px 0 #b45309,0 0 22px #facc15aa}
.lc-practice .lc-title{color:#86efac;text-shadow:0 3px 0 #166534,0 0 22px #4ade80aa}
.lc-name{margin-top:4px;font-weight:800;color:#e0f2fe;overflow-wrap:anywhere}
.lc-coins{display:flex;justify-content:center;gap:14px;margin-top:12px}
.lc-coin{width:38px;height:38px;border-radius:50%;border:3px dashed #64748b;background:#0f172a;animation:lc-pop .4s both}
.lc-got{border:3px solid #fef08a;background:radial-gradient(circle at 35% 30%,#fef9c3,#facc15 45%,#b45309);box-shadow:0 0 18px #facc15}
.lc-stats{display:grid;grid-template-columns:1fr auto;gap:6px 18px;margin:16px auto 8px;max-width:320px;font:800 18px Inter,sans-serif}
.lc-stats dt{text-align:left;color:#93c5fd}.lc-stats dd{margin:0;text-align:right;color:#fff;font-family:Orbitron,sans-serif}
.lc-note{margin:6px 0 14px;font-size:13px;color:#bae6fd}
.lc-buttons{display:flex;flex-wrap:wrap;justify-content:center;gap:12px}
.lc-button{min-width:150px;padding:12px 20px;border-radius:14px;border:2px solid #ffffff66;background:#1e293b;color:#f8fafc;font:900 15px Orbitron,sans-serif;cursor:pointer}
.lc-primary{background:linear-gradient(180deg,#a3e635,#16a34a);color:#052e16;border-color:#ecfccb}
.lc-button:hover{filter:brightness(1.15)}
.lc-sparks{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.lc-sparks i{position:absolute;top:-14px;width:8px;height:12px;border-radius:2px;opacity:0;animation:lc-fall linear infinite}
@keyframes lc-fade{from{opacity:0}}
@keyframes lc-drop{0%{transform:translateY(-110vh)}55%{transform:translateY(18px) rotate(1.4deg)}75%{transform:translateY(-8px) rotate(-.9deg)}90%{transform:translateY(3px) rotate(.4deg)}100%{transform:none}}
@keyframes lc-pop{from{transform:scale(0)}70%{transform:scale(1.25)}}
@keyframes lc-fall{0%{transform:translateY(0) rotate(0);opacity:1}100%{transform:translateY(105vh) rotate(720deg);opacity:.2}}
@media (max-height:480px){.lc-board{margin-top:14px;padding:10px 16px}.lc-title{font-size:24px}.lc-coins{margin-top:6px}.lc-coin{width:26px;height:26px}.lc-stats{margin:6px auto;gap:2px 14px;font-size:14px}.lc-note{margin:2px 0 6px}.lc-button{padding:8px 14px}}
@media (prefers-reduced-motion:reduce){.lc-board,.lc-coin{animation:none}.lc-sparks{display:none}}
`;
    document.head.append(style);

    return { isOpen, close };
})();
