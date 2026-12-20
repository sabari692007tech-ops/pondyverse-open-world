import type { VehicleType } from './types';

export class PondyAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private oceanFilter: BiquadFilterNode | null = null;
  private oceanGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private stepIdx = 0;

  private masterVol = 0.7;
  private musicVol = 0.35;
  private sfxVol = 0.75;
  private unlocked = false;

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.gain.value = this.masterVol;
      this.musicGain.gain.value = this.musicVol;
      this.sfxGain.gain.value = this.sfxVol;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.initOceanNoise();
      this.initEngineSynth();
      this.startCoastalMusicLoop();
      this.unlocked = true;
    } catch {
      // Ignore Web Audio unsupported errors
    }
  }

  public setVolumes(master: number, music: number, sfx: number): void {
    this.masterVol = master;
    this.musicVol = music;
    this.sfxVol = sfx;
    if (this.masterGain) this.masterGain.gain.value = master;
    if (this.musicGain) this.musicGain.gain.value = music;
    if (this.sfxGain) this.sfxGain.gain.value = sfx;
  }

  private createNoiseBuffer(seconds = 2): AudioBuffer {
    const ctx = this.ctx!;
    const len = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private initOceanNoise(): void {
    if (!this.ctx || !this.sfxGain) return;
    const buf = this.createNoiseBuffer(3);

    // Ocean surf
    const oceanSrc = this.ctx.createBufferSource();
    oceanSrc.buffer = buf;
    oceanSrc.loop = true;
    this.oceanFilter = this.ctx.createBiquadFilter();
    this.oceanFilter.type = 'lowpass';
    this.oceanFilter.frequency.value = 380;
    this.oceanGain = this.ctx.createGain();
    this.oceanGain.gain.value = 0.05;
    oceanSrc.connect(this.oceanFilter);
    this.oceanFilter.connect(this.oceanGain);
    this.oceanGain.connect(this.sfxGain);
    oceanSrc.start();

    // Rain layer
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1800;
    rainFilter.Q.value = 0.7;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.sfxGain);
    rainSrc.start();
  }

  private initEngineSynth(): void {
    if (!this.ctx || !this.sfxGain) return;
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 65;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(this.sfxGain);
    this.engineOsc.start();
  }

  // Original coastal Carnatic-inspired pentatonic synth loop (Hamsadhwani-ish notes: C, D, E, G, B)
  private startCoastalMusicLoop(): void {
    if (this.musicTimer !== null) return;
    const scale = [261.63, 293.66, 329.63, 392.0, 493.88, 523.25, 587.33, 659.25];
    const pattern = [0, 2, 3, 5, 4, 3, 2, 1, 0, 3, 5, 7, 5, 4, 3, 2];
    const bass = [130.81, 130.81, 146.83, 196.0];

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running' || this.musicVol < 0.01) return;
      const now = this.ctx.currentTime;

      // Plucked melody note (veena/synth blend)
      const note = scale[pattern[this.stepIdx % pattern.length]];
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.08, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.6);

      // Warm drone bass on bar start
      if (this.stepIdx % 4 === 0) {
        const bFreq = bass[Math.floor(this.stepIdx / 4) % bass.length];
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bFreq, now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.linearRampToValueAtTime(0.11, now + 0.2);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
        bOsc.connect(bGain);
        bGain.connect(this.musicGain);
        bOsc.start(now);
        bOsc.stop(now + 1.9);
      }

      this.stepIdx++;
    }, 460);
  }

  public updateAmbience(
    distanceToOcean: number,
    rainIntensity: number,
    inVehicle: boolean,
    speedRatio: number,
    vehicleType: VehicleType | null,
    elapsed: number
  ): void {
    if (!this.ctx || !this.unlocked) return;
    const t = this.ctx.currentTime;

    // Modulated ocean surf wave surge
    if (this.oceanGain && this.oceanFilter) {
      const prox = Math.max(0.12, Math.min(1, 1 - distanceToOcean / 260));
      const wave = 0.65 + Math.sin(elapsed * 0.75) * 0.35;
      this.oceanGain.gain.setTargetAtTime(prox * wave * 0.14, t, 0.25);
      this.oceanFilter.frequency.setTargetAtTime(260 + wave * 320, t, 0.25);
    }

    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(rainIntensity * 0.18, t, 0.25);
    }

    if (this.engineGain && this.engineOsc) {
      if (inVehicle && vehicleType) {
        const baseFreq =
          vehicleType === 'motorcycle'
            ? 82
            : vehicleType === 'supercar'
              ? 95
              : vehicleType === 'bus' || vehicleType === 'truck'
                ? 44
                : vehicleType === 'auto'
                  ? 74
                  : vehicleType === 'scooter'
                    ? 120
                    : vehicleType === 'boat'
                      ? 58
                      : 66;
        this.engineOsc.type = vehicleType === 'scooter' ? 'sine' : vehicleType === 'motorcycle' ? 'square' : 'sawtooth';
        this.engineOsc.frequency.setTargetAtTime(baseFreq + speedRatio * (vehicleType === 'supercar' ? 210 : 120), t, 0.08);
        this.engineGain.gain.setTargetAtTime(0.03 + speedRatio * 0.06, t, 0.1);
      } else {
        this.engineGain.gain.setTargetAtTime(0, t, 0.12);
      }
    }
  }

  public playHorn(type: VehicleType | null): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const freqs =
      type === 'bus' || type === 'truck'
        ? [180, 224]
        : type === 'auto'
          ? [420, 510]
          : type === 'boat'
            ? [130, 165]
            : [340, 425];

    freqs.forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.38);
    });
  }

  public playThunder(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(2.2);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(55, now + 2);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 2.15);
  }

  public playSuccess(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.09);
      g.gain.setValueAtTime(0.14, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.42);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.45);
    });
  }

  public playShutter(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(0.08);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    src.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  public playStep(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.06);
    g.gain.setValueAtTime(0.035, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playBump(): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.16);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public speak(text: string, lang: 'en' | 'ta', enabled: boolean): void {
    if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
      utter.rate = 1.02;
      utter.volume = Math.min(1, this.masterVol);
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore synthesis errors
    }
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    try {
      void this.ctx?.close();
    } catch {
      // Ignore
    }
    this.ctx = null;
  }
}
