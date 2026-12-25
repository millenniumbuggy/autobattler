// Kurze Klänge ohne Dateien, erzeugt mit WebAudio. Startet erst nach einem Klick des Spielers.
let context = null; let master = null; let noise = null; let muted = false; const last = {};

export function wakeSound() {
  if (context || typeof AudioContext === 'undefined') return;
  try {
    context = new AudioContext(); master = context.createGain(); master.gain.value = muted ? 0 : 0.35; master.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = noise.getChannelData(0); for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  } catch { context = null; }
}
export function setMuted(value) { muted = value; if (master) master.gain.value = value ? 0 : 0.35; }

function burst(frequency, q, length, volume, type = 'bandpass', delay = 0) {
  const at = context.currentTime + delay; const source = context.createBufferSource(); source.buffer = noise;
  const filter = context.createBiquadFilter(); filter.type = type; filter.frequency.value = frequency; filter.Q.value = q;
  const gain = context.createGain(); gain.gain.setValueAtTime(volume, at); gain.gain.exponentialRampToValueAtTime(0.0005, at + length);
  source.connect(filter).connect(gain).connect(master); source.start(at, Math.random() * 0.7, length + 0.02);
}
function tone(frequency, length, volume, type = 'triangle', delay = 0, slide = 1) {
  const at = context.currentTime + delay; const source = context.createOscillator(); source.type = type;
  source.frequency.setValueAtTime(frequency, at); source.frequency.linearRampToValueAtTime(frequency * slide, at + length);
  const gain = context.createGain(); gain.gain.setValueAtTime(0.0005, at); gain.gain.linearRampToValueAtTime(volume, at + 0.03); gain.gain.exponentialRampToValueAtTime(0.0005, at + length);
  source.connect(gain).connect(master); source.start(at); source.stop(at + length + 0.02);
}
const SOUNDS = {
  clash: [0.05, () => { burst(2400 + Math.random() * 2600, 9, 0.09, 0.35); }],
  arrow: [0.07, () => { burst(1500, 2, 0.12, 0.1); }],
  charge: [0.12, () => { burst(180, 1, 0.22, 0.9, 'lowpass'); }],
  drum: [0.1, () => { tone(92, 0.24, 0.6, 'sine', 0, 0.6); }],
  horn: [0.4, () => { tone(196, 0.5, 0.24, 'sawtooth'); tone(294, 0.8, 0.26, 'sawtooth', 0.32); }],
  answer: [0.4, () => { tone(147, 0.7, 0.22, 'sawtooth', 0, 0.94); }],
  fall: [0.4, () => { tone(165, 0.9, 0.3, 'sawtooth', 0, 0.5); burst(300, 1, 0.4, 0.5, 'lowpass'); }],
  win: [1, () => { [262, 330, 392, 523].forEach((f, i) => tone(f, i === 3 ? 0.9 : 0.24, 0.24, 'sawtooth', i * 0.17)); }],
  lose: [1, () => { [220, 196, 165].forEach((f, i) => tone(f, 0.5, 0.22, 'sawtooth', i * 0.3)); }],
  pick: [0.03, () => { tone(520, 0.07, 0.14, 'square'); }],
  coin: [0.03, () => { tone(880, 0.07, 0.1, 'square'); tone(1320, 0.12, 0.1, 'square', 0.06); }]
};
export function play(name) {
  if (!context || muted) return;
  const [pause, run] = SOUNDS[name]; const now = context.currentTime;
  if (now - (last[name] ?? -9) < pause) return;
  last[name] = now; run();
}
