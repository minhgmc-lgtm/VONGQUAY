import { Howl } from "howler";

export type TickType = "mechanical" | "woodblock" | "digital" | "retro" | "custom";
export type WinType = "fanfare" | "jackpot" | "magic" | "arcade" | "custom";
export type BgmType = "none" | "suspense" | "lively" | "custom";

export interface SoundConfig {
  soundEnabled: boolean;
  tickType: TickType;
  winType: WinType;
  bgmType: BgmType;
  tickVolume: number; // 0 to 1
  winVolume: number;  // 0 to 1
  bgmVolume: number;  // 0 to 1
  customTickUrl?: string;
  customWinUrl?: string;
  customBgmUrl?: string;
}

// Generates a PCM WAV Data URL from a synthesized AudioBuffer for Howler
function createWavDataUrl(sampleRate: number, channelData: Float32Array): string {
  const numSamples = channelData.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  /* RIFF identifier */
  writeString(view, 0, 'RIFF');
  /* RIFF chunk length */
  view.setUint32(4, 36 + numSamples * 2, true);
  /* RIFF type */
  writeString(view, 8, 'WAVE');
  /* format chunk identifier */
  writeString(view, 12, 'fmt ');
  /* format chunk length */
  view.setUint32(16, 16, true);
  /* sample format (raw) */
  view.setUint16(20, 1, true);
  /* channel count */
  view.setUint16(22, 1, true);
  /* sample rate */
  view.setUint32(24, sampleRate, true);
  /* byte rate (sample rate * block align) */
  view.setUint32(28, sampleRate * 2, true);
  /* block align (channel count * bytes per sample) */
  view.setUint16(32, 2, true);
  /* bits per sample */
  view.setUint16(34, 16, true);
  /* data chunk identifier */
  writeString(view, 36, 'data');
  /* data chunk length */
  view.setUint32(40, numSamples * 2, true);

  // Write PCM samples
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    let s = Math.max(-1, Math.min(1, channelData[i]));
    s = s < 0 ? s * 0x8000 : s * 0x7FFF;
    view.setInt16(offset, s, true);
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return 'data:audio/wav;base64,' + btoa(binary);
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

// Synthesizer preset generators
function generateTickWav(type: TickType): string {
  const sampleRate = 22050;
  let duration = 0.03; // seconds
  if (type === "woodblock") duration = 0.05;
  if (type === "digital") duration = 0.04;
  if (type === "retro") duration = 0.04;

  const numSamples = Math.floor(sampleRate * duration);
  const data = new Float32Array(numSamples);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;

    if (type === "woodblock") {
      // Woodblock resonance
      const freq = 650 * Math.exp(-t * 40);
      sample = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 60);
    } else if (type === "digital") {
      // High pitch digital beep
      const freq = 1200;
      sample = (Math.sin(2 * Math.PI * freq * t) > 0 ? 0.3 : -0.3) * Math.exp(-t * 50);
    } else if (type === "retro") {
      // 8-bit square wave blip
      const freq = 440 + Math.sin(t * 100) * 200;
      sample = (Math.sin(2 * Math.PI * freq * t) > 0 ? 0.4 : -0.4) * (1 - t / duration);
    } else {
      // Mechanical click default (click + noise burst)
      const freq = 900 * Math.exp(-t * 80);
      const noise = (Math.random() * 2 - 1) * 0.2;
      sample = (Math.sin(2 * Math.PI * freq * t) + noise) * Math.exp(-t * 90);
    }
    data[i] = sample;
  }

  return createWavDataUrl(sampleRate, data);
}

