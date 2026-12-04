'use strict';
// =========================================================
// 2. ЗВУКОВЫЕ ЭФФЕКТЫ (WEB AUDIO API)
// =========================================================
let audioCtx = null;
const sfxNodes = {}; // общий выход эффектов и буфер шума для текущего контекста

function sfxOutput() {
    if (sfxNodes.ctx !== audioCtx) {
        const out = audioCtx.createDynamicsCompressor();
        out.threshold.value = -12;
        out.ratio.value = 4;
        const volume = audioCtx.createGain();
        volume.gain.value = typeof gfx === 'undefined' ? 1 : gfx.sfx;
        out.connect(volume);
        volume.connect(audioCtx.destination);
        sfxNodes.volume = volume;
        const noise = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 0.5), audioCtx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        Object.assign(sfxNodes, { ctx: audioCtx, out, noise });
    }
    return sfxNodes;
}

function sfxEnvelope(source, at, vol, dur, via) {
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(vol, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    if (via) { source.connect(via); via.connect(gain); } else source.connect(gain);
    gain.connect(sfxOutput().out);
    source.start(at);
    source.stop(at + dur + 0.02);
}

function sfxTone(at, type, from, to, vol, dur) {
    const osc = audioCtx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + dur);
    sfxEnvelope(osc, at, vol, dur);
}

function sfxNoise(at, type, from, to, vol, dur) {
    const src = audioCtx.createBufferSource();
    src.buffer = sfxOutput().noise;
    const filter = audioCtx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + dur);
    sfxEnvelope(src, at, vol, dur, filter);
}

const SFX = {
    // Мягкий тихий прыжок: не должен спорить с музыкой
    jump(t) {
        sfxTone(t, 'triangle', 260, 520, 0.07, 0.1);
        sfxNoise(t, 'bandpass', 1200, 3200, 0.025, 0.07);
    },
    // Звон орба: два «стеклянных» обертона
    orb(t) {
        sfxTone(t, 'sine', 660, 880, 0.09, 0.2);
        sfxTone(t, 'sine', 1760, 1760, 0.045, 0.3);
        sfxTone(t, 'sine', 4858, 4858, 0.012, 0.12);
    },
    coin(t) {
        [1319, 1976].forEach((f, i) => {
            sfxTone(t + i * 0.07, 'sine', f, f, 0.1, 0.35);
            sfxTone(t + i * 0.07, 'sine', f * 2.76, f * 2.76, 0.025, 0.14);
        });
    },
    // Гибель: удар, треск осколков и падающий тон
    death(t) {
        sfxTone(t, 'sine', 160, 38, 0.3, 0.34);
        sfxTone(t, 'sawtooth', 320, 55, 0.07, 0.28);
        sfxNoise(t, 'lowpass', 7000, 300, 0.22, 0.36);
        sfxNoise(t + 0.03, 'highpass', 3500, 7000, 0.06, 0.16);
    }
};

function playSfx(type) {
    try {
        if (!SFX[type]) return;
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        SFX[type](audioCtx.currentTime);
    } catch (e) {}
}
