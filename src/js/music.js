'use strict';
// =========================================================
// МУЗЫКА: синтезируется в браузере (Web Audio), без файлов и чужих треков.
// У каждого уровня свой трек, позиция в треке привязана к позиции игрока.
// =========================================================
const Music = (() => {
    const STORAGE_KEY = 'nd22_music';
    const LOOKAHEAD = 0.14;
    // Прогрессии в полутонах от тоники: [бас, минор/мажор]
    const PROGRESSIONS = [
        [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']],
        [[0, 'm'], [5, 'm'], [-4, 'M'], [-5, 'M']],
        [[0, 'm'], [-2, 'M'], [-4, 'M'], [-2, 'M']],
        [[0, 'm'], [3, 'M'], [-2, 'M'], [5, 'm']]
    ];
    const ARPS = [[0, 1, 2, 3, 2, 1, 2, 3], [0, 2, 1, 3, 0, 2, 3, 2], [3, 2, 1, 0, 1, 2, 3, 1], [0, 0, 2, 1, 3, 3, 2, 1]];

    let enabled = true;
    try { enabled = localStorage.getItem(STORAGE_KEY) !== 'off'; } catch (e) {}

    let unlocked = false;
    let bus = null;
    let noise = null;
    let trackKey = '';
    let track = null;
    let nextStep = 0;
    let lastTime = 0;
    let menuStart = 0;
    // Ритм-уровни (с level.cues): список событий и привязка времени трека к часам аудио
    let events = null;
    let nextEvent = 0;
    let anchor = 0;
    let endTime = 0;
    let tail = null;      // отдельная шина финального удара: он звучит уже после выхода из уровня
    let output = null;    // куда подключать ноты прямо сейчас (по умолчанию bus)
    let menuNotBefore = 0;

    function hash(text) {
        let h = 2166136261;
        for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
        return h >>> 0;
    }

    function makeTrack(level) {
        if (!level) return { bpm: 100, root: 45, prog: PROGRESSIONS[0], arp: ARPS[0], wave: 'triangle', drums: false, bells: true };
        const h = hash(`${level.id}:${level.name}`);
        // Свой темп уровня совпадает с сеткой долей в редакторе (доля 0 — в x = 0)
        const bpm = level.bpm >= 60 && level.bpm <= 240 ? level.bpm : level.tier === 'demon' ? 150 : level.tier === 'easy' ? 126 : 138;
        return {
            bpm,
            root: 41 + (h % 8),
            prog: PROGRESSIONS[(h >>> 4) % PROGRESSIONS.length],
            arp: ARPS[(h >>> 8) % ARPS.length],
            wave: ['square', 'sawtooth', 'triangle'][(h >>> 12) % 3],
            drums: true,
            bells: !!level.isXmas
        };
    }

    const freq = midi => 440 * Math.pow(2, (midi - 69) / 12);

    function createBus() {
        const node = audioCtx.createGain();
        node.gain.value = 0.55;
        node.connect(audioCtx.destination);
        return node;
    }

    function newBus() {
        dropBus();
        bus = createBus();
    }

    // Отключение шины разом глушит и уже запланированные ноты
    function dropBus() {
        if (!bus) return;
        mute(bus);
        bus = null;
    }

    function dropTail() {
        if (!tail) return;
        mute(tail);
        tail = null;
    }

    function mute(node) {
        node.gain.setTargetAtTime(0, audioCtx.currentTime, 0.015);
        setTimeout(() => node.disconnect(), 120);
    }

    function tone(at, f, dur, type, vol, endF) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f, at);
        if (endF) osc.frequency.exponentialRampToValueAtTime(endF, at + dur);
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(vol, at + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        osc.connect(gain);
        gain.connect(output || bus);
        osc.start(at);
        osc.stop(at + dur + 0.02);
    }

    // Ровный звук на всю длительность (в отличие от tone, который сразу затухает)
    function swell(at, f, endF, dur, type, vol) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f, at);
        osc.frequency.exponentialRampToValueAtTime(endF, at + dur);
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(vol, at + 0.012);
        gain.gain.setValueAtTime(vol, at + Math.max(0.013, dur - 0.025));
        gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.03, dur));
        osc.connect(gain);
        gain.connect(output || bus);
        osc.start(at);
        osc.stop(at + dur + 0.04);
    }

    // endCutoff задаёт нарастающий «подъём»: громкость растёт, а фильтр уходит вверх
    function hiss(at, dur, vol, cutoff, endCutoff) {
        if (!noise) {
            noise = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 0.5), audioCtx.sampleRate);
            const data = noise.getChannelData(0);
            for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        }
        const src = audioCtx.createBufferSource();
        const filter = audioCtx.createBiquadFilter();
        const gain = audioCtx.createGain();
        src.buffer = noise;
        src.loop = dur > 0.5;
        filter.type = 'highpass';
        if (endCutoff) {
            filter.frequency.setValueAtTime(cutoff, at);
            filter.frequency.exponentialRampToValueAtTime(endCutoff, at + dur);
            gain.gain.setValueAtTime(0.0001, at);
            gain.gain.exponentialRampToValueAtTime(vol, at + dur - 0.02);
        } else {
            filter.frequency.value = cutoff;
            gain.gain.setValueAtTime(vol, at);
        }
        gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(output || bus);
        src.start(at);
        src.stop(at + dur);
    }

    // Один шаг = 1/16 такта
    function playStep(step, at) {
        const beat = 60 / track.bpm;
        const inBar = step % 16;
        const bar = Math.floor(step / 16);
        const section = Math.floor(bar / 8) % 4; // 0 интро, 1 грув, 2 дроп, 3 брейк
        const [offset, quality] = track.prog[bar % track.prog.length];
        const root = track.root + offset;
        const chord = [0, quality === 'm' ? 3 : 4, 7, 12];

        if (track.drums) {
            if (inBar % 4 === 0 && section !== 3) tone(at, 150, 0.16, 'sine', 0.32, 45);
            if ((inBar === 4 || inBar === 12) && section !== 0) hiss(at, 0.13, 0.12, 1500);
            if (inBar % 2 === 0 && (section === 2 || inBar % 4 === 2)) hiss(at, 0.04, 0.05, 7000);
            if (inBar % 2 === 0) tone(at, freq(root + (inBar % 8 === 6 ? 12 : 0)), beat * 0.4, 'sawtooth', 0.07);
        } else if (inBar === 0) {
            tone(at, freq(root), beat * 3.6, 'triangle', 0.09);
        }

        const dense = track.drums && section === 2;
        if (dense || (inBar % 2 === 0 && (track.drums || inBar % 4 === 0))) {
            const note = chord[track.arp[(dense ? inBar : inBar / 2) % track.arp.length]];
            tone(at, freq(root + 24 + note), beat * (track.drums ? 0.28 : 0.9), track.wave, track.wave === 'triangle' ? 0.07 : 0.032);
        }
        if (track.bells && (inBar === 0 || inBar === 6 || inBar === 10)) {
            const f = freq(root + 36 + chord[(bar + inBar) % 3]);
            tone(at, f, 0.5, 'sine', 0.045);
            tone(at, f * 2.76, 0.18, 'sine', 0.012);
        }
    }

    // ---------- Ритм-уровни: аранжировка строится из тех же cues, что и препятствия ----------
    const PRESS_CUES = ['jump', 'orb', 'hold'];
    const SUSTAINED = ['hold', 'pad', 'riser', 'build'];
    const RHYTHM_ROOTS = [45, 41, 48, 43]; // Am F C G

    function arrange(level) {
        const beat = 60 / level.bpm;
        const list = [];
        const put = (b, sound, extra = {}) => list.push({ t: b * 60 / level.bpm, beat: b, sound, ...extra });
        const beats = extra => extra * beat;
        const { cues } = level;
        const end = cues.find(c => c.type === 'end').beat;
        const presses = cues.filter(c => PRESS_CUES.includes(c.type));
        const first = presses[0].beat;
        const buildStart = end - 16;

        // Отсчёт: сначала через долю, последний такт — каждую долю и всё выше
        for (let b = 0; b < first; b++) {
            if (b >= first - 4) put(b, 'count', { step: b - first + 5 });
            else if (b % 2 === 0) put(b, 'count', { step: 0 });
        }

        // Сопровождение без хлопков: хлопок означает только «нажми»
        for (let bar = 0; bar * 4 < end; bar++) put(bar * 4, 'pad', { dur: beats(4), root: RHYTHM_ROOTS[bar % 4] });
        for (let b = first; b < end; b++) {
            const root = RHYTHM_ROOTS[Math.floor(b / 4) % 4];
            put(b, 'kick');
            put(b + 0.5, 'bass', { root });
            put(b + 0.5, 'hat');
        }

        cues.forEach((cue, i) => {
            const later = types => cues.slice(i + 1).find(c => types.includes(c.type) && c.beat > cue.beat);
            if (cue.type === 'jump') {
                put(cue.beat - 1, 'pickup');
                put(cue.beat, 'jump');
            } else if (cue.type === 'orb') {
                put(cue.beat, 'orb');
            } else if (cue.type === 'hold') {
                // Предупреждение за долю, если перед этим была пауза длиннее доли
                const busy = cues.some(c => (c.type === 'hold' || c.type === 'release') && c.beat >= cue.beat - 1 && c.beat < cue.beat);
                if (!busy) put(cue.beat - 1, 'ready');
                put(cue.beat, 'hold', { dur: later(['release', 'mode', 'end']).t - cue.t });
            } else if (cue.type === 'release') {
                put(cue.beat, 'release');
            } else if (cue.type === 'mode') {
                // Такт перед порталом: подъём шума и дробь на томах, на самом портале — удар
                put(cue.beat - 4, 'riser', { dur: beats(4), mode: cue.mode });
                for (let k = 0; k < 4; k++) put(cue.beat - 4 + k * 0.5, 'fill', { step: k });
                for (let k = 0; k < 8; k++) put(cue.beat - 2 + k * 0.25, 'fill', { step: 4 + k });
                put(cue.beat, 'portal', { mode: cue.mode });
            }
        });

        // Финал: 16 долей нарастания, дробь учащается 1 → 1/2 → 1/4 → 1/8 доли, удар ровно на финише
        put(buildStart, 'build', { dur: beats(16) });
        for (const [from, to, every] of [[0, 8, 1], [8, 12, 0.5], [12, 14, 0.25], [14, 16, 0.125]]) {
            for (let k = from; k < to; k += every) put(buildStart + k, 'roll', { level: k / 16 });
        }
        put(end, 'final');
        return list.sort((a, b) => a.t - b.t);
    }

    function playEvent(e, at, dur, speed) {
        switch (e.sound) {
        case 'count':
            tone(at, e.step ? 780 + e.step * 110 : 620, 0.05, 'triangle', e.step ? 0.1 : 0.06);
            break;
        case 'kick':
            tone(at, 150, 0.16, 'sine', 0.26, 45);
            break;
        case 'hat':
            hiss(at, 0.03, 0.035, 8000);
            break;
        case 'bass':
            tone(at, freq(e.root), 0.15, 'sawtooth', 0.06);
            break;
        case 'pad':
            for (const n of [12, 19, 24]) swell(at, freq(e.root + n), freq(e.root + n), dur, 'triangle', 0.018);
            break;
        case 'pickup': // тихий «тик» за долю до прыжка
            tone(at, 523, 0.06, 'triangle', 0.09);
            break;
        case 'jump': // главный акцент: хлопок + яркая нота
            hiss(at, 0.1, 0.32, 1200);
            tone(at, 880, 0.14, 'square', 0.13);
            tone(at, 1320, 0.1, 'triangle', 0.12);
            break;
        case 'orb': // звон без шума: второе нажатие в воздухе
            tone(at, 1760, 0.38, 'sine', 0.22);
            tone(at, 2637, 0.26, 'sine', 0.11);
            break;
        case 'ready':
            tone(at, 294, 0.14, 'sine', 0.1, 392);
            break;
        case 'hold': // тянущийся растущий звук: пока он слышен, кнопка зажата
            tone(at, 440, 0.1, 'square', 0.15);
            swell(at, 330, 660, dur, 'sawtooth', 0.085);
            swell(at, 333, 666, dur, 'square', 0.03);
            break;
        case 'release': // короткое «вниз»: отпусти
            tone(at, 988, 0.15, 'square', 0.13, 147);
            hiss(at, 0.03, 0.09, 4000);
            break;
        case 'riser':
            hiss(at, dur, 0.1, 500, 7000);
            break;
        case 'fill':
            tone(at, 105 + e.step * 12, 0.09, 'sine', 0.09 + e.step * 0.008, 70 + e.step * 8);
            break;
        case 'portal': {
            tone(at, 95, 0.45, 'sine', 0.28, 38);
            const notes = e.mode === 'cube' ? [81, 76, 69] : [69, 76, 81];
            notes.forEach((n, i) => tone(at + i * 0.045 / speed, freq(n), 0.25, 'triangle', 0.08));
            break;
        }
        case 'build':
            hiss(at, dur, 0.12, 250, 8000);
            swell(at, 110, 880, dur, 'sawtooth', 0.028);
            break;
        case 'roll':
            hiss(at, 0.05, 0.03 + e.level * 0.09, 2600);
            break;
        case 'final':
            if (!tail) tail = createBus();
            output = tail;
            tone(at, 130, 0.9, 'sine', 0.36, 33);
            hiss(at, 1.1, 0.2, 3000);
            for (const n of [57, 64, 69, 73, 76]) tone(at, freq(n), 1.9, n < 69 ? 'sawtooth' : 'triangle', 0.075);
            output = null;
            break;
        }
    }

    function cueTick(time, speed, restart) {
        const latency = Math.min(0.1, audioCtx.outputLatency || audioCtx.baseLatency || 0);
        const measured = audioCtx.currentTime - time / speed;
        if (restart) {
            dropTail();
            newBus();
            events = arrange(activeLevel);
            endTime = events.find(e => e.sound === 'final').t;
            anchor = measured;
            // После паузы посреди длинного звука доигрываем его остаток
            for (const e of events) {
                if (SUSTAINED.includes(e.sound) && e.t < time - 0.03 && e.t + e.dur > time + 0.05) {
                    playEvent(e, audioCtx.currentTime + 0.01, (e.t + e.dur - time) / speed, speed);
                }
            }
            nextEvent = events.findIndex(e => e.t >= time - 0.03);
            if (nextEvent < 0) nextEvent = events.length;
        } else {
            // Позиция игрока обновляется кадрами, поэтому сглаживаем дрожание, а большой разрыв догоняем сразу
            const drift = measured - anchor;
            anchor = Math.abs(drift) > 0.06 ? measured : anchor + drift * 0.1;
        }
        while (nextEvent < events.length && events[nextEvent].t < time + (LOOKAHEAD + latency) * speed) {
            const e = events[nextEvent++];
            if (e.t < time - 0.06 * speed) continue;
            const at = Math.max(audioCtx.currentTime + 0.005, anchor + e.t / speed - latency);
            playEvent(e, at, e.dur / speed, speed);
        }
    }

    // Уровень пройден: даём финальному удару дозвучать, меню вступает чуть позже
    function finishCueTrack() {
        // Игрок и уровень к этому моменту уже обнулены, поэтому судим по последней позиции трека
        const completed = lastTime >= endTime - 0.1;
        if (completed && enabled) {
            if (events.slice(nextEvent).some(e => e.sound === 'final')) playEvent({ sound: 'final' }, audioCtx.currentTime + 0.005, 0, 1);
            const ringing = tail;
            tail = null;
            if (ringing) setTimeout(() => ringing.disconnect(), 2600);
            menuNotBefore = audioCtx.currentTime + 2;
        } else {
            dropTail();
        }
        events = null;
    }

    function tick() {
        if (!unlocked || !audioCtx) return;
        const playing = gameState === 'PLAYING' && activeLevel && player;
        if (events && !playing) finishCueTrack();
        const frozen = playing && typeof isGameFrozen === 'function' && isGameFrozen();
        const silent = !enabled || document.hidden || audioCtx.state !== 'running'
            || (playing && (player.dead || mhState.frameStepper || frozen));
        if (silent) { dropBus(); dropTail(); trackKey = ''; events = null; return; }

        const key = playing ? `${activeLevel.id}:${activeLevel.name}:${activeLevel.bpm || ''}` : 'menu';
        const speed = playing ? mhState.speed : 1;
        if (!playing && trackKey !== key) menuStart = Math.max(audioCtx.currentTime, menuNotBefore);
        const time = playing ? player.x / 10.8 : audioCtx.currentTime - menuStart;

        const jumped = time < lastTime - 0.05 || time > lastTime + 0.5;
        const restart = !bus || trackKey !== key || jumped;
        if (playing && activeLevel.cues && activeLevel.bpm) {
            trackKey = key;
            lastTime = time;
            cueTick(time, speed, restart || !events);
            return;
        }
        events = null;
        if (restart) {
            trackKey = key;
            track = makeTrack(playing ? activeLevel : null);
            newBus();
            nextStep = Math.ceil(time / (15 / track.bpm) - 0.001);
        }
        lastTime = time;

        const stepLen = 15 / track.bpm;
        while (nextStep * stepLen < time + LOOKAHEAD * speed) {
            const delay = (nextStep * stepLen - time) / speed;
            if (delay > -0.03 && nextStep >= 0) playStep(nextStep, audioCtx.currentTime + Math.max(0, delay) + 0.01);
            nextStep++;
        }
    }

    // Браузер разрешает звук только после действия пользователя
    function unlock() {
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            unlocked = true;
        } catch (e) {}
    }

    function updateButton() {
        const btn = document.getElementById('musicBtn');
        if (!btn) return;
        btn.textContent = enabled ? '🔊' : '🔇';
        btn.setAttribute('aria-pressed', String(enabled));
    }

    function toggle() {
        enabled = !enabled;
        try { localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off'); } catch (e) {}
        updateButton();
        showToast(enabled ? '🔊 Музыка включена' : '🔇 Музыка выключена');
    }

    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', (e) => {
        unlock();
        if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)) toggle();
    }, true);
    window.addEventListener('load', updateButton);
    setInterval(tick, 25);

    return { toggle, arrange };
})();

function toggleMusic() {
    Music.toggle();
}
