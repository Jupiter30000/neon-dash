'use strict';
// =========================================================
// 7. НАВИГАЦИЯ ПО ЭКРАНАМ И ИНТЕРФЕЙСЫ
// =========================================================
function hideAllScreens() {
    setPaused(false);
    ['mainMenu', 'levelsScreen', 'garageScreen', 'creativeHubScreen', 'editorScreen', 'playingHud'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });
}

function goToMenu() {
    gameState = 'MENU';
    activeLevel = null;
    player = null;
    releaseAllInput();
    hideAllScreens();
    document.getElementById('mainMenu').classList.remove('hidden');
    document.getElementById('hudBackBtn').textContent = '🏠 Меню';
    document.getElementById('hudBackBtn').classList.add('hidden');
}

function openLevelsScreen() {
    gameState = 'MENU';
    hideAllScreens();
    document.getElementById('levelsScreen').classList.remove('hidden');
    document.getElementById('hudBackBtn').classList.remove('hidden');
    renderOfficialLevels();
}

function setOfficialTab(tab) {
    currentOfficialTab = tab;
    selectedDemonRank = null;
    ['xmas', 'all', 'easy', 'hard', 'demon'].forEach(t => {
        const btn = document.getElementById(`tab-${t}`);
        if (btn) btn.className = t === tab
            ? 'px-3 py-1.5 rounded-xl bg-cyan-600 text-white text-xs font-bold'
            : 'px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold';
    });
    renderOfficialLevels();
}

function renderOfficialLevels() {
    const grid = document.getElementById('officialLevelsGrid');
    if (!grid) return;
    const q = (document.getElementById('officialSearchInput')?.value || '').trim().toLowerCase();
    const filtered = officialLevels.filter(l => {
        if (selectedDemonRank && l.demonRank !== selectedDemonRank) return false;
        if (!selectedDemonRank) {
            if (currentOfficialTab === 'xmas' && !l.isXmas) return false;
            if (currentOfficialTab === 'easy' && l.tier !== 'easy') return false;
            if (currentOfficialTab === 'hard' && l.tier !== 'hard') return false;
            if (currentOfficialTab === 'demon' && l.tier !== 'demon') return false;
        }
        if (q && !l.name.toLowerCase().includes(q) && !l.diff.toLowerCase().includes(q)) return false;
        return true;
    });

    grid.innerHTML = filtered.map(l => {
        const done = userStats.completedIds.includes(l.id);
        return `
            <div class="p-3.5 rounded-2xl bg-slate-900/90 border ${l.isXmas ? 'border-sky-400/50' : 'border-slate-800'} flex items-center justify-between gap-2">
                <div>
                    <div class="font-bold text-sm text-white">${l.isXmas ? '🎄 ' : ''}${l.num}. ${escapeHtml(l.name)} ${done ? '✅' : ''}</div>
                    <div class="text-xs text-cyan-300 mt-0.5">${l.diff} • ${l.stars} ⭐</div>
                </div>
                <button data-click="startLevelById" data-args="${l.id}" class="neon-btn px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 text-slate-950 font-black text-xs">
                    ▶ Играть
                </button>
            </div>
        `;
    }).join('') || '<p class="col-span-full text-xs text-slate-400">Ничего не найдено.</p>';
}

function openDemonFilterModal() {
    const grid = document.getElementById('demonFilterGrid');
    grid.innerHTML = DEMON_RANKS.map(rank => `
        <button data-click="selectDemonRank" data-args="${rank}" class="p-2 rounded-xl bg-amber-900/70 hover:bg-amber-700 border border-amber-400/40 flex flex-col items-center text-center">
            <span class="text-xl">👹</span>
            <span class="text-[10px] font-bold text-amber-100 leading-tight mt-1">${rank}</span>
        </button>
    `).join('');
    document.getElementById('demonFilterModal').classList.remove('hidden');
}

function selectDemonRank(rank) {
    selectedDemonRank = rank;
    closeDemonFilterModal();
    renderOfficialLevels();
}

function closeDemonFilterModal() {
    document.getElementById('demonFilterModal').classList.add('hidden');
}

// CREATOR HUB (МЕНЮ GD)
function openCreativeHub() {
    gameState = 'MENU';
    hideAllScreens();
    document.getElementById('creativeHubScreen').classList.remove('hidden');
    document.getElementById('hudBackBtn').classList.remove('hidden');
    renderHubSubTab();
}

function setHubSubTab(tab) {
    hubSubTab = tab;
    renderHubSubTab();
}

function playDailyOrWeekly(kind) {
    const day = Math.floor(Date.now() / 86400000);
    const demons = officialLevels.filter(l => l.tier === 'demon');
    const lvl = kind === 'daily' ? officialLevels[day % officialLevels.length] : demons[Math.floor(day / 7) % demons.length];
    if (lvl) launchLevel(lvl);
}

