/*
 * Fuga de Little Richard — efeitos sonoros 8-bit com WebAudio (sem arquivos de áudio).
 */
(function (root) {
  'use strict';

  const MUTE_KEY = 'fugaDaNonna.mudo';
  let ac = null;
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { /* sem storage */ }

  function audio() {
    if (!ac) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  function tone(freq, dur, { type = 'square', vol = 0.06, to = null, delay = 0 } = {}) {
    if (muted) return;
    const a = audio();
    if (!a) return;
    const t0 = a.currentTime + delay;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, { vol = 0.2, freq = 2500, delay = 0, filter = 'highpass' } = {}) {
    if (muted) return;
    const a = audio();
    if (!a) return;
    const t0 = a.currentTime + delay;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = filter;
    f.frequency.value = freq;
    const g = a.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(a.destination);
    src.start(t0);
  }

  // som de laser: frequência deslizando + vibrato (LFO) + volume com ataque e queda
  function zap(from, to, dur, { type = 'sawtooth', vol = 0.1, attack = 0.01, vibRate = 0, vibDepth = 0, delay = 0 } = {}) {
    if (muted) return;
    const a = audio();
    if (!a) return;
    const t0 = a.currentTime + delay;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    if (vibRate) {
      const lfo = a.createOscillator();
      const depth = a.createGain();
      lfo.frequency.value = vibRate;
      depth.gain.value = vibDepth;
      lfo.connect(depth).connect(osc.frequency);
      lfo.start(t0);
      lfo.stop(t0 + dur + 0.02);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.setValueAtTime(vol, t0 + Math.max(attack, dur * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  root.SFX = {
    unlock() { audio(); },
    jump() { tone(320, 0.12, { to: 680 }); },
    point() {
      tone(880, 0.07, { vol: 0.05 });
      tone(1320, 0.12, { vol: 0.05, delay: 0.07 });
    },
    crash() { // prato quebrando
      noise(0.45, { vol: 0.35, freq: 2200 });
      noise(0.25, { vol: 0.2, freq: 5000, delay: 0.06 });
      tone(2400, 0.09, { type: 'triangle', vol: 0.08, to: 1200 });
      tone(1900, 0.12, { type: 'triangle', vol: 0.06, to: 900, delay: 0.05 });
      tone(2800, 0.08, { type: 'triangle', vol: 0.05, to: 1600, delay: 0.11 });
    },
    warn() {
      tone(988, 0.05, { vol: 0.05 });
      tone(988, 0.05, { vol: 0.05, delay: 0.09 });
    },
    toss() { tone(520, 0.18, { type: 'sawtooth', vol: 0.03, to: 180 }); },
    laserCharge() { // olhos da Nonna carregando: zumbido subindo, com tremido
      zap(140, 1500, 0.92, { type: 'sawtooth', vol: 0.09, attack: 0.6, vibRate: 18, vibDepth: 25 });
      zap(210, 2250, 0.92, { type: 'square', vol: 0.05, attack: 0.6, vibRate: 22, vibDepth: 35 });
    },
    laserFire() { // disparo do laser: "piuuuu" descendo, com vibrato e chiado
      zap(2600, 110, 0.55, { type: 'sawtooth', vol: 0.2, vibRate: 32, vibDepth: 220 });
      zap(1900, 160, 0.5, { type: 'square', vol: 0.12, vibRate: 26, vibDepth: 160, delay: 0.015 });
      tone(90, 0.35, { type: 'triangle', vol: 0.18, to: 45 }); // pancada grave
      noise(0.35, { vol: 0.22, freq: 2500 });
    },
    explode() { // explosão do laser acertando a casa
      noise(0.7, { vol: 0.5, freq: 900, filter: 'lowpass' });
      noise(0.25, { vol: 0.18, freq: 2500 });
      tone(130, 0.5, { type: 'triangle', vol: 0.25, to: 35 });
    },
    rumble() { // casa desabando
      noise(1.6, { vol: 0.6, freq: 350, filter: 'lowpass' });
      noise(1.0, { vol: 0.2, freq: 1500, filter: 'lowpass', delay: 0.15 });
      tone(70, 1.4, { type: 'sawtooth', vol: 0.12, to: 28 });
    },
    sparkle() { // chegada do monstrinho
      [1568, 2093, 1760, 2637].forEach((f, i) => tone(f, 0.08, { type: 'triangle', vol: 0.04, delay: i * 0.07 }));
    },
    bonus() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.09, { vol: 0.05, delay: i * 0.06 }));
    },
    // ---- modo pratos
    catchPlate(n = 1) { // "tlim" de louça, mais agudo quanto maior a pilha
      tone(1500 + n * 140, 0.06, { type: 'triangle', vol: 0.07 });
      tone(2300 + n * 160, 0.05, { type: 'triangle', vol: 0.04, delay: 0.035 });
    },
    deliver() {
      tone(660, 0.05, { vol: 0.045 });
      tone(990, 0.08, { vol: 0.045, delay: 0.05 });
    },
    thud() { // coisa pesada caindo no chão
      noise(0.2, { vol: 0.25, freq: 500, filter: 'lowpass' });
      tone(110, 0.15, { type: 'triangle', vol: 0.12, to: 50 });
    },
    squash() { // Luciorito esmagado
      noise(0.35, { vol: 0.4, freq: 600, filter: 'lowpass' });
      tone(180, 0.35, { type: 'triangle', vol: 0.2, to: 50 });
      tone(320, 0.3, { type: 'square', vol: 0.04, to: 110, delay: 0.18 });
    },
    levelUp() {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.1, { vol: 0.05, delay: i * 0.08 }));
    },
    win() {
      [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i === 6 ? 0.4 : 0.12, { vol: 0.055, delay: i * 0.13 }));
      [262, 330, 392, 523].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.06, delay: i * 0.26 }));
    },
    over() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.16, { vol: 0.05, delay: 0.25 + i * 0.14 }));
    },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) { /* sem storage */ }
      return muted;
    },
    isMuted() { return muted; },
  };
})(window);
