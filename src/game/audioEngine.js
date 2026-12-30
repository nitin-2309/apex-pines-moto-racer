/**
 * Procedural Web Audio API Soundscape for Himalayan Mountain Motorcycle Riding:
 * - Engine RPM rumble & exhaust note (scales with speed & gear)
 * - Wind rush & tyre-road interaction
 * - Monsoon rain ambience & mountain wind
 * - Occasional distant forest bird chirps
 */
class MountainAudioEngine {
  constructor() {
    this.ctx = null;
    this.started = false;
    this.muted = false;
    this.masterGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.windFilter = null;
    this.windGain = null;
    this.rainGain = null;
    this.birdTimer = null;
  }

  start() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.45;
    this.masterGain.connect(this.ctx.destination);

    // 1. Motorcycle Engine (Dual detuned oscillators -> warm lowpass exhaust filter)
    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc2.type = 'triangle';
    this.engineOsc1.frequency.value = 46;
    this.engineOsc2.frequency.value = 92;

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 220;
    this.engineFilter.Q.value = 2.2;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.22;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOsc1.start();
    this.engineOsc2.start();

    // Shared noise buffer for wind, tyre-road, and rain
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // 2. Wind & Tyre-Road Noise
    const windSource = this.ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 320;
    this.windFilter.Q.value = 0.8;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.04;

    windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSource.start();

    // 3. Rain Ambience
    const rainSource = this.ctx.createBufferSource();
    rainSource.buffer = noiseBuffer;
    rainSource.loop = true;

    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 1200;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;

    rainSource.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    rainSource.start();

    // 4. Subtle Himalayan Forest Bird Chirps
    this.birdTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      if (Math.random() > 0.45) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const baseFreq = 2200 + Math.random() * 1400;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, now + 0.07);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.9, now + 0.14);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.035, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.17);
    }, 3200);

    this.started = true;
  }

  update({ speed = 0, gear = 'N', isRaining = false, paused = false }) {
    if (!this.started || !this.ctx) return;

    const now = this.ctx.currentTime;
    const targetMaster = this.muted || paused ? 0 : 0.45;
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.08);

    const absSpeed = Math.abs(speed);
    const gearNum = gear === 'N' || gear === 'R' ? 1 : Number(gear) || 1;
    const kmh = absSpeed * 3.6;

    // Realistic RPM curve per gear
    const gearMin = (gearNum - 1) * 20;
    const rpmNorm = Math.min(1, Math.max(0.12, (kmh - gearMin * 0.7) / 48));

    const baseHz = 44 + rpmNorm * 88;
    this.engineOsc1.frequency.setTargetAtTime(baseHz, now, 0.06);
    this.engineOsc2.frequency.setTargetAtTime(baseHz * 2.01, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(180 + rpmNorm * 620, now, 0.06);
    this.engineGain.gain.setTargetAtTime(0.16 + rpmNorm * 0.14, now, 0.06);

    // Wind & tyre noise scales with speed
    const speedNorm = Math.min(1, absSpeed / 38.5);
    this.windFilter.frequency.setTargetAtTime(260 + speedNorm * 950, now, 0.08);
    this.windGain.gain.setTargetAtTime(0.03 + speedNorm * 0.24, now, 0.08);

    // Rain ambience
    this.rainGain.gain.setTargetAtTime(isRaining ? 0.14 : 0, now, 0.2);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, this.ctx.currentTime, 0.05);
    }
  }
}

export const audioEngine = new MountainAudioEngine();
