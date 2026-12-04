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
    const look = CUBE_LOOKS[skin];
    if (look) return drawLookCube(g, half, look, p, s);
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
    const look = SHIP_LOOKS[skin];
    if (look) return drawLookShip(g, half, look, p, s);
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
    const look = WAVE_LOOKS[skin];
    if (look) return drawLookWave(g, half, look, p, s);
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

// =========================================================
// ПАРАМЕТРИЧЕСКИЕ ИКОНКИ
// Все фигуры задаются в единицах «половина клетки» (-1..1). Цвета в описаниях:
// P — основной, S — дополнительный, W — белый, K — тёмный.
// =========================================================
const INK = '#07101f';

// Свечение иконок: настройка гаража, хранится отдельно от прогресса
let avatarGlow = true;
try { avatarGlow = localStorage.getItem('nd22_glow') !== '0'; } catch (e) {}

// Скругления и обводка одной толщины, чтобы весь набор выглядел единым
function uPoly(g, pts, fill, stroke = true) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    uPaint(g, fill, stroke);
}
function uPaint(g, fill, stroke) {
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) {
        g.strokeStyle = typeof stroke === 'string' ? stroke : '#ffffff';
        g.lineWidth = 0.09;
        g.stroke();
    }
}
function uRect(g, x, y, w, h, fill, stroke = false) { g.beginPath(); g.rect(x, y, w, h); uPaint(g, fill, stroke); }
function uBox(g, x, y, r, fill, stroke = false) { uRect(g, x - r, y - r, r * 2, r * 2, fill, stroke); }
function uDisc(g, x, y, r, fill, stroke = false) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); uPaint(g, fill, stroke); }
function uOval(g, x, y, rx, ry, fill, stroke = false, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); uPaint(g, fill, stroke); }
function uArc(g, x, y, r, a, b, color, width) { g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = color; g.lineWidth = width; g.stroke(); }
function uLine(g, pts, color, width) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
}
function uStar(n, outer, inner, turn = -Math.PI / 2) {
    return Array.from({ length: n * 2 }, (_, i) => {
        const a = turn + i * Math.PI / n, r = i % 2 ? inner : outer;
        return [Math.cos(a) * r, Math.sin(a) * r];
    });
}
function uNgon(n, r, turn = -Math.PI / 2) {
    return Array.from({ length: n }, (_, i) => [Math.cos(turn + i * 2 * Math.PI / n) * r, Math.sin(turn + i * 2 * Math.PI / n) * r]);
}

// Эмблемы: рисуются в квадрате -1..1; c — главный цвет эмблемы, d — контрастный
const EMBLEMS = {
    dot: (g, c) => { uBox(g, 0, 0, 0.5, INK); uBox(g, 0, 0, 0.34, c, true); },
    disc: (g, c, d) => { uDisc(g, 0, 0, 0.55, INK); uDisc(g, 0, 0, 0.38, c, true); uDisc(g, 0, 0, 0.13, d); },
    ring: (g, c) => { uArc(g, 0, 0, 0.48, 0, 7, INK, 0.3); uArc(g, 0, 0, 0.48, 0, 7, c, 0.17); },
    nest: (g, c, d) => { uBox(g, 0, 0, 0.66, INK); uBox(g, 0, 0, 0.48, c); uBox(g, 0, 0, 0.3, INK); uBox(g, 0, 0, 0.14, d); },
    target: (g, c, d) => { uDisc(g, 0, 0, 0.7, c, true); uDisc(g, 0, 0, 0.48, INK); uDisc(g, 0, 0, 0.3, c); uDisc(g, 0, 0, 0.12, d); },
    diamond: (g, c, d) => { uPoly(g, uNgon(4, 0.72), c); uPoly(g, uNgon(4, 0.3), d, false); },
    gem: (g, c, d) => { uPoly(g, [[-0.66, -0.2], [-0.32, -0.6], [0.32, -0.6], [0.66, -0.2], [0, 0.68]], c); uLine(g, [[-0.66, -0.2], [0.66, -0.2]], d, 0.09); uLine(g, [[-0.25, -0.55], [0, 0.62], [0.25, -0.55]], d, 0.07); },
    plus: (g, c) => { uPoly(g, [[-0.2, -0.68], [0.2, -0.68], [0.2, -0.2], [0.68, -0.2], [0.68, 0.2], [0.2, 0.2], [0.2, 0.68], [-0.2, 0.68], [-0.2, 0.2], [-0.68, 0.2], [-0.68, -0.2], [-0.2, -0.2]], c); },
    cross: (g, c, d) => { g.rotate(Math.PI / 4); EMBLEMS.plus(g, c); g.rotate(-Math.PI / 4); uBox(g, 0, 0, 0.13, d); },
    triangle: (g, c, d) => { uPoly(g, [[0, -0.68], [0.66, 0.5], [-0.66, 0.5]], c); uPoly(g, [[0, -0.2], [0.24, 0.27], [-0.24, 0.27]], d, false); },
    twinTri: (g, c, d) => { uPoly(g, [[-0.68, -0.66], [0.68, -0.66], [0, -0.04]], c); uPoly(g, [[-0.68, 0.66], [0.68, 0.66], [0, 0.04]], d); },
    bolt: (g, c) => uPoly(g, [[0.18, -0.8], [-0.46, 0.12], [-0.04, 0.12], [-0.22, 0.8], [0.48, -0.16], [0.06, -0.16]], c),
    star5: (g, c, d) => { uPoly(g, uStar(5, 0.75, 0.33), c); uDisc(g, 0, 0.03, 0.12, d); },
    star4: (g, c, d) => { uPoly(g, uStar(4, 0.8, 0.22), c); uBox(g, 0, 0, 0.12, d); },
    star8: (g, c, d) => { uPoly(g, uStar(8, 0.75, 0.46), c); uDisc(g, 0, 0, 0.24, d, true); },
    hex: (g, c, d) => { uPoly(g, uNgon(6, 0.7), c); uPoly(g, uNgon(6, 0.34), INK); uDisc(g, 0, 0, 0.12, d); },
    octo: (g, c, d) => { uPoly(g, uNgon(8, 0.66, Math.PI / 8), INK, c); uPoly(g, uNgon(4, 0.36, Math.PI / 4), d); },
    chevUp: (g, c, d) => [-0.42, 0.06, 0.54].forEach((y, i) => uPoly(g, [[-0.65, y], [0, y - 0.38], [0.65, y], [0.65, y + 0.2], [0, y - 0.18], [-0.65, y + 0.2]], i === 1 ? d : c, false)),
    chevRight: (g, c, d) => [-0.55, -0.05, 0.45].forEach((x, i) => uPoly(g, [[x - 0.12, -0.6], [x + 0.12, -0.6], [x + 0.42, 0], [x + 0.12, 0.6], [x - 0.12, 0.6], [x + 0.18, 0]], i === 2 ? d : c, false)),
    arrow: (g, c) => uPoly(g, [[-0.68, -0.2], [0.05, -0.2], [0.05, -0.6], [0.74, 0], [0.05, 0.6], [0.05, 0.2], [-0.68, 0.2]], c),
    slashes: (g, c, d) => [-0.55, 0, 0.55].forEach((x, i) => uPoly(g, [[x + 0.08, -0.72], [x + 0.34, -0.72], [x - 0.08, 0.72], [x - 0.34, 0.72]], i === 1 ? d : c, false)),
    bars: (g, c, d) => [-0.52, -0.18, 0.16, 0.5].forEach((x, i) => { const h = [0.35, 0.75, 0.52, 0.65][i]; uRect(g, x - 0.12, 0.66 - h * 1.75, 0.24, h * 1.75, i % 2 ? d : c, true); }),
    stripes: (g, c, d) => [-0.58, -0.14, 0.3].forEach((y, i) => uRect(g, -0.72, y, 1.44, 0.25, i === 1 ? d : c, true)),
    grid9: (g, c, d) => { for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) uBox(g, x * 0.45, y * 0.45, 0.16, (x + y) % 2 ? d : c); },
    grid4: (g, c, d) => [[-1, -1, c], [1, -1, d], [-1, 1, d], [1, 1, c]].forEach(([x, y, f]) => uBox(g, x * 0.34, y * 0.34, 0.25, f, true)),
    domino: (g, c, d) => { uRect(g, -0.7, -0.04, 1.4, 0.08, d); [[-0.38, -0.4], [0.38, -0.4], [-0.45, 0.4], [0, 0.4], [0.45, 0.4]].forEach(([x, y]) => uBox(g, x, y, 0.15, c, true)); },
    spiral: (g, c) => uLine(g, [[0, 0], [0.18, 0], [0.18, 0.2], [-0.2, 0.2], [-0.2, -0.22], [0.42, -0.22], [0.42, 0.44], [-0.46, 0.44], [-0.46, -0.48], [0.68, -0.48], [0.68, 0.68], [-0.7, 0.68]], c, 0.13),
    maze: (g, c, d) => { uLine(g, [[-0.65, -0.1], [-0.65, -0.65], [0.65, -0.65], [0.65, 0.65], [0.1, 0.65]], c, 0.16); uLine(g, [[-0.65, 0.3], [-0.65, 0.65], [-0.25, 0.65], [-0.25, -0.22], [0.25, -0.22], [0.25, 0.22]], c, 0.16); uBox(g, 0.25, 0.22, 0.12, d); },
    pinwheel: (g, c, d) => { for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); uPoly(g, [[0, 0], [0.72, -0.02], [0.62, 0.62]], i % 2 ? c : d); } },
    shuriken: (g, c, d) => { uPoly(g, [[0, -0.85], [0.2, -0.2], [0.85, 0], [0.2, 0.2], [0, 0.85], [-0.2, 0.2], [-0.85, 0], [-0.2, -0.2]].map(([x, y]) => [x * 0.9 - y * 0.35, x * 0.35 + y * 0.9]), c); uDisc(g, 0, 0, 0.17, d, true); },
    gear: (g, c, d) => { const pts = []; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, r = i % 4 < 2 ? 0.74 : 0.53; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } uPoly(g, pts, c); uDisc(g, 0, 0, 0.27, INK); uDisc(g, 0, 0, 0.11, d); },
    hourglass: (g, c, d) => { uPoly(g, [[-0.56, -0.68], [0.56, -0.68], [0.09, 0], [0.56, 0.68], [-0.56, 0.68], [-0.09, 0]], c); uPoly(g, [[-0.28, 0.55], [0, 0.24], [0.28, 0.55]], d, false); },
    drop: (g, c) => { g.beginPath(); g.moveTo(0, -0.75); g.bezierCurveTo(0.2, -0.35, 0.55, -0.05, 0.55, 0.24); g.arc(0, 0.24, 0.55, 0, Math.PI); g.bezierCurveTo(-0.55, -0.05, -0.2, -0.35, 0, -0.75); uPaint(g, c, true); uDisc(g, -0.2, 0.26, 0.11, '#ffffff'); },
    flame: (g, c, d) => { uPoly(g, [[-0.5, 0.68], [-0.66, 0.1], [-0.36, -0.26], [-0.27, 0.06], [0.04, -0.8], [0.33, -0.18], [0.53, -0.42], [0.66, 0.2], [0.46, 0.68]], c); uPoly(g, [[-0.22, 0.65], [-0.2, 0.24], [0.06, -0.12], [0.28, 0.3], [0.2, 0.65]], d, false); },
    moon: (g, c, d) => { g.beginPath(); g.arc(0, 0, 0.68, 0.5, Math.PI * 1.72); g.bezierCurveTo(-0.25, -0.25, 0, 0.35, 0.6, 0.33); g.closePath(); uPaint(g, c, true); uPoly(g, uStar(4, 0.22, 0.07).map(([x, y]) => [x + 0.38, y - 0.28]), d, false); },
    heart: (g, c) => uPoly(g, [[0, 0.68], [-0.68, 0], [-0.68, -0.34], [-0.4, -0.6], [-0.18, -0.6], [0, -0.38], [0.18, -0.6], [0.4, -0.6], [0.68, -0.34], [0.68, 0]], c),
    leaf: (g, c, d) => { g.beginPath(); g.moveTo(-0.65, 0.65); g.quadraticCurveTo(-0.65, -0.65, 0.68, -0.68); g.quadraticCurveTo(0.65, 0.65, -0.65, 0.65); uPaint(g, c, true); uLine(g, [[-0.6, 0.6], [0.35, -0.35]], d, 0.1); },
    snow: (g, c, d) => { for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); uLine(g, [[0, 0], [0, -0.74]], c, 0.11); uLine(g, [[-0.2, -0.65], [0, -0.45], [0.2, -0.65]], c, 0.09); } uDisc(g, 0, 0, 0.14, d); },
    atom: (g, c, d) => { for (const a of [0.5, -0.5, Math.PI / 2]) { g.beginPath(); g.ellipse(0, 0, 0.74, 0.25, a, 0, 7); g.strokeStyle = c; g.lineWidth = 0.09; g.stroke(); } uBox(g, 0, 0, 0.17, d, true); },
    orbit: (g, c, d) => { uArc(g, 0, 0, 0.58, 0, 7, c, 0.09); uDisc(g, 0, 0, 0.25, c, true); uBox(g, 0.42, -0.42, 0.15, d, true); },
    wave: (g, c, d) => { uLine(g, [[-0.75, -0.2], [-0.38, -0.55], [0, -0.2], [0.38, -0.55], [0.75, -0.2]], c, 0.18); uLine(g, [[-0.75, 0.4], [-0.38, 0.05], [0, 0.4], [0.38, 0.05], [0.75, 0.4]], d, 0.18); },
    brackets: (g, c, d) => { for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); uLine(g, [[0.2, -0.68], [0.68, -0.68], [0.68, -0.2]], c, 0.17); } uPoly(g, uNgon(4, 0.32), d); },
    windows: (g, c, d) => { uRect(g, -0.68, -0.68, 0.6, 1.36, c, true); uRect(g, 0.08, -0.68, 0.6, 0.6, d, true); uRect(g, 0.08, 0.08, 0.6, 0.6, c, true); },
    // ----- лица -----
    peek: (g, c, d) => { uBox(g, -0.36, -0.24, 0.27, '#ffffff', INK); uBox(g, 0.36, -0.24, 0.27, '#ffffff', INK); uBox(g, -0.28, -0.2, 0.12, INK); uBox(g, 0.44, -0.2, 0.12, INK); uRect(g, -0.18, 0.34, 0.5, 0.2, c, INK); },
    angry: (g, c, d) => { uPoly(g, [[-0.7, -0.52], [-0.1, -0.24], [-0.14, 0.02], [-0.64, -0.08]], c, INK); uPoly(g, [[0.7, -0.52], [0.1, -0.24], [0.14, 0.02], [0.64, -0.08]], c, INK); uPoly(g, [[-0.55, 0.62], [-0.38, 0.28], [-0.18, 0.55], [0, 0.28], [0.18, 0.55], [0.38, 0.28], [0.55, 0.62]], d, INK); },
    cyclops: (g, c, d) => { uDisc(g, 0, -0.18, 0.42, '#ffffff', INK); uDisc(g, 0.1, -0.16, 0.21, c); uBox(g, 0.14, -0.16, 0.09, INK); uRect(g, -0.42, 0.44, 0.84, 0.17, d, INK); },
    sleepy: (g, c, d) => { uRect(g, -0.66, -0.3, 0.46, 0.17, c, INK); uRect(g, 0.2, -0.3, 0.46, 0.17, c, INK); uDisc(g, 0, 0.36, 0.19, INK, d); },
    grin: (g, c, d) => { uDisc(g, -0.34, -0.3, 0.2, c, INK); uDisc(g, 0.34, -0.3, 0.2, c, INK); g.beginPath(); g.arc(0, 0.12, 0.52, 0, Math.PI); g.closePath(); uPaint(g, INK, false); uRect(g, -0.4, 0.13, 0.8, 0.13, '#ffffff'); uOval(g, 0, 0.5, 0.2, 0.1, d); },
    robot: (g, c, d) => { uRect(g, -0.72, -0.5, 1.44, 0.46, INK, '#ffffff'); uBox(g, -0.34, -0.27, 0.13, c); uBox(g, 0.34, -0.27, 0.13, c); uRect(g, -0.52, 0.24, 1.04, 0.38, INK); for (let i = 0; i < 4; i++) uRect(g, -0.43 + i * 0.25, 0.3, 0.12, 0.26, d); },
    visor: (g, c, d) => { uPoly(g, [[-0.82, -0.42], [0.82, -0.42], [0.6, 0.1], [-0.6, 0.1]], INK); uPoly(g, [[-0.55, -0.28], [0.58, -0.28], [0.48, -0.06], [-0.45, -0.06]], c, false); uRect(g, -0.2, 0.38, 0.4, 0.16, d, INK); },
    shades: (g, c, d) => { uRect(g, -0.78, -0.38, 1.56, 0.12, INK); uRect(g, -0.68, -0.36, 0.55, 0.38, INK, c); uRect(g, 0.13, -0.36, 0.55, 0.38, INK, c); uLine(g, [[-0.32, 0.42], [0.12, 0.5], [0.46, 0.28]], d, 0.12); },
    wink: (g, c, d) => { uBox(g, -0.36, -0.22, 0.22, c, INK); uLine(g, [[0.18, -0.12], [0.4, -0.34], [0.62, -0.12]], INK, 0.13); uPoly(g, [[-0.46, 0.28], [0.46, 0.28], [0.24, 0.62], [-0.24, 0.62]], d, INK); },
    tri3: (g, c, d) => { uBox(g, -0.46, -0.3, 0.17, c, INK); uBox(g, 0, -0.42, 0.17, c, INK); uBox(g, 0.46, -0.3, 0.17, c, INK); uLine(g, [[-0.56, 0.4], [-0.28, 0.24], [0, 0.44], [0.28, 0.24], [0.56, 0.4]], d, 0.12); },
    ghost: (g, c, d) => { uOval(g, -0.32, -0.16, 0.19, 0.32, INK, c); uOval(g, 0.32, -0.16, 0.19, 0.32, INK, c); uOval(g, 0, 0.5, 0.13, 0.17, INK); },
    cat: (g, c, d) => { uPoly(g, [[-0.78, -0.3], [-0.2, -0.22], [-0.42, 0.08]], c, INK); uPoly(g, [[0.78, -0.3], [0.2, -0.22], [0.42, 0.08]], c, INK); uPoly(g, [[-0.13, 0.22], [0.13, 0.22], [0, 0.38]], d, false); uLine(g, [[-0.32, 0.56], [-0.12, 0.64], [0, 0.4], [0.12, 0.64], [0.32, 0.56]], INK, 0.09); },
    mask: (g, c, d) => { uPoly(g, [[-1, -0.58], [1, -0.58], [1, 0.02], [0.2, 0.1], [0, -0.08], [-0.2, 0.1], [-1, 0.02]], INK, false); uPoly(g, [[-0.66, -0.34], [-0.22, -0.28], [-0.32, -0.08], [-0.6, -0.14]], c, false); uPoly(g, [[0.66, -0.34], [0.22, -0.28], [0.32, -0.08], [0.6, -0.14]], c, false); uRect(g, -0.4, 0.46, 0.8, 0.11, d); },
    scar: (g, c, d) => { uBox(g, -0.36, -0.18, 0.24, c, INK); uRect(g, 0.16, -0.24, 0.5, 0.16, INK); uLine(g, [[0.55, -0.68], [0.26, 0.3]], d, 0.11); uRect(g, -0.46, 0.38, 0.92, 0.12, INK); for (const x of [-0.28, 0, 0.28]) uRect(g, x - 0.04, 0.28, 0.08, 0.32, INK); }
};

