'use strict';
// =========================================================
// ФОНЫ, ЗЕМЛЯ И ПОТОЛОК
// Всё тяжёлое (градиенты, силуэты, свечение) рисуется один раз во внеэкранные холсты,
// в кадре остаются только drawImage и немного простых фигур.
// =========================================================

// sky / alt — два неба, между которыми фон плавно переливается по ходу уровня
const SCENE_THEMES = {
    menu: { sky: ['#030616', '#0d1445', '#3b1263'], alt: ['#02101c', '#0a3350', '#1b1e6b'], accent: '#22d3ee', glow: '#a855f7',
        ground: 'grid', soil: ['#121a45', '#05071a'], layers: ['stars', 'peaks', 'towers'], tones: ['#1b1f55', '#121642', '#0b0e2e'], ambient: 'snow' },
    city: { sky: ['#04061a', '#1a1250', '#6d1f6e'], alt: ['#030b22', '#0b2f5c', '#3a1c72'], accent: '#22d3ee', glow: '#ec4899',
        ground: 'grid', soil: ['#141b46', '#05071a'], layers: ['moonsky', 'skyline', 'towers'], tones: ['#27205c', '#17163f', '#0b0c26'], ambient: 'motes' },
    winter: { sky: ['#04102a', '#12406e', '#6fb2d6'], alt: ['#0a0f2e', '#2b2f78', '#8a86c9'], accent: '#7dd3fc', glow: '#bae6fd',
        ground: 'snow', soil: ['#1d4e7e', '#071a33'], layers: ['aurora', 'snowpeaks', 'pines'], tones: ['#3d6f9c', '#1f4a74', '#0d2a49'], ambient: 'snow' },
    space: { sky: ['#010108', '#0b0828', '#241250'], alt: ['#01040c', '#06203a', '#36104a'], accent: '#a78bfa', glow: '#6366f1',
        ground: 'plate', soil: ['#272a4d', '#0a0a1c'], layers: ['nebula', 'planets', 'asteroids'], tones: ['#2d2760', '#1e1b45', '#14122e'], ambient: 'stars' },
    cave: { sky: ['#05030a', '#1b1030', '#2f2250'], alt: ['#03080a', '#0c2428', '#1f3b44'], accent: '#34d399', glow: '#10b981',
        ground: 'rock', soil: ['#2b2140', '#0b0814'], layers: ['cavewall', 'ridges', 'crystals'], tones: ['#271c3f', '#1a1230', '#0f0a1e'], ambient: 'motes' },
    sunset: { sky: ['#1b0b3b', '#8f2368', '#ff9a4d'], alt: ['#10113f', '#5b217a', '#f2607a'], accent: '#fbbf24', glow: '#fb7185',
        ground: 'dune', soil: ['#5a1f4a', '#17081f'], layers: ['sun', 'dunes', 'palms'], tones: ['#762a63', '#4a1a4d', '#210c2e'], ambient: 'fireflies' },
    ocean: { sky: ['#0a5f7f', '#073a63', '#03122f'], alt: ['#0b7378', '#064456', '#041a33'], accent: '#2dd4bf', glow: '#38bdf8',
        ground: 'sand', soil: ['#1d5560', '#06202c'], layers: ['rays', 'reef', 'seaweed'], tones: ['#0c4a66', '#083650', '#052539'], ambient: 'bubbles' },
    lava: { sky: ['#0d0306', '#3d0a10', '#a32c0c'], alt: ['#0c0610', '#2e0b2c', '#b0420a'], accent: '#fb923c', glow: '#ef4444',
        ground: 'lava', soil: ['#33100f', '#0e0405'], layers: ['smoke', 'volcanoes', 'rocks'], tones: ['#4a1216', '#2c0a10', '#17060a'], ambient: 'embers' },
    matrix: { sky: ['#000503', '#01150c', '#033220'], alt: ['#000406', '#011418', '#043a3a'], accent: '#4ade80', glow: '#22c55e',
        ground: 'circuit', soil: ['#062414', '#010a05'], layers: ['codeFar', 'codeNear', 'servers'], tones: ['#0b4a2a', '#06301c', '#031b10'], ambient: 'motes' },
    candy: { sky: ['#4a2a8a', '#c0509f', '#ffb7c9'], alt: ['#27508f', '#8a63c4', '#ffc9a8'], accent: '#f9a8d4', glow: '#fde68a',
        ground: 'candy', soil: ['#8d3f8c', '#3a1650'], layers: ['clouds', 'hills', 'sweets'], tones: ['#a8579f', '#80408f', '#552a72'], ambient: 'confetti' },
    storm: { sky: ['#07090f', '#1c2536', '#4a566b'], alt: ['#0a0812', '#2a2140', '#59506e'], accent: '#93c5fd', glow: '#818cf8',
        ground: 'wet', soil: ['#222c3d', '#080b12'], layers: ['thunderclouds', 'crags', 'pylons'], tones: ['#2b3548', '#1b2332', '#0e131d'], ambient: 'rain' }
};

const SCENE_NAMES = ['city', 'winter', 'space', 'cave', 'sunset', 'ocean', 'lava', 'matrix', 'candy', 'storm'];

function themeForLevel(level) {
    if (!level) return 'menu';
    if (SCENE_NAMES.includes(level.theme)) return level.theme;
    if (level.isXmas) return 'winter';
    let h = 2166136261;
    for (const ch of String(level.id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    return SCENE_NAMES[h % SCENE_NAMES.length];
}

// ---------- мелкие помощники ----------
function sceneRng(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function sceneCanvas(w, h, res) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * res));
    c.height = Math.max(1, Math.ceil(h * res));
    const g = c.getContext('2d');
    g.setTransform(res, 0, 0, res, 0, 0);
    return [c, g];
}

function hexAlpha(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

function polyFill(g, pts, fill) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
}

function discFill(g, x, y, r, fill) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
}

function softDisc(g, x, y, r, color, a) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, hexAlpha(color, a));
    rg.addColorStop(1, hexAlpha(color, 0));
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, r * 2, r * 2);
}

const glowSprites = new Map();
function glowSprite(color) {
    let s = glowSprites.get(color);
    if (!s) {
        if (glowSprites.size > 60) glowSprites.clear();
        const [c, g] = sceneCanvas(64, 64, 1);
        const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        rg.addColorStop(0, color);
        rg.addColorStop(0.25, color);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = 0.9;
        g.fillStyle = rg;
        g.fillRect(0, 0, 64, 64);
        glowSprites.set(color, c);
        s = c;
    }
    return s;
}

// ---------- художники слоёв: g, W — ширина плитки, H — высота рельефа (низ = H) ----------
// each(x, w, fn) повторяет фигуру у краёв, чтобы плитка стыковалась без швов
function tiled(W, x, w, fn) {
    fn(x);
    if (x + w > W) fn(x - W);
    if (x - w < 0) fn(x + W);
}

