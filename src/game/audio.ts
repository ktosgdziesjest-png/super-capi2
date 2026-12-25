import { LevelTheme } from './types';

interface ThemeTrack {
  stepMs: number;
  leadType: OscillatorType;
  arpType: OscillatorType;
  bassType: OscillatorType;
  leadVol: number;
  arpVol: number;
  bassVol: number;
  drumVol: number;
  /** Note numbers in MIDI (0 = rest). All arrays have 32 eighth-note steps. */
  melody: number[];
  arp: number[];
  bass: number[];
  /** Percussion pattern: 0 = none, 1 = kick, 2 = snare/clap, 3 = hat/shaker */
  drums: number[];
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const THEME_TRACKS: Record<LevelTheme, ThemeTrack> = {
  meadow: {
    stepMs: 165,
    leadType: 'triangle',
    arpType: 'sine',
    bassType: 'triangle',
    leadVol: 0.048,
    arpVol: 0.022,
    bassVol: 0.046,
    drumVol: 0.042,
    melody: [
      72, 0, 76, 79, 81, 0, 79, 76,
      74, 0, 77, 79, 76, 0, 72, 0,
      72, 74, 76, 79, 84, 0, 81, 79,
      77, 76, 74, 72, 74, 0, 71, 0,
    ],
    arp: [
      60, 64, 67, 64, 65, 69, 72, 69,
      62, 65, 69, 65, 60, 64, 67, 64,
      60, 64, 67, 64, 69, 72, 76, 72,
      65, 69, 72, 69, 67, 71, 74, 71,
    ],
    bass: [
      48, 0, 48, 0, 53, 0, 53, 0,
      50, 0, 50, 0, 48, 0, 55, 0,
      48, 0, 52, 0, 57, 0, 57, 0,
      53, 0, 50, 0, 55, 0, 55, 0,
    ],
    drums: [
      1, 0, 3, 0, 2, 0, 3, 0,
      1, 0, 3, 0, 2, 0, 3, 3,
      1, 0, 3, 0, 2, 0, 3, 0,
      1, 1, 3, 0, 2, 0, 3, 2,
    ],
  },
  forest: {
    stepMs: 185,
    leadType: 'sine',
    arpType: 'triangle',
    bassType: 'sine',
    leadVol: 0.056,
    arpVol: 0.021,
    bassVol: 0.05,
    drumVol: 0.028,
    melody: [
      74, 0, 77, 79, 81, 0, 79, 77,
      76, 0, 72, 74, 77, 0, 0, 0,
      81, 0, 84, 81, 79, 0, 77, 76,
      74, 76, 77, 74, 72, 0, 69, 0,
    ],
    arp: [
      62, 65, 69, 65, 62, 67, 70, 67,
      60, 64, 67, 64, 62, 65, 69, 65,
      65, 69, 72, 69, 60, 64, 67, 64,
      62, 65, 69, 65, 57, 60, 64, 60,
    ],
    bass: [
      50, 0, 0, 50, 46, 0, 0, 46,
      48, 0, 0, 48, 50, 0, 53, 0,
      53, 0, 0, 53, 48, 0, 0, 48,
      50, 0, 46, 0, 45, 0, 52, 0,
    ],
    drums: [
      1, 0, 3, 0, 0, 3, 0, 0,
      1, 0, 3, 0, 0, 3, 3, 0,
      1, 0, 3, 0, 0, 3, 0, 0,
      1, 0, 3, 0, 2, 0, 3, 0,
    ],
  },
  desert: {
    stepMs: 170,
    leadType: 'square',
    arpType: 'triangle',
    bassType: 'sawtooth',
    leadVol: 0.024,
    arpVol: 0.024,
    bassVol: 0.02,
    drumVol: 0.044,
    // D Phrygian dominant caravan groove
    melody: [
      74, 0, 75, 78, 79, 0, 78, 75,
      74, 75, 74, 70, 69, 0, 0, 0,
      74, 0, 78, 79, 81, 0, 79, 78,
      75, 74, 75, 78, 74, 0, 69, 0,
    ],
    arp: [
      62, 66, 69, 66, 63, 67, 70, 67,
      62, 66, 69, 66, 57, 62, 66, 62,
      62, 66, 69, 66, 67, 70, 74, 70,
      63, 67, 70, 67, 62, 66, 69, 66,
    ],
    bass: [
      38, 0, 38, 45, 39, 0, 39, 0,
      38, 0, 45, 0, 33, 0, 38, 0,
      38, 0, 38, 45, 43, 0, 43, 0,
      39, 0, 43, 0, 38, 0, 45, 0,
    ],
    drums: [
      1, 0, 2, 1, 0, 2, 3, 2,
      1, 0, 2, 0, 1, 3, 2, 0,
      1, 0, 2, 1, 0, 2, 3, 2,
      1, 2, 3, 1, 2, 0, 3, 2,
    ],
  },
  volcano: {
    stepMs: 145,
    leadType: 'square',
    arpType: 'sawtooth',
    bassType: 'sawtooth',
    leadVol: 0.025,
    arpVol: 0.014,
    bassVol: 0.026,
    drumVol: 0.052,
    // Driving E Phrygian / minor action theme
    melody: [
      76, 76, 0, 79, 80, 0, 79, 76,
      74, 0, 72, 74, 76, 0, 0, 71,
      76, 0, 81, 80, 79, 0, 76, 74,
      72, 74, 76, 71, 69, 71, 72, 0,
    ],
    arp: [
      64, 67, 71, 64, 60, 64, 67, 60,
      62, 65, 69, 62, 59, 63, 66, 59,
      64, 67, 71, 64, 65, 69, 72, 65,
      60, 64, 67, 60, 59, 62, 66, 63,
    ],
    bass: [
      40, 40, 40, 0, 48, 48, 0, 48,
      43, 43, 0, 43, 47, 0, 47, 45,
      40, 40, 40, 0, 41, 41, 0, 41,
      48, 0, 45, 0, 47, 47, 47, 0,
    ],
    drums: [
      1, 3, 2, 3, 1, 1, 2, 3,
      1, 3, 2, 3, 1, 3, 2, 2,
      1, 3, 2, 3, 1, 1, 2, 3,
      1, 2, 1, 3, 2, 2, 1, 2,
    ],
  },
  sky: {
    stepMs: 160,
    leadType: 'sine',
    arpType: 'triangle',
    bassType: 'sine',
    leadVol: 0.056,
    arpVol: 0.024,
    bassVol: 0.044,
    drumVol: 0.024,
    // Airy G major music-box melody
    melody: [
      79, 0, 83, 86, 88, 0, 86, 83,
      81, 0, 84, 81, 79, 0, 74, 0,
      83, 0, 86, 91, 88, 0, 86, 84,
      83, 81, 79, 78, 79, 0, 0, 0,
    ],
    arp: [
      67, 71, 74, 79, 64, 67, 71, 76,
      69, 72, 76, 72, 67, 71, 74, 71,
      67, 71, 74, 79, 60, 64, 67, 72,
      69, 72, 74, 78, 67, 71, 74, 79,
    ],
    bass: [
      55, 0, 0, 55, 52, 0, 0, 52,
      57, 0, 0, 54, 55, 0, 50, 0,
      55, 0, 0, 55, 48, 0, 0, 48,
      50, 0, 54, 0, 55, 0, 0, 0,
    ],
    drums: [
      1, 0, 3, 0, 3, 0, 3, 0,
      1, 0, 3, 0, 2, 0, 3, 0,
      1, 0, 3, 0, 3, 0, 3, 0,
      1, 0, 3, 3, 2, 0, 3, 0,
    ],
  },
  fortress: {
    stepMs: 158,
    leadType: 'sawtooth',
    arpType: 'square',
    bassType: 'triangle',
    leadVol: 0.022,
    arpVol: 0.013,
    bassVol: 0.052,
    drumVol: 0.048,
    // C harmonic minor baroque castle march
    melody: [
      72, 0, 75, 79, 80, 0, 79, 75,
      74, 0, 77, 74, 71, 0, 67, 0,
      72, 75, 79, 84, 83, 0, 79, 75,
      74, 75, 74, 72, 71, 0, 72, 0,
    ],
    arp: [
      60, 63, 67, 63, 56, 60, 63, 60,
      58, 62, 65, 62, 55, 59, 62, 59,
      60, 63, 67, 63, 60, 63, 67, 63,
      56, 60, 63, 60, 55, 59, 62, 59,
    ],
    bass: [
      48, 0, 48, 0, 44, 0, 44, 0,
      46, 0, 46, 0, 43, 0, 43, 47,
      48, 0, 48, 0, 41, 0, 41, 0,
      44, 0, 41, 0, 43, 0, 43, 0,
    ],
    drums: [
      1, 0, 3, 0, 2, 0, 3, 1,
      1, 0, 3, 0, 2, 0, 2, 3,
      1, 0, 3, 0, 2, 0, 3, 1,
      1, 1, 2, 0, 2, 3, 2, 0,
    ],
  },
  night: {
    stepMs: 198,
    leadType: 'triangle',
    arpType: 'sine',
    bassType: 'sine',
    leadVol: 0.044,
    arpVol: 0.02,
    bassVol: 0.042,
    drumVol: 0.022,
    // A minor moonlit celesta lullaby
    melody: [
      69, 0, 72, 76, 77, 0, 76, 72,
      74, 0, 71, 69, 68, 0, 0, 0,
      76, 0, 79, 77, 76, 0, 72, 71,
      69, 71, 72, 68, 69, 0, 0, 0,
    ],
    arp: [
      57, 60, 64, 69, 53, 57, 60, 65,
      50, 53, 57, 62, 52, 56, 59, 64,
      57, 60, 64, 69, 53, 57, 60, 65,
      50, 53, 57, 60, 52, 56, 59, 64,
    ],
    bass: [
      45, 0, 0, 45, 41, 0, 0, 41,
      50, 0, 0, 50, 40, 0, 44, 0,
      45, 0, 0, 45, 41, 0, 0, 41,
      45, 0, 40, 0, 45, 0, 0, 0,
    ],
    drums: [
      1, 0, 0, 3, 0, 0, 3, 0,
      1, 0, 0, 3, 2, 0, 3, 0,
      1, 0, 0, 3, 0, 0, 3, 0,
      1, 0, 3, 0, 2, 0, 3, 0,
    ],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private currentTheme: LevelTheme = 'meadow';
  private nextNoteTime = 0;
  private stepIndex = 0;
  private visibilityBound = false;

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.9;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (!this.visibilityBound) {
      this.visibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.ctx.suspend().catch(() => {});
        } else if (!this.muted) {
          this.ctx.resume().catch(() => {});
        }
      });
    }
    if (this.ctx.state === 'suspended' && !document.hidden) {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  isMuted(): boolean {
    return this.muted;
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.015);
    }
    if (muted) {
      this.stopMusic();
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    if (!this.musicEnabled) {
      this.stopMusic();
    }
    return this.musicEnabled;
  }

  startMusic(theme: LevelTheme = 'meadow') {
    this.currentTheme = theme;
    if (this.muted || !this.musicEnabled) return;
    this.stopMusic();
    if (!this.ctx) return;
    this.stepIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.04;

    const scheduleAheadSec = 0.14;
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const track = THEME_TRACKS[this.currentTheme] ?? THEME_TRACKS.meadow;
      const stepSec = track.stepMs / 1000;
      if (this.nextNoteTime < this.ctx.currentTime - 0.15) {
        this.nextNoteTime = this.ctx.currentTime + 0.02;
      }
      while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadSec) {
        this.scheduleStep(track, this.stepIndex, this.nextNoteTime, stepSec);
        this.nextNoteTime += stepSec;
        this.stepIndex = (this.stepIndex + 1) % 32;
      }
    }, 35);
  }

  private scheduleStep(track: ThemeTrack, step: number, time: number, stepSec: number) {
    const leadMidi = track.melody[step];
    if (leadMidi > 0) {
      this.scheduleTone(midiToHz(leadMidi), track.leadType, time, stepSec * 0.88, track.leadVol, 0.992);
    }
    const arpMidi = track.arp[step];
    if (arpMidi > 0) {
      this.scheduleTone(midiToHz(arpMidi), track.arpType, time, stepSec * 0.65, track.arpVol);
    }
    const bassMidi = track.bass[step];
    if (bassMidi > 0) {
      this.scheduleTone(midiToHz(bassMidi), track.bassType, time, stepSec * 1.15, track.bassVol);
    }
    const drum = track.drums[step];
    if (drum === 1) this.scheduleKick(time, track.drumVol);
    else if (drum === 2) this.scheduleSnare(time, track.drumVol * 0.72);
    else if (drum === 3) this.scheduleHat(time, track.drumVol * 0.42);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private pitchJitter(base: number, pct = 0.08): number {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  private scheduleTone(
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    volume: number,
    slideEndRatio?: number
  ) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), startTime);
    if (slideEndRatio && slideEndRatio > 0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slideEndRatio), startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private scheduleKick(startTime: number, volume: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.09);
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.11);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(startTime);
    osc.stop(startTime + 0.12);
  }

  private scheduleSnare(startTime: number, volume: number) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, startTime);
    filter.Q.value = 1.2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    src.start(startTime);
    src.stop(startTime + 0.1);
  }

  private scheduleHat(startTime: number, volume: number) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6200, startTime);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.045);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    src.start(startTime);
    src.stop(startTime + 0.05);
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    volume: number,
    slideEndRatio?: number,
    delaySec = 0
  ) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    this.scheduleTone(freq, type, this.ctx.currentTime + delaySec, duration, volume, slideEndRatio);
  }

  playJump(isDouble = false) {
    const base = isDouble ? 420 : 280;
    this.playTone(this.pitchJitter(base), 'triangle', 0.14, 0.09, 1.9);
  }

  playPluck() {
    this.playTone(this.pitchJitter(240), 'sine', 0.11, 0.11, 2.5);
  }

  playThrow() {
    this.playTone(this.pitchJitter(340), 'triangle', 0.12, 0.08, 0.6);
  }

  playPineapple() {
    this.playTone(this.pitchJitter(520), 'square', 0.09, 0.045, 0.45);
    this.playTone(this.pitchJitter(320), 'triangle', 0.12, 0.07, 1.5);
  }

  playCoin() {
    this.playTone(987.77, 'sine', 0.08, 0.075);
    this.playTone(1318.51, 'sine', 0.16, 0.07, undefined, 0.055);
  }

  playPowerUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 'triangle', 0.14, 0.085, undefined, i * 0.055);
    });
  }

  playStomp() {
    this.playTone(this.pitchJitter(190), 'triangle', 0.13, 0.12, 0.4);
  }

  playBossHit() {
    this.playTone(165, 'square', 0.12, 0.08, 0.48);
    this.playTone(290, 'sawtooth', 0.14, 0.06, 0.55, 0.04);
  }

  playKo() {
    this.playTone(this.pitchJitter(300), 'square', 0.1, 0.06, 0.35);
    this.playTone(540, 'triangle', 0.14, 0.075, 1.4, 0.045);
  }

  playHurt() {
    this.playTone(300, 'sawtooth', 0.22, 0.075, 0.42);
  }

  playShieldBreak() {
    this.playTone(620, 'triangle', 0.18, 0.09, 0.3);
  }

  playSplash() {
    this.playTone(this.pitchJitter(210), 'sine', 0.14, 0.07, 1.65);
  }

  playPow() {
    this.playTone(150, 'sawtooth', 0.32, 0.12, 0.25);
  }

  playRevive() {
    this.playTone(440, 'sine', 0.1, 0.08);
    this.playTone(659.25, 'sine', 0.12, 0.08, undefined, 0.06);
    this.playTone(880, 'sine', 0.2, 0.09, undefined, 0.12);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
    notes.forEach((n, i) => {
      this.playTone(n, 'triangle', 0.24, 0.1, undefined, times[i]);
    });
  }

  playDefeat() {
    const notes = [392.0, 349.23, 329.63, 261.63];
    notes.forEach((n, i) => {
      this.playTone(n, 'triangle', 0.24, 0.085, undefined, i * 0.15);
    });
  }
}

export const sound = new SoundEngine();
