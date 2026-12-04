import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = n => fs.readFileSync(new URL(`../src/${n}`, import.meta.url), 'utf8');

// Свежая игра без браузера: значки, состояние и экономика
function load(stored = {}, weekly = []) {
    const store = new Map(Object.entries(stored).map(([k, v]) => [k, JSON.stringify(v)]));
    const el = () => ({ getContext: () => ({ setTransform() {} }), classList: { add() {}, remove() {}, contains: () => true }, style: {} });
    const context = vm.createContext({
        document: { getElementById: id => (/canvas/i.test(id) ? el() : null) },
        window: { innerWidth: 800, innerHeight: 600, addEventListener() {} },
        localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
        setTimeout, clearTimeout,
        LevelFormat: { validate: l => l },
        WEEKLY_LEVELS: weekly
    });
    const code = ['js/icons.js', 'js/state.js', 'js/rewards.js'].map(f => read(f).replace("'use strict';", '')).join('\n');
    vm.runInContext(`${code}
        loadAllData();
        globalThis.api = { stats: () => userStats, CHESTS, PERIOD_REWARDS, chestRemaining, openChest, formatCountdown,
            applyCompletion, recordProgress, orbsForBest, periodInfo, periodClaimed, levelCoinObjects, coinTotals, rewardText };`, context);
    return { ...context.api, store };
}

const plain = v => JSON.parse(JSON.stringify(v));
const level = (extra = {}) => ({
    id: 'off_1', stars: 5, rewarded: true, length: 100,
    objects: [{ x: 50, y: 1, type: 'coin' }, { x: 10, y: 1, type: 'coin' }, { x: 80, y: 1, type: 'coin' }, { x: 20, y: 0, type: 'spike' }],
    ...extra
});

test('старое сохранение загружается, новые поля получают значения по умолчанию', () => {
    const g = load({ nd22_stats: { nickname: 'Old', goldCoins: 77, completedIds: ['off_6'], chestDays: { gold: '2026-01-01' } } });
    const s = g.stats();
    assert.equal(s.goldCoins, 77);
    assert.equal(s.orbs, 0);
    assert.equal(s.selectedSpiderSkin, 'spider_classic');
    assert.deepEqual(plain(s.levelCoins), {});
    assert.equal(g.chestRemaining('gold'), 0);
    // За уже пройденный уровень сферы задним числом не начисляются
    assert.equal(g.recordProgress(level({ id: 'off_6' }), 90), 0);
});

test('мусор в экономических полях отбрасывается', () => {
    const s = load({ nd22_stats: { orbs: -5, chestOpenedAt: { gold: 'x' }, levelCoins: { a: [0, 0, 2, 9, 'q'], b: 5 }, levelBest: [1], periodClaims: { daily: 'no' } } }).stats();
    assert.equal(s.orbs, 0);
    assert.deepEqual(plain(s.chestOpenedAt), {});
    assert.deepEqual(plain(s.levelCoins), { a: [0, 2] });
    assert.deepEqual(plain(s.levelBest), {});
    assert.deepEqual(plain(s.periodClaims), {});
});

test('сундук: перерыв, сохранение между перезагрузками, золотой заметно богаче', () => {
    const g = load();
    const now = 1_000_000_000;
    const gold = g.openChest('gold', now, () => 0);
    const silver = g.openChest('silver', now, () => 0.999);
    assert.ok(gold.gold >= 25 && gold.gold > silver.gold * 5);
    assert.equal(g.openChest('gold', now + 1000), null);
    const reloaded = load({ nd22_stats: JSON.parse(g.store.get('nd22_stats')) });
    assert.equal(reloaded.chestRemaining('gold', now + 60000), g.CHESTS.gold.cooldown - 60000);
    assert.equal(reloaded.chestRemaining('gold', now + g.CHESTS.gold.cooldown), 0);
    assert.ok(reloaded.openChest('gold', now + g.CHESTS.gold.cooldown));
});

test('перевод часов назад не запирает сундук дольше одного перерыва', () => {
    const g = load();
    g.openChest('gold', 5_000_000_000);
    const earlier = 1_000_000_000;
    assert.equal(g.chestRemaining('gold', earlier), g.CHESTS.gold.cooldown);
    assert.equal(g.chestRemaining('gold', earlier + g.CHESTS.gold.cooldown), 0);
});

test('таймер показывает часы, минуты и секунды', () => {
    const { formatCountdown } = load();
    assert.equal(formatCountdown(15 * 60000), '00:15:00');
    assert.equal(formatCountdown(1), '00:00:01');
    assert.equal(formatCountdown(0), '00:00:00');
    assert.equal(formatCountdown((2 * 86400 + 3661) * 1000), '2д 01:01:01');
});