function ridgeLine(g, W, H, rng, count, minH, maxH, color, jag) {
    const pts = [];
    for (let i = 0; i < count; i++) pts.push([(i + (i ? rng() * 0.6 - 0.3 : 0)) * W / count, H - minH - rng() * (maxH - minH) * (i % 2 ? 1 : 0.45)]);
    pts.push([W, pts[0][1]]);
    const full = [[0, H + 2]];
    pts.forEach((p, i) => {
        full.push(p);
        const n = pts[i + 1];
        if (n && jag) full.push([(p[0] + n[0]) / 2, (p[1] + n[1]) / 2 + (rng() - 0.5) * jag]);
    });
    full.push([W, H + 2]);
    polyFill(g, full, color);
    return pts;
}

function smoothHills(g, W, H, rng, amp, base, color) {
    const a = rng() * 6, b = rng() * 6;
    const pts = [[0, H + 2]];
    for (let x = 0; x <= W; x += 12) {
        const u = x / W * Math.PI * 2;
        pts.push([x, H - base - amp * (0.6 * Math.sin(u * 2 + a) + 0.4 * Math.sin(u * 5 + b))]);
    }
    pts.push([W, H + 2]);
    polyFill(g, pts, color);
}

function buildings(g, lit, W, H, rng, color, minH, maxH, winColors, antennas) {
    let x = 0;
    while (x < W) {
        let w = 38 + Math.floor(rng() * 62);
        if (W - x - w < 40) w = W - x;
        const h = minH + rng() * (maxH - minH);
        const top = H - h;
        g.fillStyle = color;
        g.fillRect(x + 2, top, w - 4, h + 2);
        const kind = Math.floor(rng() * 4);
        if (kind === 0) g.fillRect(x + w * 0.3, top - 14, w * 0.4, 15);
        else if (kind === 1) polyFill(g, [[x + 2, top + 1], [x + w / 2, top - 18], [x + w - 2, top + 1]], color);
        else if (kind === 2 && antennas) {
            g.fillRect(x + w / 2 - 1, top - 30, 2, 31);
            discFill(lit, x + w / 2, top - 30, 2.5, '#fb7185');
        }
        g.fillStyle = 'rgba(255,255,255,0.07)';
        g.fillRect(x + 2, top, w - 4, 2);
        const wc = winColors[Math.floor(rng() * winColors.length)];
        for (let wy = top + 9; wy < H - 8; wy += 13) {
            for (let wx = x + 8; wx < x + w - 10; wx += 11) {
                const r = rng();
                if (r > 0.8) { g.fillStyle = hexAlpha(wc, 0.5); g.fillRect(wx, wy, 5, 7); }
                if (r > 0.94) { lit.fillStyle = wc; lit.fillRect(wx, wy, 5, 7); }
            }
        }
        if (rng() > 0.72) {
            lit.fillStyle = hexAlpha(wc, 0.9);
            lit.fillRect(x + w - 9, top + 6, 3, h * 0.55);
        }
        x += w;
    }
}

function starField(g, W, H, rng, n) {
    for (let i = 0; i < n; i++) {
        g.fillStyle = `rgba(255,255,255,${0.15 + rng() * 0.6})`;
        const r = rng() > 0.93 ? 2.2 : 1.2;
        g.fillRect(rng() * W, rng() * H * 0.92, r, r);
    }
}

function cloudPuff(g, x, y, r, color) {
    g.fillStyle = color;
    g.beginPath();
    for (const [dx, dy, k] of [[-1.4, 0.2, 0.7], [-0.5, -0.2, 1], [0.6, 0, 0.85], [1.5, 0.25, 0.55]]) {
        g.moveTo(x + dx * r + k * r, y + dy * r);
        g.arc(x + dx * r, y + dy * r, k * r, 0, Math.PI * 2);
    }
    g.fill();
}

