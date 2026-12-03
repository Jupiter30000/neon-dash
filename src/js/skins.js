'use strict';
// =========================================================
// СКИНЫ: у каждой покупки свой силуэт или рисунок
// =========================================================
function skinPath(g, half, points, fill, stroke = true) {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x * half, y * half) : g.moveTo(x * half, y * half)));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    if (stroke) {
        g.strokeStyle = '#ffffff';
        g.lineWidth = Math.max(1.4, half * 0.1);
        g.stroke();
    }
}

function skinCircle(g, x, y, r, fill) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
}

function drawCubeSkin(g, half, skin, p, s) {
    const square = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    skinPath(g, half, square, skin === 'xmas_gift' ? '#e11d48' : skin === 'cyber_core' ? '#0f172a' : p);
    if (skin === 'xmas_gift') {
        g.fillStyle = '#facc15';
        g.fillRect(-half * 0.18, -half, half * 0.36, half * 2);
        g.fillRect(-half, -half * 0.18, half * 2, half * 0.36);
        for (const side of [-1, 1]) {
            g.beginPath();
            g.ellipse(side * half * 0.28, -half * 1.17, half * 0.3, half * 0.17, side * 0.35, 0, Math.PI * 2);
            g.fill();
        }
    } else if (skin === 'neon_eye') {
        skinPath(g, half, [[-0.7, -0.35], [0.8, -0.35], [0.8, 0.15], [-0.7, 0.15]], '#020617');
        skinCircle(g, half * 0.35, -half * 0.1, half * 0.18, s);
        g.fillStyle = s;
        g.fillRect(-half * 0.6, half * 0.45, half * 1.2, half * 0.18);
    } else if (skin === 'cyber_core') {
        g.strokeStyle = p;
        g.lineWidth = half * 0.11;
        for (const angle of [0, Math.PI / 3, -Math.PI / 3]) {
            g.beginPath();
            g.ellipse(0, 0, half * 0.78, half * 0.28, angle, 0, Math.PI * 2);
            g.stroke();
        }
        skinCircle(g, 0, 0, half * 0.25, s);
    } else if (skin === 'prism_neon') {
        skinPath(g, half, [[0, -0.85], [0.85, 0], [0, 0.85], [-0.85, 0]], s);
        skinPath(g, half, [[0, -0.85], [0, 0.85], [-0.85, 0]], 'rgba(255,255,255,0.35)');
        skinPath(g, half, [[0, -0.35], [0.35, 0], [0, 0.35], [-0.35, 0]], p);
    } else if (skin === 'crown_king') {
        skinPath(g, half, [[-0.75, 0.15], [-0.75, -0.7], [-0.35, -0.3], [0, -0.85], [0.35, -0.3], [0.75, -0.7], [0.75, 0.15]], '#facc15');
        skinCircle(g, 0, -half * 0.08, half * 0.15, s);
        g.fillStyle = s;
        g.fillRect(-half * 0.6, half * 0.45, half * 1.2, half * 0.22);
    } else {
        g.fillStyle = s;
        g.fillRect(-half * 0.55, -half * 0.45, half * 0.4, half * 0.4);
        g.fillRect(half * 0.15, -half * 0.45, half * 0.4, half * 0.4);
        g.fillRect(-half * 0.5, half * 0.15, half, half * 0.32);
    }
}

function drawShipSkin(g, half, skin, p, s) {
    skinPath(g, half, [[-0.85, -0.14], [-1.25, 0], [-0.85, 0.14]], '#facc15', false);
    if (skin === 'ship_cyber') {
        skinPath(g, half, [[-0.9, 0.1], [-0.35, -0.3], [0.5, -0.3], [1.15, 0.1], [0.5, 0.5], [-0.35, 0.5]], p);
        skinPath(g, half, [[-0.15, -0.3], [0.05, -0.65], [0.45, -0.65], [0.6, -0.3]], '#e0f2fe');
        for (const x of [-0.3, 0.15, 0.6]) skinCircle(g, x * half, half * 0.12, half * 0.11, s);
    } else if (skin === 'ship_dragon') {
        skinPath(g, half, [[-0.9, -0.15], [-0.6, -0.9], [-0.15, -0.25]], s);
        skinPath(g, half, [[-0.9, 0.3], [-0.65, 0.85], [-0.1, 0.35]], s);
        skinPath(g, half, [[-0.9, -0.2], [0.2, -0.35], [0.55, -0.6], [0.6, -0.2], [1.3, 0.1], [0.45, 0.4], [-0.9, 0.35]], p);
        skinCircle(g, half * 0.55, -half * 0.02, half * 0.13, '#facc15');
    } else if (skin === 'ship_xmas') {
        skinPath(g, half, [[-0.9, -0.45], [-0.65, -0.45], [-0.5, 0.05], [0.55, 0.05], [0.85, -0.3], [0.8, 0.4], [-0.75, 0.4]], '#e11d48');
        skinPath(g, half, [[-0.9, 0.55], [0.75, 0.55], [1.15, 0.2], [1.1, 0.5], [0.8, 0.72], [-0.9, 0.72]], '#facc15', false);
        skinPath(g, half, [[-0.45, -0.5], [0.1, -0.5], [0.1, 0.05], [-0.45, 0.05]], s);
    } else {
        skinPath(g, half, [[-0.9, 0.05], [-0.65, 0.55], [0.65, 0.55], [1, 0.1], [0.45, 0.05]], p);
        skinPath(g, half, [[-0.75, -0.35], [0.15, -0.35], [0.45, 0.05], [-0.6, 0.05]], s);
        skinCircle(g, 0, -half * 0.12, half * 0.22, '#e0f2fe');
    }
}

