'use strict';
// Отрисовка объектов уровня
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

