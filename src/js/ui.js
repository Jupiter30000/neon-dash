'use strict';
// =========================================================
// 7. НАВИГАЦИЯ ПО ЭКРАНАМ И ИНТЕРФЕЙСЫ
// =========================================================
function hideAllScreens() {
    setPaused(false);
    ['mainMenu', 'levelsScreen', 'garageScreen', 'creativeHubScreen', 'periodScreen', 'editorScreen', 'playingHud'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });
}

function goToMenu() {
    recordRunProgress();
    gameState = 'MENU';
    activeLevel = null;
    player = null;
    releaseAllInput();
    hideAllScreens();
    document.getElementById('mainMenu').classList.remove('hidden');
    document.getElementById('hudBackBtn').innerHTML = `${icon('home')} Меню`;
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

    grid.innerHTML = filtered.map(levelCard).join('') || '<p class="col-span-full text-xs text-slate-400">Ничего не найдено.</p>';
    renderLevelsSummary();
}

// Три ячейки секретных монет: заполнены те, что уже сохранены
function coinSlots(level) {
    const count = levelCoinObjects(level).length;
    if (!count || !level.rewarded) return '';
    const saved = savedCoins(level.id);
    const slots = Array.from({ length: count }, (_, i) => icon(saved.includes(i) ? 'secret' : 'secretEmpty')).join('');
    return `<span class="coin-slots" title="Секретные монеты: ${saved.filter(i => i < count).length} из ${count}">${slots}</span>`;
}

function bestLabel(level) {
    if (!level.rewarded) return '';
    const best = levelBestOf(level.id);
    if (best >= 100) return `<span class="text-emerald-400">${icon('check')} Пройден</span>`;
    return best ? `<span class="text-slate-300">Рекорд ${best}%</span>` : '';
}

function levelCard(l) {
    const best = levelBestOf(l.id);
    return `
        <div class="level-card p-3 rounded-2xl bg-slate-900/90 border ${l.isXmas ? 'border-sky-400/50' : 'border-slate-800'} flex items-center gap-2.5">
            ${faceSvg(faceKey(l), 'face-lg')}
            <div class="flex-1 min-w-0">
                <div class="font-bold text-sm text-white">${l.isXmas ? `<span class="text-sky-300">${icon('snow')}</span> ` : ''}${l.num}. ${escapeHtml(l.name)}</div>
                <div class="text-xs text-cyan-300 mt-0.5">${l.diff} • ${l.stars} <span class="text-yellow-300">${icon('star')}</span></div>
                <div class="flex flex-wrap items-center gap-x-2 text-[11px] mt-0.5">${coinSlots(l)}${bestLabel(l)}</div>
                <div class="best-bar"><div style="width:${best}%"></div></div>
            </div>
            <button data-click="startLevelById" data-args="${l.id}" aria-label="Играть: ${escapeHtml(l.name)}" class="neon-btn px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 text-slate-950 font-black text-xs whitespace-nowrap">
                ${icon('play')} Играть
            </button>
        </div>
    `;
}

function renderLevelsSummary() {
    const box = document.getElementById('levelsSummary');
    if (!box) return;
    const coins = coinTotals(officialLevels);
    const done = officialLevels.filter(l => userStats.completedIds.includes(l.id)).length;
    box.innerHTML = `<span>${icon('check')} Пройдено ${done} / ${officialLevels.length}</span><span>${icon('secret')} Секретные монеты ${coins.have} / ${coins.total}</span>`;
}

