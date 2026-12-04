'use strict';
// =========================================================
// УРОВНИ СООБЩЕСТВА: список из репозитория, ссылки на уровни, отправка на модерацию
// =========================================================
const ISSUE_URL_LIMIT = 7000;

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function difficultyForStars(stars) {
    if (stars >= 10) return 'Extreme Demon';
    if (stars >= 8) return 'Insane';
    if (stars >= 5) return 'Hard';
    if (stars >= 2) return 'Easy';
    return 'Без оценки';
}

async function loadCommunityLevels() {
    try {
        const res = await fetch('community.json', { cache: 'no-cache' });
        if (!res.ok) throw new Error(res.status);
        communityLevels = (await res.json()).flatMap(raw => {
            try {
                const stars = [2, 5, 8, 10].includes(raw.stars) ? raw.stars : 0;
                return [{
                    ...LevelFormat.validate(raw),
                    id: `community_${Number(raw.id)}`,
                    author: LevelFormat.cleanName(raw.author),
                    stars, diff: difficultyForStars(stars), rewarded: stars > 0
                }];
            } catch (e) { return []; }
        });
    } catch (e) {
        communityLevels = [];
    }
    if (!document.getElementById('creativeHubScreen').classList.contains('hidden')) renderHubSubTab();
}

function renderCommunityList() {
    const list = document.getElementById('communityList');
    if (!list) return;
    const q = (document.getElementById('communitySearchInput')?.value || '').trim().toLowerCase();
    const found = communityLevels.filter(l => !q || `${l.name} ${l.author} ${l.diff}`.toLowerCase().includes(q));
    if (!found.length) {
        list.innerHTML = `<p class="text-xs text-slate-400">${communityLevels.length ? 'Ничего не найдено.' : 'Пока нет одобренных уровней. Создай свой в Редакторе и нажми «Поделиться»!'}</p>`;
        return;
    }
    list.innerHTML = found.map(l => `
        <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 mb-2">
            ${faceSvg(faceKey(l))}
            <div class="flex-1 min-w-0">
                <div class="font-bold text-xs text-white">${escapeHtml(l.name)} <span class="text-cyan-400">by ${escapeHtml(l.author)}</span></div>
                <div class="flex flex-wrap items-center gap-x-2 text-[11px] text-amber-300"><span>${l.diff} • ${l.stars} ${icon('star')}</span>${coinSlots(l)}${bestLabel(l)}</div>
            </div>
            <button data-click="startLevelById" data-args="${l.id}" class="px-3 py-1 rounded-lg bg-cyan-500 text-slate-950 font-black text-xs">Играть</button>
        </div>
    `).join('');
}

async function openPublishModal(level) {
    let code;
    try { code = await LevelFormat.encode(level); }
    catch (e) { return showToast(`Ошибка: ${e.message}`); }
    // В приложении адрес окна свой, поэтому ссылка ведёт на сайт игры
    const [owner, name] = REPO.split('/');
    const site = location.protocol === 'neondash:' ? `https://${owner.toLowerCase()}.github.io/${name}/` : `${location.origin}${location.pathname}`;
    const link = `${site}#level=${code}`;
    document.getElementById('publishLinkInput').value = link;
    const base = `https://github.com/${REPO}/issues/new?template=level.yml&title=${encodeURIComponent(`Уровень: ${level.name}`)}`;
    const full = `${base}&code=${code}`;
    const issue = document.getElementById('publishIssueLink');
    issue.href = full.length <= ISSUE_URL_LIMIT ? full : base;
    issue.dataset.code = full.length <= ISSUE_URL_LIMIT ? '' : code;
    document.getElementById('publishModal').classList.remove('hidden');
}

async function copyText(text, okMessage) {
    try {
        await navigator.clipboard.writeText(text);
        showToast(okMessage);
    } catch (e) {
        document.getElementById('publishLinkInput').select();
        showToast('Выдели ссылку и скопируй вручную');
    }
}

function copyLevelLink() {
    copyText(document.getElementById('publishLinkInput').value, 'Ссылка скопирована');
}

// Большой уровень не помещается в адрес: кладём код в буфер, игрок вставляет его в форму
document.getElementById('publishIssueLink').addEventListener('click', (e) => {
    const code = e.currentTarget.dataset.code;
    if (code) copyText(code, 'Код уровня скопирован: вставь его в поле на GitHub');
});

async function openSharedLevel() {
    const match = location.hash.match(/^#level=([\w.-]+)$/);
    if (!match) return;
    // Ссылка остаётся в адресе, пока уровень открыт: после перезагрузки он не пропадёт
    try {
        const level = await LevelFormat.decode(match[1]);
        launchLevel({ ...level, id: 'shared', diff: 'По ссылке', stars: 0 });
    } catch (e) {
        history.replaceState(null, '', location.pathname + location.search);
        showToast('Ссылка на уровень повреждена');
    }
}
window.addEventListener('hashchange', openSharedLevel);
