// Ритм-уровень: настоящая физика и пауза/сессия в vm, 1/60 с, нажатия только по cues.
// Звук проверяется на поддельном AudioContext: что и в какой момент запланировано (не на слух).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import LevelFormat from '../src/js/level-format.js';

const FRAME = 1 / 60;

function load() {
    const log = [];
    const timers = [];
    const param = () => {
        const p = { value: 0, first: null };
        for (const m of ['setValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime']) p[m] = v => { p.first ??= v; };
        return p;
    };
    const node = extra => ({ connect(to) { this.to = to; }, disconnect() { this.off = true; }, ...extra });
    class FakeAudio {
        constructor() { this.currentTime = 0; this.state = 'running'; this.sampleRate = 8000; this.destination = {}; }
        createGain() { return node({ gain: param() }); }
        createBiquadFilter() { return node({ frequency: param() }); }
        createBuffer(c, n) { const d = new Float32Array(n); return { getChannelData: () => d }; }
        createOscillator() {
            const o = node({ frequency: param(), stop() {} });
            o.start = at => log.push({ at, kind: o.type, f: o.frequency.first, node: o });
            return o;
        }
        createBufferSource() {
            const s = node({ stop() {} });
            s.start = at => log.push({ at, kind: 'noise', node: s });
            return s;
        }
    }
    const el = () => ({ classList: { add() {}, remove() {}, toggle() {} }, style: {}, setAttribute() {} });
    const listeners = {};
    const context = vm.createContext({
        document: { getElementById: el, querySelector: () => null, hidden: false },
        window: { AudioContext: FakeAudio, addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); } },
        localStorage: { getItem: () => null, setItem() {} },
        performance: { now: () => 0 },
        location: { hash: '' },
        setInterval: fn => timers.push(fn),
        setTimeout: fn => fn,
        Math, JSON
    });
    const read = n => fs.readFileSync(new URL(`../src/js/${n}.js`, import.meta.url), 'utf8').replace("'use strict';", '');
    const code = `
        const mhState = { noclip: false, botEnabled: false, frameStepper: false, speed: 1 };
        const userStats = { completedIds: [], stars: 0, goldCoins: 0 };
        let gameState = 'MENU', audioCtx = null, completions = 0;
        const playSfx = () => {}, hideAllScreens = () => {}, saveAllData = () => {}, updateHudCounters = () => {};
        const showToast = () => { completions++; };
        const goToMenu = () => { gameState = 'MENU'; activeLevel = null; player = null; releaseAllInput(); };
        const openEditorScreen = goToMenu;
        ${['level-format', 'physics', 'rewards', 'loop', 'session', 'rhythm-level', 'music'].map(read).join('\n').replace("if (typeof module !== 'undefined') module.exports = LevelFormat;", '')}
        globalThis.api = {
            level: RHYTHM_LEVEL, arrange: Music.arrange,
            launch: () => launchLevel(RHYTHM_LEVEL), step: () => physicsStep(),
            press: () => pressInput('test'), release: () => releaseInput('test'),
            pause: v => setPaused(v),
            state: () => ({ playing: gameState === 'PLAYING', dead: !!player?.dead, x: player?.x, mode: player?.mode, completions, stars: userStats.stars }),
            audio: () => audioCtx
        };`;
    vm.runInContext(code, context);
    return { ...context.api, log, tick: () => timers.forEach(fn => fn()), unlock: () => listeners.pointerdown.forEach(fn => fn({})) };
}

const game = load();
const { level } = game;
const beatSec = 60 / level.bpm;

// Кадры нажатий и отпусканий — только из cues. Прыжок куба и орб — короткий тап
function inputs(shift = () => 0, { skip = -1, tap = 0.1 } = {}) {
    const frames = new Map();
    const at = (t, down) => {
        const f = Math.round(t / FRAME);
        frames.set(f, [...(frames.get(f) || []), down]);
    };
    level.cues.forEach((cue, i) => {
        if (i === skip) return;
        const t = cue.t + shift(i);
        if (cue.type === 'jump' || cue.type === 'orb') { at(t, true); at(t + tap, false); }
        else if (cue.type === 'hold') at(t, true);
        else if (cue.type === 'release') at(t, false);
    });
    return frames;
}