// Основы куба: фон под эмблемой
const BODIES = {
    solid: (g, p, s) => uRect(g, -1, -1, 2, 2, p),
    dark: (g, p) => { uRect(g, -1, -1, 2, 2, INK); uRect(g, -0.84, -0.84, 1.68, 1.68, null, p); },
    frame: (g, p, s) => { uRect(g, -1, -1, 2, 2, p); uBox(g, 0, 0, 0.74, INK); },
    inlay: (g, p, s) => { uRect(g, -1, -1, 2, 2, s); uBox(g, 0, 0, 0.72, p, true); },
    diag: (g, p, s) => { uRect(g, -1, -1, 2, 2, p); uPoly(g, [[1, -1], [1, 1], [-1, 1]], s, false); },
    halves: (g, p, s) => { uRect(g, -1, -1, 2, 1, p); uRect(g, -1, 0, 2, 1, s); },
    sides: (g, p, s) => { uRect(g, -1, -1, 2, 2, p); uRect(g, -1, -1, 0.34, 2, s); uRect(g, 0.66, -1, 0.34, 2, s); },
    quads: (g, p, s) => { uRect(g, -1, -1, 2, 2, p); uRect(g, 0, -1, 1, 1, s); uRect(g, -1, 0, 1, 1, s); },
    corners: (g, p, s) => { uRect(g, -1, -1, 2, 2, p); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) uPoly(g, [[x, y], [x * 0.38, y], [x, y * 0.38]], s, false); },
    bevel: (g, p, s) => { uRect(g, -1, -1, 2, 2, p); uPoly(g, [[-1, -1], [1, -1], [0.7, -0.7], [-0.7, -0.7], [-0.7, 0.7], [-1, 1]], 'rgba(255,255,255,0.45)', false); uPoly(g, [[1, 1], [-1, 1], [-0.7, 0.7], [0.7, 0.7], [0.7, -0.7], [1, -1]], 'rgba(0,0,0,0.35)', false); },
    band: (g, p, s) => { uRect(g, -1, -1, 2, 2, p); uPoly(g, [[-1, 0.2], [0.2, -1], [1, -1], [1, -0.2], [-0.2, 1], [-1, 1]], s, false); },
    cap: (g, p, s) => { uRect(g, -1, -1, 2, 2, p); uPoly(g, [[-1, -1], [1, -1], [1, -0.55], [0.5, -0.72], [0, -0.5], [-0.5, -0.72], [-1, -0.55]], s, false); },
    round: (g, p, s) => { uRect(g, -1, -1, 2, 2, s); uDisc(g, 0, 0, 0.88, p, true); }
};

// [id, название, основа, эмблема, цвет эмблемы, второй цвет]
const CUBE_TABLE = [
    ['square_dot', 'Квадрат с точкой', 'solid', 'dot', 'S', 'W'],
    ['c_nest', 'Матрёшка', 'solid', 'nest', 'S', 'W'], ['c_peek', 'Любопытный', 'solid', 'peek', 'S', 'W'],
    ['c_core', 'Реактор', 'dark', 'disc', 'S', 'W'], ['c_ring', 'Кольцо', 'solid', 'ring', 'S', 'W'],
    ['c_plus', 'Плюс', 'dark', 'plus', 'S', 'W'], ['c_cross', 'Перекрестие', 'solid', 'cross', 'S', 'W'],
    ['c_diamond', 'Ромб', 'frame', 'diamond', 'P', 'S'], ['c_angry', 'Злюка', 'solid', 'angry', 'S', 'W'],
    ['c_bolt', 'Молния', 'dark', 'bolt', 'S', 'W'], ['c_star', 'Звезда', 'diag', 'star5', 'W', 'S'],
    ['c_target', 'Мишень', 'inlay', 'target', 'S', 'W'], ['c_chev', 'Подъём', 'dark', 'chevUp', 'P', 'S'],
    ['c_cyclops', 'Циклоп', 'bevel', 'cyclops', 'S', 'W'], ['c_grid', 'Пиксели', 'dark', 'grid9', 'P', 'S'],
    ['c_gear', 'Шестерня', 'diag', 'gear', 'W', 'S'], ['c_robot', 'Робот', 'solid', 'robot', 'S', 'W'],
    ['c_arrow', 'Вперёд', 'halves', 'arrow', 'W', 'S'], ['c_slash', 'Скорость', 'solid', 'slashes', 'S', 'W'],
    ['c_hex', 'Сота', 'solid', 'hex', 'S', 'W'], ['c_visor', 'Пилот', 'cap', 'visor', 'S', 'W'],
    ['c_star4', 'Искра', 'round', 'star4', 'W', 'S'], ['c_tri', 'Пирамида', 'frame', 'triangle', 'P', 'S'],
    ['c_grin', 'Весельчак', 'solid', 'grin', 'S', 'P'], ['c_spiral', 'Спираль', 'dark', 'spiral', 'S', 'W'],
    ['c_pin', 'Вертушка', 'solid', 'pinwheel', 'S', 'W'], ['c_shuriken', 'Сюрикен', 'quads', 'shuriken', 'W', 'S'],
    ['c_sleepy', 'Соня', 'halves', 'sleepy', 'W', 'P'], ['c_hour', 'Песочные часы', 'sides', 'hourglass', 'W', 'S'],
    ['c_flame', 'Пламя', 'dark', 'flame', 'P', 'S'], ['c_snow', 'Снежинка', 'frame', 'snow', 'W', 'P'],
    ['c_shades', 'Модник', 'diag', 'shades', 'S', 'W'], ['c_atom', 'Атом', 'dark', 'atom', 'P', 'S'],
    ['c_windows', 'Витраж', 'frame', 'windows', 'P', 'S'], ['c_domino', 'Домино', 'dark', 'domino', 'P', 'S'],
    ['c_wink', 'Хитрец', 'corners', 'wink', 'S', 'W'], ['c_gem', 'Самоцвет', 'inlay', 'gem', 'S', 'W'],
    ['c_drop', 'Капля', 'round', 'drop', 'S', 'W'], ['c_moon', 'Полумесяц', 'dark', 'moon', 'S', 'P'],
    ['c_twin', 'Клещи', 'dark', 'twinTri', 'P', 'S'], ['c_bars', 'Эквалайзер', 'frame', 'bars', 'P', 'S'],
    ['c_cat', 'Котэ', 'solid', 'cat', 'S', 'W'], ['c_heart', 'Сердце', 'bevel', 'heart', 'S', 'W'],
    ['c_octo', 'Октагон', 'corners', 'octo', 'S', 'W'], ['c_wave', 'Прибой', 'frame', 'wave', 'P', 'S'],
    ['c_tri3', 'Трёхглазый', 'cap', 'tri3', 'S', 'W'], ['c_star8', 'Сверхновая', 'dark', 'star8', 'S', 'P'],
    ['c_maze', 'Лабиринт', 'dark', 'maze', 'P', 'S'], ['c_ghost', 'Призрак', 'bevel', 'ghost', 'P', 'W'],
    ['c_orbit', 'Спутник', 'band', 'orbit', 'W', 'P'], ['c_leaf', 'Росток', 'round', 'leaf', 'S', 'W'],
    ['c_brackets', 'Захват', 'dark', 'brackets', 'P', 'S'], ['c_mask', 'Ниндзя', 'halves', 'mask', 'W', 'S'],
    ['c_chevr', 'Турбо', 'dark', 'chevRight', 'P', 'S'], ['c_stripes', 'Тельняшка', 'sides', 'stripes', 'S', 'W'],
    ['c_grid4', 'Квартет', 'solid', 'grid4', 'S', 'W'], ['c_scar', 'Ветеран', 'solid', 'scar', 'S', 'W'],
    ['c_twindot', 'Квадрат в круге', 'round', 'dot', 'S', 'W'], ['c_splitdot', 'Точка на стыке', 'diag', 'dot', 'W', 'S'],
    ['c_quadring', 'Шахматное кольцо', 'quads', 'ring', 'W', 'S'], ['c_bandbolt', 'Разряд', 'band', 'bolt', 'W', 'P'],
    ['c_robot2', 'Дроид', 'sides', 'robot', 'W', 'S'], ['c_eye2', 'Наблюдатель', 'corners', 'cyclops', 'S', 'P'],
    ['c_angry2', 'Берсерк', 'dark', 'angry', 'P', 'S'], ['c_flame2', 'Феникс', 'band', 'flame', 'S', 'W'],
    ['c_gem2', 'Бриллиант', 'dark', 'gem', 'P', 'W'], ['c_target2', 'Радар', 'quads', 'target', 'W', 'S']
];