const MAP_PACKS = [
    { id: 'mp_1', name: 'Winter Alpha Pack', levels: ['xmas_1', 'xmas_2'], reward: 2 },
    { id: 'mp_2', name: 'Neona Core Pack', levels: ['off_6', 'off_7'], reward: 3 },
    { id: 'mp_3', name: 'Demon Gauntlet', levels: ['xmas_5', 'off_10'], reward: 5 }
];

function levelName(id) {
    const l = officialLevels.find(x => x.id === id);
    return l ? l.name : id;
}

function renderHubSubTab() {
    const box = document.getElementById('hubDynamicContent');
    if (!box) return;
    if (hubSubTab === 'mappacks' || hubSubTab === 'gauntlets') {
        box.innerHTML = `<h3 class="font-bold text-sm text-amber-300 mb-3">🗂️ MAP PACKS & GAUNTLETS (Награда: Золотые 🪙 Монеты)</h3>` +
            MAP_PACKS.map(p => {
                const claimed = userStats.claimedMapPacks.includes(p.id);
                const done = p.levels.filter(id => userStats.completedIds.includes(id)).length;
                const ready = done === p.levels.length;
                return `
                    <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 mb-2">
                        <div>
                            <div class="font-bold text-xs text-white">${p.name} (${done}/${p.levels.length})</div>
                            <div class="text-[11px] text-slate-400">${p.levels.map(id => escapeHtml(levelName(id))).join(' + ')} • +${p.reward} 🪙</div>
                        </div>
                        <button data-click="claimMapPack" data-args="${p.id}" class="px-3 py-1.5 rounded-xl ${!claimed && ready ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-800 text-slate-500'} text-xs">
                            ${claimed ? '✔ Получено' : ready ? `Забрать +${p.reward} 🪙` : '🔒 Пройди уровни'}
                        </button>
                    </div>
                `;
            }).join('');
    } else if (hubSubTab === 'saved') {
        box.innerHTML = `<h3 class="font-bold text-sm text-cyan-300 mb-3">📂 МОИ СОХРАНЁННЫЕ УРОВНИ (${savedCustomLevels.length})</h3>` +
            (savedCustomLevels.length === 0 ? `<p class="text-xs text-slate-400">Пока пусто. Создай уровень в Редакторе!</p>` :
            savedCustomLevels.map(l => `
                <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 mb-2">
                    <span class="font-bold text-xs">${escapeHtml(l.name)} (${l.objects.length} obj)</span>
                    <div class="flex flex-wrap gap-2">
                        <button data-click="startLevelById" data-args="${l.id}" class="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-xs">▶</button>
                        <button data-click="editSavedById" data-args="${l.id}" class="px-2.5 py-1 rounded-lg bg-slate-800 text-xs font-bold">✏️</button>
                        <button data-click="publishSavedById" data-args="${l.id}" class="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-xs">🚀 Поделиться</button>
                        <button data-click="deleteSavedById" data-args="${l.id}" class="px-2.5 py-1 rounded-lg bg-rose-900/70 text-xs font-bold">🗑️</button>
                    </div>
                </div>
            `).join(''));
    } else if (hubSubTab === 'scores') {
        const total = officialLevels.filter(l => userStats.completedIds.includes(l.id)).length;
        box.innerHTML = `<h3 class="font-bold text-sm text-amber-300 mb-3">🏆 ТВОИ РЕЗУЛЬТАТЫ</h3>
            <p class="text-xs">Пройдено официальных уровней: <b>${total} / ${officialLevels.length}</b><br>Звёзды: <b>${userStats.stars} ⭐</b></p>`;
    } else if (hubSubTab === 'quests') {
        box.innerHTML = `<h3 class="font-bold text-sm text-amber-300 mb-3">📜 КВЕСТЫ</h3><p class="text-xs text-slate-400">Проходи уровни из Map Packs и забирай ежедневные сундуки.</p>`;
    } else {
        box.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 class="font-bold text-sm text-lime-300">🌐 УРОВНИ СООБЩЕСТВА (${communityLevels.length})</h3>
                <input id="communitySearchInput" data-input="renderCommunityList" type="text" placeholder="🔍 Поиск..." class="px-3 py-1 rounded-xl bg-slate-950 border border-slate-700 text-xs">
            </div>
            <div id="communityList"></div>`;
        renderCommunityList();
    }
}

function claimMapPack(id) {
    const pack = MAP_PACKS.find(p => p.id === id);
    if (!pack || userStats.claimedMapPacks.includes(id)) return;
    if (!pack.levels.every(l => userStats.completedIds.includes(l))) return showToast('Сначала пройди все уровни пака');
    userStats.claimedMapPacks.push(id);
    userStats.goldCoins += pack.reward;
    saveAllData();
    updateHudCounters();
    renderHubSubTab();
    showToast(`Получено +${pack.reward} 🪙 Золотых монет!`);
}