function play(frames = new Map(), onFrame = () => {}) {
    game.launch();
    const modes = [];
    for (let f = 0; f < 60 * 70; f++) {
        for (const down of frames.get(f) || []) down ? game.press() : game.release();
        const before = game.state();
        if (modes.at(-1) !== before.mode) modes.push(before.mode);
        game.step();
        const s = game.state();
        onFrame(f, s);
        if (!s.playing) return { finished: true, time: (f + 1) * FRAME, modes };
        if (s.dead) return { finished: false, x: s.x, beat: +(s.x / 4.5).toFixed(2), modes };
    }
    return { finished: false, modes };
}

test('уровень корректен для LevelFormat, а темп ложится на сетку', () => {
    const copy = JSON.parse(JSON.stringify(level));
    const v = LevelFormat.validate(copy);
    assert.equal(v.bpm, 144);
    assert.equal(level.id, 'rhythm_1');
    assert.equal(level.rewarded, true);
    assert.ok(Math.abs(60 / level.bpm * 10.8 - 4.5) < 1e-9);
    const end = level.cues.at(-1);
    assert.equal(end.type, 'end');
    assert.equal(level.length, end.beat * 4.5);
    assert.ok(end.t >= 45 && end.t <= 70, `длительность ${end.t}`);
    for (const c of level.cues) assert.ok(Math.abs(c.t - c.beat * beatSec) < 1e-9);
});

test('проходится нажатиями строго по cues и заканчивается точно на финальном ударе', () => {
    const r = play(inputs());
    assert.ok(r.finished, JSON.stringify(r));
    assert.deepEqual(r.modes, ['cube', 'ship', 'cube', 'wave', 'cube']);
    assert.ok(Math.abs(r.time - level.cues.at(-1).t) <= FRAME + 1e-9, `финиш в ${r.time}`);
    assert.ok(game.state().stars >= level.stars);
});

test('проходится при общем сдвиге всех нажатий до ±50 мс', () => {
    for (let ms = -50; ms <= 50; ms += 10) {
        const r = play(inputs(() => ms / 1000));
        assert.ok(r.finished, `сдвиг ${ms} мс: ${JSON.stringify(r)}`);
    }
});

test('длина тапа не влияет на прохождение', () => {
    for (const tap of [FRAME, 0.2, 0.3]) assert.ok(play(inputs(undefined, { tap })).finished, `тап ${tap}`);
});

test('без нажатий игрок рано погибает', () => {
    const r = play();
    assert.equal(r.finished, false);
    assert.ok(r.x / 10.8 < 8, JSON.stringify(r));
});

test('каждое нажатие и отпускание обязательно: без любого из них уровень не пройти', () => {
    const optional = [];
    level.cues.forEach((cue, i) => {
        if (['jump', 'orb', 'hold', 'release'].includes(cue.type) && play(inputs(undefined, { skip: i })).finished) optional.push(`${cue.type}@${cue.beat}`);
    });
    assert.deepEqual(optional, []);
});

test('аранжировка: акцент на каждом нажатии, свои звуки hold/release, подготовка порталов и финала', () => {
    const events = game.arrange(level);
    const at = sound => events.filter(e => e.sound === sound).map(e => e.beat);
    const cue = type => level.cues.filter(c => c.type === type).map(c => c.beat);
    for (const type of ['jump', 'orb', 'hold', 'release']) assert.deepEqual(at(type), cue(type), type);
    assert.deepEqual(at('pickup'), cue('jump').map(b => b - 1));
    assert.deepEqual(at('portal'), cue('mode'));
    assert.deepEqual(at('riser'), cue('mode').map(b => b - 4));
    for (const e of events.filter(e => e.sound === 'hold')) {
        const next = level.cues.find(c => c.beat > e.beat && ['release', 'mode', 'end'].includes(c.type));
        assert.ok(Math.abs(e.t + e.dur - next.t) < 1e-9, `длина hold@${e.beat}`);
    }
    assert.ok(at('count').length >= 4 && Math.max(...at('count')) < cue('jump')[0]);
    assert.deepEqual(at('final'), cue('end'));
    const build = events.find(e => e.sound === 'build');
    assert.ok(Math.abs(build.t + build.dur - level.cues.at(-1).t) < 1e-9);
    for (const e of events) assert.ok(e.t >= 0 && e.t <= level.cues.at(-1).t);
});

