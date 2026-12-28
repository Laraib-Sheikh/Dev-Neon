// All sound in Baagh Boss is made here, so there are no audio files to load.
const MUTE_KEY = "devneon-games:muted";
const read = () => { try { return localStorage.getItem(MUTE_KEY) === "1"; } catch { return false; } };
let audio, master, engine, siren, wind;
export const sound = {
  muted: read(),
  get out() { return audio && { audio, master }; }, // used to record the game's own sound
  setMuted(value) {
    sound.muted = value;
    window.GameAds?.sound(!value);
    try { localStorage.setItem(MUTE_KEY, value ? "1" : "0"); } catch { /* play on without saving */ }
    if (master) master.gain.value = value ? 0 : 1;
  },
  start() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!audio) {
      audio = new Audio();
      master = audio.createGain(); master.gain.value = sound.muted ? 0 : 1; master.connect(audio.destination);
      const loop = (type, freq, cut) => { const o = audio.createOscillator(), f = audio.createBiquadFilter(), g = audio.createGain(); o.type = type; o.frequency.value = freq; f.type = "lowpass"; f.frequency.value = cut; g.gain.value = 0; o.connect(f).connect(g).connect(master); o.start(); return { o, f, g }; };
      engine = [loop("sawtooth", 50, 400), loop("square", 25, 260)];
      siren = loop("triangle", 700, 1800);
      const n = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
      s.buffer = n; s.loop = true; f.type = "bandpass"; f.frequency.value = 700; f.Q.value = 0.5; g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start();
      wind = { f, g };
    }
    if (audio.state === "suspended") audio.resume();
  },
  tone(freq, length = 0.2, type = "triangle", volume = 0.1, to = freq, delay = 0) {
    if (!audio || sound.muted) return;
    const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g).connect(master); o.start(t); o.stop(t + length);
  },
  chime(...notes) { notes.forEach((n, i) => sound.tone(n, 0.3, "triangle", 0.1, n, i * 0.08)); },
  thud(power = 1) { sound.tone(130, 0.25, "square", 0.12 * power, 38); sound.tone(320, 0.12, "sawtooth", 0.05 * power, 70); },
  // kind: "", "car", "bike", "plane" or "heli". rev is 0 to 1.
  loops(kind, rev, police, noise, clock) {
    if (!audio) return;
    const t = audio.currentTime, base = { car: 48, bike: 75, plane: 62, heli: 26 }[kind] ?? 40, gear = kind === "car" || kind === "bike" ? 0.35 + ((rev * 4) % 1) * 0.5 + rev * 0.5 : 0.5 + rev * 0.7;
    engine.forEach((e, i) => { e.o.frequency.setTargetAtTime(base * (i ? 0.5 : 1) * (0.7 + gear * 1.6), t, 0.06); e.f.frequency.setTargetAtTime(240 + rev * 900, t, 0.1); e.g.gain.setTargetAtTime(kind ? 0.03 + rev * 0.03 : 0, t, 0.1); });
    siren.o.frequency.setTargetAtTime(Math.sin(clock * 5) > 0 ? 880 : 640, t, 0.03);
    siren.g.gain.setTargetAtTime(police * 0.035, t, 0.15);
    wind.g.gain.setTargetAtTime(noise * 0.09, t, 0.2);
  },
};