const LAYER_PAINTERS = {
    stars(g, lit, W, H, rng, tone, th) {
        starField(g, W, H, rng, 130);
        starField(lit, W, H, rng, 24);
        for (let i = 0; i < 4; i++) { const x = rng() * W; tiled(W, x, 170, px => softDisc(g, px, H * (0.2 + 0.1 * i), 170, i % 2 ? th.glow : th.accent, 0.1)); }
    },
    moonsky(g, lit, W, H, rng, tone, th) {
        starField(g, W, H * 0.7, rng, 90);
        softDisc(g, W * 0.68, H * 0.24, 120, th.glow, 0.28);
        discFill(g, W * 0.68, H * 0.24, 34, '#f5e8ff');
        discFill(g, W * 0.68 - 9, H * 0.24 - 6, 7, 'rgba(150,120,200,0.35)');
        discFill(g, W * 0.68 + 11, H * 0.24 + 10, 5, 'rgba(150,120,200,0.3)');
        buildings(g, lit, W, H, rng, hexAlpha(tone, 0.6), H * 0.12, H * 0.38, [th.accent], false);
    },
    peaks(g, lit, W, H, rng, tone) { ridgeLine(g, W, H, rng, 10, H * 0.14, H * 0.46, tone, 20); },
    skyline(g, lit, W, H, rng, tone, th) { buildings(g, lit, W, H, rng, tone, H * 0.16, H * 0.5, ['#f0abfc', '#67e8f9', '#fde68a'], true); },
    towers(g, lit, W, H, rng, tone, th) { buildings(g, lit, W, H, rng, tone, H * 0.07, H * 0.29, [th.accent, th.glow, '#fde68a'], true); },
    aurora(g, lit, W, H, rng) {
        starField(g, W, H * 0.7, rng, 80);
        ['#34d399', '#22d3ee', '#a78bfa'].forEach((color, k) => {
            const ph = rng() * 6;
            for (let x = 0; x < W; x += 6) {
                const u = x / W * Math.PI * 2;
                const y = H * (0.12 + 0.09 * k) + Math.sin(u * (2 + k) + ph) * H * 0.06;
                const len = H * (0.15 + 0.08 * Math.sin(u * 7 + ph));
                const gr = lit.createLinearGradient(0, y, 0, y + len);
                gr.addColorStop(0, hexAlpha(color, 0));
                gr.addColorStop(0.75, hexAlpha(color, 0.3));
                gr.addColorStop(1, hexAlpha(color, 0));
                lit.fillStyle = gr;
                lit.fillRect(x, y, 6, len);
                if (k === 0) { g.fillStyle = gr; g.globalAlpha = 0.5; g.fillRect(x, y, 6, len); g.globalAlpha = 1; }
            }
        });
    },
    snowpeaks(g, lit, W, H, rng, tone) {
        for (let i = 0; i < 8; i++) {
            const x = (i + rng() * 0.5) * W / 8, h = H * (0.24 + rng() * 0.32), w = h * (0.8 + rng() * 0.35);
            tiled(W, x, w, px => {
                polyFill(g, [[px - w, H + 2], [px, H - h], [px + w, H + 2]], tone);
                polyFill(g, [[px, H - h], [px + w, H + 2], [px + w * 0.2, H + 2]], 'rgba(3,15,35,0.25)');
                polyFill(g, [[px - w * 0.3, H - h * 0.7], [px, H - h], [px + w * 0.3, H - h * 0.7], [px + w * 0.13, H - h * 0.75], [px, H - h * 0.66], [px - w * 0.14, H - h * 0.76]], '#e0f2fe');
            });
        }
    },
    pines(g, lit, W, H, rng, tone) {
        smoothHills(g, W, H, rng, H * 0.025, H * 0.05, tone);
        for (let i = 0; i < 26; i++) {
            const x = (i + rng() * 0.8) * W / 26, h = H * (0.09 + rng() * 0.17), w = h * 0.3;
            const bulb = ['#fde047', '#fb7185', '#67e8f9'][i % 3];
            tiled(W, x, w, px => {
                for (let k = 0; k < 3; k++) {
                    const b = H - h * 0.24 * k - 4, ww = w * (1 - k * 0.22);
                    polyFill(g, [[px - ww, b], [px, b - h * 0.52], [px + ww, b]], tone);
                    polyFill(g, [[px - ww * 0.42, b - h * 0.3], [px, b - h * 0.52], [px + ww * 0.42, b - h * 0.3]], 'rgba(224,242,254,0.55)');
                    if (i % 4 === 0) discFill(lit, px + (k - 1) * w * 0.3, b - 7, 2.6, bulb);
                }
            });
        }
    },
    nebula(g, lit, W, H, rng, tone) {
        starField(g, W, H, rng, 190);
        starField(lit, W, H, rng, 40);
        const colors = ['#7c3aed', '#db2777', '#2563eb', '#0d9488'];
        for (let i = 0; i < 11; i++) { const x = rng() * W, y = rng() * H * 0.8, r = 60 + rng() * 150; tiled(W, x, r, px => softDisc(g, px, y, r, colors[i % 4], 0.17)); }
    },
    planets(g, lit, W, H, rng, tone, th) {
        const planet = (x, y, r, a, b, ring) => {
            softDisc(g, x, y, r * 2, a, 0.25);
            const gr = g.createLinearGradient(x - r, y - r, x + r, y + r);
            gr.addColorStop(0, a);
            gr.addColorStop(1, b);
            discFill(g, x, y, r, gr);
            g.save();
            g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
            g.fillStyle = 'rgba(255,255,255,0.12)';
            for (let k = -2; k < 3; k++) g.fillRect(x - r, y + k * r * 0.36, r * 2, r * 0.12);
            g.restore();
            if (ring) {
                g.strokeStyle = 'rgba(196,181,253,0.65)';
                g.lineWidth = 4;
                g.beginPath();
                g.ellipse(x, y, r * 1.8, r * 0.42, -0.35, -0.15, Math.PI + 0.15);
                g.stroke();
            }
        };
        planet(W * 0.22, H * 0.34, 46, '#a78bfa', '#1e1048', true);
        planet(W * 0.62, H * 0.18, 20, '#67e8f9', '#0b2a4a', false);
        planet(W * 0.84, H * 0.52, 30, '#fb7185', '#3b0a2a', false);
        ridgeLine(g, W, H, rng, 14, H * 0.03, H * 0.15, tone, 14);
    },
    asteroids(g, lit, W, H, rng, tone) {
        ridgeLine(g, W, H, rng, 22, H * 0.015, H * 0.09, tone, 12);
        for (let i = 0; i < 12; i++) {
            const x = (i + rng()) * W / 12, y = H * (0.45 + rng() * 0.35), r = 5 + rng() * 17;
            const pts = [];
            for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, rr = r * (0.65 + rng() * 0.45); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.8]); }
            tiled(W, x, r * 1.2, px => {
                polyFill(g, pts.map(([a, b]) => [px + a, y + b]), tone);
                discFill(g, px - r * 0.2, y - r * 0.2, r * 0.2, 'rgba(255,255,255,0.09)');
            });
        }
        for (let i = 0; i < 7; i++) { const x = rng() * W; discFill(lit, x, H - H * 0.04, 2.5, '#c4b5fd'); }
    },
    cavewall(g, lit, W, H, rng, tone, th) {
        for (let i = 0; i < 9; i++) { const x = rng() * W; tiled(W, x, 130, px => softDisc(g, px, H * (0.3 + rng() * 0.5), 130, i % 2 ? '#7c3aed' : th.glow, 0.11)); }
        ridgeLine(g, W, H, rng, 18, H * 0.2, H * 0.42, hexAlpha(tone, 0.7), 24);
        for (let i = 0; i < 22; i++) {
            const x = (i + rng()) * W / 22, h = H * (0.1 + rng() * 0.28), w = 14 + rng() * 26;
            tiled(W, x, w, px => polyFill(g, [[px - w, -2], [px + w, -2], [px + w * 0.12, h]], hexAlpha(tone, 0.8)));
        }
    },
    ridges(g, lit, W, H, rng, tone) {
        ridgeLine(g, W, H, rng, 16, H * 0.08, H * 0.28, tone, 30);
        for (let i = 0; i < 10; i++) {
            const x = (i + rng()) * W / 10, h = H * (0.08 + rng() * 0.2), w = 10 + rng() * 14;
            tiled(W, x, w, px => polyFill(g, [[px - w, -2], [px + w, -2], [px, h]], tone));
        }
    },
    crystals(g, lit, W, H, rng, tone) {
        ridgeLine(g, W, H, rng, 20, H * 0.025, H * 0.11, tone, 18);
        const colors = ['#34d399', '#a78bfa', '#22d3ee'];
        for (let i = 0; i < 9; i++) {
            const x = (i + rng() * 0.8) * W / 9, color = colors[i % 3], n = 2 + Math.floor(rng() * 3);
            const shards = Array.from({ length: n }, (_, k) => [(k - n / 2) * 11 + rng() * 6, H * (0.05 + rng() * 0.11), (rng() - 0.5) * 18]);
            tiled(W, x, 90, px => {
                softDisc(lit, px, H - H * 0.07, 62, color, 0.32);
                for (const [dx, h, lean] of shards) {
                    const pts = [[px + dx - 6, H], [px + dx + lean - 5, H - h * 0.8], [px + dx + lean, H - h], [px + dx + lean + 5, H - h * 0.78], [px + dx + 6, H]];
                    polyFill(g, pts, hexAlpha(color, 0.42));
                    polyFill(lit, [pts[1], pts[2], pts[3], [px + dx, H - 6]], hexAlpha(color, 0.75));
                }
            });
        }
    },
    sun(g, lit, W, H, rng) {
        starField(g, W, H * 0.35, rng, 45);
        const x = W * 0.6, y = H * 0.56, r = Math.min(120, H * 0.24);
        softDisc(g, x, y, r * 2.6, '#fb7185', 0.45);
        const [c, s] = sceneCanvas(r * 2, r * 2, 2);
        const gr = s.createLinearGradient(0, 0, 0, r * 2);
        gr.addColorStop(0, '#fff3a3');
        gr.addColorStop(0.55, '#ff9a4d');
        gr.addColorStop(1, '#ec4899');
        discFill(s, r, r, r, gr);
        s.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 7; i++) s.fillRect(0, r * (1.05 + i * 0.14), r * 2, 2 + i * 1.5);
        g.drawImage(c, x - r, y - r, r * 2, r * 2);
        softDisc(lit, x, y, r * 1.8, '#fbbf24', 0.35);
        for (let i = 0; i < 9; i++) { const cx = rng() * W, cy = H * (0.1 + rng() * 0.45), w = 50 + rng() * 110; g.fillStyle = 'rgba(255,190,150,0.2)'; tiled(W, cx, w, px => g.fillRect(px - w / 2, cy, w, 4)); }
    },
    dunes(g, lit, W, H, rng, tone) {
        ridgeLine(g, W, H, rng, 8, H * 0.08, H * 0.27, hexAlpha(tone, 0.85), 12);
        smoothHills(g, W, H, rng, H * 0.03, H * 0.07, tone);
    },
    palms(g, lit, W, H, rng, tone) {
        smoothHills(g, W, H, rng, H * 0.02, H * 0.035, tone);
        for (let i = 0; i < 7; i++) {
            const x = (i + rng() * 0.7) * W / 7, h = H * (0.16 + rng() * 0.16), lean = (rng() - 0.5) * 40;
            tiled(W, x, 90, px => {
                g.strokeStyle = tone;
                g.lineCap = 'round';
                g.lineWidth = 6;
                g.beginPath();
                g.moveTo(px, H);
                g.quadraticCurveTo(px + lean * 0.2, H - h * 0.6, px + lean, H - h);
                g.stroke();
                const tx = px + lean, ty = H - h;
                for (const [dx, dy] of [[-46, 12], [-34, -14], [-6, -27], [26, -19], [46, 5], [22, 20]]) {
                    g.beginPath();
                    g.moveTo(tx, ty);
                    g.quadraticCurveTo(tx + dx * 0.55, ty + dy - 15, tx + dx, ty + dy);
                    g.quadraticCurveTo(tx + dx * 0.5, ty + dy - 3, tx, ty + 4);
                    g.fillStyle = tone;
                    g.fill();
                }
                discFill(lit, tx, ty + 4, 3, '#fde68a');
            });
        }
    },
    rays(g, lit, W, H, rng) {
        for (let i = 0; i < 9; i++) {
            const x = (i + rng() * 0.6) * W / 9, w = 18 + rng() * 46;
            tiled(W, x, 220, px => {
                for (const [ctx2, a] of [[g, 0.09], [lit, 0.09]]) {
                    const gr = ctx2.createLinearGradient(0, 0, 0, H);
                    gr.addColorStop(0, `rgba(165,243,252,${a * 2})`);
                    gr.addColorStop(1, 'rgba(165,243,252,0)');
                    polyFill(ctx2, [[px, 0], [px + w, 0], [px + w - 120, H], [px - 150, H]], gr);
                }
            });
        }
    },
    reef(g, lit, W, H, rng, tone) {
        smoothHills(g, W, H, rng, H * 0.06, H * 0.13, tone);
        for (let i = 0; i < 6; i++) {
            const x = (i + rng()) * W / 6, y = H * (0.28 + rng() * 0.36), s = 0.6 + rng() * 0.8;
            tiled(W, x, 60, px => {
                for (let k = 0; k < 4; k++) {
                    const fx = px + (k % 2 ? 22 : -4) * s + k * 9, fy = y + (k - 1.5) * 12 * s;
                    g.beginPath(); g.ellipse(fx, fy, 9 * s, 4.2 * s, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(103,232,249,0.22)'; g.fill();
                    polyFill(g, [[fx - 8 * s, fy], [fx - 15 * s, fy - 5 * s], [fx - 15 * s, fy + 5 * s]], 'rgba(103,232,249,0.22)');
                }
            });
        }
    },
    seaweed(g, lit, W, H, rng, tone) {
        smoothHills(g, W, H, rng, H * 0.015, H * 0.03, tone);
        for (let i = 0; i < 34; i++) {
            const x = rng() * W, h = H * (0.05 + rng() * 0.2), ph = rng() * 6;
            tiled(W, x, 30, px => {
                g.strokeStyle = i % 3 ? tone : '#0f6b66';
                g.lineWidth = 3 + (i % 3);
                g.lineCap = 'round';
                g.beginPath();
                for (let k = 0; k <= 10; k++) {
                    const yy = H - h * k / 10, xx = px + Math.sin(k * 0.8 + ph) * 7 * (k / 10 + 0.2);
                    if (k) g.lineTo(xx, yy); else g.moveTo(xx, yy);
                }
                g.stroke();
                if (i % 4 === 0) discFill(lit, px + Math.sin(8 + ph) * 8, H - h, 3.5, i % 8 ? '#f472b6' : '#5eead4');
            });
        }
    },
    smoke(g, lit, W, H, rng) {
        for (let i = 0; i < 26; i++) {
            const x = rng() * W, y = rng() * H * 0.55, r = 30 + rng() * 80;
            tiled(W, x, r, px => softDisc(g, px, y, r, i % 3 ? '#180508' : '#7f1d1d', 0.4));
        }
        starField(lit, W, H * 0.7, rng, 20);
    },
    volcanoes(g, lit, W, H, rng, tone) {
        for (let i = 0; i < 5; i++) {
            const x = (i + 0.2 + rng() * 0.5) * W / 5, h = H * (0.24 + rng() * 0.26), w = h * 1.05, mouth = w * 0.14;
            const flows = [-0.5, 0.2, 0.7].map(k => [k * mouth, k * w * (0.25 + rng() * 0.4), 0.45 + rng() * 0.5]);
            tiled(W, x, w, px => {
                polyFill(g, [[px - w, H + 2], [px - mouth, H - h], [px, H - h + 7], [px + mouth, H - h], [px + w, H + 2]], tone);
                softDisc(lit, px, H - h, mouth * 4.5, '#f97316', 0.55);
                for (const [a, b, len] of flows) {
                    lit.strokeStyle = '#fb923c';
                    lit.lineWidth = 3;
                    lit.beginPath();
                    lit.moveTo(px + a, H - h + 4);
                    lit.quadraticCurveTo(px + a + b * 0.2, H - h * (1 - len * 0.5), px + a + b, H - h * (1 - len));
                    lit.stroke();
                    g.strokeStyle = 'rgba(234,88,12,0.6)';
                    g.lineWidth = 3;
                    g.beginPath();
                    g.moveTo(px + a, H - h + 4);
                    g.quadraticCurveTo(px + a + b * 0.2, H - h * (1 - len * 0.5), px + a + b, H - h * (1 - len));
                    g.stroke();
                }
            });
        }
    },
    rocks(g, lit, W, H, rng, tone) {
        ridgeLine(g, W, H, rng, 26, H * 0.025, H * 0.14, tone, 22);
        for (let i = 0; i < 12; i++) {
            const x = rng() * W, y = H - rng() * H * 0.03;
            tiled(W, x, 40, px => { softDisc(lit, px, y, 36, '#f97316', 0.4); lit.fillStyle = '#fdba74'; lit.fillRect(px - 11, y - 3, 22, 2.5); g.fillStyle = 'rgba(234,88,12,0.55)'; g.fillRect(px - 11, y - 3, 22, 2.5); });
        }
    },
    codeFar(g, lit, W, H, rng) { codeColumns(g, null, W, H, rng, 15, 10, 0.4); },
    codeNear(g, lit, W, H, rng) { codeColumns(g, lit, W, H, rng, 44, 14, 0.6); },
    servers(g, lit, W, H, rng, tone, th) { buildings(g, lit, W, H, rng, tone, H * 0.06, H * 0.25, [th.accent, '#a7f3d0'], false); },
    clouds(g, lit, W, H, rng) {
        for (let i = 0; i < 11; i++) {
            const x = (i + rng()) * W / 11, y = H * (0.08 + rng() * 0.45), r = 16 + rng() * 22;
            tiled(W, x, r * 3, px => cloudPuff(g, px, y, r, 'rgba(255,235,245,0.34)'));
        }
        starField(lit, W, H * 0.5, rng, 35);
    },
    hills(g, lit, W, H, rng, tone) {
        smoothHills(g, W, H, rng, H * 0.07, H * 0.19, tone);
        g.save();
        g.globalCompositeOperation = 'source-atop';
        g.strokeStyle = 'rgba(255,220,240,0.14)';
        g.lineWidth = 11;
        for (let x = -H; x < W + H; x += 40) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + H * 0.6, H * 0.4); g.stroke(); }
        g.restore();
    },
    sweets(g, lit, W, H, rng, tone) {
        smoothHills(g, W, H, rng, H * 0.02, H * 0.035, tone);
        const colors = ['#f472b6', '#60a5fa', '#fbbf24', '#34d399'];
        for (let i = 0; i < 12; i++) {
            const x = (i + rng() * 0.7) * W / 12, h = H * (0.09 + rng() * 0.15), r = 11 + rng() * 13, c = colors[i % 4];
            tiled(W, x, 50, px => {
                if (i % 3 === 2) {
                    g.lineCap = 'round';
                    const cane = () => { g.beginPath(); g.moveTo(px, H); g.lineTo(px, H - h); g.arc(px + 12, H - h, 12, Math.PI, 0); g.stroke(); };
                    g.strokeStyle = '#fce7f3'; g.lineWidth = 8; cane();
                    g.strokeStyle = '#e11d48'; g.setLineDash([7, 9]); cane(); g.setLineDash([]);
                } else {
                    g.fillStyle = '#fce7f3';
                    g.fillRect(px - 2, H - h, 4, h);
                    discFill(g, px, H - h - r * 0.8, r, c);
                    g.strokeStyle = 'rgba(255,255,255,0.7)';
                    g.lineWidth = 3;
                    g.beginPath();
                    for (let a = 0; a < 12; a += 0.4) { const rr = r * a / 13; const xx = px + Math.cos(a) * rr, yy = H - h - r * 0.8 + Math.sin(a) * rr; if (a) g.lineTo(xx, yy); else g.moveTo(xx, yy); }
                    g.stroke();
                    softDisc(lit, px, H - h - r * 0.8, r * 2.4, c, 0.35);
                }
            });
        }
    },
    thunderclouds(g, lit, W, H, rng) {
        for (let i = 0; i < 20; i++) {
            const x = (i + rng()) * W / 20, y = H * (0.04 + rng() * 0.27), r = 22 + rng() * 32;
            tiled(W, x, r * 3, px => {
                cloudPuff(g, px, y, r, i % 2 ? 'rgba(20,26,40,0.72)' : 'rgba(90,102,126,0.38)');
                if (i % 5 === 0) cloudPuff(lit, px, y + 6, r * 0.8, 'rgba(191,219,254,0.22)');
            });
        }
    },
    crags(g, lit, W, H, rng, tone) { ridgeLine(g, W, H, rng, 14, H * 0.08, H * 0.34, tone, 34); },
    pylons(g, lit, W, H, rng, tone) {
        ridgeLine(g, W, H, rng, 20, H * 0.02, H * 0.08, tone, 12);
        for (let i = 0; i < 5; i++) {
            const x = (i + 0.5) * W / 5, h = H * (0.2 + rng() * 0.1), w = 17;
            tiled(W, x, W / 5, px => {
                g.strokeStyle = tone;
                g.lineWidth = 3;
                g.beginPath();
                g.moveTo(px - w, H); g.lineTo(px - 3, H - h); g.lineTo(px + 3, H - h); g.lineTo(px + w, H);
                for (let k = 0; k < 5; k++) { const a = k / 5, b = (k + 1) / 5; g.moveTo(px - w * (1 - a), H - h * a); g.lineTo(px + w * (1 - b), H - h * b); }
                g.moveTo(px - 20, H - h * 0.86); g.lineTo(px + 20, H - h * 0.86);
                g.stroke();
                g.lineWidth = 1;
                g.beginPath();
                g.moveTo(px + 20, H - h * 0.86); g.quadraticCurveTo(px + W / 10, H - h * 0.55, px + W / 5 - 20, H - h * 0.86);
                g.stroke();
                discFill(lit, px, H - h - 3, 3, '#f87171');
            });
        }
    }
};

