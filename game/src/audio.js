// Synthesised sound for Nusa Skies: Ring Run.
// No audio files: every sound is built with WebAudio oscillators and filtered
// noise, so the game ships nothing but code. The engine hum follows the
// throttle, the wind rises with speed, and rings, landings and crashes get
// their own short phrases. Audio starts only after a user gesture.
export function createFlightAudio() {
  let audioContext = null;
  let engineOscillator = null;
  let engineGain = null;
  let windSource = null;
  let windGain = null;
  let windFilter = null;
  let enabled = true;

  function ensureContext() {
    if (audioContext) return audioContext;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioContext = new AudioContextClass();
    engineOscillator = audioContext.createOscillator();
    engineOscillator.type = 'sawtooth';
    engineOscillator.frequency.value = 55;
    engineGain = audioContext.createGain();
    engineGain.gain.value = 0;
    const engineFilter = audioContext.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    engineOscillator.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(audioContext.destination);
    engineOscillator.start();

    const noiseLength = audioContext.sampleRate * 2;
    const noiseBuffer = audioContext.createBuffer(1, noiseLength, audioContext.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i += 1) noiseData[i] = Math.random() * 2 - 1;
    windSource = audioContext.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;
    windFilter = audioContext.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 700;
    windFilter.Q.value = 0.6;
    windGain = audioContext.createGain();
    windGain.gain.value = 0;
    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(audioContext.destination);
    windSource.start();
    return audioContext;
  }

  function unlockAudio() {
    const context = ensureContext();
    if (context && context.state === 'suspended') context.resume();
  }

  function playTone(frequency, startAt, duration, type, volume) {
    if (!audioContext || !enabled) return;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, startAt);
    gain.gain.linearRampToValueAtTime(volume, startAt + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(startAt);
    osc.stop(startAt + duration + 0.05);
  }

  return {
    unlockAudio,
    setEnabled(value) {
      enabled = value;
      if (!enabled && engineGain) engineGain.gain.value = 0;
    },
    toggleEnabled() {
      enabled = !enabled;
      if (!enabled && engineGain) engineGain.gain.value = 0;
      return enabled;
    },
    // Called every frame while flying: engine note follows throttle, wind follows speed.
    updateFlightSound(throttle, speedKts, flying) {
      if (!audioContext || !enabled) return;
      const now = audioContext.currentTime;
      const engineTarget = flying ? 0.05 + throttle * 0.06 : 0;
      engineGain.gain.setTargetAtTime(engineTarget, now, 0.1);
      engineOscillator.frequency.setTargetAtTime(48 + throttle * 70, now, 0.1);
      const windTarget = flying ? Math.min(0.12, (speedKts / 420) * 0.12) : 0;
      windGain.gain.setTargetAtTime(windTarget, now, 0.15);
      windFilter.frequency.setTargetAtTime(500 + speedKts * 1.6, now, 0.15);
    },
    playRingChime(streak) {
      if (!audioContext || !enabled) return;
      const now = audioContext.currentTime;
      const base = 660 + Math.min(streak, 8) * 40;
      playTone(base, now, 0.22, 'sine', 0.16);
      playTone(base * 1.5, now + 0.08, 0.3, 'sine', 0.14);
      playTone(base * 2, now + 0.16, 0.36, 'sine', 0.1);
    },
    playMissedRing() {
      if (!audioContext || !enabled) return;
      playTone(220, audioContext.currentTime, 0.18, 'triangle', 0.08);
    },
    playCrash() {
      if (!audioContext || !enabled) return;
      const now = audioContext.currentTime;
      playTone(90, now, 0.5, 'sawtooth', 0.2);
      playTone(55, now + 0.05, 0.6, 'square', 0.14);
    },
    playLandingFanfare() {
      if (!audioContext || !enabled) return;
      const now = audioContext.currentTime;
      const notes = [523, 659, 784, 1047];
      notes.forEach((note, index) => {
        playTone(note, now + index * 0.12, 0.4, 'triangle', 0.14);
      });
    },
    playLowFuelWarning() {
      if (!audioContext || !enabled) return;
      const now = audioContext.currentTime;
      playTone(880, now, 0.1, 'square', 0.06);
      playTone(880, now + 0.18, 0.1, 'square', 0.06);
    },
  };
}
