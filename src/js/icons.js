'use strict';
// =========================================================
// ЗНАЧКИ: встроенный SVG вместо эмодзи. В разметке: <span data-icon="star"></span>
// =========================================================
const ICON_PATHS = {
    star: '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.900 3.100 1.2-6.5L2.500 9.400l6.600-.9z"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
    restart: '<path d="M12 5V1.500L6.500 6 12 10.500V7a5 5 0 11-5 5H5a7 7 0 107-7z"/>',
    home: '<path d="M12 3l9 8h-2.500v9h-5v-6h-3v6h-5v-9H3z"/>',
    sound: '<path d="M3 9h4l5-5v16l-5-5H3zM15 8.500a5 5 0 010 7v-2a3 3 0 000-3zM15 4a8.500 8.500 0 010 16v-2.100a6.500 6.500 0 000-11.800z"/>',
    bolt: '<path d="M14 2L4 14h6l-1 8 11-13h-7z"/>',
    bot: '<path d="M11 2h2v4h5a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2h5zM8 10v3h3v-3zm5 0v3h3v-3zm-5 6v2h8v-2z" fill-rule="evenodd"/>',
    palette: '<path d="M12 3a9 9 0 100 18c1.500 0 2-1 2-2s-.8-1.400-.8-2.300c0-.9.7-1.700 1.8-1.700H18a3 3 0 003-3c0-5-4-9-9-9zM7 13a1.500 1.500 0 110-3 1.500 1.500 0 010 3zm2.500-4.500a1.500 1.500 0 110-3 1.500 1.500 0 010 3zm5 0a1.500 1.500 0 110-3 1.500 1.500 0 010 3zM17.500 12a1.500 1.500 0 110-3 1.500 1.500 0 010 3z" fill-rule="evenodd"/>',
    arrow: '<path d="M3 9.500h9V4l9 8-9 8v-5.500H3z"/>',
    note: '<path d="M9 4l11-2v14a3.200 3.200 0 11-2-3V7l-7 1.300V18a3.200 3.200 0 11-2-3z"/>',
    chest: '<path d="M3 10a6 5 0 016-5h6a6 5 0 016 5v1H3zM3 12.500h7V15h4v-2.500h7V20H3z"/>',
    book: '<path d="M3 4h6a3 3 0 013 2 3 3 0 013-2h6v15h-6a3 3 0 00-3 2 3 3 0 00-3-2H3zm2 2v11h4c.7 0 1.400.2 2 .5V7.500C10.600 6.600 10 6 9 6z" fill-rule="evenodd"/>',
    search: '<path d="M10 3a7 7 0 015.600 11.200l5.600 5.600-2.400 2.400-5.600-5.600A7 7 0 1110 3zm0 3a4 4 0 100 8 4 4 0 000-8z" fill-rule="evenodd"/>',
    folder: '<path d="M3 5h6l2 2.500h10V19H3z"/>',
    trophy: '<path d="M7 3h10v2h4v3a4 4 0 01-4.300 4A5 5 0 0113 14.900V18h4v3H7v-3h4v-3.100A5 5 0 017.300 12 4 4 0 013 8V5h4zM5 7v1a2 2 0 002 2V7zm12 0v3a2 2 0 002-2V7z" fill-rule="evenodd"/>',
    scroll: '<path d="M6 3h12v18H6zm3 4v2h6V7zm0 4v2h6v-2zm0 4v2h4v-2z" fill-rule="evenodd"/>',
    calendar: '<path d="M7 2h2v3h6V2h2v3h4v16H3V5h4zM5 10v9h14v-9zm3 2h4v4H8z" fill-rule="evenodd"/>',
    crown: '<path d="M3 7l4.500 4L12 4l4.500 7L21 7l-2 12H5z"/>',
    flame: '<path d="M13 2c1 4 6 6 6 12a7 7 0 01-14 0c0-3 1.500-5 3-6 0 2 1 3 2 3 2-3 1-6 3-9z"/>',
    pillars: '<path d="M12 2l10 5v2H2V7zM4 10h3v8H4zm6.500 0h3v8h-3zM17 10h3v8h-3zM2 19h20v3H2z"/>',
    pack: '<path d="M12 3l10 5-10 5L2 8zM4.500 11.500L12 15.300l7.500-3.800L22 13l-10 5-10-5zM4.500 16L12 19.800l7.500-3.800L22 17.500l-10 5-10-5z"/>',
    cart: '<path d="M2 3h4l1 3h15l-3 9H9l.5 2H19v2H8L4.500 5H2zm7 17a1.800 1.800 0 110 3.600 1.800 1.800 0 010-3.600zm9 0a1.800 1.800 0 110 3.600 1.800 1.800 0 010-3.600z"/>',
    tools: '<path d="M14.500 3a5.500 5.500 0 00-5 7.500L3 17l4 4 6.500-6.500A5.500 5.500 0 0021 8l-3.500 3.500-4-1-1-4L16 3z"/>',
    check: '<path d="M9.500 18.500L3 12l2.500-2.500 4 4L18.500 4.500 21 7z"/>',
    lock: '<path d="M12 2a5 5 0 015 5v3h2v11H5V10h2V7a5 5 0 015-5zm0 2.500A2.500 2.500 0 009.500 7v3h5V7A2.500 2.500 0 0012 4.500z" fill-rule="evenodd"/>',
    close: '<path d="M5.500 3L12 9.500 18.500 3 21 5.500 14.500 12l6.500 6.500-2.500 2.500-6.500-6.500L5.500 21 3 18.500 9.500 12 3 5.500z"/>',
    user: '<path d="M12 3a4.500 4.500 0 110 9 4.500 4.500 0 010-9zm0 11c5 0 9 2.500 9 6v1H3v-1c0-3.500 4-6 9-6z"/>',
    link: '<path d="M8 7h3v2.500H8a2.500 2.500 0 000 5h3V17H8A5 5 0 018 7zm5 0h3a5 5 0 010 10h-3v-2.500h3a2.500 2.500 0 000-5h-3zM8 11h8v2H8z"/>',
    share: '<path d="M12 2l6 6.500h-4V16h-4V8.500H6zM4 14h3v5h10v-5h3v8H4z"/>',
    save: '<path d="M4 3h13l3 3v15H4zm3 2v5h9V5zm5 8a3 3 0 100 6 3 3 0 000-6z" fill-rule="evenodd"/>',
    edit: '<path d="M16 3l5 5L9 20l-6 1 1-6z"/>',
    trash: '<path d="M9 2h6l1 2h5v3H3V4h5zM5 9h14l-1 13H6z"/>',
    brush: '<path d="M19 2l3 3-9 10-4-4zM7.500 13l3.500 3.500c0 3-3 5-9 4.500 3-2 1-8 5.500-8z"/>',
    spray: '<path d="M8 9h8v13H8zm2-5h4v4h-4zM17 3h2v2h-2zm3 3h2v2h-2zm0-6h2v2h-2z"/>',
    square: '<path d="M4 4h16v16H4zm3 3v10h10V7z" fill-rule="evenodd"/>',
    circle: '<path d="M12 3a9 9 0 110 18 9 9 0 010-18zm0 3a6 6 0 100 12 6 6 0 000-12z" fill-rule="evenodd"/>',
    eraser: '<path d="M14 3l8 8-9 9H8l-6-6zM6.500 14l3.500 3.500h2l2-2L9 10.500z" fill-rule="evenodd"/>',
    snow: '<path d="M11 2h2v6l4.500-3 1.200 1.700L14 10l5 2-5 2 4.700 3.300-1.200 1.700-4.500-3v6h-2v-6l-4.500 3-1.200-1.700L10 14l-5-2 5-2-4.700-3.300L6.500 5 11 8z"/>',
    clock: '<path d="M12 2a10 10 0 110 20 10 10 0 010-20zm-1.200 4v7l5.500 3.300 1.200-2-4.300-2.500V6z" fill-rule="evenodd"/>',
    globe: '<path d="M12 2a10 10 0 110 20 10 10 0 010-20zM4.300 11h3.200c.1-2 .5-3.700 1.100-5A8 8 0 004.300 11zm5.200 0h5c-.2-3.800-1.600-6.500-2.500-6.500S9.700 7.200 9.500 11zm7 0h3.200a8 8 0 00-4.300-5c.6 1.300 1 3 1.1 5zm3.2 2h-3.200c-.1 2-.5 3.700-1.100 5a8 8 0 004.3-5zm-5.2 0h-5c.2 3.800 1.6 6.500 2.500 6.500s2.300-2.7 2.500-6.5zm-7 0H4.3a8 8 0 004.3 5c-.6-1.3-1-3-1.100-5z" fill-rule="evenodd"/>'
};

