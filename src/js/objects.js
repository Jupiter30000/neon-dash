'use strict';
// Отрисовка объектов уровня
const PORTAL_COLORS = {
    portal_cube: '#4ade80', portal_ship: '#f472b6', portal_ball: '#f87171',
    portal_ufo: '#fbbf24', portal_wave: '#38bdf8', portal_spider: '#c084fc'
};
const ORB_COLORS = {
    orb_yellow: '#facc15', orb_pink: '#f472b6', orb_blue: '#38bdf8', orb_green: '#4ade80',
    orb_spider: '#c084fc', orb_dash: '#22d3ee', orb_dash_up: '#a3e635', orb_dash_down: '#fb923c',
    orb_red: '#ef4444', orb_black: '#1f2937'
};
const PAD_COLORS = { pad_yellow: '#facc15', pad_pink: '#f472b6', pad_red: '#ef4444', pad_blue: '#38bdf8' };
// Блоки: [верх, низ, контур] (контур null — цвет текущей неоновой палитры)
const BLOCK_STYLES = {
    block_dark_neon: ['#0f172a', '#0f172a', null],
    block_grad_sunset: ['#f59e0b', '#31102f', '#ffffff'],
    block_blue_pillar: ['#38bdf8', '#090d24', '#ffffff'],
    block_1_0: ['#e2e8f0', '#64748b', '#ffffff'],
    block_ice: ['#bae6fd', '#0369a1', '#e0f2fe'],
    block_brick: ['#b45309', '#451a03', '#fdba74'],
    block_metal: ['#94a3b8', '#1e293b', '#cbd5e1'],
    block_lava: ['#7f1d1d', '#f97316', '#fbbf24'],
    block_matrix: ['#052e16', '#022c22', '#4ade80'],
    block_candy: ['#f9a8d4', '#be185d', '#ffffff'],
    block_crystal: ['#a78bfa', '#312e81', '#ddd6fe'],
    block_stone: ['#57534e', '#1c1917', '#a8a29e'],
    block_glass: ['rgba(125,211,252,0.35)', 'rgba(30,58,138,0.55)', '#7dd3fc'],
    block_circuit: ['#134e4a', '#042f2e', '#2dd4bf'],
    block_move: ['#fde047', '#713f12', '#fef9c3'],
    block_drop: ['#fca5a5', '#450a0a', '#f87171'],
    block_rise: ['#fdba74', '#431407', '#fb923c']
};

function drawPolygon(g, points, close = true) {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    if (close) g.closePath();
}

function drawCircle(g, x, y, r) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
}

function drawStar(g, x, y, r, inner, spikes, angle = 0) {
    drawPolygon(g, Array.from({ length: spikes * 2 }, (_, i) => {
        const a = angle + i * Math.PI / spikes, d = i % 2 ? inner : r;
        return [x + Math.cos(a) * d, y + Math.sin(a) * d];
    }));
}