function openDemonFilterModal() {
    const grid = document.getElementById('demonFilterGrid');
    grid.innerHTML = DEMON_RANKS.map((rank, i) => `
        <button data-click="selectDemonRank" data-args="${rank}" class="p-2 rounded-xl bg-amber-900/70 hover:bg-amber-700 border border-amber-400/40 flex flex-col items-center text-center">
            ${faceSvg('demon', 'face-lg', `hsl(${(i * 37) % 360} 80% 58%)`)}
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

// =========================================================
// DAILY И WEEKLY: собственные уровни с ротацией
// =========================================================
let periodKind = 'daily';
let periodShownKey = null;

const PERIOD_TITLES = {
    daily: { title: 'DAILY: УРОВЕНЬ ДНЯ', next: 'Новый уровень через', done: 'Награда за сегодня получена' },
    weekly: { title: 'WEEKLY: УРОВЕНЬ НЕДЕЛИ', next: 'Новый уровень недели через', done: 'Награда за эту неделю получена' }
};

function playDailyOrWeekly(kind) {
    periodKind = kind === 'weekly' ? 'weekly' : 'daily';
    gameState = 'MENU';
    hideAllScreens();
    document.getElementById('periodScreen').classList.remove('hidden');
    document.getElementById('hudBackBtn').classList.remove('hidden');
    renderPeriodScreen();
}

function renderPeriodScreen() {
    const box = document.getElementById('periodContent');
    if (!box) return;
    const info = periodInfo(periodKind);
    const text = PERIOD_TITLES[periodKind];
    const claimed = periodClaimed(periodKind, info.key);
    const l = info.level;
    periodShownKey = info.key;
    document.getElementById('periodTitle').textContent = text.title;
    ['daily', 'weekly'].forEach(k => {
        document.getElementById(`periodTab-${k}`).className = k === periodKind
            ? 'px-4 py-1.5 rounded-xl bg-cyan-600 text-white text-xs font-bold'
            : 'px-4 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold';
    });
    box.innerHTML = `
        ${l ? `
        <div class="p-4 rounded-2xl bg-slate-900 border border-lime-400/40 flex items-center gap-3 text-left">
            ${faceSvg(faceKey(l), 'face-xl')}
            <div class="flex-1 min-w-0">
                <div class="font-display text-lg font-black text-white">${escapeHtml(l.name)}</div>
                <div class="text-xs text-cyan-300">${escapeHtml(l.diff)} • ${l.stars} <span class="text-yellow-300">${icon('star')}</span></div>
                <div class="flex flex-wrap items-center gap-x-2 text-xs mt-1">${coinSlots(l)}${bestLabel(l)}</div>
            </div>
        </div>
        <div class="p-3 rounded-2xl bg-slate-900 border border-slate-800">
            <div class="text-xs font-bold text-slate-300 mb-1.5">${claimed ? `<span class="text-emerald-400">${icon('check')} ${text.done}</span>` : 'Награда за прохождение (один раз за период)'}</div>
            <div class="flex flex-wrap justify-center gap-2 ${claimed ? 'opacity-40' : ''}">${rewardHtml(PERIOD_REWARDS[periodKind])}</div>
        </div>
        <button data-click="startPeriodLevel" class="neon-btn py-3 rounded-2xl bg-gradient-to-r from-lime-400 to-emerald-500 text-slate-950 font-black text-sm">
            ${icon('play')} ${claimed ? 'Сыграть ещё раз' : 'Играть'}
        </button>` : '<p class="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-sm text-slate-300">Уровень для этого раздела пока не добавлен.</p>'}
        <div class="text-xs text-slate-400">${text.next}</div>
        <div id="periodCountdown" class="font-display text-3xl font-black text-amber-300 tabular-nums">${formatCountdown(info.endsAt - Date.now())}</div>
        ${info.next ? `<div class="text-[11px] text-slate-500">Следующий: ${escapeHtml(info.next.name)}</div>` : ''}
    `;
}

function startPeriodLevel() {
    const info = periodInfo(periodKind);
    if (info.level) launchLevel({ ...info.level, periodKey: info.key });
}

function updatePeriodCountdown() {
    const el = document.getElementById('periodCountdown');
    if (!el || document.getElementById('periodScreen').classList.contains('hidden')) return;
    const info = periodInfo(periodKind);
    if (info.key !== periodShownKey) renderPeriodScreen();
    else el.textContent = formatCountdown(info.endsAt - Date.now());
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

function hubTitle(iconName, text, color) {
    return `<h3 class="font-bold text-sm ${color} mb-3">${icon(iconName)} ${text}</h3>`;
}

function renderHubSubTab() {
    const box = document.getElementById('hubDynamicContent');
    if (!box) return;
    if (hubSubTab === 'mappacks' || hubSubTab === 'gauntlets') {
        box.innerHTML = hubTitle('pack', 'MAP PACKS И GAUNTLETS (награда: золотые монеты)', 'text-amber-300') +
            MAP_PACKS.map(p => {
                const claimed = userStats.claimedMapPacks.includes(p.id);
                const done = p.levels.filter(id => userStats.completedIds.includes(id)).length;
                const ready = done === p.levels.length;
                return `
                    <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 mb-2">
                        <div>
                            <div class="font-bold text-xs text-white">${p.name} (${done}/${p.levels.length})</div>
                            <div class="text-[11px] text-slate-400">${p.levels.map(id => escapeHtml(levelName(id))).join(' + ')} • +${p.reward} ${icon('gold')}</div>
                        </div>
                        <button data-click="claimMapPack" data-args="${p.id}" class="px-3 py-1.5 rounded-xl ${!claimed && ready ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-800 text-slate-500'} text-xs">
                            ${claimed ? `${icon('check')} Получено` : ready ? `Забрать +${p.reward} ${icon('gold')}` : `${icon('lock')} Пройди уровни`}
                        </button>
                    </div>
                `;
            }).join('');
    } else if (hubSubTab === 'saved') {
        box.innerHTML = hubTitle('folder', `МОИ СОХРАНЁННЫЕ УРОВНИ (${savedCustomLevels.length})`, 'text-cyan-300') +
            (savedCustomLevels.length === 0 ? `<p class="text-xs text-slate-400">Пока пусто. Создай уровень в Редакторе!</p>` :
            savedCustomLevels.map(l => `
                <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 mb-2">
                    <span class="font-bold text-xs">${escapeHtml(l.name)} (${l.objects.length} obj)</span>
                    <div class="flex flex-wrap gap-2">
                        <button data-click="startLevelById" data-args="${l.id}" aria-label="Играть" class="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-xs">${icon('play')}</button>
                        <button data-click="editSavedById" data-args="${l.id}" aria-label="Редактировать" class="px-2.5 py-1 rounded-lg bg-slate-800 text-xs font-bold">${icon('edit')}</button>
                        <button data-click="publishSavedById" data-args="${l.id}" class="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-xs">${icon('share')} Поделиться</button>
                        <button data-click="deleteSavedById" data-args="${l.id}" aria-label="Удалить" class="px-2.5 py-1 rounded-lg bg-rose-900/70 text-xs font-bold">${icon('trash')}</button>
                    </div>
                </div>
            `).join(''));
    } else if (hubSubTab === 'scores') {
        box.innerHTML = renderScores();
    } else if (hubSubTab === 'quests') {
        box.innerHTML = renderQuests();
    } else {
        box.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                ${hubTitle('globe', `УРОВНИ СООБЩЕСТВА (${communityLevels.length})`, 'text-lime-300')}
                <input id="communitySearchInput" data-input="renderCommunityList" type="text" placeholder="Поиск..." class="px-3 py-1 rounded-xl bg-slate-950 border border-slate-700 text-xs">
            </div>
            <div id="communityList"></div>`;
        renderCommunityList();
    }
}