// Прогоняет игру и звук вместе: часы аудио идут вместе с физикой, tick музыки — каждые ~25 мс
function playWithAudio({ pauseAt = -1, pauseFrames = 0 } = {}) {
    game.unlock();
    const audio = game.audio();
    game.launch();
    game.log.length = 0;
    const frames = inputs();
    const start = audio.currentTime;
    let paused = 0, soundsInPause = 0;
    for (let f = 0; f < 60 * 70; f++) {
        for (const down of frames.get(f) || []) down ? game.press() : game.release();
        if (f === pauseAt) {
            game.pause(true);
            for (; paused < pauseFrames; paused++) {
                const n = game.log.length;
                audio.currentTime += FRAME;
                game.tick();
                soundsInPause += game.log.length - n;
            }
            game.pause(false);
            if (isHeld(f)) game.press();
        }
        if (f % 3 !== 1) game.tick();
        game.step();
        audio.currentTime += FRAME;
        if (!game.state().playing) break;
        assert.equal(game.state().dead, false, `смерть на кадре ${f}`);
    }
    game.tick();
    return { start, pauseLength: paused * FRAME, soundsInPause };
}

function isHeld(frame) {
    const t = frame * FRAME;
    const last = level.cues.filter(c => c.t < t && (c.type === 'hold' || c.type === 'release')).at(-1);
    return last?.type === 'hold';
}

// Частоты первых осцилляторов, по которым узнаётся акцент нажатия
const ACCENTS = { jump: ['square', 880], orb: ['sine', 1760], hold: ['square', 440], release: ['square', 988] };

function assertAccents(timeOf) {
    for (const cue of level.cues) {
        const accent = ACCENTS[cue.type];
        if (!accent) continue;
        const want = timeOf(cue.t);
        const hits = game.log.filter(s => s.kind === accent[0] && s.f === accent[1] && Math.abs(s.at - want) < 0.045);
        assert.equal(hits.length, 1, `${cue.type}@${cue.beat}: найдено ${hits.length}`);
    }
}

test('планировщик ставит акценты в моменты cues, финальный удар переживает выход в меню', () => {
    const { start } = playWithAudio();
    assertAccents(t => start + t);
    const final = game.log.filter(s => s.kind === 'sine' && s.f === 130);
    assert.equal(final.length, 1);
    assert.ok(Math.abs(final[0].at - start - level.cues.at(-1).t) < 0.045, `финал в ${final[0].at - start}`);
    const bus = final[0].node.to.to;
    assert.ok(!bus.off && bus.gain.first === null, 'шину финала не должны глушить');
});

test('на паузе тишина, после неё звук продолжается синхронно', () => {
    // Пауза посреди удержания на корабле (доля 48–50)
    const pauseAt = Math.round(49 * beatSec / FRAME);
    game.log.length = 0;
    const r = playWithAudio({ pauseAt, pauseFrames: 150 });
    assert.equal(r.soundsInPause, 0);
    const pauseTime = pauseAt * FRAME;
    assertAccents(t => r.start + t + (t > pauseTime ? r.pauseLength : 0));
    const resumed = game.log.filter(s => s.kind === 'sawtooth' && s.f === 330 && Math.abs(s.at - r.start - pauseTime - r.pauseLength) < 0.05);
    assert.equal(resumed.length, 1, 'остаток удержания должен зазвучать снова');
});