const CUBE_LOOKS = Object.fromEntries(CUBE_TABLE.map(([id, , body, emblem, c, d]) => [id, { body, emblem, c, d }]));

const lookColor = (code, p, s) => (code === 'P' ? p : code === 'S' ? s : code === 'W' ? '#ffffff' : INK);

function drawLookCube(g, half, look, p, s) {
    g.save();
    g.scale(half, half);
    g.lineJoin = 'miter';
    BODIES[look.body](g, p, s);
    uRect(g, -1, -1, 2, 2, null, true);
    EMBLEMS[look.emblem](g, lookColor(look.c, p, s), lookColor(look.d, p, s));
    g.restore();
}

// ---------- корабли ----------
const SHIP_HULLS = {
    dart: [[-0.95, -0.4], [0.1, -0.22], [1.3, 0.14], [0.2, 0.42], [-0.95, 0.46]],
    boat: [[-0.95, -0.12], [0.45, -0.12], [1.25, 0.04], [0.65, 0.55], [-0.7, 0.55]],
    capsule: [[-0.9, -0.18], [-0.55, -0.42], [0.6, -0.42], [1.15, -0.05], [1.15, 0.25], [0.6, 0.55], [-0.55, 0.55], [-0.9, 0.3]],
    wedge: [[-0.95, -0.72], [-0.5, -0.7], [1.3, 0.28], [1.1, 0.52], [-0.95, 0.52]],
    manta: [[-1, -0.62], [-0.25, -0.18], [0.55, -0.22], [1.3, 0.08], [0.55, 0.36], [-0.25, 0.32], [-1, 0.74], [-0.72, 0.07]],
    twin: [[-0.95, -0.5], [0.85, -0.42], [0.35, -0.14], [-0.15, -0.14], [-0.15, 0.24], [0.9, 0.22], [1.3, 0.44], [0.55, 0.62], [-0.95, 0.58]],
    block: [[-0.95, -0.35], [0.35, -0.35], [0.35, -0.08], [1.05, -0.08], [1.2, 0.2], [0.85, 0.55], [-0.95, 0.55]],
    hammer: [[-0.95, -0.18], [0.35, -0.18], [0.55, -0.55], [1.1, -0.55], [1.22, 0.1], [1.1, 0.7], [0.55, 0.7], [0.35, 0.36], [-0.95, 0.36]],
    fang: [[-0.95, -0.55], [-0.35, -0.2], [0.35, -0.5], [1.3, 0.2], [0.55, 0.22], [0.35, 0.58], [-0.45, 0.36], [-0.95, 0.55]],
    beetle: [[-0.95, 0.15], [-0.65, -0.36], [-0.05, -0.55], [0.7, -0.32], [1.22, 0.18], [0.8, 0.5], [-0.7, 0.52]]
};
const SHIP_DECOS = {
    dome: (g, p, s) => { g.beginPath(); g.arc(-0.12, -0.28, 0.34, Math.PI, 0); uPaint(g, '#e0f2fe', true); },
    port: (g, p, s) => { uDisc(g, 0.18, 0.08, 0.25, INK, true); uDisc(g, 0.18, 0.08, 0.11, s); },
    square: (g, p, s) => { uBox(g, -0.05, 0.1, 0.27, INK, true); uBox(g, -0.05, 0.1, 0.11, s); },
    lights: (g, p, s) => { for (const x of [-0.55, -0.15, 0.25]) uBox(g, x, 0.16, 0.12, s, true); },
    stripe: (g, p, s) => { uPoly(g, [[-0.8, 0.03], [0.55, 0.03], [0.9, 0.18], [-0.8, 0.2]], s, false); uRect(g, -0.55, -0.16, 0.5, 0.1, '#ffffff'); },
    topfin: (g, p, s) => { uPoly(g, [[-0.9, -0.28], [-0.78, -0.92], [-0.12, -0.26]], s); uDisc(g, 0.22, 0.07, 0.17, '#e0f2fe', true); },
    visor: (g, p, s) => { uPoly(g, [[0.1, -0.12], [0.7, -0.04], [0.95, 0.14], [0.15, 0.14]], INK, true); uRect(g, 0.28, -0.01, 0.45, 0.07, s); uRect(g, -0.72, 0.1, 0.5, 0.16, s, true); },
    zigzag: (g, p, s) => uLine(g, [[-0.78, 0.22], [-0.5, -0.04], [-0.22, 0.22], [0.06, -0.04], [0.34, 0.22], [0.6, 0.02]], s, 0.15),
    engine: (g, p, s) => { uRect(g, -1.02, -0.32, 0.38, 0.72, s, true); uRect(g, -0.9, -0.2, 0.1, 0.48, INK); uBox(g, 0.18, 0.08, 0.16, '#ffffff', INK); },
    eye: (g, p, s) => { uPoly(g, [[0.05, 0.06], [0.42, -0.2], [0.82, 0.08], [0.42, 0.32]], '#ffffff', INK); uBox(g, 0.45, 0.07, 0.1, s, INK); uLine(g, [[-0.75, -0.02], [-0.2, 0.06]], s, 0.14); }
};
const SHIP_TABLE = [
    ['ship_dart', 'Стриж', 'dart', 'square'], ['ship_barge', 'Баркас', 'boat', 'dome'], ['ship_pill', 'Капсула', 'capsule', 'lights'],
    ['ship_wedge', 'Клин', 'wedge', 'stripe'], ['ship_manta', 'Манта', 'manta', 'port'], ['ship_catamaran', 'Катамаран', 'twin', 'lights'],
    ['ship_freight', 'Тягач', 'block', 'engine'], ['ship_hammer', 'Молот', 'hammer', 'square'], ['ship_fang', 'Клык', 'fang', 'eye'],
    ['ship_beetle', 'Жук', 'beetle', 'dome'], ['ship_viper', 'Гадюка', 'dart', 'eye'], ['ship_comet', 'Комета', 'capsule', 'zigzag'],
    ['ship_falcon', 'Сапсан', 'wedge', 'visor'], ['ship_ray', 'Скат', 'manta', 'zigzag'], ['ship_tank', 'Броненосец', 'block', 'visor'],
    ['ship_orca', 'Косатка', 'beetle', 'stripe'], ['ship_scout', 'Разведчик', 'boat', 'topfin'], ['ship_blade', 'Скальпель', 'fang', 'stripe'],
    ['ship_anvil', 'Таран', 'hammer', 'engine'], ['ship_dot', 'Точка полёта', 'capsule', 'square']
];
// Каждый из этих корпусов принадлежит одной иконке: силуэты не повторяются
const SHIP_UNIQUE = [
    ['ship_swept', 'Стреловидный', 'lights', [[-0.9, -0.85], [-0.2, -0.25], [1.35, 0.05], [-0.2, 0.35], [-0.9, 0.9], [-0.55, 0.05]]],
    ['ship_sub', 'Подлодка', 'port', [[-1.05, 0], [-0.7, -0.25], [-0.25, -0.25], [-0.2, -0.8], [0.3, -0.8], [0.35, -0.25], [0.8, -0.25], [1.25, 0.12], [0.8, 0.58], [-0.7, 0.58]]],
    ['ship_ladle', 'Черпак', 'stripe', [[-1.15, -0.12], [0.05, -0.12], [0.3, -0.58], [0.95, -0.58], [1.35, 0.03], [0.95, 0.62], [0.3, 0.62], [0.05, 0.26], [-1.15, 0.26]]],
    ['ship_biplane', 'Этажерка', 'square', [[-0.95, -0.8], [0.65, -0.8], [0.55, -0.52], [0.15, -0.52], [0.15, -0.2], [1.25, -0.05], [1.25, 0.32], [0.15, 0.42], [0.15, 0.58], [0.55, 0.58], [0.65, 0.85], [-0.95, 0.85], [-0.85, 0.58], [-0.45, 0.58], [-0.45, -0.52], [-0.85, -0.52]]],
    ['ship_pincer', 'Клешня', 'square', [[-0.95, -0.5], [0.85, -0.9], [1.35, -0.38], [0.55, -0.3], [0.4, 0.05], [0.55, 0.42], [1.35, 0.5], [0.85, 0.92], [-0.95, 0.58]]],
    ['ship_rocket', 'Ракета', 'port', [[-1.1, -0.85], [-0.45, -0.34], [0.65, -0.34], [1.4, 0.06], [0.65, 0.46], [-0.45, 0.46], [-1.1, 0.92], [-0.8, 0.06]]],
    ['ship_bat', 'Нетопырь', 'eye', [[-1.15, -0.9], [-0.68, -0.45], [-0.46, -0.82], [-0.16, -0.35], [0.14, -0.62], [0.45, -0.22], [1.35, 0.12], [0.6, 0.5], [-0.95, 0.5], [-0.7, 0]]],
    ['ship_whale', 'Кит', 'eye', [[-1.2, -0.7], [-0.82, -0.18], [-0.4, -0.5], [0.55, -0.6], [1.18, -0.24], [1.3, 0.28], [0.88, 0.66], [-0.3, 0.6], [-0.82, 0.22], [-1.2, 0.4], [-0.98, -0.12]]],
    ['ship_lance', 'Пика', 'lights', [[-1.15, -0.95], [-0.65, -0.95], [-0.3, -0.1], [1.5, 0.12], [-0.3, 0.4], [-1.15, 0.4]]],
    ['ship_pod', 'Батискаф', 'port', [[-0.82, -0.32], [-0.42, -0.76], [0.35, -0.76], [0.76, -0.32], [1.35, 0.06], [0.76, 0.44], [0.35, 0.82], [-0.42, 0.82], [-0.82, 0.44]]],
    ['ship_fork', 'Вилы', 'lights', [[-0.95, -0.65], [1.3, -0.72], [0.7, -0.38], [0.1, -0.3], [0.1, -0.1], [1.45, 0.05], [0.1, 0.22], [0.1, 0.42], [0.7, 0.5], [1.3, 0.82], [-0.95, 0.74]]],
    ['ship_stairs', 'Ступени', 'square', [[-1.05, -0.75], [-0.45, -0.75], [-0.45, -0.42], [0.12, -0.42], [0.12, -0.1], [0.68, -0.1], [0.68, 0.2], [1.3, 0.2], [1.3, 0.62], [-1.05, 0.62]]],
    ['ship_sail', 'Парусник', 'stripe', [[-1.1, 0.55], [-0.4, -0.9], [-0.02, -0.9], [0.35, -0.12], [1.4, 0.36], [1.2, 0.62]]],
    ['ship_piranha', 'Пиранья', 'eye', [[-1.2, -0.75], [-0.65, -0.18], [-0.12, -0.52], [0.22, -0.95], [0.46, -0.48], [0.98, -0.28], [1.35, 0.1], [0.62, 0.16], [1.12, 0.38], [0.2, 0.62], [-0.65, 0.3], [-1.2, 0.75]]],
    ['ship_bone', 'Гантель', 'zigzag', [[-1, -0.72], [-0.38, -0.72], [0.02, -0.2], [0.45, -0.72], [1.05, -0.55], [1.38, 0.05], [1.05, 0.65], [0.45, 0.78], [0.02, 0.32], [-0.38, 0.78], [-1, 0.72]]],
    ['ship_zap', 'Разряд', 'square', [[-1.15, -0.28], [-0.15, -0.9], [0.05, -0.32], [0.68, -0.66], [1.42, 0.14], [0.45, 0.14], [0.2, 0.8], [-0.35, 0.34], [-1.1, 0.68]]],
    ['ship_helm', 'Шлем', 'visor', [[-1, 0.6], [-0.95, -0.1], [-0.58, -0.6], [0, -0.82], [0.58, -0.6], [0.92, -0.14], [1.42, 0.22], [1.42, 0.6]]],
    ['ship_chisel', 'Долото', 'lights', [[-1.05, -0.65], [1.38, -0.65], [0.55, 0.12], [1, 0.65], [-0.65, 0.65], [-1.05, 0.3], [-0.55, 0]]],
    ['ship_scorpion', 'Скорпион', 'eye', [[-0.95, 0.6], [-1.18, -0.38], [-0.68, -0.95], [0.12, -0.95], [0.4, -0.52], [-0.1, -0.5], [-0.55, -0.55], [-0.6, -0.14], [0.75, -0.1], [1.4, 0.26], [0.9, 0.66]]],
    ['ship_booms', 'Двухбалочник', 'dome', [[-1.1, -0.82], [0.4, -0.82], [0.4, -0.56], [-0.3, -0.48], [-0.1, -0.24], [0.78, -0.24], [1.32, 0.08], [0.78, 0.4], [-0.1, 0.4], [-0.3, 0.64], [0.4, 0.72], [0.4, 0.96], [-1.1, 0.96], [-0.75, 0.08]]],
    ['ship_crescent', 'Серп', 'square', [[-0.95, -0.95], [0.15, -0.86], [0.92, -0.45], [1.38, 0.14], [0.96, 0.7], [0.08, 0.92], [-0.95, 0.96], [-0.45, 0.55], [-0.4, 0.1], [-0.45, -0.45]]],
    ['ship_steamer', 'Пароход', 'lights', [[-1.12, -0.14], [-0.8, -0.14], [-0.8, -0.88], [-0.42, -0.88], [-0.42, -0.14], [0.06, -0.14], [0.06, -0.58], [0.44, -0.58], [0.44, -0.14], [1.38, -0.14], [0.92, 0.62], [-0.88, 0.62]]]
];
for (const [id, name, deco, hull] of SHIP_UNIQUE) {
    SHIP_HULLS[id] = hull;
    SHIP_TABLE.push([id, name, id, deco]);
}
const SHIP_LOOKS = Object.fromEntries(SHIP_TABLE.map(([id, , hull, deco]) => [id, { hull, deco }]));

