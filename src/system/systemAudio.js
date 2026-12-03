const PREF_KEY = "copland-system-sound-v1";
const lastPlayed = new Map();
let context;

const soundNotes = Object.freeze({
  powerOn: [220, 330, 440],
  eye: [293.66, 392],
  sync: [261.63, 329.63, 392],
  connect: [392, 523.25],
  ready: [261.63, 329.63, 392, 523.25],
  open: [392, 493.88],
  close: [493.88, 392],
  minimize: [523.25, 392],
  restore: [392, 523.25],
  maximize: [349.23, 440],
  wired: [220, 277.18, 369.99],
  notify: [587.33],
  warning: [311.13, 293.66],
  error: [220, 207.65],
  screensaver: [392, 293.66],
  resume: [293.66, 392],
  lock: [392, 311.13],
  unlock: [311.13, 392],
  shutdown: [392, 329.63, 261.63, 196],
  reboot: [392, 329.63, 261.63],
  story: [440, 369.99, 523.25],
});

function readSettings() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(PREF_KEY) || "{}");
    const savedVolume = Number(stored.volume);
    const oldDefault = stored.volumeCustom !== true && savedVolume === 0.18;
    const volume = stored.volume == null || oldDefault ? 0.42 : Math.min(1, Math.max(0, Number.isFinite(savedVolume) ? savedVolume : 0.42));
    return { enabled: stored.enabled !== false, volume, volumeCustom: stored.volumeCustom === true };
  } catch { return { enabled: true, volume: 0.42, volumeCustom: false }; }
}

export function getSystemSoundSettings() { return readSettings(); }

export function setSystemSoundSettings(next) {
  const current = readSettings();
  const value = { enabled: next.enabled ?? current.enabled, volume: Math.min(1, Math.max(0, Number(next.volume ?? current.volume))), volumeCustom: next.volume === undefined ? current.volumeCustom : true };
  try { window.localStorage.setItem(PREF_KEY, JSON.stringify(value)); } catch { /* retain the session preference */ }
  return value;
}

export function unlockSystemAudio() {
  if (typeof window === "undefined") return false;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return false;
  try {
    context ??= new AudioContextClass();
    if (context.state === "suspended") void context.resume().catch(() => {});
    return true;
  } catch { return false; }
}

export function playSystemSound(name) {
  const settings = readSettings();
  if (!settings.enabled || settings.volume <= 0 || !soundNotes[name] || typeof window === "undefined") return false;
  const nowMs = Date.now();
  if (nowMs - (lastPlayed.get(name) ?? 0) < 90) return false;
  lastPlayed.set(name, nowMs);
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return false;
  try { context ??= new AudioContextClass(); } catch { return false; }
  if (context.state !== "running") return false;
  const start = context.currentTime + 0.012;
  const master = context.createGain();
  master.gain.setValueAtTime(Math.max(0.0001, settings.volume * 0.24), start);
  master.gain.exponentialRampToValueAtTime(0.0001, start + Math.min(1.1, soundNotes[name].length * 0.18));
  master.connect(context.destination);
  soundNotes[name].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const when = start + index * 0.13;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, when);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * (name === "shutdown" ? 0.94 : 1.015), when + 0.14);
    envelope.gain.setValueAtTime(0.0001, when);
    envelope.gain.linearRampToValueAtTime(0.6, when + 0.025);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + 0.2);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start(when);
    oscillator.stop(when + 0.22);
  });
  return true;
}

export function disposeSystemAudio() {
  const previous = context;
  context = null;
  if (previous && previous.state !== "closed") void previous.close().catch(() => {});
}