function drawBlock(g, type, sx, sy, cell) {
    const [top, bottom, edge] = BLOCK_STYLES[type] || BLOCK_STYLES.block_dark_neon;
    if (top === bottom) g.fillStyle = top;
    else {
        const grad = g.createLinearGradient(sx, sy - cell, sx, sy);
        grad.addColorStop(0, top);
        grad.addColorStop(1, bottom);
        g.fillStyle = grad;
    }
    g.fillRect(sx, sy - cell, cell, cell);
    g.strokeStyle = edge || neonAccent;
    g.lineWidth = 2;
    g.strokeRect(sx + 1, sy - cell + 1, cell - 2, cell - 2);
    const u = cell / 8, y = sy - cell;
    g.lineWidth = 1.2;
    g.globalAlpha = 0.65;
    if (type === 'block_brick') {
        drawPolygon(g, [[sx, y + 4 * u], [sx + cell, y + 4 * u]], false); g.stroke();
        drawPolygon(g, [[sx + 4 * u, y], [sx + 4 * u, y + 4 * u]], false); g.stroke();
        drawPolygon(g, [[sx + 2 * u, y + 4 * u], [sx + 2 * u, sy]], false); g.stroke();
    } else if (type === 'block_metal') {
        g.fillStyle = edge;
        for (const [a, b] of [[2, 2], [6, 2], [2, 6], [6, 6]]) { drawCircle(g, sx + a * u, y + b * u, u * 0.5); g.fill(); }
    } else if (type === 'block_ice' || type === 'block_glass') {
        drawPolygon(g, [[sx + u, y + 4 * u], [sx + 4 * u, y + u]], false); g.stroke();
        drawPolygon(g, [[sx + 3 * u, y + 7 * u], [sx + 7 * u, y + 3 * u]], false); g.stroke();
    } else if (type === 'block_crystal') {
        drawPolygon(g, [[sx + 4 * u, y + u], [sx + 7 * u, y + 4 * u], [sx + 4 * u, y + 7 * u], [sx + u, y + 4 * u]]); g.stroke();
    } else if (type === 'block_circuit' || type === 'block_matrix') {
        drawPolygon(g, [[sx + 2 * u, sy], [sx + 2 * u, y + 5 * u], [sx + 5 * u, y + 2 * u], [sx + cell, y + 2 * u]], false); g.stroke();
    } else if (type === 'block_candy') {
        g.strokeStyle = '#ffffff'; g.lineWidth = u;
        drawPolygon(g, [[sx + u, sy - u], [sx + 7 * u, y + u]], false); g.stroke();
    } else if (type === 'block_lava' || type === 'block_stone') {
        drawPolygon(g, [[sx + u, y + 2 * u], [sx + 3 * u, y + 4 * u], [sx + 2 * u, y + 7 * u]], false); g.stroke();
        drawPolygon(g, [[sx + 5 * u, y + u], [sx + 6 * u, y + 5 * u]], false); g.stroke();
    } else if (type === 'block_move' || type === 'block_drop' || type === 'block_rise') {
        const up = type !== 'block_drop', down = type !== 'block_rise';
        g.strokeStyle = '#ffffff'; g.lineWidth = 2;
        if (up) { drawPolygon(g, [[sx + 2 * u, y + 3.5 * u], [sx + 4 * u, y + 1.5 * u], [sx + 6 * u, y + 3.5 * u]], false); g.stroke(); }
        if (down) { drawPolygon(g, [[sx + 2 * u, y + 4.5 * u], [sx + 4 * u, y + 6.5 * u], [sx + 6 * u, y + 4.5 * u]], false); g.stroke(); }
    }
    g.globalAlpha = 1;
}

function drawSaw(g, type, cx, cy, cell, time) {
    // Зубья чуть выходят за смертельный радиус: касание краем прощается
    const r = cell * (SAW_RADIUS[type] + 0.1);
    g.fillStyle = '#111827';
    g.strokeStyle = type === 'saw_orbit' || type === 'saw_move' ? '#fbbf24' : '#f43f5e';
    g.lineWidth = 2;
    drawStar(g, cx, cy, r, r * 0.74, type === 'saw_big' ? 14 : 9, time * (type === 'saw_big' ? 4 : 7));
    g.fill();
    g.stroke();
    drawCircle(g, cx, cy, r * 0.3);
    g.stroke();
}

function drawPortalIcon(g, type, cx, cy, u) {
    g.beginPath();
    if (type === 'portal_cube') g.rect(cx - u, cy - u, u * 2, u * 2);
    else if (type === 'portal_ball') g.arc(cx, cy, u, 0, Math.PI * 2);
    else if (type === 'portal_ship') drawPolygon(g, [[cx - u, cy - u], [cx + u * 1.2, cy], [cx - u, cy + u]]);
    else if (type === 'portal_ufo') { g.ellipse(cx, cy + u * 0.3, u * 1.2, u * 0.5, 0, 0, Math.PI * 2); g.moveTo(cx + u * 0.6, cy); g.arc(cx, cy, u * 0.6, 0, Math.PI, true); }
    else if (type === 'portal_wave') drawPolygon(g, [[cx - u, cy + u], [cx - u * 0.3, cy - u], [cx + u * 0.3, cy + u], [cx + u, cy - u]], false);
    else for (const s of [-1, 1]) { g.moveTo(cx, cy); g.lineTo(cx + s * u, cy - u); g.moveTo(cx, cy); g.lineTo(cx + s * u * 1.2, cy); g.moveTo(cx, cy); g.lineTo(cx + s * u, cy + u); }
    g.stroke();
}