function drawLookShip(g, half, look, p, s) {
    g.save();
    g.scale(half, half);
    uPoly(g, [[-0.9, -0.1], [-1.3, 0.1], [-0.9, 0.3]], '#facc15', false);
    uPoly(g, SHIP_HULLS[look.hull], p);
    SHIP_DECOS[look.deco](g, p, s);
    g.restore();
}

// ---------- шары ----------
// Шар с произвольным краем: радиус как функция угла
function uProfile(g, steps, radius, fill) {
    uPoly(g, Array.from({ length: steps }, (_, i) => {
        const a = i / steps * Math.PI * 2, r = radius(a, i);
        return [Math.cos(a) * r, Math.sin(a) * r];
    }), fill);
}
function uKnobs(g, n, distance, r, body, p, s) {
    for (const [x, y] of uNgon(n, distance)) uDisc(g, x, y, r, s, true);
    uDisc(g, 0, 0, body, p, true);
}
const petals = (n, base, depth) => a => base + depth * Math.abs(Math.sin(a * n / 2));
const BALL_SHELLS = {
    star6: (g, p) => uPoly(g, uStar(6, 1.14, 0.76), p),
    star9: (g, p) => uPoly(g, uStar(9, 1.12, 0.82), p),
    sun: (g, p) => uPoly(g, uStar(16, 1.14, 0.84), p),
    thorn: (g, p) => uPoly(g, uStar(4, 1.25, 0.72), p),
    flower5: (g, p) => uProfile(g, 80, petals(5, 0.76, 0.34), p),
    flower8: (g, p) => uProfile(g, 96, petals(8, 0.84, 0.24), p),
    clover3: (g, p, s) => uKnobs(g, 3, 0.55, 0.55, 0.62, p, p),
    clover4: (g, p) => uProfile(g, 80, petals(4, 0.62, 0.5), p),
    knobs: (g, p, s) => uKnobs(g, 8, 0.92, 0.2, 0.84, p, s),
    moons: (g, p, s) => uKnobs(g, 3, 0.98, 0.26, 0.76, p, s),
    cog6: (g, p) => uProfile(g, 48, (a, i) => (i % 8 < 4 ? 1.12 : 0.82), p),
    cog12: (g, p) => uProfile(g, 72, (a, i) => (i % 6 < 3 ? 1.06 : 0.88), p),
    fins: (g, p) => uProfile(g, 80, (a, i) => 0.76 + (i % 20) / 20 * 0.42, p),
    claws: (g, p) => uProfile(g, 90, (a, i) => 0.7 + Math.pow((i % 30) / 30, 3) * 0.55, p),
    blades: (g, p) => uProfile(g, 96, (a, i) => 1.12 - (i % 16) / 16 * 0.36, p),
    triangle: (g, p) => uProfile(g, 60, a => 0.96 + 0.2 * Math.cos(3 * a), p),
    squircle: (g, p) => uProfile(g, 64, a => 0.9 / Math.pow(Math.pow(Math.cos(a), 4) + Math.pow(Math.sin(a), 4), 0.25), p),
    pentagon: (g, p) => uPoly(g, uNgon(5, 1.1), p),
    plusShape: (g, p) => uPoly(g, [[-0.46, -1.08], [0.46, -1.08], [0.46, -0.46], [1.08, -0.46], [1.08, 0.46], [0.46, 0.46], [0.46, 1.08], [-0.46, 1.08], [-0.46, 0.46], [-1.08, 0.46], [-1.08, -0.46], [-0.46, -0.46]], p),
    needles: (g, p, s) => { for (const [x, y] of uNgon(10, 1.18)) uLine(g, [[0, 0], [x, y]], '#ffffff', 0.12); uDisc(g, 0, 0, 0.84, p, true); },
    bumps: (g, p) => uProfile(g, 96, a => 0.92 + 0.13 * Math.pow(Math.abs(Math.cos(3 * a)), 0.3), p),
    notch: (g, p) => uProfile(g, 80, (a, i) => (i % 20 < 5 ? 0.66 : 1.02), p),
    wavy: (g, p) => uProfile(g, 120, a => 0.95 + 0.11 * Math.sin(11 * a), p)
};
function ballShell(g, kind, p, s) {
    if (BALL_SHELLS[kind]) return BALL_SHELLS[kind](g, p, s);
    if (kind === 'round') return uDisc(g, 0, 0, 0.94, p, true);
    if (kind === 'dark') { uDisc(g, 0, 0, 0.94, INK, true); return uArc(g, 0, 0, 0.78, 0, 7, p, 0.16); }
    if (kind === 'oct') return uPoly(g, uNgon(8, 0.98, Math.PI / 8), p);
    if (kind === 'hex') return uPoly(g, uNgon(6, 1), p);
    const pts = [];
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = i % 4 < 2 ? 1.02 : 0.84; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    uPoly(g, pts, p);
}
const spokes = (g, n, s) => { for (let i = 0; i < n; i++) { g.rotate(Math.PI * 2 / n); uRect(g, -0.1, -0.76, 0.2, 0.76, s); } uDisc(g, 0, 0, 0.24, INK, true); };
const BALL_PATTERNS = {
    spokes3: (g, p, s) => spokes(g, 3, s),
    spokes6: (g, p, s) => spokes(g, 6, s),
    halves: (g, p, s) => { g.beginPath(); g.arc(0, 0, 0.78, 0, Math.PI); uPaint(g, s, false); uRect(g, -0.9, -0.06, 1.8, 0.12, '#ffffff'); uBox(g, 0, 0, 0.19, INK, true); },
    quarters: (g, p, s) => { for (const a of [0, Math.PI]) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 0.78, a, a + Math.PI / 2); uPaint(g, s, false); } uDisc(g, 0, 0, 0.2, '#ffffff', INK); },
    dots: (g, p, s) => { for (const [x, y] of uNgon(6, 0.55)) uDisc(g, x, y, 0.16, s, true); uBox(g, 0, 0, 0.16, '#ffffff', INK); },
    swirl: (g, p, s) => { for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.7, -0.1, 0.55, 0.55); g.quadraticCurveTo(0.45, 0.15, 0, 0); uPaint(g, s, true); } },
    wheel: (g, p, s) => { uArc(g, 0, 0, 0.55, 0, 7, s, 0.2); for (const [x, y] of uNgon(4, 0.55, 0)) uBox(g, x, y, 0.14, '#ffffff', INK); uBox(g, 0, 0, 0.13, s); }
};
const BALL_TABLE = [
    ['ball_dot', 'Точка в шаре', 'round', 'dot', 'S', 'W'], ['ball_spokes', 'Трилистник', 'round', 'spokes3'], ['ball_wheel', 'Колесо', 'dark', 'spokes6'],
    ['ball_halves', 'Сфера-сейф', 'round', 'halves'], ['ball_quarters', 'Пропеллер', 'round', 'quarters'], ['ball_dots', 'Подшипник', 'dark', 'dots'],
    ['ball_swirl', 'Вихрь', 'round', 'swirl'], ['ball_star', 'Звёздный шар', 'round', 'star5', 'S', 'W'], ['ball_hex', 'Гайка', 'hex', 'ring', 'S', 'W'],
    ['ball_saw', 'Пила', 'saw', 'disc', 'S', 'W'], ['ball_eye', 'Око', 'round', 'cyclops', 'S', 'W'], ['ball_atom', 'Электрон', 'dark', 'atom', 'S', 'W'],
    ['ball_oct', 'Восьмигранник', 'oct', 'diamond', 'S', 'W'], ['ball_bolt', 'Шаровая молния', 'dark', 'bolt', 'S', 'W'], ['ball_orbit', 'Планета', 'round', 'orbit', 'W', 'S'],
    ['ball_ninja', 'Клинки', 'oct', 'shuriken', 'S', 'W'], ['ball_gear', 'Звено', 'saw', 'hex', 'S', 'W'], ['ball_rim', 'Диск', 'dark', 'wheel'],
    ['ball_face', 'Колобот', 'round', 'grin', 'S', 'P'], ['ball_snow', 'Ледяной шар', 'hex', 'snow', 'W', 'S']
];
// [id, название, силуэт, узор]: у каждого свой край
BALL_TABLE.push(
    ['ball_starfish', 'Морская звезда', 'star6', 'dots'], ['ball_nova', 'Новая', 'star9', 'disc', 'S', 'W'], ['ball_sun', 'Солнце', 'sun', 'grin', 'S', 'P'],
    ['ball_caltrop', 'Колючка', 'thorn', 'diamond', 'S', 'W'], ['ball_flower', 'Цветок', 'flower5', 'disc', 'S', 'W'], ['ball_daisy', 'Ромашка', 'flower8', 'ring', 'W', 'S'],
    ['ball_clover', 'Клевер', 'clover3', 'dot', 'S', 'W'], ['ball_quatro', 'Четырёхлистник', 'clover4', 'cross', 'S', 'W'], ['ball_bearing', 'Шестерик', 'knobs', 'hex', 'S', 'W'],
    ['ball_moons', 'Луны', 'moons', 'moon', 'S', 'W'], ['ball_cog', 'Крупная шестерня', 'cog6', 'target', 'S', 'W'], ['ball_chrono', 'Хронометр', 'cog12', 'hourglass', 'S', 'W'],
    ['ball_turbine', 'Турбина', 'fins', 'spiral', 'S', 'W'], ['ball_talon', 'Когти', 'claws', 'cyclops', 'S', 'W'], ['ball_ripper', 'Резак', 'blades', 'angry', 'S', 'W'],
    ['ball_trigon', 'Треугольник Рёло', 'triangle', 'triangle', 'S', 'W'], ['ball_cushion', 'Подушка', 'squircle', 'grid4', 'S', 'W'], ['ball_penta', 'Пятиугольник', 'pentagon', 'star5', 'S', 'W'],
    ['ball_cross', 'Крестовина', 'plusShape', 'spokes3'], ['ball_urchin', 'Морской ёж', 'needles', 'peek', 'S', 'W'], ['ball_bubble', 'Гроздь', 'bumps', 'atom', 'S', 'W'],
    ['ball_keys', 'Выемки', 'notch', 'quarters'], ['ball_ripple', 'Рябь', 'wavy', 'swirl']
);
const BALL_LOOKS = Object.fromEntries(BALL_TABLE.map(([id, , shell, pat, c, d]) => [id, { shell, pat, c, d }]));