function renderScores() {
    const done = userStats.completedIds;
    const tile = (iconName, label, value) => `<div class="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
        <div class="text-[11px] text-slate-400">${icon(iconName)} ${label}</div><div class="font-display text-lg font-black text-white">${value}</div></div>`;
    const coins = coinTotals(officialLevels);
    const tiers = [['easy', 'Easy / Normal'], ['hard', 'Hard / Insane'], ['demon', 'Demons']].map(([tier, label]) => {
        const all = officialLevels.filter(l => l.tier === tier);
        const n = all.filter(l => done.includes(l.id)).length;
        return `<div class="mb-2"><div class="flex justify-between text-[11px] text-slate-300"><span>${label}</span><span>${n} / ${all.length}</span></div>
            <div class="best-bar"><div style="width:${all.length ? (n / all.length) * 100 : 0}%"></div></div></div>`;
    }).join('');
    const known = [...officialLevels, ...communityLevels, ...(typeof WEEKLY_LEVELS === 'undefined' ? [] : WEEKLY_LEVELS)];
    const records = known.filter(l => userStats.levelBest[l.id] > 0)
        .sort((a, b) => userStats.levelBest[b.id] - userStats.levelBest[a.id]).slice(0, 8);
    return hubTitle('trophy', 'ТВОИ РЕЗУЛЬТАТЫ', 'text-amber-300') +
        `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
            ${tile('check', 'Официальных пройдено', `${officialLevels.filter(l => done.includes(l.id)).length} / ${officialLevels.length}`)}
            ${tile('star', 'Звёзды', userStats.stars)}
            ${tile('secret', 'Секретные монеты', `${coins.have} / ${coins.total}`)}
            ${tile('orb', 'Сферы', userStats.orbs)}
            ${tile('gold', 'Золото', userStats.goldCoins)}
            ${tile('chest', 'Открыто сундуков', userStats.chestsOpened)}
            ${tile('calendar', 'Наград Daily', userStats.periodWins.daily || 0)}
            ${tile('crown', 'Наград Weekly', userStats.periodWins.weekly || 0)}
        </div>
        ${tiers}
        <div class="text-xs font-bold text-cyan-300 mt-3 mb-1.5">Лучшие результаты</div>
        ${records.map(l => `<div class="flex items-center gap-2 p-2 rounded-xl bg-slate-950 border border-slate-800 mb-1.5 text-xs">
            ${faceSvg(faceKey(l))}<span class="flex-1 min-w-0">${escapeHtml(l.name)}</span>${coinSlots(l)}<b class="${levelBestOf(l.id) >= 100 ? 'text-emerald-400' : 'text-amber-300'}">${levelBestOf(l.id)}%</b>
        </div>`).join('') || '<p class="text-xs text-slate-400">Рекордов пока нет: начни любой уровень.</p>'}`;
}