function drawWaveSkin(g, half, skin, p, s) {
    if (skin === 'wave_blade') {
        skinPath(g, half, [[-0.9, -0.75], [1, -0.2], [-0.35, -0.12]], p);
        skinPath(g, half, [[-0.9, 0.75], [1, 0.2], [-0.35, 0.12]], p);
        skinPath(g, half, [[-0.6, -0.09], [0.55, 0], [-0.6, 0.09]], s, false);
    } else if (skin === 'wave_prism') {
        skinPath(g, half, [[-0.95, 0], [-0.2, -0.65], [1.1, 0], [-0.2, 0.65]], p);
        skinPath(g, half, [[-0.95, 0], [-0.2, -0.65], [0.1, 0]], 'rgba(255,255,255,0.45)');
        skinPath(g, half, [[0.1, 0], [-0.2, 0.65], [1.1, 0]], s);
    } else if (skin === 'wave_xmas') {
        skinPath(g, half, [[-0.9, -0.55], [-0.45, -0.3], [1.2, 0], [-0.45, 0.3], [-0.9, 0.55], [-0.7, 0.18], [-1.05, 0], [-0.7, -0.18]], '#38bdf8');
        skinPath(g, half, [[-0.5, -0.1], [0.65, 0], [-0.5, 0.1]], '#ffffff', false);
    } else {
        skinPath(g, half, [[-0.95, -0.52], [0.95, 0], [-0.95, 0.52], [-0.55, 0]], p);
        skinPath(g, half, [[-0.45, -0.22], [0.45, 0], [-0.45, 0.22]], s, false);
    }
}

// Каталог магазина
const ALL_SKINS = [
    { id: 'xmas_gift', cat: 'cube', name: '🎄 Новогодний Подарок', price: 0, currency: 'gold' },
    { id: 'classic', cat: 'cube', name: '🟦 Неон Классик', price: 0, currency: 'gold' },
    { id: 'neon_eye', cat: 'cube', name: '👁️ Кибер-Визор', price: 10, currency: 'silver' },
    { id: 'cyber_core', cat: 'cube', name: '⚛️ Неон-Ядро', price: 5, currency: 'gold' },
    { id: 'prism_neon', cat: 'cube', name: '💠 Неон-Призма', price: 12, currency: 'gold' },
    { id: 'crown_king', cat: 'cube', name: '👑 Неон-Корона', price: 25, currency: 'gold' },
    { id: 'ship_classic', cat: 'ship', name: '🚀 Неон Истребитель', price: 0, currency: 'gold' },
    { id: 'ship_cyber', cat: 'ship', name: '🛸 Кибер-Шаттл', price: 8, currency: 'silver' },
    { id: 'ship_dragon', cat: 'ship', name: '🐉 Звёздный Крейсер', price: 10, currency: 'gold' },
    { id: 'ship_xmas', cat: 'ship', name: '🎄 Сани Санты', price: 0, currency: 'gold' },
    { id: 'wave_classic', cat: 'wave', name: '🌊 Неон Дротик', price: 0, currency: 'gold' },
    { id: 'wave_blade', cat: 'wave', name: '⚔️ Двойной Клинок', price: 8, currency: 'silver' },
    { id: 'wave_prism', cat: 'wave', name: '💎 Кристалл-Стрела', price: 10, currency: 'gold' },
    { id: 'wave_xmas', cat: 'wave', name: '❄️ Ледяная Сосулька', price: 0, currency: 'gold' }
];

const NEON_COLORS = ['#22d3ee', '#d946ef', '#f43f5e', '#10b981', '#facc15', '#3b82f6', '#a855f7', '#ffffff'];