function drawBallSkin(g, half, skin, p, s) {
    const look = BALL_LOOKS[skin];
    g.save();
    g.scale(half, half);
    if (look) {
        ballShell(g, look.shell, p, s);
        if (BALL_PATTERNS[look.pat]) BALL_PATTERNS[look.pat](g, p, s);
        else { g.scale(0.82, 0.82); EMBLEMS[look.pat](g, lookColor(look.c, p, s), lookColor(look.d, p, s)); }
    } else {
        uDisc(g, 0, 0, 0.92, p, true);
        uRect(g, -0.6, -0.12, 1.2, 0.24, s);
        uRect(g, -0.12, -0.6, 0.24, 1.2, s);
    }
    g.restore();
}

// ---------- НЛО ----------
const UFO_DOMES = {
    bubble: g => { g.beginPath(); g.arc(0, 0, 0.5, Math.PI, 0); uPaint(g, '#bae6fd', true); },
    box: (g, s) => { uRect(g, -0.4, -0.62, 0.8, 0.66, '#bae6fd', true); uBox(g, 0.08, -0.32, 0.12, s, INK); },
    peak: (g, s) => { uPoly(g, [[-0.52, 0.02], [0, -0.82], [0.52, 0.02]], '#bae6fd'); uBox(g, 0, -0.24, 0.11, s, INK); },
    tall: (g, s) => { g.beginPath(); g.moveTo(-0.34, 0.02); g.lineTo(-0.34, -0.42); g.arc(0, -0.42, 0.34, Math.PI, 0); g.lineTo(0.34, 0.02); uPaint(g, '#bae6fd', true); uDisc(g, 0.05, -0.38, 0.13, s, INK); },
    twin: (g, s) => { for (const x of [-0.33, 0.33]) { g.beginPath(); g.arc(x, 0, 0.3, Math.PI, 0); uPaint(g, '#bae6fd', true); uBox(g, x, -0.12, 0.07, s); } },
    antenna: (g, s) => { g.beginPath(); g.arc(0, 0.02, 0.46, Math.PI, 0); uPaint(g, '#bae6fd', true); uLine(g, [[0, -0.42], [0.16, -0.82]], '#ffffff', 0.09); uBox(g, 0.18, -0.85, 0.12, s, true); }
};
const UFO_SAUCERS = {
    oval: (g, p) => uOval(g, 0, 0.2, 0.98, 0.36, p, true),
    hexa: (g, p) => uPoly(g, [[-1.08, 0.2], [-0.62, -0.1], [0.62, -0.1], [1.08, 0.2], [0.62, 0.55], [-0.62, 0.55]], p),
    bowl: (g, p) => uPoly(g, [[-1.02, -0.04], [1.02, -0.04], [0.8, 0.34], [0.42, 0.6], [-0.42, 0.6], [-0.8, 0.34]], p),
    slab: (g, p) => { uRect(g, -1.05, -0.04, 2.1, 0.42, p, true); uPoly(g, [[-0.6, 0.38], [0.6, 0.38], [0.4, 0.62], [-0.4, 0.62]], p); },
    diamond: (g, p) => uPoly(g, [[-1.15, 0.14], [0, -0.16], [1.15, 0.14], [0, 0.66]], p),
    legs: (g, p, s) => { for (const x of [-0.6, 0.6]) { uLine(g, [[x * 0.8, 0.3], [x * 1.25, 0.72]], '#ffffff', 0.11); uBox(g, x * 1.27, 0.74, 0.12, s, true); } uOval(g, 0, 0.18, 0.92, 0.32, p, true); }
};
const UFO_LIGHTS = {
    dots: (g, s) => { for (const x of [-0.55, 0, 0.55]) uDisc(g, x, 0.22, 0.13, s, INK); },
    squares: (g, s) => { for (const x of [-0.6, -0.2, 0.2, 0.6]) uBox(g, x, 0.2, 0.1, s, INK); },
    strip: (g, s) => uRect(g, -0.62, 0.13, 1.24, 0.17, s, INK),
    big: (g, s) => { uBox(g, 0, 0.22, 0.2, INK, true); uBox(g, 0, 0.22, 0.08, s); },
    chevrons: (g, s) => { for (const x of [-0.45, 0, 0.45]) uLine(g, [[x - 0.14, 0.08], [x + 0.06, 0.22], [x - 0.14, 0.36]], s, 0.1); },
    teeth: (g, s) => uLine(g, [[-0.7, 0.12], [-0.46, 0.34], [-0.23, 0.12], [0, 0.34], [0.23, 0.12], [0.46, 0.34], [0.7, 0.12]], s, 0.11)
};
const UFO_TABLE = [
    ['ufo_dot', 'Квадролёт', 'box', 'slab', 'big'], ['ufo_peak', 'Маяк', 'peak', 'oval', 'dots'], ['ufo_hexa', 'Гексолёт', 'bubble', 'hexa', 'squares'],
    ['ufo_bowl', 'Пиала', 'tall', 'bowl', 'strip'], ['ufo_slab', 'Платформа', 'twin', 'slab', 'squares'], ['ufo_star', 'Кристалл', 'peak', 'diamond', 'big'],
    ['ufo_lander', 'Посадочный модуль', 'antenna', 'legs', 'dots'], ['ufo_twin', 'Двойняшки', 'twin', 'oval', 'teeth'], ['ufo_tower', 'Башня', 'tall', 'hexa', 'chevrons'],
    ['ufo_radio', 'Связист', 'antenna', 'oval', 'strip'], ['ufo_cargo', 'Грузовик', 'box', 'hexa', 'strip'], ['ufo_fang', 'Хищник', 'peak', 'bowl', 'teeth'],
    ['ufo_dash', 'Гонщик', 'bubble', 'diamond', 'chevrons'], ['ufo_spider', 'Шагоход', 'box', 'legs', 'squares'], ['ufo_cup', 'Чашка', 'bubble', 'bowl', 'big'],
    ['ufo_prism', 'Призма', 'tall', 'diamond', 'dots'], ['ufo_deck', 'Палуба', 'peak', 'slab', 'chevrons'], ['ufo_queen', 'Матка', 'antenna', 'hexa', 'teeth']
];
Object.assign(UFO_DOMES, {
    horns: (g, s) => { g.beginPath(); g.arc(0, 0.02, 0.42, Math.PI, 0); uPaint(g, '#bae6fd', true); for (const x of [-1, 1]) uPoly(g, [[x * 0.28, -0.3], [x * 0.7, -0.85], [x * 0.5, -0.16]], s); },
    crystal: (g, s) => { uPoly(g, [[-0.34, 0], [-0.46, -0.5], [0, -0.95], [0.46, -0.5], [0.34, 0]], '#bae6fd'); uLine(g, [[0, -0.9], [0, -0.05]], s, 0.08); },
    wide: (g, s) => { g.beginPath(); g.ellipse(0, 0.02, 0.78, 0.46, 0, Math.PI, 0); uPaint(g, '#bae6fd', true); uBox(g, 0.28, -0.2, 0.1, s, INK); },
    periscope: (g, s) => { uRect(g, -0.14, -0.9, 0.28, 0.95, '#bae6fd', true); uRect(g, -0.14, -0.9, 0.62, 0.28, '#bae6fd', true); uBox(g, 0.32, -0.76, 0.08, s); },
    ring: (g, s) => { uArc(g, 0, -0.38, 0.34, 0, 7, '#ffffff', 0.17); uDisc(g, 0, -0.38, 0.15, s, INK); },
    fin: (g, s) => { uPoly(g, [[-0.55, 0.02], [-0.55, -0.92], [-0.1, -0.42], [0.5, 0.02]], s); }
});
Object.assign(UFO_SAUCERS, {
    jelly: (g, p, s) => { for (const x of [-0.6, -0.2, 0.2, 0.6]) uLine(g, [[x, 0.2], [x - 0.12, 0.58], [x + 0.08, 0.92]], s, 0.12); uPoly(g, [[-0.98, 0.3], [-0.8, -0.06], [0.8, -0.06], [0.98, 0.3]], p); },
    wings: (g, p) => uPoly(g, [[-1.35, -0.28], [-0.55, -0.08], [0.55, -0.08], [1.35, -0.28], [0.85, 0.32], [0.35, 0.55], [-0.35, 0.55], [-0.85, 0.32]], p),
    thrusters: (g, p, s) => { for (const x of [-0.65, 0, 0.65]) uPoly(g, [[x - 0.2, 0.3], [x + 0.2, 0.3], [x + 0.28, 0.72], [x - 0.28, 0.72]], s); uRect(g, -1, -0.08, 2, 0.42, p, true); },
    crown: (g, p) => uPoly(g, [[-1.1, -0.38], [-0.7, 0.04], [-0.35, -0.2], [0, 0.04], [0.35, -0.2], [0.7, 0.04], [1.1, -0.38], [0.82, 0.55], [-0.82, 0.55]], p),
    stacked: (g, p, s) => { uOval(g, 0, 0.48, 0.58, 0.22, s, true); uOval(g, 0, 0.12, 1.12, 0.26, p, true); },
    claw: (g, p, s) => { for (const x of [-1, 1]) uLine(g, [[x * 0.5, 0.25], [x * 1.05, 0.55], [x * 0.55, 0.95]], s, 0.15); uOval(g, 0, 0.15, 0.86, 0.34, p, true); },
    mushroom: (g, p, s) => { uPoly(g, [[-0.28, 0.2], [0.28, 0.2], [0.45, 0.88], [-0.45, 0.88]], s); g.beginPath(); g.ellipse(0, 0.26, 1.12, 0.48, 0, Math.PI, 0); g.closePath(); uPaint(g, p, true); },
    spiked: (g, p) => uPoly(g, [[-1.38, 0.2], [-0.8, 0.05], [-0.85, -0.35], [-0.4, -0.05], [0.4, -0.05], [0.85, -0.35], [0.8, 0.05], [1.38, 0.2], [0.75, 0.36], [0.95, 0.75], [0.35, 0.5], [-0.35, 0.5], [-0.95, 0.75], [-0.75, 0.36]], p),
    barrel: (g, p, s) => { uPoly(g, [[-0.68, -0.08], [0.68, -0.08], [0.9, 0.34], [0.68, 0.76], [-0.68, 0.76], [-0.9, 0.34]], p); uRect(g, -1.18, 0.24, 2.36, 0.2, s, true); },
    hoop: (g, p, s) => { g.beginPath(); g.ellipse(0, 0.28, 1.28, 0.42, 0, 0, 7); g.strokeStyle = s; g.lineWidth = 0.18; g.stroke(); uDisc(g, 0, 0.18, 0.52, p, true); }
});
UFO_TABLE.push(
    ['ufo_devil', 'Чертёнок', 'horns', 'oval', 'dots'], ['ufo_jelly', 'Медуза', 'wide', 'jelly', 'squares'], ['ufo_eagle', 'Орёл', 'crystal', 'wings', 'strip'],
    ['ufo_triple', 'Трёхсопельный', 'wide', 'thrusters', 'dots'], ['ufo_royal', 'Корона', 'crystal', 'crown', 'big'], ['ufo_double', 'Этажи', 'periscope', 'stacked', 'squares'],
    ['ufo_grab', 'Хватайка', 'ring', 'claw', 'dots'], ['ufo_shroom', 'Гриболёт', 'periscope', 'mushroom', 'dots'], ['ufo_hedge', 'Шипастый', 'horns', 'spiked', 'chevrons'],
    ['ufo_barrel', 'Бочонок', 'fin', 'barrel', null], ['ufo_halo', 'Обруч', 'ring', 'hoop', null], ['ufo_shark', 'Плавник', 'fin', 'oval', 'teeth'],
    ['ufo_scope', 'Дозорный', 'periscope', 'bowl', 'strip'], ['ufo_angel', 'Крылья', 'ring', 'wings', 'chevrons'], ['ufo_walker', 'Захватчик', 'horns', 'claw', 'squares'],
    ['ufo_medusa', 'Горгона', 'crystal', 'jelly', 'big'], ['ufo_rocketeer', 'Стартовый', 'fin', 'thrusters', 'chevrons'], ['ufo_regent', 'Регент', 'wide', 'crown', 'teeth'],
    ['ufo_saturn', 'Сатурн', 'crystal', 'hoop', null], ['ufo_cap', 'Шляпка', 'bubble', 'mushroom', 'squares'], ['ufo_thorn', 'Репей', 'antenna', 'spiked', 'big'],
    ['ufo_keg', 'Кадушка', 'horns', 'barrel', null]
);
const UFO_LOOKS = Object.fromEntries(UFO_TABLE.map(([id, , dome, saucer, lights]) => [id, { dome, saucer, lights }]));