function codeColumns(g, lit, W, H, rng, count, size, alpha) {
    const glyphs = '01<>[]{}=+*#%&/\\|ABCDEF';
    g.font = `${size}px monospace`;
    if (lit) lit.font = g.font;
    for (let i = 0; i < count; i++) {
        const x = (i + rng() * 0.7) * (W - size) / count;
        const head = rng() * H, len = 6 + Math.floor(rng() * 16);
        for (let k = 0; k < len; k++) {
            const y = ((head - k * size * 1.1) % H + H) % H;
            const ch = glyphs[Math.floor(rng() * glyphs.length)];
            g.fillStyle = `rgba(74,222,128,${alpha * (1 - k / len)})`;
            g.fillText(ch, x, y);
            if (lit && k === 0) { lit.fillStyle = '#dcfce7'; lit.fillText(ch, x, y); }
        }
    }
}

// ---------- плитки земли ----------
// depth — высота плитки; ширина = 8 клеток, плитка прокручивается вместе с миром
function paintGround(theme, cell, depth, res) {
    const th = SCENE_THEMES[theme];
    const W = cell * 8;
    const [c, g] = sceneCanvas(W, depth, res);
    const rng = sceneRng(theme.length * 977 + theme.charCodeAt(0));
    const gr = g.createLinearGradient(0, 0, 0, depth);
    gr.addColorStop(0, th.soil[0]);
    gr.addColorStop(Math.min(1, cell * 4 / depth), th.soil[1]);
    gr.addColorStop(1, th.soil[1]);
    g.fillStyle = gr;
    g.fillRect(0, 0, W, depth);
    const rows = Math.ceil(depth / cell) + 1;
    const fade = row => Math.max(0.12, 1 - row * 0.27);
    const kind = th.ground;

    if (kind === 'grid') {
        for (let r = 0; r < rows; r++) {
            const s = cell * 2, y = r * s + 5;
            for (let i = 0; i < 4; i++) {
                const x = i * s;
                g.strokeStyle = hexAlpha(th.accent, 0.3 * fade(r));
                g.lineWidth = 2;
                g.strokeRect(x + 3, y + 2, s - 6, s - 6);
                g.strokeStyle = hexAlpha(th.glow, 0.22 * fade(r));
                g.strokeRect(x + s * 0.25, y + s * 0.25, s * 0.5 - 2, s * 0.5 - 2);
                g.fillStyle = `rgba(255,255,255,${0.035 * fade(r)})`;
                g.fillRect(x + 3, y + 2, s - 6, s * 0.28);
            }
        }
    } else if (kind === 'snow') {
        for (let r = 0; r < rows; r++) {
            for (let i = -1; i < 9; i++) {
                const x = (i + (r % 2) * 0.5) * cell * 1.6, y = r * cell + cell * 0.4;
                g.fillStyle = `rgba(186,230,253,${(0.05 + (i + 8) % 5 * 0.012) * fade(r) * 1.6})`;
                tiled(W, x, cell * 1.6, px => g.fillRect(px + 2, y + 2, cell * 1.6 - 4, cell - 4));
            }
        }
        g.fillStyle = '#e8f7ff';
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(W, 0);
        g.lineTo(W, cell * 0.3);
        for (let i = 16; i > 0; i--) { const x = i * W / 16; g.quadraticCurveTo(x - W / 32, cell * (0.34 + (i % 3) * 0.17), x - W / 16, cell * 0.3); }
        g.fill();
        g.fillStyle = 'rgba(125,211,252,0.45)';
        for (let i = 0; i < 26; i++) g.fillRect(rng() * (W - 4), rng() * cell * 0.22 + 3, 3, 2);
    } else if (kind === 'plate') {
        for (let r = 0; r < rows; r++) {
            for (let i = -1; i < 4; i++) {
                const w = cell * 2.666, x = (i + (r % 2) * 0.5) * w, y = r * cell * 1.2 + 4;
                tiled(W, x, w, px => {
                    g.strokeStyle = hexAlpha(th.accent, 0.32 * fade(r));
                    g.lineWidth = 1.5;
                    g.strokeRect(px + 2, y + 2, w - 4, cell * 1.2 - 4);
                    for (const [ax, ay] of [[8, 8], [w - 8, 8], [8, cell * 1.2 - 8], [w - 8, cell * 1.2 - 8]]) discFill(g, px + ax, y + ay, 1.8, hexAlpha('#e0e7ff', 0.4 * fade(r)));
                    g.fillStyle = hexAlpha(th.glow, 0.35 * fade(r));
                    g.fillRect(px + w * 0.3, y + cell * 0.55, w * 0.4, 3);
                });
            }
        }
    } else if (kind === 'rock' || kind === 'lava') {
        const lava = kind === 'lava';
        for (let i = 0; i < 70; i++) {
            const x = rng() * W, y = cell * 0.3 + rng() * Math.min(depth, cell * 5), r = cell * (0.2 + rng() * 0.55);
            const pts = Array.from({ length: 6 }, (_, k) => { const a = k / 6 * Math.PI * 2, rr = r * (0.6 + rng() * 0.5); return [Math.cos(a) * rr, Math.sin(a) * rr * 0.7]; });
            const f = fade(Math.floor(y / cell / 1.4));
            tiled(W, x, r * 1.2, px => {
                polyFill(g, pts.map(([a, b]) => [px + a, y + b]), `rgba(255,255,255,${(lava ? 0.025 : 0.055) * f})`);
                g.strokeStyle = lava ? `rgba(251,146,60,${0.55 * f * (i % 3 ? 0.25 : 1)})` : hexAlpha(i % 6 ? '#a78bfa' : '#34d399', 0.25 * f);
                g.lineWidth = lava && i % 3 === 0 ? 2.2 : 1;
                g.stroke();
            });
        }
        if (lava) {
            const lg = g.createLinearGradient(0, 0, 0, cell * 0.7);
            lg.addColorStop(0, 'rgba(253,186,116,0.9)');
            lg.addColorStop(0.3, 'rgba(234,88,12,0.55)');
            lg.addColorStop(1, 'rgba(127,29,29,0)');
            g.fillStyle = lg;
            g.fillRect(0, 0, W, cell * 0.7);
            for (let i = 0; i < 18; i++) discFill(g, 6 + rng() * (W - 12), 4 + rng() * cell * 0.24, 1.5 + rng() * 3, '#fde68a');
        } else {
            for (let i = 0; i < 9; i++) { const x = 10 + rng() * (W - 20), y = cell * (0.5 + rng() * 2.4); polyFill(g, [[x, y - 8], [x + 4, y], [x, y + 8], [x - 4, y]], hexAlpha(i % 2 ? '#34d399' : '#a78bfa', 0.8)); }
        }
    } else if (kind === 'dune' || kind === 'sand') {
        for (let r = 0; r < rows * 2; r++) {
            g.strokeStyle = hexAlpha(kind === 'dune' ? '#fdba74' : '#99f6e4', 0.2 * fade(r / 2.4));
            g.lineWidth = 2;
            g.beginPath();
            for (let x = 0; x <= W; x += 6) { const y = r * cell * 0.5 + 9 + Math.sin(x / W * Math.PI * 8 + r * 1.9) * cell * 0.09; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
            g.stroke();
        }
        for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.08 + rng() * 0.14})`; g.fillRect(rng() * (W - 3), 6 + rng() * cell * 3, 2, 2); }
        if (kind === 'sand') for (let i = 0; i < 7; i++) { const x = 20 + rng() * (W - 40), y = cell * (0.7 + rng() * 1.6); g.strokeStyle = 'rgba(251,207,232,0.4)'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x, y + 7); g.lineTo(x + (k - 1.5) * 6, y - 4); g.stroke(); } }
    } else if (kind === 'circuit') {
        g.lineWidth = 2;
        for (let i = 0; i < 34; i++) {
            let x = Math.floor(rng() * 16) * W / 16, y = 8 + Math.floor(rng() * 8) * cell * 0.5;
            const f = fade(y / cell / 1.5);
            const len = (1 + Math.floor(rng() * 4)) * cell * 0.5, drop = (rng() > 0.5 ? 1 : -1) * cell * 0.5;
            tiled(W, x, len + cell, px => {
                g.strokeStyle = hexAlpha('#4ade80', 0.45 * f);
                g.beginPath(); g.moveTo(px, y); g.lineTo(px + len, y); g.lineTo(px + len + cell * 0.4, y + drop); g.stroke();
                discFill(g, px, y, 3, hexAlpha('#bbf7d0', 0.65 * f));
                g.strokeRect(px + len + cell * 0.4 - 3, y + drop - 3, 6, 6);
            });
        }
    } else if (kind === 'candy') {
        g.fillStyle = 'rgba(255,255,255,0.07)';
        for (let x = -depth; x < W + cell * 2; x += cell * 2) polyFill(g, [[x, 0], [x + cell, 0], [x + cell + depth, depth], [x + depth, depth]], 'rgba(255,255,255,0.07)');
        g.fillStyle = '#fbcfe8';
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(W, 0);
        g.lineTo(W, cell * 0.34);
        for (let i = 16; i > 0; i--) { const x = i * W / 16; g.quadraticCurveTo(x - W / 32, cell * (i % 2 ? 0.85 : 0.55), x - W / 16, cell * 0.34); }
        g.fill();
        const colors = ['#e11d48', '#2563eb', '#f59e0b', '#059669'];
        for (let i = 0; i < 40; i++) { g.save(); g.translate(6 + rng() * (W - 12), 7 + rng() * cell * 0.24); g.rotate(rng() * 3); g.fillStyle = colors[i % 4]; g.fillRect(-4, -1.5, 8, 3); g.restore(); }
    } else { // wet
        for (let r = 0; r < rows; r++) {
            for (let i = 0; i < 8; i++) {
                const x = i * cell, y = r * cell;
                g.fillStyle = `rgba(148,163,184,${((i * 7 + r * 3) % 5) * 0.022 * fade(r)})`;
                g.fillRect(x + 1, y + 6, cell - 2, cell - 2);
            }
        }
        for (let i = 0; i < 22; i++) { const x = rng() * (W - 50), y = 6 + rng() * cell * 2.2; g.fillStyle = `rgba(191,219,254,${0.08 + rng() * 0.2})`; g.fillRect(x, y, 14 + rng() * 34, 2); }
    }
    return c;
}

// ---------- сборка и кэш ----------
const sceneCache = new Map();
const LAYER_W = 1280;
const LAYER_SPEED = [0.06, 0.16, 0.34];

function getScene(theme, W, H, cell, groundY) {
    const res = Math.min(1.5, window.devicePixelRatio || 1);
    const key = `${theme}:${W}x${H}:${cell}:${res}`;
    let scene = sceneCache.get(key);
    if (scene) return scene;
    // Держим только пару последних тем: холсты занимают заметную память на телефоне
    while (sceneCache.size >= 3) sceneCache.delete(sceneCache.keys().next().value);
    const th = SCENE_THEMES[theme];

    const sky = [th.sky, th.alt].map(stops => {
        const [c, g] = sceneCanvas(W, H, 1);
        const gr = g.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, stops[0]);
        gr.addColorStop(0.45, stops[1]);
        gr.addColorStop(Math.min(0.95, groundY / H), stops[2]);
        gr.addColorStop(1, stops[1]);
        g.fillStyle = gr;
        g.fillRect(0, 0, W, H);
        const vg = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.8);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(1, 'rgba(0,0,0,0.42)');
        g.fillStyle = vg;
        g.fillRect(0, 0, W, H);
        return c;
    });

    // Высота рельефа зависит от высоты земли на экране, поэтому на телефоне горы не закрывают всё
    const relief = Math.min(groundY, Math.max(260, Math.min(620, groundY)));
    const pad = Math.ceil(cell * 5);
    const layers = th.layers.map((name, i) => {
        const falling = name.startsWith('code');
        const height = falling ? H : relief + pad;
        const [c, g] = sceneCanvas(LAYER_W, height, res);
        const [lc, lg] = sceneCanvas(LAYER_W, height, res);
        const rng = sceneRng(name.length * 7919 + name.charCodeAt(1) * 131 + i * 17 + theme.length);
        LAYER_PAINTERS[name](g, lg, LAYER_W, falling ? H : relief, rng, th.tones[i], th);
        if (!falling && i > 0) {
            g.fillStyle = th.tones[i];
            g.fillRect(0, relief, LAYER_W, pad);
        }
        return { img: c, lit: lc, height, base: relief, speed: LAYER_SPEED[i], vert: [0.12, 0.3, 0.55][i], fall: falling ? (name === 'codeFar' ? 38 : 85) : 0 };
    });

    const depth = Math.ceil(H - groundY + cell * 5);
    scene = { theme, th, sky, layers, depth, ground: paintGround(theme, cell, depth, Math.min(2, window.devicePixelRatio || 1)), cell };
    sceneCache.set(key, scene);
    return scene;
}

// view: { W, H, groundY, scroll (px мира), camY (px), time, pulse, mix, accent, tint, noSnow, noBackground }
function drawBackdrop(g, scene, view) {
    const { W, H, groundY } = view;
    if (view.noBackground) {
        g.fillStyle = '#050816';
        g.fillRect(0, 0, W, H);
        return;
    }
    g.drawImage(scene.sky[0], 0, 0, W, H);
    if (view.mix > 0.01) {
        g.globalAlpha = view.mix;
        g.drawImage(scene.sky[1], 0, 0, W, H);
        g.globalAlpha = 1;
    }
    if (view.tint) {
        g.globalAlpha = 0.13;
        g.fillStyle = view.tint;
        g.fillRect(0, 0, W, H);
        g.globalAlpha = 1;
    }
    // Мягкое свечение у горизонта вспыхивает в такт
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.1 + 0.24 * view.pulse;
    const gw = Math.max(W, 500) * (1.25 + 0.15 * view.pulse), gh = H * 0.62;
    g.drawImage(glowSprite(scene.th.glow), W * 0.55 - gw / 2, groundY + view.camY * 0.3 - gh * 0.55, gw, gh);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;

    for (const layer of scene.layers) {
        const shift = ((view.scroll * layer.speed) % LAYER_W + LAYER_W) % LAYER_W;
        const lift = layer.fall ? 0 : Math.round(groundY + view.camY * layer.vert - layer.base + view.pulse * layer.speed * 5);
        const fallY = layer.fall ? (view.time * layer.fall) % layer.height : 0;
        const litAlpha = 0.3 + 0.7 * view.pulse;
        for (let x = -shift; x < W; x += LAYER_W) {
            if (layer.fall) {
                for (const y of [fallY - layer.height, fallY]) {
                    g.drawImage(layer.img, x, y, LAYER_W, layer.height);
                    g.globalAlpha = litAlpha;
                    g.drawImage(layer.lit, x, y, LAYER_W, layer.height);
                    g.globalAlpha = 1;
                }
            } else {
                g.drawImage(layer.img, x, lift, LAYER_W, layer.height);
                g.globalAlpha = litAlpha;
                g.drawImage(layer.lit, x, lift, LAYER_W, layer.height);
                g.globalAlpha = 1;
            }
        }
    }
}

// Погода и частицы воздуха: положение — функция времени, состояние не хранится
const AMBIENT_SEEDS = (() => {
    const r = sceneRng(4242);
    return Array.from({ length: 90 }, () => [r(), r(), r(), r()]);
})();

function drawAmbient(g, scene, view) {
    if (view.noBackground) return;
    const { W, H, time, scroll } = view;
    const kind = scene.th.ambient;
    const wrap = (v, m) => ((v % m) + m) % m;
    const count = Math.min(AMBIENT_SEEDS.length, Math.round(24 + W * H / 22000));

    if (kind === 'snow') {
        if (view.noSnow) return;
        g.fillStyle = 'rgba(255,255,255,0.7)';
        g.beginPath();
        for (const sf of snowflakes) {
            const x = wrap(sf.x - scroll * 0.1, W), y = sf.y % H;
            g.moveTo(x + sf.r * 0.8, y);
            g.arc(x, y, sf.r * 0.8, 0, Math.PI * 2);
        }
        g.fill();
        return;
    }
    if (kind === 'rain') {
        g.strokeStyle = 'rgba(186,210,255,0.38)';
        g.lineWidth = 1.4;
        g.beginPath();
        for (let i = 0; i < count; i++) {
            const [a, b, c] = AMBIENT_SEEDS[i];
            const y = wrap(b * H + time * (650 + c * 350), H);
            const x = wrap(a * W - time * 170 - scroll * 0.3 - y * 0.22, W);
            g.moveTo(x, y);
            g.lineTo(x - 5, y + 17);
        }
        g.stroke();
        // Молния: редкая, по расписанию
        const strike = Math.floor(time / 4.3), t = time - strike * 4.3;
        if (!view.noFlash && t < 0.32) {
            const x = W * AMBIENT_SEEDS[strike % 80][0];
            g.globalAlpha = (1 - t / 0.32) * (t > 0.09 && t < 0.15 ? 0.2 : 1);
            g.strokeStyle = '#e0e7ff';
            g.lineWidth = 2.5;
            g.beginPath();
            g.moveTo(x, 0);
            for (let k = 1; k <= 8; k++) g.lineTo(x + (AMBIENT_SEEDS[(strike + k) % 80][1] - 0.5) * 70, k * view.groundY * 0.075);
            g.stroke();
            g.fillStyle = 'rgba(199,210,254,0.16)';
            g.fillRect(0, 0, W, H);
            g.globalAlpha = 1;
        }
        return;
    }
    if (kind === 'bubbles') {
        g.strokeStyle = 'rgba(207,250,254,0.5)';
        g.lineWidth = 1.3;
        g.beginPath();
        for (let i = 0; i < count * 0.6; i++) {
            const [a, b, c] = AMBIENT_SEEDS[i];
            const y = H - wrap(b * H + time * (28 + c * 60), H);
            const x = wrap(a * W - scroll * 0.2 + Math.sin(time * 2 + i) * 7, W);
            const r = 1.5 + c * 4.5;
            g.moveTo(x + r, y);
            g.arc(x, y, r, 0, Math.PI * 2);
        }
        g.stroke();
        return;
    }
    if (kind === 'confetti') {
        const colors = ['#fde68a', '#a5f3fc', '#fbcfe8', '#bbf7d0'];
        for (let i = 0; i < count * 0.55; i++) {
            const [a, b, c] = AMBIENT_SEEDS[i];
            const y = wrap(b * H + time * (22 + c * 40), H);
            const x = wrap(a * W - scroll * 0.18 + Math.sin(time * 1.5 + i) * 14, W);
            g.fillStyle = colors[i % 4];
            g.fillRect(x, y, 6 * Math.abs(Math.sin(time * 3 + i)) + 1, 3);
        }
        return;
    }
    // Светящиеся точки: звёзды, искры, угли, светлячки
    g.globalCompositeOperation = 'lighter';
    const color = kind === 'embers' ? '#fb923c' : kind === 'fireflies' ? '#fde68a' : kind === 'stars' ? '#e0e7ff' : scene.th.accent;
    const sprite = glowSprite(color);
    const n = Math.round(count * (kind === 'embers' ? 0.8 : 0.45));
    for (let i = 0; i < n; i++) {
        const [a, b, c, d] = AMBIENT_SEEDS[i];
        const rise = kind === 'embers' ? 35 + c * 90 : kind === 'stars' ? 0 : 6 + c * 14;
        const drift = kind === 'stars' ? scroll * 0.04 : scroll * (0.12 + c * 0.2);
        const x = wrap(a * W - drift + Math.sin(time * (0.7 + d) + i) * (kind === 'stars' ? 0 : 16), W);
        const y = H - wrap(b * H + time * rise, H);
        const size = (kind === 'stars' ? 5 : 7) + d * 9;
        g.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(time * (1 + c * 2) + i)) * (0.7 + 0.3 * view.pulse);
        g.drawImage(sprite, x - size / 2, y - size / 2, size, size);
    }
    if (kind === 'stars') {
        const k = Math.floor(time / 3.1), t = (time - k * 3.1) / 0.7;
        if (t < 1) {
            const x = AMBIENT_SEEDS[k % 80][0] * W + t * 260, y = AMBIENT_SEEDS[k % 80][1] * H * 0.45 + t * 110;
            g.globalAlpha = 1 - t;
            g.strokeStyle = '#e0e7ff';
            g.lineWidth = 2;
            g.beginPath(); g.moveTo(x, y); g.lineTo(x - 60, y - 25); g.stroke();
        }
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
}

// Земля рисуется внутри мировой системы координат; margin закрывает края при тряске и зуме
function drawGroundStrip(g, scene, { W, groundY, camPx, accent, pulse, margin = 120 }) {
    const tileW = scene.cell * 8;
    const shift = ((camPx % tileW) + tileW) % tileW;
    for (let x = -shift - Math.ceil(margin / tileW) * tileW; x < W + margin; x += tileW) g.drawImage(scene.ground, x, groundY, tileW + 0.6, scene.depth);
    drawEdge(g, W, groundY, accent, pulse, 1, margin);
}

function drawCeilingStrip(g, scene, { W, ceilY, camPx, accent, pulse, margin = 120 }) {
    const tileW = scene.cell * 8;
    const shift = ((camPx % tileW) + tileW) % tileW;
    const thick = Math.min(scene.depth, scene.cell * 2.6);
    const srcH = scene.ground.height * thick / scene.depth;
    if (ceilY > thick - margin) {
        g.fillStyle = 'rgba(2,4,14,0.55)';
        g.fillRect(-margin, ceilY - thick - 4 * scene.cell, W + margin * 2, 4 * scene.cell);
    }
    g.save();
    g.translate(0, ceilY);
    g.scale(1, -1);
    for (let x = -shift - Math.ceil(margin / tileW) * tileW; x < W + margin; x += tileW) g.drawImage(scene.ground, 0, 0, scene.ground.width, srcH, x, 0, tileW + 0.6, thick);
    g.restore();
    drawEdge(g, W, ceilY, accent, pulse, -1, margin);
}

function drawEdge(g, W, y, accent, pulse, dir, margin) {
    g.globalCompositeOperation = 'lighter';
    const h = 16 + pulse * 22;
    g.globalAlpha = 0.35 + 0.4 * pulse;
    g.drawImage(glowSprite(accent), -margin - W * 0.3, y - h / 2, W * 1.6 + margin * 2, h);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = accent;
    g.fillRect(-margin, y - 1.5, W + margin * 2, 3);
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.fillRect(-margin, dir > 0 ? y - 0.5 : y - 0.7, W + margin * 2, 1.2);
}