function renderQuests() {
    return hubTitle('scroll', 'КВЕСТЫ', 'text-amber-300') + QUESTS.map(q => {
        const value = Math.min(q.goal, q.value());
        const claimed = userStats.claimedQuests.includes(q.id);
        const ready = value >= q.goal;
        return `<div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center gap-2 mb-2">
            <div class="flex-1 min-w-[10rem]">
                <div class="font-bold text-xs text-white">${q.name} <span class="text-slate-400 font-normal">${q.text}</span></div>
                <div class="best-bar"><div style="width:${(value / q.goal) * 100}%"></div></div>
                <div class="flex flex-wrap items-center gap-2 text-[11px] text-slate-300 mt-1"><span>${value} / ${q.goal}</span>${rewardHtml(q.reward)}</div>
            </div>
            <button data-click="claimQuest" data-args="${q.id}" class="px-3 py-1.5 rounded-xl ${!claimed && ready ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-800 text-slate-500'} text-xs">
                ${claimed ? `${icon('check')} Получено` : ready ? 'Забрать' : `${icon('lock')} В процессе`}
            </button>
        </div>`;
    }).join('');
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
    showToast(`Получено +${pack.reward} золота`);
}

// Другая вкладка изменила сохранение: перерисовываем открытый экран
function refreshEconomyViews() {
    const visible = id => !document.getElementById(id).classList.contains('hidden');
    if (visible('levelsScreen')) renderOfficialLevels();
    if (visible('creativeHubScreen')) renderHubSubTab();
    if (visible('periodScreen')) renderPeriodScreen();
}