// Валюты цветные сами по себе: их должно быть видно на любом фоне
const CURRENCY_ART = {
    gold: '<circle cx="12" cy="12" r="10" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.500"/><circle cx="12" cy="12" r="6" fill="none" stroke="#b45309" stroke-width="1.800"/><path d="M12 8.500v7" stroke="#b45309" stroke-width="2"/>',
    silver: '<circle cx="12" cy="12" r="10" fill="#cbd5e1" stroke="#f8fafc" stroke-width="1.500"/><circle cx="12" cy="12" r="6" fill="none" stroke="#475569" stroke-width="1.800"/><path d="M12 8.500v7" stroke="#475569" stroke-width="2"/>',
    orb: '<circle cx="12" cy="12" r="11" fill="#22d3ee" opacity="0.28"/><circle cx="12" cy="12" r="7.500" fill="#22d3ee" stroke="#ecfeff" stroke-width="1.500"/><circle cx="9.500" cy="9.500" r="2.200" fill="#fff"/>',
    secret: '<circle cx="12" cy="12" r="10" fill="#facc15" stroke="#fff7cc" stroke-width="1.500"/><path d="M12 6l1.8 3.900 4.200.5-3.100 2.900.8 4.200-3.700-2.100-3.700 2.100.8-4.200L6 10.400l4.200-.5z" fill="#a16207"/>',
    secretEmpty: '<circle cx="12" cy="12" r="9.500" fill="#0f172a" stroke="#64748b" stroke-width="1.800" stroke-dasharray="3 2.400"/>'
};