test('сферы за рекорд начисляются только за улучшение, сумма равна запасу уровня', () => {
    const g = load();
    const l = level({ objects: [] });
    const a = g.recordProgress(l, 40);
    assert.equal(g.recordProgress(l, 30), 0);
    const b = g.recordProgress(l, 80);
    const result = g.applyCompletion(l, false);
    assert.equal(a + b + result.reward.orbs, g.orbsForBest(5, 100));
    assert.equal(g.stats().orbs, g.orbsForBest(5, 100));
});

test('секретные монеты сохраняются по порядку x и не оплачиваются повторно; читы ничего не дают', () => {
    const g = load();
    const l = level();
    l.objects[0].used = true; // x = 50, второй по счёту
    assert.equal(g.applyCompletion(l, true).reward.gold, 0);
    assert.deepEqual(plain(g.stats().levelCoins), {});
    assert.deepEqual(plain(g.applyCompletion(l, false).newCoins), [1]);
    const again = g.applyCompletion(l, false);
    assert.deepEqual(plain(again.reward), { gold: 0, silver: 0, orbs: 0 });
    l.objects[1].used = true; // x = 10
    assert.deepEqual(plain(g.applyCompletion(l, false).newCoins), [0]);
    assert.deepEqual(plain(g.stats().levelCoins.off_1), [0, 1]);
    assert.deepEqual(plain(g.coinTotals([l])), { have: 2, total: 3 });
});

test('уровень без оценки не приносит наград', () => {
    const g = load();
    const l = level({ rewarded: false });
    l.objects[0].used = true;
    g.applyCompletion(l, false);
    assert.equal(g.stats().orbs, 0);
    assert.deepEqual(plain(g.stats().completedIds), []);
});

test('Daily и Weekly: ротация своих уровней и одна награда за период', () => {
    const weekly = ['daily_1', 'daily_2', 'weekly_1', 'weekly_2'].map(id => level({ id, kind: id.split('_')[0] }));
    const g = load({}, weekly);
    const monday = new Date(2026, 11, 7, 12).getTime();
    const day = g.periodInfo('daily', monday);
    const nextDay = g.periodInfo('daily', day.endsAt);
    assert.equal(nextDay.key, day.key + 1);
    assert.notEqual(nextDay.level.id, day.level.id);
    assert.equal(day.endsAt, new Date(2026, 11, 8).getTime());
    const week = g.periodInfo('weekly', monday);
    assert.equal(week.endsAt, new Date(2026, 11, 14).getTime());
    assert.equal(g.periodInfo('weekly', week.endsAt - 1).key, week.key);
    assert.equal(g.periodInfo('weekly', week.endsAt).key, week.key + 1);

    const run = { ...week.level, periodKey: week.key };
    assert.ok(g.applyCompletion(run, false, monday).period);
    assert.equal(g.applyCompletion(run, false, monday).period, null);
    assert.ok(g.applyCompletion({ ...run, periodKey: week.key + 2 }, false, monday).period, 'тот же уровень в новом периоде');
    assert.equal(g.stats().periodWins.weekly, 2);
});

test('пустой список Daily/Weekly не ломает экран', () => {
    assert.equal(load().periodInfo('daily').level, null);
});

test('свои уровни из «серверного» списка первой версии переносятся один раз', () => {
    const lvl = (id, extra = {}) => ({ id, name: id, length: 80, objects: [{ x: 10, y: 0, type: 'spike' }], ...extra });
    const g = load({
        nd22_custom: [lvl('custom_1'), lvl('custom_2', { objects: [{ x: 130, y: 0, type: 'spike' }] })],
        nd22_server: [lvl('srv_1'), lvl('custom_3'), lvl('custom_1')]
    });
    const saved = JSON.parse(g.store.get('nd22_custom'));
    assert.deepEqual(saved.map(l => l.id), ['custom_1', 'custom_2', 'custom_3']);
    // Объект дальше конца уровня (так позволял старый редактор): уровень удлиняется
    assert.equal(saved[1].length, 140);
    assert.ok(g.store.get('nd22_server_moved'));
    assert.ok(g.store.get('nd22_server'), 'старый список не удаляется');
});

test('числа в сообщениях склоняются', () => {
    const g = load();
    assert.equal(g.rewardText({ gold: 1, orbs: 1 }), '+1 золота, +1 сфера');
    assert.equal(g.rewardText({ orbs: 22 }), '+22 сферы');
    assert.equal(g.rewardText({ orbs: 111 }), '+111 сфер');
});

test('в моих частях интерфейса нет эмодзи', () => {
    const emoji = /[\p{Emoji_Presentation}️⏩-⏺▶◀✔✕↻⭐⚡]/u;
    for (const f of ['js/state.js', 'js/rewards.js', 'js/modals.js', 'js/ui.js', 'js/community.js', 'js/icons.js']) {
        assert.doesNotMatch(read(f), emoji, f);
    }
});