function drawUfoSkin(g, half, skin, p, s) {
    const look = UFO_LOOKS[skin] || { dome: 'bubble', saucer: 'oval' };
    g.save();
    g.scale(half, half);
    UFO_DOMES[look.dome](g, s);
    UFO_SAUCERS[look.saucer](g, p, s);
    if (look.lights) UFO_LIGHTS[look.lights](g, s);
    g.restore();
}

// ---------- волны ----------
const WAVE_SHAPES = {
    tri: [[-0.85, -0.7], [1.15, 0], [-0.85, 0.7]],
    needle: [[-1.05, -0.3], [-0.5, -0.34], [1.3, 0], [-0.5, 0.34], [-1.05, 0.3]],
    kite: [[-1.05, 0], [-0.35, -0.72], [1.15, 0], [-0.35, 0.72]],
    swallow: [[-1.05, -0.78], [1.15, 0], [-1.05, 0.78], [-0.35, 0]],
    boomer: [[-0.55, -0.85], [1.1, 0], [-0.55, 0.85], [-0.8, 0.55], [0.1, 0], [-0.8, -0.55]],
    rocket: [[-0.9, -0.45], [0.35, -0.45], [1.15, 0], [0.35, 0.45], [-0.9, 0.45]],
    trident: [[-0.95, -0.7], [0.7, -0.5], [0.05, -0.24], [1.25, 0], [0.05, 0.24], [0.7, 0.5], [-0.95, 0.7], [-0.6, 0]],
    fish: [[-1.05, -0.62], [-0.42, -0.16], [0.2, -0.55], [1.15, 0], [0.2, 0.55], [-0.42, 0.16], [-1.05, 0.62]],
    hexa: [[-0.95, 0], [-0.5, -0.55], [0.45, -0.55], [1.15, 0], [0.45, 0.55], [-0.5, 0.55]],
    saw: [[-0.95, -0.75], [-0.35, -0.38], [-0.28, -0.62], [0.32, -0.25], [0.36, -0.46], [1.2, 0], [0.36, 0.46], [0.32, 0.25], [-0.28, 0.62], [-0.35, 0.38], [-0.95, 0.75], [-0.7, 0]],
    wing: [[-1.1, -0.82], [-0.25, -0.62], [1.2, 0], [-0.25, 0.62], [-1.1, 0.82], [-0.55, 0.25], [-0.9, 0], [-0.55, -0.25]]
};
const WAVE_CORES = {
    square: (g, s) => { uBox(g, -0.2, 0, 0.22, INK, true); uBox(g, -0.2, 0, 0.09, s); },
    spear: (g, s) => uPoly(g, [[-0.45, -0.2], [0.65, 0], [-0.45, 0.2]], s, false),
    line: (g, s) => uRect(g, -0.6, -0.08, 1.35, 0.16, s, INK),
    pair: (g, s) => { for (const x of [-0.45, 0.1]) uBox(g, x, 0, 0.14, s, INK); },
    chevron: (g, s) => uLine(g, [[-0.3, -0.32], [0.18, 0], [-0.3, 0.32]], s, 0.15),
    eye: (g, s) => { uDisc(g, 0.05, 0, 0.23, '#ffffff', INK); uBox(g, 0.1, 0, 0.09, s); },
    split: (g, s) => uPoly(g, [[-0.6, 0], [0.75, 0], [-0.5, 0.36]], s, false)
};
const WAVE_TABLE = [
    ['wave_dot', 'Точка волны', 'tri', 'square'], ['wave_needle', 'Игла', 'needle', 'line'], ['wave_kite', 'Воздушный змей', 'kite', 'square'],
    ['wave_swallow', 'Ласточка', 'swallow', 'spear'], ['wave_boomer', 'Бумеранг', 'boomer', 'square'], ['wave_rocket', 'Снаряд', 'rocket', 'pair'],
    ['wave_trident', 'Трезубец', 'trident', 'line'], ['wave_fish', 'Рыбка', 'fish', 'eye'], ['wave_hexa', 'Гранула', 'hexa', 'chevron'],
    ['wave_saw', 'Зубец', 'saw', 'line'], ['wave_wing', 'Альбатрос', 'wing', 'spear'], ['wave_split', 'Раскол', 'tri', 'split'],
    ['wave_arrow', 'Наконечник', 'kite', 'chevron'], ['wave_bullet', 'Экспресс', 'rocket', 'chevron'], ['wave_hunter', 'Охотник', 'swallow', 'eye'],
    ['wave_laser', 'Луч', 'needle', 'pair'], ['wave_crystal', 'Огранка', 'hexa', 'split'], ['wave_phoenix', 'Жар-птица', 'wing', 'eye']
];
const WAVE_UNIQUE = [
    ['wave_crown', 'Венец', 'square', [[-0.95, -0.85], [-0.35, -0.35], [-0.15, -0.8], [0.25, -0.35], [1.3, 0], [0.25, 0.35], [-0.15, 0.8], [-0.35, 0.35], [-0.95, 0.85]]],
    ['wave_spade', 'Пика', 'pair', [[-1.15, -0.28], [-0.35, -0.2], [-0.5, -0.8], [0.45, -0.65], [1.3, 0], [0.45, 0.65], [-0.5, 0.8], [-0.35, 0.2], [-1.15, 0.28]]],
    ['wave_claw', 'Серпы', 'chevron', [[-0.9, -0.95], [0.45, -0.75], [1.25, 0], [0.45, 0.75], [-0.9, 0.95], [0.15, 0.4], [-0.55, 0], [0.15, -0.4]]],
    ['wave_bolt', 'Искра', 'square', [[-1.1, -0.15], [-0.15, -0.8], [-0.1, -0.3], [1.35, -0.05], [0.15, 0.8], [0.05, 0.25], [-1.1, 0.45]]],
    ['wave_shield', 'Щиток', 'eye', [[-0.85, -0.7], [0.35, -0.7], [0.75, -0.35], [1.2, 0], [0.75, 0.35], [0.35, 0.7], [-0.85, 0.7], [-0.55, 0]]],
    ['wave_twin', 'Двойное жало', 'square', [[-1, -0.85], [1.3, -0.45], [-0.05, -0.18], [-0.05, 0.18], [1.3, 0.45], [-1, 0.85], [-0.75, 0]]],
    ['wave_leaf', 'Лист', 'line', [[-1.15, 0], [-0.65, -0.48], [0.05, -0.62], [0.7, -0.42], [1.3, 0], [0.7, 0.42], [0.05, 0.62], [-0.65, 0.48]]],
    ['wave_harpoon', 'Гарпун', 'line', [[-1.2, -0.18], [0.1, -0.18], [-0.25, -0.75], [1.4, 0], [-0.25, 0.75], [0.1, 0.18], [-1.2, 0.18]]],
    ['wave_comet', 'Хвостатая', 'eye', [[-1.35, -0.55], [-0.45, -0.38], [-1.05, -0.1], [-0.4, 0], [-1.05, 0.12], [-0.45, 0.38], [-1.35, 0.58], [0.2, 0.68], [0.9, 0.46], [1.2, 0], [0.9, -0.46], [0.2, -0.68]]],
    ['wave_axe', 'Секира', 'pair', [[-1.15, -0.2], [-0.45, -0.2], [-0.55, -0.9], [0.25, -0.7], [0.4, -0.2], [1.3, 0], [0.4, 0.2], [0.25, 0.7], [-0.55, 0.9], [-0.45, 0.2], [-1.15, 0.2]]],
    ['wave_step', 'Пиксель', 'square', [[-0.95, -0.85], [-0.45, -0.85], [-0.45, -0.55], [0.1, -0.55], [0.1, -0.28], [0.65, -0.28], [0.65, 0], [1.25, 0], [0.65, 0.28], [0.1, 0.28], [0.1, 0.55], [-0.45, 0.55], [-0.45, 0.85], [-0.95, 0.85]]],
    ['wave_ray', 'Манта', 'split', [[-1.35, -0.08], [-0.45, -0.18], [-0.65, -0.95], [0.2, -0.45], [1.25, 0], [0.2, 0.45], [-0.65, 0.95], [-0.45, 0.18], [-1.35, 0.08]]],
    ['wave_maw', 'Пасть', 'eye', [[-0.9, -0.65], [0.3, -0.85], [1.35, -0.35], [0.25, -0.12], [0.65, 0], [0.25, 0.12], [1.35, 0.35], [0.3, 0.85], [-0.9, 0.65]]],
    ['wave_gem', 'Бриллиант', 'chevron', [[-0.95, -0.35], [-0.5, -0.75], [0.3, -0.75], [1.25, 0], [0.3, 0.75], [-0.5, 0.75], [-0.95, 0.35]]],
    ['wave_stinger', 'Жало', 'pair', [[-1, -0.55], [-0.25, -0.75], [0.15, -0.35], [1.45, 0.05], [0.15, 0.28], [-0.25, 0.65], [-0.75, 0.35]]],
    ['wave_anchor', 'Якорь', 'square', [[-0.95, -0.22], [0.1, -0.22], [0.1, -0.85], [0.55, -0.85], [0.65, -0.3], [1.25, 0], [0.65, 0.3], [0.55, 0.85], [0.1, 0.85], [0.1, 0.22], [-0.95, 0.22]]],
    ['wave_fin', 'Акулий плавник', 'line', [[-1.1, 0.5], [-0.3, -0.9], [0.05, -0.9], [0.2, -0.15], [1.4, 0.35], [0.35, 0.6]]],
    ['wave_spur', 'Шпора', 'spear', [[-0.65, -0.9], [-0.25, -0.35], [1.35, -0.2], [0.45, 0], [1.35, 0.2], [-0.25, 0.35], [-0.65, 0.9], [-1.1, 0]]],
    ['wave_ring', 'Полумесяц', 'eye', [[-0.45, -0.95], [0.55, -0.7], [1.15, 0], [0.55, 0.7], [-0.45, 0.95], [0.05, 0.45], [0.2, 0], [0.05, -0.45]]]
];
for (const [id, name, core, shape] of WAVE_UNIQUE) {
    WAVE_SHAPES[id] = shape;
    WAVE_TABLE.push([id, name, id, core]);
}
const WAVE_LOOKS = Object.fromEntries(WAVE_TABLE.map(([id, , shape, core]) => [id, { shape, core }]));

function drawLookWave(g, half, look, p, s) {
    g.save();
    g.scale(half, half);
    uPoly(g, WAVE_SHAPES[look.shape], p);
    WAVE_CORES[look.core](g, s);
    g.restore();
}

// ---------- пауки ----------
// Паук всегда читается как паук: восемь суставчатых лап, брюшко, головогрудь, глаза и жвалы.
// Профиль смотрит вправо (по ходу движения), «анфас» — прямо на игрока. Ступни стоят на y = 1.

