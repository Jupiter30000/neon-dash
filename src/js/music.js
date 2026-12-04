'use strict';
// =========================================================
// МУЗЫКА: всё синтезируется в браузере (Web Audio), без файлов и чужих треков.
// Рояль и ударные заранее считаются в AudioBuffer, бас, струнные и гитара — осцилляторы.
// У каждого уровня своя аранжировка, позиция в треке привязана ко времени игрока.
// =========================================================
const Music = (() => {
    const STORAGE_KEY = 'nd22_music';
    const LOOKAHEAD = 0.14;

    let enabled = true;
    try { enabled = localStorage.getItem(STORAGE_KEY) !== 'off'; } catch (e) {}

    let unlocked = false;
    let bus = null;
    let trackKey = '';
    let song = null;
    let nextStep = 0;
    let lastTime = 0;
    let menuStart = 0;
    // Ритм-уровни (с level.cues): список событий и привязка времени трека к часам аудио
    let events = null;
    let nextEvent = 0;
    let anchor = 0;
    let endTime = 0;
    let tail = null;      // отдельная шина финального удара: он звучит уже после выхода из уровня
    let output = null;    // шина, в которую пишутся ноты прямо сейчас (по умолчанию bus)
    let menuNotBefore = 0;
    let warmQueue = [];   // сэмплы, которые досчитываются по одному за tick, чтобы не было рывков

    function hash(text) {
        let h = 2166136261;
        for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
        return h >>> 0;
    }

    const freq = midi => 440 * Math.pow(2, (midi - 69) / 12);

    // ---------- Расчёт сэмплов ----------
    let seed = 12345;
    const rand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 2147483648 - 1;
    };

    const samples = new Map();
    const sampleRate = () => Math.min(32000, audioCtx.sampleRate);

    function toBuffer(data, rate, peak) {
        let max = 1e-9;
        for (const v of data) max = Math.max(max, Math.abs(v));
        const fade = Math.min(data.length, Math.floor(rate * 0.03));
        for (let i = 0; i < data.length; i++) data[i] *= peak / max;
        for (let i = 0; i < fade; i++) data[data.length - 1 - i] *= i / fade;
        const buffer = audioCtx.createBuffer(1, data.length, rate);
        buffer.getChannelData(0).set(data);
        return buffer;
    }

    // Затухающая синусоида (рекуррентная формула вместо Math.sin на каждом отсчёте)
    function partial(out, rate, f, amp, tau, phase = 0) {
        if (f >= rate * 0.47) return;
        const w = 2 * Math.PI * f / rate;
        const k = 2 * Math.cos(w);
        const decay = Math.exp(-1 / (tau * rate));
        let s1 = Math.sin(phase - w), s2 = Math.sin(phase - 2 * w), env = amp;
        for (let i = 0; i < out.length && env > 1e-5; i++) {
            const s = k * s1 - s2;
            s2 = s1;
            s1 = s;
            out[i] += s * env;
            env *= decay;
        }
    }

    // Биквадратный фильтр прямо по массиву (формулы RBJ)
    function filter(data, rate, type, f, q = 0.8) {
        const w = 2 * Math.PI * Math.min(f, rate * 0.45) / rate;
        const alpha = Math.sin(w) / (2 * q), cos = Math.cos(w), a0 = 1 + alpha;
        let b0, b1, b2;
        if (type === 'lp') { b0 = b2 = (1 - cos) / 2; b1 = 1 - cos; }
        else if (type === 'hp') { b0 = b2 = (1 + cos) / 2; b1 = -1 - cos; }
        else { b0 = alpha; b1 = 0; b2 = -alpha; }
        let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
        for (let i = 0; i < data.length; i++) {
            const x = data[i];
            const y = (b0 * x + b1 * x1 + b2 * x2 + 2 * cos * y1 - (1 - alpha) * y2) / a0;
            x2 = x1; x1 = x; y2 = y1; y1 = y;
            data[i] = y;
        }
        return data;
    }

    function noiseBurst(rate, dur, tau, delay = 0, attack = 0.0008) {
        const out = new Float32Array(Math.floor(rate * dur));
        for (let i = Math.floor(rate * delay); i < out.length; i++) {
            const t = i / rate - delay;
            out[i] = rand() * Math.exp(-t / tau) * Math.min(1, t / attack);
        }
        return out;
    }

    function mixInto(out, data, gain) {
        for (let i = 0; i < Math.min(out.length, data.length); i++) out[i] += data[i] * gain;
        return out;
    }

    // Рояль: негармоничные обертоны, пара расстроенных струн, быстрый и медленный спад, удар молоточка
    function renderPiano(midi, rate) {
        const f0 = freq(midi);
        const dur = Math.max(1.1, Math.min(3.2, 2.5 - (midi - 60) * 0.04));
        const out = new Float32Array(Math.floor(rate * dur));
        const stiffness = 0.00035 * Math.pow(2, (midi - 60) / 14);
        for (let n = 1; n <= 16; n++) {
            const f = f0 * n * Math.sqrt(1 + stiffness * n * n);
            if (f > Math.min(9000, rate * 0.45)) break;
            const amp = (0.25 + Math.abs(Math.sin(Math.PI * n * 0.125))) / Math.pow(n, 1.25) * Math.exp(-f / 5200);
            const tau = dur * 0.45 / (1 + 0.42 * (n - 1));
            const detune = 1 + (0.0007 + n * 0.00004);
            partial(out, rate, f, amp * 0.55, tau * 0.16);
            partial(out, rate, f, amp * 0.26, tau);
            partial(out, rate, f * detune, amp * 0.2, tau * 0.85, 0.4);
        }
        const hammer = filter(noiseBurst(rate, 0.06, 0.008), rate, 'bp', Math.min(4200, 900 + f0 * 3), 0.9);
        mixInto(out, hammer, 0.55);
        mixInto(out, filter(noiseBurst(rate, 0.08, 0.018), rate, 'lp', 260), 0.5);
        const attack = Math.floor(rate * 0.003);
        for (let i = 0; i < attack; i++) out[i] *= i / attack;
        return toBuffer(out, rate, 0.85);
    }

    function renderBell(midi, rate) {
        const f = freq(midi);
        const out = new Float32Array(Math.floor(rate * 1.5));
        for (const [ratio, amp, tau] of [[1, 1, 0.45], [2.76, 0.42, 0.2], [5.4, 0.22, 0.09], [8.93, 0.1, 0.04], [1.003, 0.35, 0.6]]) partial(out, rate, f * ratio, amp, tau);
        mixInto(out, filter(noiseBurst(rate, 0.02, 0.003), rate, 'hp', 3000), 0.3);
        return toBuffer(out, rate, 0.8);
    }

    // «Металл» тарелок: набор негармоничных меандров плюс шум
    function metal(rate, dur, tau, cutoff, noiseMix) {
        const out = noiseBurst(rate, dur, tau);
        for (let i = 0; i < out.length; i++) {
            const t = i / rate;
            let sum = 0;
            for (const f of [317, 465, 561, 800, 1067, 1231]) sum += (t * f * 3.9) % 1 < 0.5 ? 1 : -1;
            out[i] = out[i] * noiseMix + sum / 6 * Math.exp(-t / tau);
        }
        return filter(filter(out, rate, 'hp', cutoff), rate, 'hp', cutoff * 0.8);
    }

    const DRUMS = {
        kick(rate) {
            const out = new Float32Array(Math.floor(rate * 0.42));
            let phase = 0;
            for (let i = 0; i < out.length; i++) {
                const t = i / rate;
                phase += 2 * Math.PI * (47 + 120 * Math.exp(-t / 0.028) + 40 * Math.exp(-t / 0.1)) / rate;
                out[i] = Math.tanh(1.8 * Math.sin(phase) * Math.exp(-t / 0.13) * Math.min(1, t / 0.0015));
            }
            mixInto(out, filter(noiseBurst(rate, 0.02, 0.003), rate, 'bp', 2800), 0.7);
            return [out, 0.95];
        },
        snare(rate) {
            const out = new Float32Array(Math.floor(rate * 0.32));
            partial(out, rate, 186, 0.55, 0.045);
            partial(out, rate, 331, 0.3, 0.03);
            mixInto(out, filter(filter(noiseBurst(rate, 0.32, 0.072), rate, 'hp', 1300), rate, 'lp', 9000), 0.9);
            mixInto(out, filter(noiseBurst(rate, 0.05, 0.007), rate, 'bp', 4200), 0.8);
            return [out.map(v => Math.tanh(v * 1.5)), 0.85];
        },
        clap(rate) {
            const out = new Float32Array(Math.floor(rate * 0.34));
            for (const d of [0, 0.011, 0.022]) mixInto(out, noiseBurst(rate, 0.34, 0.006, d), 1);
            mixInto(out, noiseBurst(rate, 0.34, 0.07, 0.03), 0.7);
            return [filter(filter(out, rate, 'bp', 1350, 0.9), rate, 'hp', 700), 0.85];
        },
        hat: rate => [metal(rate, 0.09, 0.018, 7200, 1.4), 0.6],
        openhat: rate => [metal(rate, 0.42, 0.12, 6500, 1.3), 0.55],
        crash: rate => [metal(rate, 1.9, 0.52, 3600, 2.2), 0.65],
        ride(rate) {
            const out = metal(rate, 1.1, 0.3, 5000, 0.5);
            for (const [f, a] of [[3150, 0.12], [4720, 0.08], [2210, 0.07]]) partial(out, rate, f, a, 0.35);
            return [out, 0.45];
        },
        tom(rate) {
            const out = new Float32Array(Math.floor(rate * 0.45));
            let phase = 0;
            for (let i = 0; i < out.length; i++) {
                const t = i / rate;
                phase += 2 * Math.PI * (118 + 60 * Math.exp(-t / 0.05)) / rate;
                out[i] = (Math.sin(phase) + 0.25 * Math.sin(phase * 1.59) * Math.exp(-t / 0.05)) * Math.exp(-t / 0.13) * Math.min(1, t / 0.002);
            }
            mixInto(out, filter(noiseBurst(rate, 0.1, 0.02), rate, 'lp', 2500), 0.5);
            return [out, 0.85];
        },
        shaker: rate => [filter(noiseBurst(rate, 0.12, 0.03, 0, 0.025), rate, 'hp', 5500), 0.4],
        sleigh(rate) {
            const out = new Float32Array(Math.floor(rate * 0.22));
            for (const d of [0, 0.014, 0.031, 0.05]) mixInto(out, noiseBurst(rate, 0.22, 0.028, d), 0.6);
            const ring = mixInto(filter(Float32Array.from(out), rate, 'bp', 5600, 9), filter(out, rate, 'bp', 7900, 8), 1);
            return [ring, 0.5];
        }
    };

    function sample(kind, key) {
        const id = `${kind}:${key}`;
        let buffer = samples.get(id);
        if (!buffer) {
            const rate = sampleRate();
            seed = hash(id);
            if (kind === 'drum') {
                const [data, peak] = DRUMS[key](rate);
                buffer = toBuffer(data, rate, peak);
            } else if (kind === 'piano') buffer = renderPiano(key, rate);
            else buffer = renderBell(key, rate);
            samples.set(id, buffer);
        }
        return buffer;
    }

    // Рояль считается через 3 полутона, колокольчики через 6, остальное — скоростью воспроизведения
    const sampleKey = (midi, every) => Math.round(midi / every) * every;

    // ---------- Тракт: каналы -> шина (+ реверберация) -> компрессор -> мягкий ограничитель ----------
    let rig = null;

    function setVolume(value) {
        if (rig) rig.volume.gain.value = value;
    }

    function master() {
        if (rig && rig.ctx === audioCtx) return rig;
        const comp = audioCtx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 10;
        comp.ratio.value = 3.5;
        comp.attack.value = 0.006;
        comp.release.value = 0.18;
        const trim = audioCtx.createGain();
        trim.gain.value = 0.78;
        const limiter = audioCtx.createWaveShaper();
        limiter.curve = shape(x => Math.abs(x) < 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((Math.abs(x) - 0.7) / 0.28)));
        comp.connect(trim);
        trim.connect(limiter);
        // Громкость музыки из настроек
        const volume = audioCtx.createGain();
        volume.gain.value = typeof gfx === 'undefined' ? 1 : gfx.music;
        limiter.connect(volume);
        volume.connect(audioCtx.destination);

        const rate = audioCtx.sampleRate;
        const impulse = audioCtx.createBuffer(2, Math.floor(rate * 1.7), rate);
        for (let c = 0; c < 2; c++) {
            seed = 777 + c;
            const data = impulse.getChannelData(c);
            let low = 0;
            for (let i = 0; i < data.length; i++) {
                const t = i / rate;
                low += (rand() - low) * (0.75 - 0.5 * t / 1.7);
                data[i] = t < 0.012 ? 0 : low * Math.exp(-t / 0.42);
            }
        }
        rig = { ctx: audioCtx, input: comp, impulse, volume };
        return rig;
    }

    function shape(fn) {
        const curve = new Float32Array(1025);
        for (let i = 0; i < curve.length; i++) curve[i] = fn(i / 512 - 1);
        return curve;
    }

    // Шина — это узел громкости (в него идут «сухие» звуки), у каждой своя реверберация,
    // поэтому на паузе замолкают и хвосты
    function createBus() {
        const { input, impulse } = master();
        const node = audioCtx.createGain();
        node.gain.value = 0.8;
        const reverb = audioCtx.createConvolver();
        reverb.buffer = impulse;
        const wet = audioCtx.createGain();
        wet.gain.value = 0.55;
        reverb.connect(wet);
        wet.connect(input);
        node.connect(input);
        node.wet = wet;
        node.reverb = reverb;
        node.channels = {};
        return node;
    }

    // Громкость канала, доля в реверберацию, панорама
    const CHANNELS = {
        kick: [0.95, 0], drums: [0.75, 0.12], hats: [0.5, 0.08, 0.25], toms: [0.75, 0.2, -0.2],
        cymbals: [0.5, 0.3, -0.3], keys: [0.85, 0.34], bells: [0.6, 0.5, 0.3], bass: [0.8, 0],
        pad: [0.8, 0.45], lead: [0.8, 0.3, -0.12], gtr: [0.8, 0.1, 0.15], fx: [0.8, 0.3]
    };

    function channel(name) {
        const target = output || bus;
        let ch = target.channels[name];
        if (ch) return ch.input;
        const [level, send, pan = 0] = CHANNELS[name];
        const gain = audioCtx.createGain();
        gain.gain.value = level;
        let out = gain;
        if (pan && audioCtx.createStereoPanner) {
            const panner = audioCtx.createStereoPanner();
            panner.pan.value = pan;
            gain.connect(panner);
            out = panner;
        }
        out.connect(target);
        if (send) {
            const amount = audioCtx.createGain();
            amount.gain.value = send;
            out.connect(amount);
            amount.connect(target.reverb);
        }
        let input = gain;
        if (name === 'gtr') {
            // Перегруз и «кабинет» для гитары
            input = audioCtx.createGain();
            input.gain.value = 3.2;
            const drive = audioCtx.createWaveShaper();
            drive.curve = shape(x => Math.tanh(3.5 * x));
            const cab = audioCtx.createBiquadFilter();
            cab.type = 'lowpass';
            cab.frequency.value = 3000;
            const level2 = audioCtx.createGain();
            level2.gain.value = 0.17;
            input.connect(drive);
            drive.connect(cab);
            cab.connect(level2);
            level2.connect(gain);
        }
        ch = target.channels[name] = { input, gain };
        return input;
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
        node.wet.gain.setTargetAtTime(0, audioCtx.currentTime, 0.015);
        setTimeout(() => release(node), 120);
    }

    function release(node) {
        node.disconnect();
        node.wet.disconnect();
    }

    // ---------- Инструменты ----------
    function playBuffer(buffer, at, vol, dest, rate = 1, stopAt = 0) {
        const src = audioCtx.createBufferSource();
        const gain = audioCtx.createGain();
        src.buffer = buffer;
        src.playbackRate.value = rate;
        gain.gain.setValueAtTime(vol, at);
        src.connect(gain);
        gain.connect(dest);
        src.start(at);
        if (stopAt) { // демпфер: отпущенная клавиша гаснет быстро, но без щелчка
            gain.gain.setTargetAtTime(0, stopAt, 0.09);
            src.stop(stopAt + 0.5);
        }
    }

    function piano(at, midi, dur, vel) {
        const key = sampleKey(midi, 3);
        playBuffer(sample('piano', key), at, vel * 0.34, channel('keys'), Math.pow(2, (midi - key) / 12), at + Math.max(0.08, dur));
    }

    function bell(at, midi, vel) {
        const key = sampleKey(midi, 6);
        playBuffer(sample('bell', key), at, vel * 0.2, channel('bells'), Math.pow(2, (midi - key) / 12));
    }

    const DRUM_MIX = { kick: ['kick', 0.62], snare: ['drums', 0.42], clap: ['drums', 0.36], hat: ['hats', 0.2], openhat: ['hats', 0.18], crash: ['cymbals', 0.34], ride: ['cymbals', 0.26], tom: ['toms', 0.42], shaker: ['hats', 0.22], sleigh: ['hats', 0.26] };

    function drum(at, name, vel = 1, rate = 1) {
        const [ch, vol] = DRUM_MIX[name];
        playBuffer(sample('drum', name), at, vol * vel, channel(ch), rate);
    }

    // Осциллятор с огибающей; фильтр, если задан, общий для вызвавшего
    function voice(dest, at, f, type, vol, attack, dur, rel, detune = 0) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f, at);
        if (detune) osc.detune.value = detune;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.linearRampToValueAtTime(vol, at + attack);
        gain.gain.setValueAtTime(vol, at + Math.max(attack, dur));
        gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(attack, dur) + rel);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(at);
        osc.stop(at + Math.max(attack, dur) + rel + 0.02);
    }

    function lowpass(dest, at, from, to, time, q = 0.8) {
        const node = audioCtx.createBiquadFilter();
        node.type = 'lowpass';
        node.Q.value = q;
        node.frequency.setValueAtTime(from, at);
        node.frequency.exponentialRampToValueAtTime(to, at + time);
        node.connect(dest);
        return node;
    }

    function bass(at, midi, dur, vel, kind) {
        const dest = channel('bass');
        const f = freq(midi);
        if (kind === 'sub') {
            voice(dest, at, f, 'sine', 0.3 * vel, 0.012, dur, 0.08);
            const lp = lowpass(dest, at, 900, 300, Math.max(0.05, dur));
            voice(lp, at, f * 2, 'sawtooth', 0.055 * vel, 0.012, dur, 0.08, 9);
        } else {
            const lp = lowpass(dest, at, kind === 'pick' ? 2200 : 1300, 220, 0.2, kind === 'pick' ? 1 : 3);
            voice(lp, at, f, 'sawtooth', 0.17 * vel, 0.006, dur, 0.05);
            voice(dest, at, f, 'sine', 0.2 * vel, 0.006, dur, 0.05);
        }
    }

    // Струнные: по два расстроенных пильных голоса на ноту, медленная атака
    function strings(at, midis, dur, vel, bright = 1700) {
        const lp = lowpass(channel('pad'), at, bright * 0.5, bright, Math.max(0.1, dur * 0.7));
        const attack = Math.min(0.35, dur * 0.4);
        for (const m of midis) for (const cents of [-8, 8]) voice(lp, at, freq(m), 'sawtooth', 0.021 * vel, attack, dur, 0.3, cents);
    }

    function pluck(at, midi, dur, vel) {
        const lp = lowpass(channel('lead'), at, 5200, 700, 0.18, 2);
        voice(lp, at, freq(midi), 'square', 0.06 * vel, 0.004, Math.min(dur, 0.12), 0.12);
        voice(lp, at, freq(midi), 'sawtooth', 0.05 * vel, 0.004, Math.min(dur, 0.12), 0.12, 11);
    }

    function lead(at, midi, dur, vel) {
        const lp = lowpass(channel('lead'), at, 4200, 2200, Math.max(0.08, dur), 1.5);
        for (const cents of [-9, 9]) voice(lp, at, freq(midi), 'sawtooth', 0.05 * vel, 0.015, dur * 0.9, 0.1, cents);
    }

    // Квинтаккорд: тоника, квинта, октава в общий перегруз
    function guitar(at, midi, dur, vel) {
        const dest = channel('gtr');
        const short = dur < 0.14;
        for (const [semi, cents] of [[0, -5], [7, 4], [12, 6]]) voice(dest, at, freq(midi + semi), 'sawtooth', 0.12 * vel, 0.004, short ? dur * 0.6 : dur * 0.92, short ? 0.025 : 0.07, cents);
    }

    // Шумовые подъёмы и спады
    let noise = null;
    function hiss(at, dur, vol, cutoff, endCutoff, type = 'highpass') {
        if (!noise || noise.sampleRate !== audioCtx.sampleRate) {
            noise = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 0.5), audioCtx.sampleRate);
            const data = noise.getChannelData(0);
            seed = 99;
            for (let i = 0; i < data.length; i++) data[i] = rand();
        }
        const src = audioCtx.createBufferSource();
        const node = audioCtx.createBiquadFilter();
        const gain = audioCtx.createGain();
        src.buffer = noise;
        src.loop = dur > 0.5;
        node.type = type;
        if (endCutoff) {
            node.frequency.setValueAtTime(cutoff, at);
            node.frequency.exponentialRampToValueAtTime(endCutoff, at + dur);
            gain.gain.setValueAtTime(0.0001, at);
            gain.gain.exponentialRampToValueAtTime(vol, at + Math.max(0.02, dur - 0.02));
        } else {
            node.frequency.value = cutoff;
            gain.gain.setValueAtTime(vol, at);
        }
        gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.03, dur));
        src.connect(node);
        node.connect(gain);
        gain.connect(channel('fx'));
        src.start(at);
        src.stop(at + dur);
    }

    // Чистые тоны сигналов ритм-уровня: идут прямо в шину, без обработки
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

    // ---------- Композиция: стили, гармония, мотивы ----------
    const SCALES = {
        major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10],
        dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10]
    };
    const QUALITY = { M: [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], sus: [0, 5, 7], 5: [0, 7, 12], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14] };

    // Прогрессия: аккорды по такту, «ступень в полутонах от тоники : качество»
    const chords = text => text.split(' ').map(c => { const [o, q] = c.split(':'); return { offset: +o, quality: q }; });

    // Мотивы на два такта: [шаг 0–31, ступень гаммы от основы аккорда, длина в шестнадцатых]
    const MOTIFS = {
        ballad: [
            [[0, 4, 6], [6, 2, 2], [8, 7, 8], [16, 6, 4], [20, 4, 4], [24, 2, 8]],
            [[0, 2, 4], [4, 4, 4], [8, 8, 6], [14, 7, 2], [16, 4, 10], [28, 2, 4]],
            [[2, 7, 2], [4, 8, 4], [8, 9, 8], [18, 7, 2], [20, 6, 4], [24, 4, 8]]
        ],
        dance: [
            [[0, 7, 3], [3, 7, 3], [6, 9, 2], [10, 8, 2], [12, 7, 4], [16, 4, 3], [19, 4, 3], [22, 6, 2], [24, 7, 6]],
            [[0, 4, 2], [2, 7, 2], [6, 9, 4], [12, 8, 2], [14, 7, 2], [16, 9, 3], [19, 11, 3], [22, 9, 2], [26, 7, 4]],
            [[0, 9, 4], [4, 7, 2], [6, 4, 4], [12, 7, 4], [18, 8, 2], [20, 9, 4], [26, 8, 2], [28, 7, 4]]
        ],
        drive: [
            [[0, 7, 2], [2, 7, 2], [4, 9, 2], [6, 7, 2], [8, 11, 4], [12, 10, 4], [16, 9, 6], [22, 7, 2], [24, 8, 8]],
            [[0, 11, 6], [6, 9, 2], [8, 7, 4], [14, 8, 2], [16, 9, 4], [20, 8, 4], [24, 7, 4], [28, 4, 4]],
            [[0, 7, 3], [3, 8, 3], [6, 9, 4], [10, 7, 2], [12, 11, 4], [16, 14, 8], [24, 11, 4], [28, 9, 4]]
        ],
        carol: [
            [[0, 4, 4], [4, 4, 4], [8, 4, 8], [16, 4, 4], [20, 7, 4], [24, 2, 6], [30, 3, 2]],
            [[0, 7, 4], [4, 6, 2], [6, 7, 2], [8, 9, 8], [16, 8, 4], [20, 7, 4], [24, 4, 8]],
            [[0, 2, 2], [2, 4, 2], [4, 7, 4], [8, 9, 4], [12, 7, 4], [16, 11, 6], [22, 9, 2], [24, 7, 8]]
        ]
    };

    // Рисунки ударных на такт из 16 шагов: x — удар, o — тихий
    const STYLES = {
        menu: {
            bpm: 76, mode: 'major', motifs: 'ballad', lead: 'piano', comp: [], bass: [], bassKind: 'sub',
            verse: {}, drop: {},
            progs: ['0:add9 9:m7 5:M7 7:sus', '0:add9 7:M 9:m7 5:M7', '5:M7 4:m7 2:m7 0:add9']
        },
        house: {
            bpm: 124, mode: 'minor', motifs: 'dance', lead: 'piano', bassKind: 'synth',
            verse: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...x.' },
            drop: { kick: 'x...x...x...x...', clap: '....x.......x...', openhat: '..x...x...x...x.', hat: 'oo.ooo.ooo.ooo.o', shaker: 'x.o.x.o.x.o.x.o.' },
            comp: [[0, 2], [3, 2], [6, 2], [10, 2], [13, 2]],
            bass: [[2, 2, 0], [6, 2, 0], [10, 2, 12], [14, 2, 0]],
            progs: ['0:m7 8:M7 3:M 10:M', '8:M7 10:M 0:m7 7:m7', '5:m7 8:M7 3:M7 10:sus']
        },
        pop: {
            bpm: 120, mode: 'major', motifs: 'dance', lead: 'bell', bassKind: 'synth',
            verse: { kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
            drop: { kick: 'x...x...x...x...', snare: '....x.......x...', clap: '....x.......x...', openhat: '..x...x...x...x.', hat: 'x.o.x.o.x.o.x.o.' },
            comp: [[0, 3], [3, 3], [6, 2], [8, 3], [11, 3], [14, 2]],
            bass: [[0, 3, 0], [3, 3, 0], [6, 2, 12], [8, 3, 0], [11, 3, 7], [14, 2, 12]],
            progs: ['0:M 7:M 9:m 5:M', '5:M 7:M 4:m 9:m', '9:m 5:M 0:M 7:sus']
        },
        trance: {
            bpm: 138, mode: 'minor', motifs: 'drive', lead: 'lead', bassKind: 'synth', arp: [0, 1, 2, 3, 2, 1, 2, 3],
            verse: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...x.' },
            drop: { kick: 'x...x...x...x...', clap: '....x.......x...', openhat: '..x...x...x...x.', hat: 'xo.oxo.oxo.oxo.o', ride: 'x...x...x...x...' },
            comp: [[0, 6], [6, 6], [12, 4]],
            bass: [[1, 1, 0], [2, 1, 0], [3, 1, 12], [5, 1, 0], [6, 1, 0], [7, 1, 12], [9, 1, 0], [10, 1, 0], [11, 1, 12], [13, 1, 0], [14, 1, 0], [15, 1, 12]],
            progs: ['0:m 8:M 3:M 10:M', '8:M 10:M 0:m 0:m', '5:m 0:m 8:M 7:M']
        },
        dnb: {
            bpm: 172, mode: 'minor', motifs: 'ballad', lead: 'piano', bassKind: 'sub',
            verse: { kick: 'x.........x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
            drop: { kick: 'x.x.......xx....', snare: '....x..o.o..x..o', hat: 'x.x.x.xxx.x.x.x.', ride: 'x...x...x...x...' },
            comp: [[0, 6], [7, 3], [10, 6]],
            bass: [[0, 6, 0], [7, 2, 0], [10, 4, 12], [14, 2, 7]],
            progs: ['0:m7 8:M7 5:m7 10:M', '8:M7 7:m7 0:madd9 3:M7', '5:m7 10:7 3:M7 8:M7']
        },
        rock: {
            bpm: 150, mode: 'phrygian', motifs: 'drive', lead: 'lead', bassKind: 'pick', guitar: true,
            verse: { kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
            drop: { kick: 'x.xx..x.x.xx..xx', snare: '....x.......x...', openhat: 'x...x...x...x...', ride: '..x...x...x...x.' },
            comp: [[0, 4], [8, 4]],
            bass: [[0, 2, 0], [2, 2, 0], [4, 2, 0], [6, 2, 0], [8, 2, 0], [10, 2, 0], [12, 2, 12], [14, 2, 0]],
            progs: ['0:5 0:5 1:5 10:5', '0:5 8:5 10:5 0:5', '5:5 3:5 1:5 0:5']
        },
        chill: {
            bpm: 100, mode: 'dorian', motifs: 'ballad', lead: 'piano', bassKind: 'sub',
            verse: { kick: 'x.........x.....', snare: '....o.......o...', shaker: 'x.o.x.o.x.o.x.o.' },
            drop: { kick: 'x......x..x.....', clap: '....x.......x...', hat: 'x.x.x.xox.x.x.x.', shaker: 'o.x.o.x.o.x.o.x.' },
            comp: [[0, 5], [6, 4], [11, 5]],
            bass: [[0, 6, 0], [10, 4, 0], [14, 2, 7]],
            progs: ['0:m7 5:7 0:m7 10:M7', '3:M7 5:7 7:m7 0:madd9', '10:M7 3:M7 5:7 0:m7']
        },
        cave: {
            bpm: 110, mode: 'phrygian', motifs: 'drive', lead: 'piano', bassKind: 'sub',
            verse: { kick: 'x.........x.....', snare: '........x.......', tom: '..............o.' },
            drop: { kick: 'x..x......x..x..', snare: '........x.......', tom: '.....o.o.....o.o', hat: 'x.x.x.x.x.x.x.x.' },
            comp: [[0, 8], [11, 4]],
            bass: [[0, 8, 0], [10, 3, 0], [13, 3, 1]],
            progs: ['0:m 1:M 0:m 10:m', '8:M 1:M 0:madd9 0:m', '5:m 1:M 8:M 0:m']
        },
        xmas: {
            bpm: 126, mode: 'major', motifs: 'carol', lead: 'bell', bassKind: 'pick',
            verse: { kick: 'x.......x.......', snare: '....o.......o...', sleigh: 'x.o.x.o.x.o.x.o.' },
            drop: { kick: 'x...x...x...x...', snare: '....x.......x...', sleigh: 'x.oox.oox.oox.oo', openhat: '..x...x...x...x.' },
            comp: [[0, 2], [4, 3], [8, 2], [12, 3]],
            bass: [[0, 4, 0], [4, 4, 7], [8, 4, 12], [12, 4, 7]],
            progs: ['0:M 5:M 7:7 0:M', '0:M 9:m 2:m7 7:7', '5:M 0:M 2:7 7:7']
        }
    };

    const THEME_STYLE = { city: 'house', winter: 'xmas', space: 'trance', cave: 'cave', sunset: 'house', ocean: 'chill', lava: 'rock', matrix: 'dnb', candy: 'pop', storm: 'dnb' };

    function styleName(level, h) {
        if (!level) return 'menu';
        if (level.isXmas) return 'xmas';
        const themed = THEME_STYLE[level.theme];
        if (level.tier === 'demon') return themed === 'dnb' ? 'dnb' : 'rock';
        if (themed) return themed;
        const pool = level.tier === 'easy' ? ['pop', 'house', 'chill'] : ['house', 'trance', 'dnb'];
        return pool[h % pool.length];
    }

    // Форма песни в тактах; после конца повторяется всё, кроме вступления
    const FORM = [['intro', 4], ['verse', 8], ['build', 4], ['drop', 8], ['break', 4], ['build', 4], ['drop', 8]];
    const MENU_FORM = [['intro', 8], ['verse', 8], ['break', 8], ['verse', 8]];

    function compose(level) {
        const h = hash(level ? `${level.id}:${level.name}` : 'menu');
        const name = styleName(level, h);
        const style = STYLES[name];
        // Свой темп уровня совпадает с сеткой долей в редакторе (доля 0 — в x = 0)
        const bpm = level?.bpm >= 60 && level.bpm <= 240 ? level.bpm
            : level ? style.bpm + (level.tier === 'demon' && name !== 'dnb' ? 6 : 0) : style.bpm;
        const pick = (h >>> 5) % 3;
        const progs = style.progs.map(chords);
        return {
            name, style, bpm,
            tier: level?.tier || 'easy',
            heavy: level?.tier === 'demon',
            tonic: level ? 40 + (h >>> 11) % 8 : 41,
            scale: SCALES[style.mode],
            form: level ? FORM : MENU_FORM,
            verse: progs[pick],
            drop: progs[(pick + 1) % 3],
            bridge: progs[(pick + 2) % 3],
            motif: MOTIFS[style.motifs][(h >>> 8) % 3],
            answer: MOTIFS[style.motifs][((h >>> 8) + 1) % 3],
            cache: new Map()
        };
    }

    function sectionAt(s, bar) {
        const total = s.form.reduce((n, f) => n + f[1], 0);
        const intro = s.form[0][1];
        let b = bar < total ? bar : intro + (bar - intro) % (total - intro);
        for (const [name, length] of s.form) {
            if (b < length) return { name, index: b, length };
            b -= length;
        }
    }

    // Нота мелодии: ступень гаммы относительно основы аккорда
    function melodyNote(s, chord, degree, base) {
        const scale = s.scale;
        let at = 0;
        scale.forEach((v, i) => { if (Math.abs(v - chord.offset) < Math.abs(scale[at] - chord.offset)) at = i; });
        const d = at + degree;
        let note = scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
        // Не даём мелодии тереться с терцией аккорда, взятой не из гаммы
        if (chord.quality[0] === 'M' || chord.quality === '7') { if ((note - chord.offset + 120) % 12 === 3) note++; }
        return s.tonic + base + note;
    }

    // Аккорд в среднем регистре, обращения подбираются сами — голоса двигаются плавно
    function voicing(s, chord, low = 55) {
        return QUALITY[chord.quality].map(i => {
            const n = s.tonic + chord.offset + i;
            return low + ((n - low) % 12 + 12) % 12;
        }).sort((a, b) => a - b);
    }

    const bassNote = (s, chord) => {
        const n = s.tonic + chord.offset;
        return n > 47 ? n - 12 : n < 36 ? n + 12 : n;
    };

    // Все ноты одного такта: { s: шаг 0–15, i: инструмент, n: нота или имя, d: длина в шагах, v: сила }
    function barNotes(s, bar) {
        let list = s.cache.get(bar);
        if (list) return list;
        list = [];
        const put = (step, i, n, d = 1, v = 1) => list.push({ s: step, i, n, d, v });
        const section = sectionAt(s, bar);
        const { name, index, length } = section;
        const style = s.style;
        const prog = name === 'drop' ? s.drop : name === 'break' ? s.bridge : s.verse;
        const chord = prog[index % prog.length];
        const notes = voicing(s, chord);
        const root = bassNote(s, chord);
        const menu = s.name === 'menu';
        const last = index === length - 1;

        const melody = (inst, base, vel, thin = false) => {
            // Фраза из восьми тактов: A A' A B
            const phrase = Math.floor(index / 2) % 4;
            const motif = phrase === 3 ? s.answer : s.motif;
            const half = (index % 2) * 16;
            motif.forEach(([step, degree, len], k) => {
                if (step < half || step >= half + 16 || (thin && k % 3 === 1)) return;
                const final = phrase === 1 && k === motif.length - 1;
                put(step - half, inst, melodyNote(s, chord, final ? degree - 2 : degree, base), len, vel * (step % 8 ? 0.85 : 1));
            });
        };
        // Балладная левая рука: бас и разложенный аккорд восьмыми
        const arpeggio = vel => {
            put(0, 'piano', root, 8, vel);
            put(8, 'piano', root + 7, 8, vel * 0.7);
            [0, 1, 2, 1, 3, 2, 1, 2].forEach((k, i) => {
                const n = k < notes.length ? notes[k] : notes[0] + 12;
                put(i * 2, 'piano', n, 4, vel * (i % 4 ? 0.5 : 0.65));
            });
        };
        const kit = (pattern, vel = 1) => {
            for (const [drumName, steps] of Object.entries(pattern)) {
                [...steps].forEach((c, step) => { if (c !== '.') put(step, 'drum', drumName, 1, vel * (c === 'x' ? 1 : 0.45)); });
            }
        };
        const bassLine = (vel = 1) => {
            for (const [step, len, semi] of style.bass) put(step, 'bass', root + semi, len, vel);
        };
        const comp = vel => {
            for (const [step, len] of style.comp) {
                if (style.guitar) put(step, 'guitar', root, len, vel);
                else for (const n of notes) put(step, 'piano', n, len, vel * 0.55);
            }
        };
        const fill = from => {
            const toms = [1.5, 1.25, 1, 0.78];
            list = list.filter(e => !(e.i === 'drum' && e.s >= from && e.n !== 'kick'));
            for (let step = from; step < 16; step++) {
                const k = Math.floor((step - from) / (16 - from) * 4);
                if (step % 4 === 3 || s.style === STYLES.dnb) put(step, 'drum', 'snare', 1, 0.5 + 0.03 * step);
                else put(step, 'tom', toms[k], 1, 0.7 + 0.02 * step);
            }
        };

        if (name === 'intro') {
            arpeggio(menu ? 0.85 : 0.9);
            put(0, 'strings', notes, 16, menu ? 0.65 : 0.55);
            if (menu ? index >= 4 : index >= 2) melody('piano', 24, 0.85);
            if (menu && index === 0) put(0, 'bass', root, 16, 0.3);
            if (!menu && last) {
                put(8, 'riser', null, 8, 0.5);
                fill(10);
            }
        } else if (name === 'verse') {
            if (menu) {
                arpeggio(0.75);
                melody('piano', 24, 0.95);
                put(0, 'strings', notes, 16, 0.6);
                put(0, 'bass', root, 14, 0.4);
                if (index % 4 === 3) put(12, 'bell', notes[2] + 24, 4, 0.35);
            } else {
                if (index === 0) put(0, 'drum', 'crash', 1, 0.7);
                kit(style.verse);
                bassLine(0.85);
                if (style.guitar) {
                    // Приглушённый «чуг» восьмыми, акценты открытые
                    for (let step = 0; step < 16; step += 2) put(step, 'guitar', root, step % 8 ? 1 : 3, step % 8 ? 0.6 : 0.85);
                } else comp(0.75);
                put(0, 'strings', notes, 16, 0.45);
                if (index >= 4) melody(style.lead === 'lead' ? 'piano' : style.lead, 24, 0.8, true);
                if (index % 4 === 3) fill(last ? 8 : 12);
            }
        } else if (name === 'build') {
            const stage = index / length;
            for (let step = 0; step < 16; step += 4) put(step, 'drum', 'kick', 1, 0.8);
            const every = index === 0 ? 4 : index === 1 ? 2 : 1;
            for (let step = 0; step < (last ? 12 : 16); step += every) put(step, 'drum', 'snare', 1, 0.25 + 0.5 * (stage + step / 16 / length));
            for (let step = 0; step < (last ? 12 : 16); step += index < 2 ? 4 : 2) {
                for (const n of notes) put(step, 'piano', n + (index >= 2 ? 12 : 0), 2, 0.35 + 0.3 * stage);
            }
            put(0, 'strings', notes.map(n => n + 12), last ? 12 : 16, 0.4 + 0.4 * stage);
            if (index === 0) put(0, 'riser', null, length * 16 - 4, 1);
            for (let step = 0; step < (last ? 12 : 16); step += 2) put(step, 'bass', root + (step % 4 ? 12 : 0), 1, 0.55 + 0.35 * stage);
            if (last) [1.45, 1.2, 0.95, 0.75].forEach((rate, k) => put(12 + k, 'tom', rate, 1, 1));
        } else if (name === 'drop') {
            if (index % 4 === 0) {
                put(0, 'drum', 'crash', 1, 1);
                if (index === 0) put(0, 'boom', null, 4, 1);
            }
            kit(style.drop);
            // У сложных уровней грув плотнее
            if (s.heavy) for (let step = 1; step < 16; step += 2) put(step, 'drum', step % 8 === 7 && s.name !== 'dnb' ? 'kick' : 'hat', 1, 0.4);
            bassLine(1);
            comp(0.95);
            put(0, 'strings', notes, 16, 0.55);
            melody(style.lead, style.lead === 'bell' ? 36 : 24, 1);
            if (style.lead !== 'piano') melody('piano', 24, 0.75);
            else melody('piano', 36, 0.45);
            if (s.name === 'xmas') melody('piano', 24, 0.55, true);
            if (s.name === 'xmas' && s.heavy) for (const step of [0, 6, 8, 14]) put(step, 'guitar', root, step % 8 ? 2 : 5, 0.75);
            if (style.arp) for (let step = 0; step < 16; step++) put(step, 'pluck', notes[style.arp[step % 8] % notes.length] + (step % 8 === 3 ? 24 : 12), 1, 0.7);
            if (index % 4 === 3) fill(last ? 8 : 12);
        } else { // break: рояль и струнные без бочки
            arpeggio(0.8);
            melody('piano', 24, 1);
            put(0, 'strings', notes, 16, 0.75);
            if (!menu) {
                put(0, 'bass', root, 14, 0.45);
                if (index === 0) put(0, 'drum', 'crash', 1, 0.6);
                for (let step = 4; step < 16; step += 8) put(step, 'drum', s.name === 'xmas' ? 'sleigh' : 'ride', 1, 0.5);
                if (last) fill(12);
            }
            if (s.name === 'xmas' || menu) put(0, 'bell', notes[0] + 24, 8, 0.4);
        }
        list.sort((a, b) => a.s - b.s);
        s.cache.set(bar, list);
        return list;
    }

    function playNote(e, at, step) {
        const dur = e.d * step;
        switch (e.i) {
        case 'drum': drum(at, e.n, e.v); break;
        case 'tom': drum(at, 'tom', e.v, e.n); break;
        case 'piano': piano(at, e.n, dur, e.v); break;
        case 'bell': bell(at, e.n, e.v); break;
        case 'bass': bass(at, e.n, dur * 0.85, e.v, song.style.bassKind); break;
        case 'strings': strings(at, e.n, dur * 0.95, e.v); break;
        case 'pluck': pluck(at, e.n, dur, e.v); break;
        case 'lead': lead(at, e.n, dur, e.v); break;
        case 'guitar': guitar(at, e.n, dur, e.v); break;
        case 'riser': hiss(at, dur, 0.09 * e.v, 350, 9000, 'bandpass'); break;
        case 'boom':
            tone(at, 90, 0.7, 'sine', 0.22, 32);
            hiss(at, 0.7, 0.06, 2500);
            break;
        }
    }

    // Один шаг = 1/16 такта
    function playStep(step, at, speed = 1) {
        const len = 15 / song.bpm / speed;
        const inBar = step % 16;
        for (const e of barNotes(song, Math.floor(step / 16))) {
            if (e.s === inBar) playNote(e, at, len);
        }
    }

    // После паузы посреди такта доигрываем остаток струнных и баса
    function resumeBar(step, at, speed) {
        const len = 15 / song.bpm / speed;
        const inBar = step % 16;
        if (!inBar) return;
        for (const e of barNotes(song, Math.floor(step / 16))) {
            if ((e.i === 'strings' || e.i === 'bass') && e.s < inBar && e.s + e.d > inBar + 1) playNote({ ...e, d: e.s + e.d - inBar }, at, len);
        }
    }

    function sampleId(i, n) {
        return i === 'piano' ? ['piano', sampleKey(n, 3)] : i === 'bell' ? ['bell', sampleKey(n, 6)] : i === 'drum' ? ['drum', n] : i === 'tom' ? ['drum', 'tom'] : null;
    }

    function warmUp(s) {
        const wanted = new Map();
        const total = s.form.reduce((n, f) => n + f[1], 0);
        for (let bar = 0; bar < total; bar++) {
            for (const e of barNotes(s, bar)) {
                const id = sampleId(e.i, e.n);
                if (id) wanted.set(id.join(':'), id);
            }
        }
        warmQueue = [...wanted.values()];
    }

    // Считаем по одному ещё не готовому сэмплу за вызов
    function warmStep() {
        while (warmQueue.length) {
            const [kind, key] = warmQueue.shift();
            if (!samples.has(`${kind}:${key}`)) { sample(kind, key); return; }
        }
    }

    // ---------- Ритм-уровни: аранжировка строится из тех же cues, что и препятствия ----------
    const PRESS_CUES = ['jump', 'orb', 'hold'];
    const SUSTAINED = ['hold', 'pad', 'riser', 'build'];
    const RHYTHM_ROOTS = [45, 41, 48, 43]; // Am F C G
    const RHYTHM_CHORDS = [[57, 60, 64], [57, 60, 65], [55, 60, 64], [55, 59, 62]];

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
            if (b >= buildStart) put(b + 0.75, 'hat');
        }
        // Рояль: вступление разложенными аккордами, дальше тихий аккомпанемент между долями
        for (let b = 0; b < end; b++) {
            const chord = RHYTHM_CHORDS[Math.floor(b / 4) % 4];
            if (b % 4 === 0) put(b, 'keys', { notes: [RHYTHM_ROOTS[Math.floor(b / 4) % 4], ...chord], dur: beats(b < first ? 4 : 1.4), vel: b < first ? 0.75 : 0.5 });
            if (b < first) put(b + 0.5, 'keys', { notes: [chord[b % 3] + 12], dur: beats(1), vel: 0.55 });
            else if (b % 4 === 1 || b % 4 === 3) put(b + 0.5, 'keys', { notes: chord, dur: beats(0.4), vel: b >= buildStart ? 0.55 : 0.34 });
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

        // Финал: 16 долей нарастания, дробь учащается 1 -> 1/2 -> 1/4 -> 1/8 доли, удар ровно на финише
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
            drum(at, 'hat', e.step ? 0.9 : 0.5);
            break;
        case 'kick':
            drum(at, 'kick', 0.9);
            break;
        case 'hat':
            drum(at, 'hat', 0.75);
            break;
        case 'bass':
            bass(at, e.root - 12, 0.15 / speed, 0.75, 'synth');
            break;
        case 'pad':
            strings(at, [12, 19, 24].map(n => e.root + n), dur, 0.6, 1500);
            break;
        case 'keys':
            for (const n of e.notes) piano(at, n, dur, e.vel);
            break;
        case 'pickup': // тихий «тик» за долю до прыжка
            tone(at, 523, 0.06, 'triangle', 0.09);
            break;
        case 'jump': // главный акцент: хлопок + яркая нота
            drum(at, 'clap', 1.6);
            tone(at, 880, 0.14, 'square', 0.13);
            tone(at, 1320, 0.1, 'triangle', 0.12);
            break;
        case 'orb': // звон без шума: второе нажатие в воздухе
            tone(at, 1760, 0.38, 'sine', 0.22);
            tone(at, 2637, 0.26, 'sine', 0.11);
            bell(at, 93, 0.8);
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
            drum(at, 'tom', 0.45 + e.step * 0.05, 0.75 + e.step * 0.075);
            break;
        case 'portal': {
            drum(at, 'crash', 1);
            tone(at, 95, 0.45, 'sine', 0.2, 38);
            const notes = e.mode === 'cube' ? [81, 76, 69] : [69, 76, 81];
            notes.forEach((n, i) => piano(at + i * 0.045 / speed, n, 0.6 / speed, 0.8));
            break;
        }
        case 'build':
            hiss(at, dur, 0.1, 250, 8000);
            swell(at, 110, 880, dur, 'sawtooth', 0.022);
            break;
        case 'roll':
            drum(at, 'snare', 0.25 + e.level * 0.65);
            break;
        case 'final':
            if (!tail) tail = createBus();
            output = tail;
            tone(at, 130, 0.9, 'sine', 0.26, 33);
            drum(at, 'kick', 1);
            drum(at, 'crash', 1.3);
            for (const n of [33, 45, 57, 64, 69, 73, 76, 81]) piano(at, n, 2, 0.75);
            strings(at, [57, 64, 69, 73], 1.4, 1, 3000);
            output = null;
            break;
        }
    }

    function cueTick(time, speed, restart) {
        // +6 мс — задержка компрессора на мастере
        const latency = Math.min(0.1, audioCtx.outputLatency || audioCtx.baseLatency || 0) + 0.006;
        const measured = audioCtx.currentTime - time / speed;
        if (restart) {
            dropTail();
            newBus();
            events = arrange(activeLevel);
            warmQueue = [['drum', 'clap'], ['drum', 'crash'], ['drum', 'tom'], ['drum', 'snare'], ...events.flatMap(e => e.notes || []).map(n => ['piano', sampleKey(n, 3)])];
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
            if (ringing) setTimeout(() => release(ringing), 3600);
            menuNotBefore = audioCtx.currentTime + 2;
        } else {
            dropTail();
        }
        events = null;
    }

    // Время уровня: физика копит player.t; без него восстанавливаем по позиции
    const playerTime = () => Number.isFinite(player.t) ? player.t : player.x / 10.8;

    function tick() {
        if (!unlocked || !audioCtx) return;
        const playing = gameState === 'PLAYING' && activeLevel && player;
        if (events && !playing) finishCueTrack();
        const frozen = playing && typeof isGameFrozen === 'function' && isGameFrozen();
        const silent = !enabled || document.hidden || audioCtx.state !== 'running'
            || (playing && (player.dead || mhState.frameStepper || frozen));
        if (silent) { dropBus(); dropTail(); trackKey = ''; events = null; return; }
        warmStep();

        const key = playing ? `${activeLevel.id}:${activeLevel.name}:${activeLevel.bpm || ''}:${activeLevel.theme || ''}` : 'menu';
        const speed = playing ? mhState.speed : 1;
        if (!playing && trackKey !== key) menuStart = Math.max(audioCtx.currentTime, menuNotBefore);
        const time = playing ? playerTime() : audioCtx.currentTime - menuStart;

        const jumped = time < lastTime - 0.05 || time > lastTime + 0.5;
        const restart = !bus || trackKey !== key || jumped;
        if (playing && activeLevel.cues && activeLevel.bpm) {
            const resumed = restart || !events;
            trackKey = key;
            lastTime = time;
            cueTick(time, speed, resumed);
            return;
        }
        events = null;
        if (restart) {
            // После смерти и паузы песню не пересобираем: сэмплы и такты уже посчитаны
            if (!song || song.key !== key) {
                song = compose(playing ? activeLevel : null);
                song.key = key;
                warmUp(song);
            }
            trackKey = key;
            newBus();
            nextStep = Math.ceil(time / (15 / song.bpm) - 0.001);
            if (nextStep > 0) resumeBar(nextStep, audioCtx.currentTime + 0.01, speed);
        }
        lastTime = time;

        const stepLen = 15 / song.bpm;
        while (nextStep * stepLen < time + LOOKAHEAD * speed) {
            const delay = (nextStep * stepLen - time) / speed;
            if (delay > -0.03 && nextStep >= 0) playStep(nextStep, audioCtx.currentTime + Math.max(0, delay) + 0.01, speed);
            nextStep++;
        }
    }

    // Планирует кусок песни целиком: для проверки через OfflineAudioContext (audioCtx = он)
    function render(level, from, to) {
        newBus();
        if (level?.cues) {
            for (const e of arrange(level)) if (e.t >= from && e.t < to) playEvent(e, e.t - from + 0.01, e.dur, 1);
            return;
        }
        song = compose(level);
        const len = 15 / song.bpm;
        for (let step = Math.round(from / len); step * len < to; step++) playStep(step, Math.max(0, step * len - from) + 0.01);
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
        // Значок динамика: волны, когда звук включён, и крестик, когда выключен
        const mark = enabled ? '<path d="M16 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13"/>' : '<path d="m16 9 6 6m0-6-6 6"/>';
        btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="display:inline-block;vertical-align:middle" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${mark}</svg>`;
        btn.setAttribute('aria-pressed', String(enabled));
    }

    function toggle() {
        enabled = !enabled;
        try { localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off'); } catch (e) {}
        updateButton();
        showToast(enabled ? 'Музыка включена' : 'Музыка выключена');
    }

    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', (e) => {
        unlock();
        if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)) toggle();
    }, true);
    window.addEventListener('load', updateButton);
    setInterval(tick, 25);

    return { setVolume, toggle, arrange, compose, sectionAt, barNotes, render };
})();

function toggleMusic() {
    Music.toggle();
}