function generateWinWav(type: WinType): string {
  const sampleRate = 22050;
  let duration = 1.5;
  if (type === "jackpot") duration = 1.8;
  if (type === "magic") duration = 2.0;

  const numSamples = Math.floor(sampleRate * duration);
  const data = new Float32Array(numSamples);

  if (type === "jackpot") {
    // Rapid coin drops & win tone
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      let sample = 0;
      // Coins jingling at various delays
      const coinTimes = [0, 0.08, 0.15, 0.22, 0.28, 0.35, 0.42, 0.5, 0.6, 0.75, 0.9, 1.1];
      coinTimes.forEach((ct) => {
        if (t >= ct) {
          const dt = t - ct;
          if (dt < 0.1) {
            const freq = 2400 + (ct % 3) * 400;
            sample += Math.sin(2 * Math.PI * freq * dt) * Math.exp(-dt * 35) * 0.25;
          }
        }
      });
      data[i] = Math.max(-1, Math.min(1, sample));
    }
  } else if (type === "magic") {
    // Glissando arpeggio shimmer
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      let sample = 0;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
      notes.forEach((freq, idx) => {
        const startTime = idx * 0.12;
        if (t >= startTime) {
          const dt = t - startTime;
          sample += Math.sin(2 * Math.PI * freq * dt) * Math.exp(-dt * 3.5) * 0.2;
          sample += Math.sin(2 * Math.PI * (freq * 2) * dt) * Math.exp(-dt * 5) * 0.08;
        }
      });
      data[i] = Math.max(-1, Math.min(1, sample));
    }
  } else if (type === "arcade") {
    // 8-bit fanfare
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      let sample = 0;
      const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
      const step = Math.floor(t * 8); // 8 steps per second
      const freq = notes[Math.min(step, notes.length - 1)];
      const sq = Math.sin(2 * Math.PI * freq * t) > 0 ? 0.3 : -0.3;
      sample = sq * Math.max(0, 1 - (t / duration) * 0.7);
      data[i] = sample;
    }
  } else {
    // Fanfare celebratory chime (default)
    const chords = [
      { f: 523.25, t: 0.0 }, // C5
      { f: 659.25, t: 0.1 }, // E5
      { f: 783.99, t: 0.2 }, // G5
      { f: 1046.50, t: 0.35 }, // C6
      { f: 1318.51, t: 0.5 }, // E6
      { f: 1567.98, t: 0.65 }, // G6
    ];
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      let sample = 0;
      chords.forEach(({ f, t: startTime }) => {
        if (t >= startTime) {
          const dt = t - startTime;
          sample += Math.sin(2 * Math.PI * f * dt) * Math.exp(-dt * 2.5) * 0.22;
        }
      });
      data[i] = Math.max(-1, Math.min(1, sample));
    }
  }

  return createWavDataUrl(sampleRate, data);
}

function generateBgmWav(type: BgmType): string {
  if (type === "none") return "";
  const sampleRate = 11025; // Lower sample rate for BGM loop to keep data lightweight
  const duration = 4.0; // 4 seconds loopable
  const numSamples = Math.floor(sampleRate * duration);
  const data = new Float32Array(numSamples);

  if (type === "suspense") {
    // Suspense rhythm beat loop
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      let sample = 0;
      // Pulsing low bass drone (E1/E2)
      sample += Math.sin(2 * Math.PI * 82.4 * t) * 0.15;
      // Ticking pulse every 0.25s
      const beat = (t % 0.25);
      if (beat < 0.05) {
        sample += Math.sin(2 * Math.PI * 440 * beat) * Math.exp(-beat * 40) * 0.12;
      }
      data[i] = Math.max(-1, Math.min(1, sample));
    }
  } else if (type === "lively") {
    // Upbeat rhythmic melody loop
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      let sample = 0;
      const melody = [261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 261.63, 196.00];
      const noteIdx = Math.floor((t * 2) % melody.length); // 2 notes per second
      const freq = melody[noteIdx];
      const noteT = t % 0.5;
      sample += Math.sin(2 * Math.PI * freq * noteT) * Math.exp(-noteT * 6) * 0.15;
      // Bass backing
      sample += Math.sin(2 * Math.PI * (freq / 2) * t) * 0.1;
      data[i] = Math.max(-1, Math.min(1, sample));
    }
  }

  return createWavDataUrl(sampleRate, data);
}

