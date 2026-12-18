// audio.js — tiny WebAudio synth: no audio files, everything is oscillators.
// Card play = soft pluck, attack = thud, heal = rising arpeggio, win/lose
// stingers. M toggles mute; the title screen shows the state.
let ctx = null, muted = false;
export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }
function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  } catch { /* audio is decoration; never break the game for it */ }
}
export const sfx = {
  play:   () => { tone(520, 0.12, 'triangle'); tone(780, 0.1, 'triangle', 0.05, 0.05); },
  attack: () => { tone(140, 0.18, 'square', 0.06); tone(90, 0.22, 'sine', 0.1, 0.02); },
  hurt:   () => tone(220, 0.2, 'sawtooth', 0.04),
  heal:   () => [440, 554, 659].forEach((f, i) => tone(f, 0.16, 'sine', 0.06, i * 0.07)),
  draw:   () => tone(880, 0.07, 'triangle', 0.04),
  win:    () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.08, i * 0.13)),
  lose:   () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.08, i * 0.16)),
  click:  () => tone(660, 0.05, 'triangle', 0.04),
};