function icon(name, cls = '') {
    const art = CURRENCY_ART[name];
    return `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${art || ICON_PATHS[name] || ''}</svg>`;
}

// Сложность уровня: цвет и выражение лица
const FACES = {
    na: { color: '#94a3b8', mouth: 'M8 16h8', label: 'Без оценки' },
    easy: { color: '#4ade80', mouth: 'M7.500 14q4.500 5 9 0', label: 'Easy' },
    normal: { color: '#38bdf8', mouth: 'M8 15q4 3 8 0', label: 'Normal' },
    hard: { color: '#facc15', mouth: 'M8 16h8', label: 'Hard' },
    harder: { color: '#fb923c', mouth: 'M8 17q4-3 8 0', label: 'Harder', brows: true },
    insane: { color: '#e879f9', mouth: 'M7.500 17.500q4.500-6 9 0z', label: 'Insane', brows: true },
    demon: { color: '#ef4444', mouth: 'M7 15l2.500 2.500L12 15l2.500 2.500L17 15', label: 'Demon', brows: true, horns: true }
};

function faceKey(level) {
    const diff = String(level.diff || '');
    if (level.tier === 'demon' || /demon|final boss/i.test(diff)) return 'demon';
    const key = diff.toLowerCase();
    if (key !== 'na' && FACES[key]) return key;
    const stars = level.stars || 0;
    if (stars >= 10) return 'demon';
    if (stars >= 8) return 'insane';
    if (stars >= 6) return 'harder';
    if (stars >= 4) return 'hard';
    if (stars >= 3) return 'normal';
    return stars > 0 ? 'easy' : 'na';
}

function faceSvg(key, cls = '', color = '') {
    const f = FACES[key] || FACES.na;
    const fill = color || f.color;
    const horns = f.horns ? `<path d="M4.500 9L3 1.500 10 5zM19.500 9L21 1.500 14 5z" fill="${fill}" stroke="#fff" stroke-width="0.800"/>` : '';
    const brows = f.brows ? '<path d="M6.500 8l4 2M17.500 8l-4 2" stroke="#0f172a" stroke-width="1.600" fill="none"/>' : '';
    return `<svg class="face ${cls}" viewBox="0 0 24 24" role="img" aria-label="${f.label}">${horns}<circle cx="12" cy="13" r="10" fill="${fill}" stroke="#fff" stroke-width="1"/>${brows}<circle cx="8.800" cy="11.300" r="1.500" fill="#0f172a"/><circle cx="15.200" cy="11.300" r="1.500" fill="#0f172a"/><path d="${f.mouth}" stroke="#0f172a" stroke-width="1.700" fill="none" stroke-linejoin="round"/></svg>`;
}

function chestSvg(kind) {
    const gold = kind === 'gold';
    const body = gold ? '#d97706' : '#64748b';
    const lid = gold ? '#f59e0b' : '#94a3b8';
    const trim = gold ? '#fde68a' : '#e2e8f0';
    return `<svg class="chest-art" viewBox="0 0 120 100" aria-hidden="true">
        <g class="chest-glow"><path d="M60 52L14 4h18zM60 52L52 0h16zM60 52L106 4H88z" fill="${gold ? '#fde047' : '#a5f3fc'}"/></g>
        <rect x="18" y="50" width="84" height="40" rx="5" fill="${body}" stroke="${trim}" stroke-width="3"/>
        <path d="M34 50v40M86 50v40" stroke="${trim}" stroke-width="5"/>
        <g class="chest-lid">
            <path d="M18 52V42c0-14 12-20 24-20h36c12 0 24 6 24 20v10z" fill="${lid}" stroke="${trim}" stroke-width="3"/>
            <path d="M34 24v28M86 24v28" stroke="${trim}" stroke-width="5"/>
            ${gold ? `<path d="M46 20l5-12 9 8 9-8 5 12z" fill="#fde047" stroke="${trim}" stroke-width="2"/>` : ''}
        </g>
        <rect x="51" y="46" width="18" height="20" rx="3" fill="${trim}"/>
        <circle cx="60" cy="54" r="3.500" fill="#0f172a"/><path d="M60 55v7" stroke="#0f172a" stroke-width="2.500"/>
    </svg>`;
}

function hydrateIcons(root) {
    root.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
}

// Скрипты стоят в конце body, разметка уже разобрана
if (typeof document !== 'undefined' && document.querySelectorAll) hydrateIcons(document);
