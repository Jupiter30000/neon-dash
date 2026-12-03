'use strict';
// =========================================================
// 5. ОТРИСОВКА СЦЕНЫ, НЕОНОВЫХ СКИНОВ И ОБЪЕКТОВ
// =========================================================
function drawPlayerAvatar(g, size, mode, skin, pCol, sCol, rotDeg, grav) {
    g.save();
    g.rotate((rotDeg * Math.PI) / 180);
    g.scale(1, grav);
    g.shadowBlur = 16;
    g.shadowColor = pCol;
    const half = size / 2;

    if (mode === 'wave') drawWaveSkin(g, half, skin, pCol, sCol);
    else if (mode === 'ship') drawShipSkin(g, half, skin, pCol, sCol);
    else if (mode === 'ball') {
        g.fillStyle = pCol;
        g.beginPath();
        g.arc(0, 0, half * 0.92, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2.5;
        g.stroke();
        g.fillStyle = sCol;
        g.fillRect(-half * 0.6, -half * 0.12, half * 1.2, half * 0.24);
        g.fillRect(-half * 0.12, -half * 0.6, half * 0.24, half * 1.2);
    } else if (mode === 'ufo') {
        g.fillStyle = '#bae6fd';
        g.beginPath();
        g.arc(0, -half * 0.1, half * 0.46, Math.PI, 0);
        g.fill();
        g.fillStyle = pCol;
        g.beginPath();
        g.ellipse(0, half * 0.15, half * 0.92, half * 0.34, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2.2;
        g.stroke();
    } else drawCubeSkin(g, half, skin, pCol, sCol);
    g.restore();
}

const PORTAL_STYLE = {
    portal_cube: ['#4ade80', '🟦'], portal_ship: ['#f472b6', '🚀'], portal_ball: ['#f87171', '🟣'],
    portal_ufo: ['#fbbf24', '🛸'], portal_wave: ['#38bdf8', '🌊'], portal_spider: ['#c084fc', '🕷️']
};

function drawWorldObject(g, obj, sx, sy, cell) {
    const half = cell / 2;
    g.save();
    if (obj.type.startsWith('block_')) {
        if (obj.type === 'block_grad_sunset') {
            const grad = g.createLinearGradient(sx, sy - cell, sx, sy);
            grad.addColorStop(0, '#f59e0b');
            grad.addColorStop(0.5, '#ec4899');
            grad.addColorStop(1, '#31102f');
            g.fillStyle = grad;
        } else if (obj.type === 'block_blue_pillar') {
            const grad = g.createLinearGradient(sx, sy - cell, sx, sy);
            grad.addColorStop(0, '#38bdf8');
            grad.addColorStop(0.5, '#1d4ed8');
            grad.addColorStop(1, '#090d24');
            g.fillStyle = grad;
        } else {
            g.fillStyle = '#0f172a';
        }
        g.fillRect(sx, sy - cell, cell, cell);
        g.strokeStyle = obj.type === 'block_dark_neon' ? neonAccent : '#ffffff';
        g.lineWidth = 2;
        g.strokeRect(sx + 1, sy - cell + 1, cell - 2, cell - 2);
    } else if (obj.type === 'slope_45') {
        g.fillStyle = '#1e1b4b';
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + cell, sy - cell);
        g.lineTo(sx + cell, sy);
        g.closePath();
        g.fill();
        g.strokeStyle = neonAccent;
        g.lineWidth = 2.2;
        g.stroke();
    } else if (obj.type === 'spike') {
        g.fillStyle = '#090d16';
        g.beginPath();
        g.moveTo(sx + 3, sy);
        g.lineTo(sx + half, sy - cell + 4);
        g.lineTo(sx + cell - 3, sy);
        g.closePath();
        g.fill();
        g.strokeStyle = '#f43f5e';
        g.lineWidth = 2.2;
        g.stroke();
    } else if (obj.type === 'spike_down') {
        g.fillStyle = '#090d16';
        g.beginPath();
        g.moveTo(sx + 3, sy - cell);
        g.lineTo(sx + half, sy - 4);
        g.lineTo(sx + cell - 3, sy - cell);
        g.closePath();
        g.fill();
        g.strokeStyle = '#f43f5e';
        g.lineWidth = 2.2;
        g.stroke();
    } else if (obj.type.startsWith('orb_')) {
        const colMap = {
            orb_yellow: '#facc15',
            orb_pink: '#f472b6',
            orb_blue: '#38bdf8',
            orb_green: '#4ade80',
            orb_spider: '#c084fc',
            orb_dash: '#22d3ee'
        };
        const c = colMap[obj.type] || '#facc15';
        g.shadowBlur = 14;
        g.shadowColor = c;
        g.fillStyle = c;
        g.beginPath();
        g.arc(sx + half, sy - half, cell * 0.34, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(sx + half, sy - half, cell * 0.44, 0, Math.PI * 2);
        g.stroke();
    } else if (obj.type.startsWith('pad_')) {
        g.fillStyle = obj.type === 'pad_pink' ? '#f472b6' : '#facc15';
        g.fillRect(sx + 4, sy - 8, cell - 8, 8);
    } else if (obj.type.startsWith('portal_')) {
        const [color, icon] = PORTAL_STYLE[obj.type] || ['#38bdf8', '?'];
        g.strokeStyle = color;
        g.lineWidth = 3.5;
        g.strokeRect(sx + 6, sy - cell * 1.8, cell - 12, cell * 1.8);
        g.globalAlpha = 0.22;
        g.fillStyle = color;
        g.fillRect(sx + cell * 0.4, 0, cell * 0.2, g.canvas.height);
        g.globalAlpha = 1;
        g.font = `${Math.floor(cell * 0.55)}px sans-serif`;
        g.textAlign = 'center';
        g.fillText(icon, sx + half, sy - cell * 0.7);
    } else if (obj.type.startsWith('trig_')) {
        // Триггеры видны только в редакторе
        if (g.canvas.id === 'editorCanvas') {
            g.font = `${Math.floor(cell * 0.6)}px sans-serif`;
            g.textAlign = 'center';
            g.fillStyle = '#ffffff';
            g.fillText(obj.type === 'trig_pulse' ? '⚡' : obj.type === 'trig_color' ? '🎨' : '🔍', sx + half, sy - cell * 0.25);
        }
    } else if (obj.type === 'neon_orb_glow') {
        const rg = g.createRadialGradient(sx + half, sy - half, 2, sx + half, sy - half, cell * 1.3);
        rg.addColorStop(0, '#ffffff');
        rg.addColorStop(0.35, obj.color || neonAccent);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg;
        g.beginPath();
        g.arc(sx + half, sy - half, cell * 1.3, 0, Math.PI * 2);
        g.fill();
    } else if (obj.type === 'contour_line' || obj.type === 'neon_beam_h') {
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(sx, sy - cell);
        g.lineTo(sx + cell, sy - cell);
        g.stroke();
    }
    g.restore();
}

function renderScene(timeSec, alpha = 1) {
    const W = viewW;
    const H = viewH;
    // На узком (портретном) экране клетка меньше, иначе препятствия видно слишком поздно
    const cell = Math.max(22, Math.min(Math.max(34, Math.min(54, Math.floor(H / 12.5))), Math.floor(W / 16)));
    const groundY = Math.floor(H * 0.78);

    // Фон и параллакс небоскрёбы
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#040712');
    bgGrad.addColorStop(1, bgTint);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Силуэты неонового города
    ctx.fillStyle = 'rgba(30, 41, 82, 0.26)';
    const scrollBg = (gameState === 'PLAYING' ? camX * 14 : timeSec * 45) % 240;
    for (let bx = -scrollBg; bx < W + 240; bx += 120) {
        const bh = 90 + ((Math.abs(Math.floor(bx / 120)) * 47) % 130);
        ctx.fillRect(bx, groundY - bh, 88, bh);
    }

    // Земля
    ctx.fillStyle = '#070b1e';
    ctx.fillRect(0, groundY, W, H - groundY);
    ctx.strokeStyle = neonAccent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(W, groundY);
    ctx.stroke();

    if (gameState === 'PLAYING' && activeLevel && player) {
        ctx.save();
        if (camShake > 0.2) {
            ctx.translate((Math.random() - 0.5) * camShake, (Math.random() - 0.5) * camShake);
        }
        // Интерполяция между физическими шагами: плавно на 120/144 Гц
        const drawX = player.prevX === undefined ? player.x : player.prevX + (player.x - player.prevX) * alpha;
        const drawY = player.prevY === undefined || Math.abs(player.y - player.prevY) > 1 ? player.y : player.prevY + (player.y - player.prevY) * alpha;
        if (camZoom !== 1) {
            ctx.translate(W * 0.25, groundY);
            ctx.scale(camZoom, camZoom);
            ctx.translate(-W * 0.25, -groundY);
        }
        const viewCamX = Math.max(0, drawX - 4.2);
        camX = viewCamX;

        // Верхний потолок в режимах полёта/шара/паука/волны
        if (['ship', 'ball', 'ufo', 'wave', 'spider'].includes(player.mode)) {
            const ceilY = groundY - 9 * cell;
            ctx.fillStyle = 'rgba(8, 14, 36, 0.85)';
            ctx.fillRect(0, 0, W, Math.max(0, ceilY));
            ctx.strokeStyle = neonAccent;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, ceilY);
            ctx.lineTo(W, ceilY);
            ctx.stroke();
        }

        // Объекты уровня
        const minVisX = viewCamX - 3;
        const maxVisX = viewCamX + W / cell + 4;
        for (const obj of activeLevel.objects) {
            if (obj.x < minVisX || obj.x > maxVisX) continue;
            const sx = (obj.x - viewCamX) * cell;
            const sy = groundY - obj.y * cell;
            drawWorldObject(ctx, obj, sx, sy, cell);
        }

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

        // Игрок
        if (!player.dead) {
            const px = (drawX - viewCamX + 0.5) * cell;
            const py = groundY - (drawY + 0.5) * cell;
            const curSkin = player.mode === 'ship' ? userStats.selectedShipSkin
                : player.mode === 'wave' ? userStats.selectedWaveSkin
                : userStats.selectedSkin;
            ctx.save();
            ctx.translate(px, py);
            drawPlayerAvatar(ctx, cell * 0.92, player.mode, curSkin, userStats.primaryColor, userStats.secondaryColor, player.rot, player.grav);
            ctx.restore();

            if (mhState.showHitboxes) {
                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = 2;
                ctx.strokeRect(px - cell * 0.42, py - cell * 0.42, cell * 0.84, cell * 0.84);
            }
        }

        // Частицы взрыва
        for (const p of particles) {
            const px = (p.x - viewCamX) * cell;
            const py = groundY - p.y * cell;
            ctx.fillStyle = p.color;
            ctx.fillRect(px - 4, py - 4, 8, 8);
        }
        ctx.restore();
    } else {
        // Демо-прыгающий неоновый куб в Главном Меню
        const menuJumpY = Math.abs(Math.sin(timeSec * 3.2)) * cell * 1.4;
        const menuRot = (timeSec * 220) % 360;
        ctx.save();
        ctx.translate(W * 0.16, groundY - cell * 0.48 - menuJumpY);
        drawPlayerAvatar(ctx, cell * 0.95, 'cube', userStats.selectedSkin, userStats.primaryColor, userStats.secondaryColor, menuRot, 1);
        ctx.restore();
    }

    // Падающие снежинки
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (const sf of snowflakes) {
        ctx.beginPath();
        ctx.arc(sf.x % W, sf.y % H, sf.r, 0, Math.PI * 2);
        ctx.fill();
    }

    // Вспышка экрана
    if (screenFlash > 0.01) {
        ctx.fillStyle = `rgba(255, 255, 255, ${screenFlash})`;
        ctx.fillRect(0, 0, W, H);
    }
}