// Узкий портал-кольцо: скорость, гравитация, размер, телепорт
function drawGate(g, type, sx, sy, cell) {
    const cx = sx + cell / 2, cy = sy - cell * 0.9, u = cell * 0.2;
    const color = type.startsWith('speed_') ? { speed_slow: '#fb923c', speed_normal: '#38bdf8', speed_fast: '#4ade80', speed_faster: '#f472b6', speed_fastest: '#ef4444' }[type]
        : type.startsWith('grav_') ? (type === 'grav_flip' ? '#facc15' : '#38bdf8')
        : type.startsWith('size_') ? (type === 'size_mini' ? '#e879f9' : '#4ade80') : '#2dd4bf';
    g.strokeStyle = color;
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(cx, cy, cell * 0.42, cell * 0.9, 0, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2.4;
    if (type.startsWith('speed_')) {
        const n = { speed_slow: 1, speed_normal: 1, speed_fast: 2, speed_faster: 3, speed_fastest: 4 }[type];
        const dir = type === 'speed_slow' ? -1 : 1;
        for (let i = 0; i < n; i++) {
            const x = cx + (i - (n - 1) / 2) * u * 0.9;
            drawPolygon(g, [[x - dir * u * 0.45, cy - u], [x + dir * u * 0.45, cy], [x - dir * u * 0.45, cy + u]], false);
            g.stroke();
        }
    } else if (type.startsWith('size_')) {
        const s = type === 'size_mini' ? u * 0.6 : u * 1.3;
        g.strokeRect(cx - s / 2, cy - s / 2, s, s);
    } else {
        const up = type === 'grav_flip' || type === 'tp_high' ? -1 : 1;
        drawPolygon(g, [[cx, cy - up * u * 1.4], [cx, cy + up * u * 1.4]], false); g.stroke();
        drawPolygon(g, [[cx - u, cy + up * u * 0.4], [cx, cy + up * u * 1.4], [cx + u, cy + up * u * 0.4]], false); g.stroke();
        if (type.startsWith('tp_')) { drawCircle(g, cx, cy - up * u * 2, u * 0.4); g.stroke(); }
    }
}

function drawDecor(g, obj, sx, sy, cell, time) {
    const cx = sx + cell / 2, cy = sy - cell / 2, u = cell / 8;
    const c = obj.color || neonAccent;
    g.strokeStyle = c;
    g.fillStyle = c;
    g.lineWidth = 2;
    g.globalAlpha = 0.6;
    const line = (...p) => { drawPolygon(g, p, false); g.stroke(); };
    switch (obj.type) {
        case 'contour_line': case 'neon_beam_h': g.strokeStyle = '#ffffff'; line([sx, sy - cell], [sx + cell, sy - cell]); break;
        case 'neon_beam_v': line([cx, sy], [cx, sy - cell]); break;
        case 'decor_chain': for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(cx, sy - cell + (i * 3 + 1.2) * u, u * 0.9, u * 1.6, 0, 0, Math.PI * 2); g.stroke(); } break;
        case 'decor_tech_node': g.strokeRect(cx - u * 2, cy - u * 2, u * 4, u * 4); line([sx, cy], [cx - u * 2, cy]); line([cx + u * 2, cy], [sx + cell, cy]); drawCircle(g, cx, cy, u * 0.7); g.fill(); break;
        case 'decor_star': drawStar(g, cx, cy, u * 3.2, u * 1.3, 5, -Math.PI / 2); g.fill(); break;
        case 'decor_crystal': drawPolygon(g, [[cx, cy - u * 3.5], [cx + u * 2, cy], [cx, cy + u * 3.5], [cx - u * 2, cy]]); g.stroke(); line([cx, cy - u * 3.5], [cx, cy + u * 3.5]); break;
        case 'decor_lamp': line([cx, sy], [cx, cy - u]); drawCircle(g, cx, cy - u * 2.2, u * 1.4); g.fill(); break;
        case 'decor_arrow': line([cx - u * 2, cy - u * 2.5], [cx + u * 1.5, cy], [cx - u * 2, cy + u * 2.5]); break;
        case 'decor_cloud': for (const [a, b, r] of [[-2, 0.5, 1.6], [0, -0.5, 2.2], [2.2, 0.5, 1.5]]) { drawCircle(g, cx + a * u, cy + b * u, r * u); g.fill(); } break;
        case 'decor_torch': line([cx, sy], [cx, cy]); g.fillStyle = '#f97316'; drawPolygon(g, [[cx - u * 1.5, cy], [cx, cy - u * (3 + Math.sin(time * 11 + obj.x))], [cx + u * 1.5, cy]]); g.fill(); break;
        case 'decor_tree': drawPolygon(g, [[cx, sy - cell], [cx + u * 3, sy - u], [cx - u * 3, sy - u]]); g.stroke(); line([cx, sy - u], [cx, sy]); break;
        case 'decor_snowflake': for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; line([cx - Math.cos(a) * u * 3, cy - Math.sin(a) * u * 3], [cx + Math.cos(a) * u * 3, cy + Math.sin(a) * u * 3]); } break;
        case 'decor_gear': drawStar(g, cx, cy, u * 3.4, u * 2.6, 8, time * 1.5); g.stroke(); drawCircle(g, cx, cy, u); g.stroke(); break;
        case 'decor_planet': drawCircle(g, cx, cy, u * 2.2); g.fill(); g.beginPath(); g.ellipse(cx, cy, u * 4, u * 1.1, -0.4, 0, Math.PI * 2); g.stroke(); break;
        case 'decor_ring': drawCircle(g, cx, cy, u * 3); g.stroke(); drawCircle(g, cx, cy, u * 1.6); g.stroke(); break;
        case 'decor_bubble': drawCircle(g, cx, cy, u * 2.4); g.stroke(); drawCircle(g, cx - u * 0.8, cy - u * 0.8, u * 0.5); g.fill(); break;
    }
}