// Лапа: [колено x, колено y, ступня x] для профиля (от задней к передней) и для анфаса (от верхней к нижней)
const SPIDER_LEGS = {
    arch: { side: [[-1.5, -0.32, -1.62], [-0.98, 0.34, -0.98], [0.82, 0.54, 0.82], [1.36, -0.1, 1.5]], front: [[0.74, -0.86, 1.08], [1.12, -0.46, 1.48], [1.14, 0, 1.2], [0.76, 0.38, 0.62]] },
    tall: { side: [[-1.38, -0.88, -1.56], [-1.0, 0.1, -0.86], [0.88, 0.32, 0.78], [1.28, -0.66, 1.48]], front: [[0.66, -1.2, 1.04], [1.1, -0.92, 1.48], [1.16, -0.38, 1.2], [0.86, -0.02, 0.66]] },
    low: { side: [[-1.58, 0.22, -1.66], [-1.1, 0.56, -1.12], [0.96, 0.62, 1.04], [1.48, 0.34, 1.62]], front: [[1.02, -0.24, 1.52], [1.3, 0.1, 1.62], [1.18, 0.42, 1.28], [0.76, 0.6, 0.7]] },
    wide: { side: [[-1.62, -0.46, -1.72], [-1.18, 0.18, -1.2], [1.08, 0.36, 1.14], [1.55, -0.3, 1.68]], front: [[1.02, -0.92, 1.62], [1.36, -0.46, 1.68], [1.34, 0.08, 1.34], [0.9, 0.42, 0.82]] },
    needle: { side: [[-1.3, -0.62, -1.34], [-0.84, 0.3, -0.7], [0.74, 0.44, 0.62], [1.2, -0.46, 1.26]], front: [[0.62, -1.05, 0.9], [0.98, -0.7, 1.26], [0.98, -0.2, 1.0], [0.66, 0.2, 0.46]] },
    hook: { side: [[-1.62, -0.28, -1.36], [-1.14, 0.4, -0.72], [1.02, 0.5, 0.6], [1.56, -0.12, 1.24]], front: [[1.06, -0.78, 0.86], [1.4, -0.3, 1.14], [1.3, 0.22, 0.9], [0.9, 0.5, 0.46]] },
    zig: { side: [[-1.1, -0.72, -1.66], [-1.32, 0.42, -1.04], [1.2, 0.4, 0.96], [1.04, -0.62, 1.6]], front: [[0.62, -1.0, 1.4], [1.46, -0.5, 1.44], [0.84, -0.04, 1.3], [1.14, 0.42, 0.72]] }
};
// Манера рисования лап
const SPIDER_LIMBS = {
    smooth: { width: 0.1 }, thick: { width: 0.15 }, thin: { width: 0.065 }, joints: { width: 0.09, knee: 0.11 },
    claws: { width: 0.1, claw: true }, boots: { width: 0.09, boot: true }, spurs: { width: 0.09, spur: true }, mech: { width: 0.12, knee: 0.12, boot: true }
};

const SPIDER_BELLY = {
    round: (g, p) => uDisc(g, 0, 0, 0.56, p, true),
    oval: (g, p) => uOval(g, 0, 0, 0.72, 0.46, p, true),
    egg: (g, p) => uOval(g, 0, -0.1, 0.46, 0.66, p, true, -0.5),
    drop: (g, p) => uPoly(g, [[-0.86, -0.46], [-0.35, -0.55], [0.28, -0.4], [0.52, 0], [0.28, 0.4], [-0.25, 0.45], [-0.62, 0.15]], p),
    block: (g, p) => uRect(g, -0.54, -0.48, 1.08, 0.94, p, true),
    hexa: (g, p) => uPoly(g, uNgon(6, 0.62, 0), p),
    gem: (g, p) => uPoly(g, [[-0.74, 0], [-0.1, -0.68], [0.55, -0.08], [0, 0.5]], p),
    spiky: (g, p) => uPoly(g, [[-0.5, 0.3], [-0.88, -0.05], [-0.48, -0.12], [-0.66, -0.68], [-0.22, -0.42], [-0.04, -0.92], [0.18, -0.42], [0.56, -0.62], [0.45, -0.14], [0.56, 0.25], [0.2, 0.46], [-0.22, 0.46]], p),
    bulbs: (g, p) => { uDisc(g, -0.42, -0.2, 0.38, p, true); uDisc(g, 0.16, 0.04, 0.42, p, true); },
    stinger: (g, p, s) => { uPoly(g, [[-0.4, -0.2], [-1.12, -0.88], [-0.68, 0.08]], s); uDisc(g, 0, 0, 0.5, p, true); },
    horns: (g, p, s) => { for (const x of [-0.38, 0.14]) uPoly(g, [[x - 0.2, -0.3], [x - 0.12, -0.98], [x + 0.2, -0.34]], s); uOval(g, 0, 0, 0.64, 0.48, p, true); },
    crystal: (g, p, s) => { uPoly(g, [[-0.68, 0.2], [-0.52, -0.62], [-0.22, -0.28], [0.02, -0.96], [0.24, -0.3], [0.52, -0.55], [0.55, 0.22], [0, 0.46]], p); uLine(g, [[0.02, -0.9], [-0.04, 0.4]], s, 0.08); },
    saucer: (g, p) => uPoly(g, [[-0.82, 0.05], [-0.42, -0.34], [0.36, -0.34], [0.68, 0.05], [0.36, 0.38], [-0.42, 0.38]], p),
    tower: (g, p) => uPoly(g, [[-0.52, 0.45], [-0.46, -0.52], [-0.18, -0.92], [0.18, -0.92], [0.46, -0.52], [0.52, 0.45]], p),
    shell: (g, p, s) => { g.beginPath(); g.arc(0, 0.18, 0.74, Math.PI, 0); g.closePath(); uPaint(g, p, true); uRect(g, -0.78, 0.18, 1.56, 0.2, s, true); },
    furry: (g, p) => uPoly(g, uStar(15, 0.7, 0.54), p),
    cube: (g, p) => uPoly(g, [[-0.62, -0.3], [-0.34, -0.62], [0.5, -0.62], [0.5, 0.22], [0.22, 0.48], [-0.62, 0.48]], p),
    heart: (g, p) => uPoly(g, [[0.46, 0.14], [0, 0.52], [-0.66, 0.16], [-0.72, -0.32], [-0.4, -0.58], [-0.1, -0.36], [0.2, -0.58], [0.52, -0.3]], p)
};

const SPIDER_MARKS = {
    none: () => {},
    stripes: (g, s) => { for (const x of [-0.26, 0.06]) uPoly(g, [[x, -0.3], [x + 0.14, -0.3], [x + 0.06, 0.3], [x - 0.08, 0.3]], s, false); },
    hourglass: (g, s) => uPoly(g, [[-0.24, -0.28], [0.18, -0.28], [-0.03, -0.02], [0.18, 0.26], [-0.24, 0.26], [-0.03, -0.02]], s, false),
    dots: (g, s) => { for (const [x, y] of [[-0.24, -0.12], [0.1, -0.22], [0.02, 0.16]]) uDisc(g, x, y, 0.1, s, INK); },
    core: (g, s) => { uDisc(g, -0.02, -0.02, 0.24, INK, true); uDisc(g, -0.02, -0.02, 0.1, s); },
    chevrons: (g, s) => { for (const x of [-0.2, 0.12]) uLine(g, [[x - 0.1, -0.24], [x + 0.12, 0], [x - 0.1, 0.24]], s, 0.11); },
    cross: (g, s) => { uRect(g, -0.28, -0.07, 0.5, 0.14, s); uRect(g, -0.1, -0.25, 0.14, 0.5, s); },
    bolt: (g, s) => uPoly(g, [[0.08, -0.34], [-0.28, 0.04], [-0.06, 0.04], [-0.16, 0.34], [0.22, -0.08], [0, -0.08]], s, false),
    star: (g, s) => uPoly(g, uStar(5, 0.27, 0.11), s, false),
    square: (g, s) => { uBox(g, -0.03, -0.02, 0.2, INK, true); uBox(g, -0.03, -0.02, 0.09, s); },
    band: (g, s) => uRect(g, -0.46, 0.02, 0.88, 0.16, s, INK)
};

const SPIDER_HEADS = {
    round: (g, p) => uDisc(g, 0, 0, 0.35, p, true),
    wedge: (g, p) => uPoly(g, [[-0.34, -0.3], [0.2, -0.28], [0.52, 0.06], [0.2, 0.3], [-0.34, 0.3]], p),
    block: (g, p) => uRect(g, -0.32, -0.3, 0.66, 0.6, p, true),
    hexa: (g, p) => uPoly(g, uNgon(6, 0.38, 0), p),
    crest: (g, p, s) => { uPoly(g, [[-0.22, -0.22], [-0.05, -0.68], [0.24, -0.22]], s); uDisc(g, 0, 0, 0.34, p, true); },
    jaw: (g, p) => uPoly(g, [[-0.34, -0.28], [0.3, -0.34], [0.46, -0.06], [0.2, 0.02], [0.44, 0.22], [-0.02, 0.34], [-0.34, 0.24]], p)
};
const SPIDER_EYES = {
    cluster: (g, s) => { for (const [x, y, r] of [[0.14, -0.08, 0.12], [-0.12, -0.14, 0.08], [0.24, -0.24, 0.065], [0.02, 0.08, 0.06]]) uDisc(g, x, y, r, s, INK); },
    big: (g, s) => { uDisc(g, 0.08, -0.06, 0.2, '#ffffff', INK); uDisc(g, 0.13, -0.05, 0.09, INK); },
    pair: (g, s) => { for (const x of [-0.12, 0.17]) { uDisc(g, x, -0.08, 0.13, '#ffffff', INK); uDisc(g, x + 0.04, -0.07, 0.06, INK); } },
    row: (g, s) => { for (const x of [-0.2, -0.02, 0.16, 0.32]) uBox(g, x, -0.09, 0.07, s, INK); },
    visor: (g, s) => { uRect(g, -0.22, -0.2, 0.56, 0.2, INK, true); uRect(g, -0.1, -0.14, 0.38, 0.08, s); },
    angry: (g, s) => { uPoly(g, [[-0.24, -0.24], [0.02, -0.08], [-0.2, 0]], s, INK); uPoly(g, [[0.34, -0.24], [0.06, -0.08], [0.28, 0]], s, INK); },
    six: (g, s) => { for (const [x, y] of [[-0.14, -0.16], [0.06, -0.18], [0.26, -0.16], [-0.08, 0.03], [0.12, 0.02], [0.3, 0.03]]) uDisc(g, x, y, 0.068, s, INK); }
};
const SPIDER_FANGS = {
    short: (g, x) => uPoly(g, [[x - 0.09, 0], [x + 0.09, 0], [x + 0.03, 0.24]], '#ffffff', false),
    long: (g, x) => uPoly(g, [[x - 0.09, -0.02], [x + 0.13, 0], [x + 0.01, 0.42], [x + 0.02, 0.14]], '#ffffff', false),
    pincer: (g, x, dir) => uLine(g, [[x - 0.04 * dir, 0], [x + 0.16 * dir, 0.14], [x + 0.02 * dir, 0.3]], '#ffffff', 0.09),
    none: () => {}
};

