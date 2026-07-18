// Web Audio API Retro Synth Sound Generator
// Safe and self-contained. No external files needed.

let audioCtx: AudioContext | null = null;
let isMuted = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    // Standard AudioContext
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  
  // Resume context if suspended (browser security policy)
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch((err) => console.log('AudioContext resume failed:', err));
  }
  
  return audioCtx;
}

export function toggleMute(): boolean {
  isMuted = !isMuted;
  return isMuted;
}

export function getMuteState(): boolean {
  return isMuted;
}

// 8-Bit Laser Shoot
export function playShootSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle'; // Retro feel
  osc.frequency.setValueAtTime(880, now);
  // Fast slide down
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.15);

  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.15);
}

// Enemy Fire Laser (different sound pitch)
export function playEnemyShootSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(300, now);
  osc.frequency.exponentialRampToValueAtTime(80, now + 0.2);

  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.2);
}

// Retro Explosion Sound using Noise Buffer or quick wave sweep
export function playExplosionSound(intensity: 'small' | 'medium' | 'large') {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const duration = intensity === 'small' ? 0.2 : intensity === 'medium' ? 0.4 : 0.8;
  const gain = ctx.createGain();
  gain.connect(ctx.destination);

  // Generate retro-style noise using a white noise buffer
  const bufferSize = ctx.sampleRate * duration;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  // Bandpass filter to make it sound like a retro explosion
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  
  if (intensity === 'small') {
    filter.frequency.setValueAtTime(400, now);
    filter.frequency.exponentialRampToValueAtTime(100, now + duration);
    gain.gain.setValueAtTime(0.2, now);
  } else if (intensity === 'medium') {
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(80, now + duration);
    gain.gain.setValueAtTime(0.3, now);
  } else {
    // Player explosion - deep and low
    filter.frequency.setValueAtTime(200, now);
    filter.frequency.exponentialRampToValueAtTime(40, now + duration);
    gain.gain.setValueAtTime(0.4, now);
  }

  gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

  noise.connect(filter);
  filter.connect(gain);

  noise.start(now);
  noise.stop(now + duration);

  // For large explosions, also add a low pitch sine boom
  if (intensity === 'large') {
    const boomOsc = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boomOsc.type = 'sawtooth';
    boomOsc.frequency.setValueAtTime(100, now);
    boomOsc.frequency.exponentialRampToValueAtTime(30, now + 0.6);
    boomGain.gain.setValueAtTime(0.3, now);
    boomGain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
    
    boomOsc.connect(boomGain);
    boomGain.connect(ctx.destination);
    boomOsc.start(now);
    boomOsc.stop(now + 0.6);
  }
}

// Retro Coin Jingle
export function playCoinSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  
  // Coin sounds are usually two quick high notes
  playTone(987.77, 0.08, now, 'square'); // B5
  playTone(1318.51, 0.25, now + 0.08, 'square'); // E6
}

// Extra Life Jingle
export function playExtraLifeSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Upward arpeggio
  const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
  notes.forEach((freq, idx) => {
    playTone(freq, 0.1, now + idx * 0.08, 'square');
  });
}

// Stage Start Melody (A gorgeous 8-bit retro fanfare!)
export function playStageStartSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  
  // Classic 8-bit Galaga-style entry jingle
  // Notes and durations
  const melody = [
    { note: 587.33, dur: 0.1 }, // D5
    { note: 659.25, dur: 0.1 }, // E5
    { note: 698.46, dur: 0.1 }, // F5
    { note: 783.99, dur: 0.15 }, // G5
    { note: 0, dur: 0.05 },      // Pause
    { note: 783.99, dur: 0.1 }, // G5
    { note: 880.00, dur: 0.1 }, // A5
    { note: 987.77, dur: 0.15 }, // B5
    { note: 1046.50, dur: 0.3 }  // C6
  ];

  let currentOffset = 0;
  melody.forEach((item) => {
    if (item.note > 0) {
      playTone(item.note, item.dur, now + currentOffset, 'square', 0.08);
    }
    currentOffset += item.dur;
  });
}

// Level Up Victory Melody
export function playStageClearSound() {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const melody = [
    { note: 523.25, dur: 0.08 }, // C5
    { note: 587.33, dur: 0.08 }, // D5
    { note: 659.25, dur: 0.08 }, // E5
    { note: 783.99, dur: 0.08 }, // G5
    { note: 880.00, dur: 0.08 }, // A5
    { note: 1046.50, dur: 0.2 }  // C6
  ];

  let currentOffset = 0;
  melody.forEach((item) => {
    playTone(item.note, item.dur, now + currentOffset, 'triangle', 0.12);
    currentOffset += item.dur;
  });
}

// Utility function to play a single clean synth tone
function playTone(
  frequency: number,
  duration: number,
  startTime: number,
  type: 'sine' | 'square' | 'sawtooth' | 'triangle' = 'sine',
  volume = 0.1
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(volume, startTime);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration);
}