class HowlerManager {
  private tickHowl: Howl | null = null;
  private winHowl: Howl | null = null;
  private bgmHowl: Howl | null = null;

  private currentConfig: SoundConfig = {
    soundEnabled: true,
    tickType: "mechanical",
    winType: "fanfare",
    bgmType: "none",
    tickVolume: 0.8,
    winVolume: 1.0,
    bgmVolume: 0.5,
  };

  constructor() {
    this.updateConfig(this.currentConfig);
  }

  public updateConfig(config: SoundConfig) {
    this.currentConfig = { ...config };

    // Reload Tick Howl
    if (this.tickHowl) {
      this.tickHowl.unload();
    }
    const tickSrc = config.tickType === "custom" && config.customTickUrl
      ? config.customTickUrl
      : generateTickWav(config.tickType);

    if (tickSrc) {
      this.tickHowl = new Howl({
        src: [tickSrc],
        format: config.tickType === "custom" ? undefined : ["wav"],
        volume: config.tickVolume,
      });
    }

    // Reload Win Howl
    if (this.winHowl) {
      this.winHowl.unload();
    }
    const winSrc = config.winType === "custom" && config.customWinUrl
      ? config.customWinUrl
      : generateWinWav(config.winType);

    if (winSrc) {
      this.winHowl = new Howl({
        src: [winSrc],
        format: config.winType === "custom" ? undefined : ["wav"],
        volume: config.winVolume,
      });
    }

    // Reload BGM Howl
    if (this.bgmHowl) {
      this.bgmHowl.stop();
      this.bgmHowl.unload();
      this.bgmHowl = null;
    }

    if (config.bgmType !== "none") {
      const bgmSrc = config.bgmType === "custom" && config.customBgmUrl
        ? config.customBgmUrl
        : generateBgmWav(config.bgmType);

      if (bgmSrc) {
        this.bgmHowl = new Howl({
          src: [bgmSrc],
          format: config.bgmType === "custom" ? undefined : ["wav"],
          volume: config.bgmVolume,
          loop: true,
        });
      }
    }
  }

  public playTick(speedFactor?: number) {
    if (!this.currentConfig.soundEnabled || !this.tickHowl) return;
    try {
      this.tickHowl.volume(this.currentConfig.tickVolume);
      if (speedFactor !== undefined) {
        // Dynamic pitch based on spin speed (clamped between 0.5x and 2.0x rate)
        const rate = Math.max(0.5, Math.min(2.0, speedFactor));
        this.tickHowl.rate(rate);
      } else {
        this.tickHowl.rate(1.0);
      }
      this.tickHowl.play();
    } catch {
      // Ignored
    }
  }

  public playWin() {
    if (!this.currentConfig.soundEnabled) return;
    if (this.bgmHowl && this.bgmHowl.playing()) {
      this.bgmHowl.fade(this.currentConfig.bgmVolume, 0.1, 500);
      setTimeout(() => {
        if (this.bgmHowl) this.bgmHowl.fade(0.1, this.currentConfig.bgmVolume, 1000);
      }, 2500);
    }

    if (this.winHowl) {
      try {
        this.winHowl.volume(this.currentConfig.winVolume);
        this.winHowl.play();
      } catch {
        // Ignored
      }
    }
  }

  public startBgm() {
    if (!this.currentConfig.soundEnabled || !this.bgmHowl) return;
    try {
      this.bgmHowl.volume(this.currentConfig.bgmVolume);
      if (!this.bgmHowl.playing()) {
        this.bgmHowl.play();
      }
    } catch {
      // Ignored
    }
  }

  public stopBgm() {
    if (this.bgmHowl && this.bgmHowl.playing()) {
      this.bgmHowl.stop();
    }
  }
}

export const soundManager = new HowlerManager();