// [id, название, вид, брюшко, рисунок, голова, глаза, лапы, манера, жвалы]
const SPIDER_TABLE = [
    ['spider_dot', 'Квадропаук', 'side', 'block', 'square', 'block', 'pair', 'arch', 'joints', 'short'],
    ['spider_dome', 'Тарантул', 'front', 'furry', 'stripes', 'round', 'six', 'arch', 'thick', 'long'],
    ['spider_hexa', 'Шестигранник', 'side', 'hexa', 'core', 'hexa', 'visor', 'needle', 'spurs', 'short'],
    ['spider_orb', 'Крестовик', 'front', 'round', 'cross', 'round', 'cluster', 'wide', 'smooth', 'short'],
    ['spider_low', 'Краб-паук', 'front', 'saucer', 'dots', 'block', 'pair', 'low', 'claws', 'pincer'],
    ['spider_gem', 'Скарабей', 'side', 'gem', 'chevrons', 'wedge', 'angry', 'hook', 'smooth', 'pincer'],
    ['spider_horn', 'Рогач', 'side', 'horns', 'band', 'crest', 'angry', 'arch', 'claws', 'long'],
    ['spider_walker', 'Шагатель', 'side', 'cube', 'square', 'block', 'visor', 'zig', 'mech', 'none'],
    ['spider_stilt', 'Сенокосец', 'front', 'round', 'core', 'round', 'pair', 'tall', 'thin', 'none'],
    ['spider_mech', 'Механоид', 'front', 'hexa', 'bolt', 'hexa', 'visor', 'zig', 'mech', 'pincer'],
    ['spider_widow', 'Чёрная вдова', 'side', 'egg', 'hourglass', 'round', 'cluster', 'tall', 'thin', 'long'],
    ['spider_hunter', 'Скакун', 'side', 'oval', 'stripes', 'round', 'big', 'hook', 'thick', 'short'],
    ['spider_drone', 'Дрон-паук', 'front', 'saucer', 'core', 'wedge', 'big', 'zig', 'joints', 'none'],
    ['spider_needle', 'Колючка', 'side', 'spiky', 'dots', 'wedge', 'row', 'needle', 'spurs', 'long'],
    ['spider_guard', 'Страж', 'front', 'shell', 'cross', 'block', 'angry', 'wide', 'boots', 'pincer'],
    ['spider_scout', 'Лазутчик', 'side', 'drop', 'chevrons', 'wedge', 'visor', 'low', 'smooth', 'short'],
    ['spider_bug', 'Букашка', 'front', 'bulbs', 'dots', 'round', 'pair', 'hook', 'boots', 'short'],
    ['spider_queen', 'Королева', 'front', 'crystal', 'star', 'crest', 'six', 'tall', 'spurs', 'long'],
    ['spider_scorp', 'Жалохвост', 'side', 'stinger', 'stripes', 'jaw', 'angry', 'wide', 'claws', 'pincer'],
    ['spider_twins', 'Двубрюх', 'side', 'bulbs', 'band', 'round', 'cluster', 'arch', 'smooth', 'short'],
    ['spider_tower', 'Башенник', 'front', 'tower', 'chevrons', 'block', 'row', 'low', 'thick', 'short'],
    ['spider_frost', 'Ледяной', 'side', 'crystal', 'none', 'hexa', 'pair', 'zig', 'thin', 'short'],
    ['spider_love', 'Сердечник', 'front', 'heart', 'none', 'round', 'pair', 'arch', 'boots', 'none'],
    ['spider_titan', 'Титан', 'side', 'shell', 'bolt', 'jaw', 'visor', 'low', 'mech', 'pincer'],
    ['spider_urchin', 'Игольчатый', 'front', 'spiky', 'core', 'hexa', 'angry', 'needle', 'thin', 'long'],
    ['spider_orbit', 'Орбитальный', 'side', 'round', 'core', 'round', 'big', 'wide', 'joints', 'none'],
    ['spider_cube', 'Кубопаук', 'front', 'cube', 'square', 'block', 'big', 'hook', 'joints', 'short'],
    ['spider_viper', 'Ядозуб', 'side', 'drop', 'hourglass', 'jaw', 'angry', 'tall', 'claws', 'long'],
    ['spider_beetle', 'Панцирник', 'side', 'saucer', 'dots', 'crest', 'row', 'hook', 'thick', 'pincer'],
    ['spider_ghost', 'Призрачный', 'front', 'egg', 'none', 'round', 'big', 'zig', 'thin', 'none'],
    ['spider_ram', 'Таранный', 'front', 'horns', 'band', 'jaw', 'visor', 'arch', 'mech', 'pincer'],
    ['spider_nova', 'Сверхновый', 'front', 'furry', 'star', 'hexa', 'cluster', 'wide', 'spurs', 'short'],
    ['spider_prism', 'Призма', 'side', 'hexa', 'chevrons', 'wedge', 'big', 'tall', 'joints', 'short'],
    ['spider_lancer', 'Копейщик', 'front', 'gem', 'bolt', 'wedge', 'angry', 'tall', 'claws', 'long'],
    ['spider_crawler', 'Ползун', 'side', 'oval', 'dots', 'block', 'six', 'low', 'boots', 'short'],
    ['spider_reactor', 'Реакторный', 'side', 'tower', 'core', 'hexa', 'visor', 'wide', 'mech', 'none'],
    ['spider_royal', 'Царский', 'side', 'heart', 'cross', 'crest', 'pair', 'arch', 'spurs', 'short'],
    ['spider_wasp', 'Осиный', 'front', 'stinger', 'stripes', 'wedge', 'pair', 'needle', 'smooth', 'pincer'],
    ['spider_bastion', 'Бастион', 'front', 'block', 'hourglass', 'jaw', 'row', 'low', 'mech', 'long'],
    ['spider_recluse', 'Отшельник', 'side', 'egg', 'band', 'wedge', 'six', 'needle', 'smooth', 'short'],
    ['spider_goliath', 'Голиаф', 'side', 'furry', 'hourglass', 'round', 'cluster', 'arch', 'thick', 'long'],
    ['spider_comet', 'Хвостатый', 'side', 'spiky', 'star', 'round', 'big', 'zig', 'smooth', 'none']
];
const SPIDER_LOOKS = Object.fromEntries(SPIDER_TABLE.map(([id, , view, belly, mark, head, eyes, legs, limb, fangs]) => [id, { view, belly, mark, head, eyes, legs, limb, fangs }]));
const SPIDER_DEFAULT = { view: 'side', belly: 'oval', mark: 'stripes', head: 'round', eyes: 'cluster', legs: 'arch', limb: 'joints', fangs: 'long' };

function drawSpiderLeg(g, points, limb, color, far) {
    const width = limb.width * (far ? 0.8 : 1);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    uLine(g, points, far ? INK : '#ffffff', width + (far ? 0.05 : 0.07));
    uLine(g, points, color, width);
    const [hip, knee, foot] = points;
    if (far) return;
    if (limb.knee) uDisc(g, knee[0], knee[1], limb.knee, color, true);
    if (limb.spur) uLine(g, [knee, [knee[0] + (knee[0] - hip[0]) * 0.22, knee[1] - 0.24]], '#ffffff', 0.08);
    const out = Math.sign(foot[0] - hip[0]) || 1;
    if (limb.claw) uLine(g, [foot, [foot[0] + out * 0.22, foot[1] + 0.02]], '#ffffff', 0.1);
    if (limb.boot) uBox(g, foot[0], foot[1] - 0.06, 0.1, color, true);
}

// frame: 0 / 1 — две фазы шага: лапы переставляются через одну, тело чуть приседает
function drawSpiderSkin(g, half, skin, p, s, frame = 0) {
    const look = SPIDER_LOOKS[skin] || SPIDER_DEFAULT;
    const shape = SPIDER_LEGS[look.legs];
    const limb = SPIDER_LIMBS[look.limb];
    const bob = frame % 2 ? -0.06 : 0;
    const step = (points, i) => {
        const lifted = (frame + i) % 2 === 1;
        const [hip, knee, foot] = points;
        const dir = Math.sign(foot[0] - hip[0]) || 1;
        return lifted ? [hip, [knee[0] - dir * 0.06, knee[1] - 0.12], [foot[0] - dir * 0.2, foot[1] - 0.24]] : points;
    };
    g.save();
    g.scale(half, half);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const draw = (fn, x, y, ...args) => { g.save(); g.translate(x, y); fn(g, ...args); g.restore(); };

    if (look.view === 'front') {
        const legs = [];
        for (const side of [-1, 1]) {
            shape.front.forEach(([kx, ky, fx], i) => {
                const hip = [side * 0.2, 0.02 + i * 0.12 + bob];
                legs.push(step([hip, [side * kx, ky + bob], [side * fx, i === 3 ? 1.04 : 1]], i + (side > 0 ? 1 : 0)));
            });
        }
        legs.forEach(points => drawSpiderLeg(g, points, limb, s, false));
        g.save();
        g.translate(0, -0.3 + bob);
        g.scale(0.86, 0.86);
        SPIDER_BELLY[look.belly](g, p, s);
        draw(SPIDER_MARKS[look.mark], 0, -0.12, s);
        g.restore();
        draw(SPIDER_HEADS[look.head], 0, 0.24 + bob, p, s);
        draw(SPIDER_EYES[look.eyes], -0.04, 0.25 + bob, s);
        for (const side of [-1, 1]) draw(SPIDER_FANGS[look.fangs], side * 0.13, 0.52 + bob, 0, side);
    } else {
        const hips = [-0.12, 0.04, 0.22, 0.38];
        const legs = shape.side.map(([kx, ky, fx], i) => [[hips[i], 0.2 + bob], [kx, ky + bob], [fx, 1]]);
        // Дальние лапы: темнее, короче и в противофазе. Все лапы уходят за тело, чтобы силуэт читался
        legs.forEach((leg, i) => drawSpiderLeg(g, step(leg.map(([x, y], k) => [x * (k ? 0.74 : 1) + (k ? 0.12 : 0), y - (k === 2 ? 0.12 : k ? 0.26 : 0.1)]), i + 1), limb, s, true));
        legs.forEach((leg, i) => drawSpiderLeg(g, step(leg, i), limb, s, false));
        g.save();
        g.translate(-0.46, -0.16 + bob);
        g.scale(0.88, 0.88);
        SPIDER_BELLY[look.belly](g, p, s);
        SPIDER_MARKS[look.mark](g, s);
        g.restore();
        draw(SPIDER_FANGS[look.fangs], 0.72, 0.36 + bob, 0, 1);
        draw(SPIDER_HEADS[look.head], 0.5, 0.14 + bob, p, s);
        draw(SPIDER_EYES[look.eyes], 0.54, 0.15 + bob, s);
    }
    g.restore();
}

// =========================================================
// КАТАЛОГ МАГАЗИНА
// =========================================================
const SKIN_CATS = ['cube', 'ship', 'ball', 'ufo', 'wave', 'spider'];
const SKIN_SLOTS = {
    cube: 'selectedSkin', ship: 'selectedShipSkin', ball: 'selectedBallSkin',
    ufo: 'selectedUfoSkin', wave: 'selectedWaveSkin', spider: 'selectedSpiderSkin'
};

// Цены растут по ходу списка и чередуют валюты
function skinOffer(index) {
    const step = Math.floor(index / 3);
    return [
        { price: 8 + step * 3, currency: 'silver' },
        { price: 100 + step * 50, currency: 'orbs' },
        { price: 4 + step, currency: 'gold' }
    ][index % 3];
}

function skinEntries(cat, table) {
    return table.map(([id, name], i) => ({ id, cat, name, ...(id === 'square_dot' ? { price: 0, currency: 'gold' } : skinOffer(i)) }));
}

const baseSkin = (id, cat, name, price = 0, currency = 'gold') => ({ id, cat, name, price, currency });

const ALL_SKINS = [
    ...skinEntries('cube', CUBE_TABLE.slice(0, 1)),
    baseSkin('classic', 'cube', 'Неон Классик'),
    baseSkin('xmas_gift', 'cube', 'Новогодний Подарок'),
    baseSkin('neon_eye', 'cube', 'Кибер-Визор', 10, 'silver'),
    baseSkin('cyber_core', 'cube', 'Неон-Ядро', 5, 'gold'),
    baseSkin('prism_neon', 'cube', 'Неон-Призма', 12, 'gold'),
    baseSkin('crown_king', 'cube', 'Неон-Корона', 25, 'gold'),
    ...skinEntries('cube', CUBE_TABLE.slice(1)),
    baseSkin('ship_classic', 'ship', 'Неон Истребитель'),
    baseSkin('ship_xmas', 'ship', 'Сани Санты'),
    baseSkin('ship_cyber', 'ship', 'Кибер-Шаттл', 8, 'silver'),
    baseSkin('ship_dragon', 'ship', 'Звёздный Крейсер', 10, 'gold'),
    ...skinEntries('ship', SHIP_TABLE),
    baseSkin('ball_classic', 'ball', 'Неон Шар'),
    ...skinEntries('ball', BALL_TABLE),
    baseSkin('ufo_classic', 'ufo', 'Неон Тарелка'),
    ...skinEntries('ufo', UFO_TABLE),
    baseSkin('wave_classic', 'wave', 'Неон Дротик'),
    baseSkin('wave_xmas', 'wave', 'Ледяная Сосулька'),
    baseSkin('wave_blade', 'wave', 'Двойной Клинок', 8, 'silver'),
    baseSkin('wave_prism', 'wave', 'Кристалл-Стрела', 10, 'gold'),
    ...skinEntries('wave', WAVE_TABLE),
    baseSkin('spider_classic', 'spider', 'Неон Паук'),
    ...skinEntries('spider', SPIDER_TABLE)
];

const SKIN_BY_ID = new Map(ALL_SKINS.map(s => [s.id, s]));

function isSkinOwned(skin) {
    return skin.price === 0 || userStats.unlockedSkins.includes(skin.id);
}

// Выбранная иконка режима; неизвестный или чужой id заменяется стандартным
function selectedSkinFor(mode) {
    const cat = SKIN_SLOTS[mode] ? mode : 'cube';
    const id = userStats[SKIN_SLOTS[cat]];
    return SKIN_BY_ID.get(id)?.cat === cat ? id : cat === 'cube' ? 'square_dot' : `${cat}_classic`;
}

const NEON_COLORS = [
    '#22d3ee', '#06b6d4', '#38bdf8', '#3b82f6', '#4f46e5', '#818cf8', '#a855f7', '#c084fc',
    '#d946ef', '#ec4899', '#ff4fa3', '#f43f5e', '#ff2d2d', '#ff6b35', '#fb923c', '#facc15',
    '#fff200', '#a3e635', '#39ff14', '#10b981', '#2dd4bf', '#aaffee', '#ffffff', '#94a3b8',
    '#475569', '#111827'
];
