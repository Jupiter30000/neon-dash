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
function ballShell(g, kind, p) {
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
const BALL_LOOKS = Object.fromEntries(BALL_TABLE.map(([id, , shell, pat, c, d]) => [id, { shell, pat, c, d }]));

function drawBallSkin(g, half, skin, p, s) {
    const look = BALL_LOOKS[skin];
    g.save();
    g.scale(half, half);
    if (look) {
        ballShell(g, look.shell, p);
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
const WAVE_LOOKS = Object.fromEntries(WAVE_TABLE.map(([id, , shape, core]) => [id, { shape, core }]));

function drawLookWave(g, half, look, p, s) {
    g.save();
    g.scale(half, half);
    uPoly(g, WAVE_SHAPES[look.shape], p);
    WAVE_CORES[look.core](g, s);
    g.restore();
}

// ---------- пауки ----------
const SPIDER_BODIES = {
    box: (g, p) => uRect(g, -0.62, -0.72, 1.24, 1.05, p, true),
    dome: (g, p) => { g.beginPath(); g.moveTo(-0.76, 0.3); g.arc(0, 0.04, 0.76, Math.PI, 0); g.lineTo(0.76, 0.3); g.closePath(); uPaint(g, p, true); },
    hexa: (g, p) => uPoly(g, [[-0.85, -0.2], [-0.42, -0.74], [0.42, -0.74], [0.85, -0.2], [0.45, 0.36], [-0.45, 0.36]], p),
    orb: (g, p) => uDisc(g, 0, -0.18, 0.62, p, true),
    low: (g, p) => uPoly(g, [[-0.92, -0.05], [-0.6, -0.48], [0.55, -0.52], [0.95, -0.1], [0.65, 0.35], [-0.65, 0.35]], p),
    diamond: (g, p) => uPoly(g, [[-0.88, -0.14], [0, -0.82], [0.88, -0.14], [0, 0.44]], p),
    horned: (g, p) => uPoly(g, [[-0.7, 0.32], [-0.72, -0.42], [-0.62, -0.88], [-0.3, -0.52], [0.3, -0.52], [0.62, -0.88], [0.72, -0.42], [0.7, 0.32]], p)
};
const SPIDER_LEGS = {
    bent: [[[0.35, 0.15], [0.78, 0.32], [0.62, 0.98]], [[0.5, -0.05], [1.18, 0.1], [1.14, 0.98]]],
    spike: [[[0.3, 0.15], [0.45, 0.98]], [[0.55, 0.05], [1.18, 0.98]]],
    high: [[[0.45, 0.05], [0.9, -0.28], [0.7, 0.98]], [[0.55, -0.2], [1.15, -0.55], [1.18, 0.98]]],
    claw: [[[0.35, 0.2], [0.62, 0.62], [0.38, 0.96]], [[0.55, 0], [1.05, 0.38], [0.94, 0.95], [1.24, 0.95]]],
    piston: [[[0.42, 0.25], [0.42, 0.98], [0.65, 0.98]], [[0.6, 0.02], [1.08, 0.02], [1.08, 0.98], [1.28, 0.98]]]
};
const SPIDER_EYES = {
    one: (g, s) => { uDisc(g, 0.12, -0.2, 0.27, '#ffffff', INK); uBox(g, 0.18, -0.2, 0.11, INK); },
    two: (g, s) => { uBox(g, -0.24, -0.2, 0.17, s, INK); uBox(g, 0.34, -0.2, 0.17, s, INK); },
    four: (g, s) => { for (const [x, y, r] of [[-0.28, -0.3, 0.1], [0.3, -0.3, 0.1], [-0.12, -0.02, 0.12], [0.18, -0.02, 0.12]]) uBox(g, x, y, r, s, INK); },
    slit: (g, s) => { uRect(g, -0.46, -0.34, 0.98, 0.3, INK, true); uRect(g, -0.3, -0.24, 0.7, 0.1, s); },
    angry: (g, s) => { uPoly(g, [[-0.48, -0.42], [-0.06, -0.22], [-0.14, 0], [-0.44, -0.1]], s, INK); uPoly(g, [[0.52, -0.42], [0.1, -0.22], [0.18, 0], [0.48, -0.1]], s, INK); },
    dot: (g, s) => { uBox(g, 0, -0.2, 0.3, INK, true); uBox(g, 0, -0.2, 0.13, s); }
};
const SPIDER_TABLE = [
    ['spider_dot', 'Квадропаук', 'box', 'bent', 'dot'], ['spider_dome', 'Тарантул', 'dome', 'bent', 'four'], ['spider_hexa', 'Шестигранник', 'hexa', 'spike', 'two'],
    ['spider_orb', 'Крестовик', 'orb', 'high', 'one'], ['spider_low', 'Краб', 'low', 'claw', 'two'], ['spider_gem', 'Скарабей', 'diamond', 'bent', 'slit'],
    ['spider_horn', 'Рогач', 'horned', 'claw', 'angry'], ['spider_walker', 'Шагатель', 'box', 'piston', 'slit'], ['spider_stilt', 'Сенокосец', 'orb', 'spike', 'dot'],
    ['spider_mech', 'Механоид', 'hexa', 'piston', 'one'], ['spider_widow', 'Вдова', 'diamond', 'high', 'angry'], ['spider_hunter', 'Скакун', 'dome', 'high', 'two'],
    ['spider_drone', 'Дрон-паук', 'low', 'piston', 'dot'], ['spider_needle', 'Колючка', 'horned', 'spike', 'four'], ['spider_guard', 'Страж', 'box', 'claw', 'angry'],
    ['spider_scout', 'Лазутчик', 'low', 'high', 'slit'], ['spider_bug', 'Букашка', 'dome', 'claw', 'one']
];
const SPIDER_LOOKS = Object.fromEntries(SPIDER_TABLE.map(([id, , body, legs, eyes]) => [id, { body, legs, eyes }]));

// frame: 0 / 1 — две фазы шага
function drawSpiderSkin(g, half, skin, p, s, frame = 0) {
    const look = SPIDER_LOOKS[skin] || { body: 'dome', legs: 'bent', eyes: 'two' };
    g.save();
    g.scale(half, half);
    g.lineJoin = 'round';
    for (const side of [-1, 1]) {
        SPIDER_LEGS[look.legs].forEach((leg, i) => {
            const step = (frame + i + (side > 0 ? 1 : 0)) % 2 ? 0.14 : 0;
            const pts = leg.map(([x, y], k) => [x * side + (k ? step : 0), y - (k === leg.length - 1 ? step : 0)]);
            uLine(g, pts, '#ffffff', 0.24);
            uLine(g, pts, s, 0.12);
        });
    }
    SPIDER_BODIES[look.body](g, p);
    SPIDER_EYES[look.eyes](g, s);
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
