// Gobble Run — synthesized sound. One job: every beep, gobble and sting
// is made with WebAudio oscillators, so the game ships no audio files.
import { AUDIO } from './config.js';

export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensureContext() {
    if (!ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, when = 0, slideTo = null) {
    const ac = ensureContext();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol * AUDIO.masterVolume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, vol = 0.15, when = 0) {
    const ac = ensureContext();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol * AUDIO.masterVolume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.buffer = buffer;
    src.connect(gain).connect(ac.destination);
    src.start(t0);
  }

  const sfx = {
    unlock() { ensureContext(); },
    gobble() {
      tone(320, 0.09, 'sawtooth', 0.22, 0, 180);
      tone(300, 0.09, 'sawtooth', 0.22, 0.1, 170);
      tone(360, 0.14, 'sawtooth', 0.22, 0.2, 220);
    },
    pickup() { tone(660, 0.1, 'sine', 0.22, 0, 990); tone(990, 0.12, 'sine', 0.16, 0.07); },
    seed() { tone(880, 0.07, 'triangle', 0.18, 0, 1320); },
    hurt() { tone(160, 0.25, 'square', 0.25, 0, 70); noiseBurst(0.18, 0.2); },
    knifeWhoosh() { noiseBurst(0.22, 0.12); tone(900, 0.18, 'sine', 0.08, 0, 300); },
    spotted() { tone(220, 0.12, 'square', 0.2, 0, 440); tone(440, 0.12, 'square', 0.2, 0.12, 660); },
    caught() {
      tone(392, 0.22, 'sawtooth', 0.22);
      tone(311, 0.22, 'sawtooth', 0.22, 0.2);
      tone(233, 0.5, 'sawtooth', 0.25, 0.4, 110);
    },
    escaped() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.22, i * 0.13));
    },
    click() { tone(520, 0.05, 'square', 0.12); },
    zone() { tone(392, 0.12, 'triangle', 0.18); tone(523, 0.16, 'triangle', 0.18, 0.1); },
  };

  // A sleepy banjo-ish pluck loop: two bars of a harvest tune, low volume.
  const MELODY = [392, 0, 523, 659, 0, 587, 523, 0, 440, 0, 523, 587, 659, 0, 784, 0];
  function startMusic() {
    if (musicTimer || !ensureContext()) return;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const note = MELODY[musicStep % MELODY.length];
      musicStep += 1;
      if (note) tone(note, 0.22, 'triangle', 0.07);
      if (musicStep % 8 === 0) tone(196, 0.4, 'sine', 0.08);
    }, 210);
  }
  function stopMusic() {
    if (musicTimer) { window.clearInterval(musicTimer); musicTimer = null; }
  }
  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return { sfx, startMusic, stopMusic, toggleMute, isMuted: () => muted };
}