function drawWorldObject(g, obj, sx, sy, cell) {
    const half = cell / 2;
    const inEditor = g.canvas.id === 'editorCanvas' || g.canvas.dataset?.icon === '1';
    const live = !inEditor && gameState === 'PLAYING' && player;
    const time = live ? player.t || 0 : 0;
    // Высоту подвижных объектов уже учла сцена, здесь добавляется только боковое движение орбитальных пил
    if (live) sx += objectOffsetX(obj, player.x) * cell;
    g.save();
    const type = obj.type;
    if (type.startsWith('block_')) {
        drawBlock(g, type, sx, sy, cell);
    } else if (type === 'slope_45') {
        g.fillStyle = '#1e1b4b';
        drawPolygon(g, [[sx, sy], [sx + cell, sy - cell], [sx + cell, sy]]);
        g.fill();
        g.strokeStyle = neonAccent;
        g.lineWidth = 2.2;
        g.stroke();
    } else if (type.startsWith('spike')) {
        const down = type.endsWith('_down'), tall = type.startsWith('spike_small') ? 0.5 : 1;
        const base = down ? sy - cell : sy, tip = down ? base + cell * tall - 4 : base - cell * tall + 4;
        g.fillStyle = '#090d16';
        drawPolygon(g, [[sx + 3, base], [sx + half, tip], [sx + cell - 3, base]]);
        g.fill();
        g.strokeStyle = '#f43f5e';
        g.lineWidth = 2.2;
        g.stroke();
    } else if (type.startsWith('saw')) {
        drawSaw(g, type, sx + half, sy - half, cell, time);
    } else if (type.startsWith('orb_')) {
        const c = ORB_COLORS[type] || '#facc15';
        if (live && obj.used && !obj.multi) g.globalAlpha = 0.45;
        g.shadowBlur = 14;
        g.shadowColor = c;
        g.fillStyle = c;
        drawCircle(g, sx + half, sy - half, cell * 0.34);
        g.fill();
        g.strokeStyle = type === 'orb_black' ? '#f43f5e' : '#ffffff';
        g.lineWidth = 2;
        drawCircle(g, sx + half, sy - half, cell * 0.44);
        g.stroke();
        if (type.startsWith('orb_dash')) {
            const dy = type === 'orb_dash_up' ? -0.16 : type === 'orb_dash_down' ? 0.16 : 0;
            g.strokeStyle = '#0f172a';
            g.lineWidth = 3;
            drawPolygon(g, [[sx + cell * 0.32, sy - half - dy * cell], [sx + cell * 0.68, sy - half + dy * cell]], false);
            g.stroke();
        }
    } else if (type.startsWith('pad_')) {
        g.fillStyle = PAD_COLORS[type] || '#facc15';
        const top = obj.y >= 4 && type === 'pad_blue';
        g.fillRect(sx + 4, top ? sy - cell : sy - 8, cell - 8, 8);
    } else if (type.startsWith('portal_')) {
        const color = PORTAL_COLORS[type] || '#38bdf8';
        g.strokeStyle = color;
        g.lineWidth = 3.5;
        g.strokeRect(sx + 6, sy - cell * 1.8, cell - 12, cell * 1.8);
        g.globalAlpha = 0.22;
        g.fillStyle = color;
        g.fillRect(sx + cell * 0.4, 0, cell * 0.2, g.canvas.height);
        g.globalAlpha = 1;
        g.lineWidth = 2;
        g.strokeStyle = '#ffffff';
        drawPortalIcon(g, type, sx + half, sy - cell * 0.9, cell * 0.18);
    } else if (type.startsWith('speed_') || type.startsWith('grav_') || type.startsWith('size_') || type.startsWith('tp_')) {
        drawGate(g, type, sx, sy, cell);
    } else if (type === 'coin') {
        if (!(live && obj.used)) {
            // Уже собранная раньше монета видна бледной
            if (live && userStats.levelCoins?.[activeLevel.id]?.includes(obj.coinIdx)) g.globalAlpha = 0.4;
            const spin = Math.max(0.25, Math.abs(Math.cos(time * 3 + obj.x)));
            g.shadowBlur = 12;
            g.shadowColor = '#facc15';
            g.fillStyle = '#facc15';
            g.beginPath();
            g.ellipse(sx + half, sy - half, cell * 0.36 * spin, cell * 0.36, 0, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = '#fef9c3';
            g.lineWidth = 2;
            g.stroke();
            g.fillStyle = '#a16207';
            drawStar(g, sx + half, sy - half, cell * 0.19, cell * 0.08, 5, -Math.PI / 2);
            if (spin > 0.6) g.fill();
        }
    } else if (type.startsWith('trig_')) {
        // Триггеры видны только в редакторе
        if (inEditor) {
            const [color, letter] = { trig_pulse: ['#fde047', 'P'], trig_color: ['#e879f9', 'C'], trig_zoom: ['#38bdf8', 'Z'], trig_shake: ['#fb7185', 'S'] }[type] || ['#ffffff', 'T'];
            g.strokeStyle = color;
            g.lineWidth = 2;
            drawCircle(g, sx + half, sy - half, cell * 0.36);
            g.stroke();
            g.fillStyle = color;
            g.font = `bold ${Math.floor(cell * 0.45)}px sans-serif`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(letter, sx + half, sy - half);
        }
    } else if (type === 'neon_orb_glow') {
        const rg = g.createRadialGradient(sx + half, sy - half, 2, sx + half, sy - half, cell * 1.3);
        rg.addColorStop(0, '#ffffff');
        rg.addColorStop(0.35, obj.color || neonAccent);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg;
        drawCircle(g, sx + half, sy - half, cell * 1.3);
        g.fill();
    } else {
        drawDecor(g, obj, sx, sy, cell, time);
    }
    g.restore();
}
