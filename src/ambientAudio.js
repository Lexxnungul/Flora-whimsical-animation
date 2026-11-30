/**
 * Subtle generative Web Audio API soundscape for the MoMA exhibit.
 * Produces airy glass/marble harmonic chimes when enabled by the user.
 */
export function createAmbientAudio() {
  let ctx = null;
  let masterGain = null;
  let isPlaying = false;
  let timerId = null;

  // Pentatonic Lydian-ish museum chord frequencies (C4, D4, E4, G4, B4, D5, F#5, A5)
  const notes = [261.63, 293.66, 329.63, 392.0, 493.88, 587.33, 739.99, 880.0];

  function playChime(freq, duration = 4.5, volume = 0.045) {
    if (!ctx || !isPlaying) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.002, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.15;

    osc.connect(gain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.1);
    osc2.stop(now + duration + 0.1);
  }

  function scheduleNext() {
    if (!isPlaying) return;
    const note = notes[Math.floor(Math.random() * notes.length)];
    playChime(note, 4.0 + Math.random() * 2.5, 0.035 + Math.random() * 0.02);
    timerId = window.setTimeout(scheduleNext, 1600 + Math.random() * 2200);
  }

  function toggle() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.7;
      masterGain.connect(ctx.destination);
    }

    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    isPlaying = !isPlaying;
    if (isPlaying) {
      playChime(392.0, 4.5, 0.045);
      scheduleNext();
    } else if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
    return isPlaying;
  }

  function triggerBloomChord() {
    if (!isPlaying) return;
    playChime(587.33, 3.8, 0.04);
    window.setTimeout(() => playChime(739.99, 4.2, 0.03), 180);
  }

  return {
    toggle,
    triggerBloomChord,
  };
}
