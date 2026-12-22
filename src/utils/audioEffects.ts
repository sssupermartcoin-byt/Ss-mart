// Web Audio API Synthesizer for Scratch Card and Gift Reveal Sounds
// 100% Client-side, zero external asset dependencies, instant low-latency playback

class SoundManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private lastScratchTime: number = 0;

  constructor() {
    // Check saved mute preference in localStorage
    try {
      const saved = localStorage.getItem('ss_scratch_sound_muted');
      if (saved !== null) {
        this.isMuted = saved === 'true';
      }
    } catch {
      this.isMuted = false;
    }
  }

  // Lazy-initialize and resume AudioContext on first user interaction
  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    try {
      localStorage.setItem('ss_scratch_sound_muted', String(muted));
    } catch {
      // ignore
    }
  }

  public toggleMute(): boolean {
    const newState = !this.isMuted;
    this.setMuted(newState);
    if (!newState) {
      // Play a quick confirmation blip when unmuting
      this.playTone(880, 0.08, 'sine', 0.1);
    }
    return newState;
  }

  // Realistic metallic/foil scratch friction sound
  public playScratchSound(): void {
    if (this.isMuted) return;

    const now = Date.now();
    // Throttle to prevent overlapping audio clipping while maintaining tactile friction feel
    if (now - this.lastScratchTime < 40) return;
    this.lastScratchTime = now;

    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const bufferSize = ctx.sampleRate * 0.06; // 60ms noise burst
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);

      // Generate pinkish/textured noise
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99 * b0 + white * 0.05;
        b1 = 0.95 * b1 + white * 0.11;
        b2 = 0.85 * b2 + white * 0.25;
        output[i] = (b0 + b1 + b2 + white * 0.3) * 0.4;
      }

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = buffer;

      // Bandpass filter to simulate coin scratching on metallic latex foil
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      // Slight pitch variation for natural physical scraping texture
      const randomFreq = 2200 + Math.random() * 1200;
      filter.frequency.setValueAtTime(randomFreq, ctx.currentTime);
      filter.Q.setValueAtTime(2.2, ctx.currentTime);

      // Gain envelope
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.01, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.18 + Math.random() * 0.08, ctx.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.058);

      noiseSource.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      noiseSource.start();
      noiseSource.stop(ctx.currentTime + 0.06);
    } catch {
      // ignore audio errors
    }
  }

  // Celebratory winner fanfare and magical chime played when gift is shown
  public playGiftRevealSound(): void {
    if (this.isMuted) return;

    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      // Arpeggiated victory bell chord: C5 (523Hz), E5 (659Hz), G5 (784Hz), C6 (1046Hz), E6 (1318Hz)
      const notes = [
        { freq: 523.25, time: 0, duration: 0.35, gain: 0.22 },
        { freq: 659.25, time: 0.09, duration: 0.35, gain: 0.24 },
        { freq: 783.99, time: 0.18, duration: 0.4, gain: 0.26 },
        { freq: 1046.5, time: 0.28, duration: 0.8, gain: 0.32 },
        { freq: 1318.51, time: 0.38, duration: 0.9, gain: 0.28 }
      ];

      notes.forEach(({ freq, time, duration, gain }) => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + time);

        // Secondary harmonic overtone for chime sparkle
        const harmonicOsc = ctx.createOscillator();
        const harmonicGain = ctx.createGain();
        harmonicOsc.type = 'sine';
        harmonicOsc.frequency.setValueAtTime(freq * 2, now + time);

        // Envelopes
        noteGain.gain.setValueAtTime(0.001, now + time);
        noteGain.gain.linearRampToValueAtTime(gain, now + time + 0.02);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + time + duration);

        harmonicGain.gain.setValueAtTime(0.001, now + time);
        harmonicGain.gain.linearRampToValueAtTime(gain * 0.4, now + time + 0.02);
        harmonicGain.gain.exponentialRampToValueAtTime(0.0001, now + time + duration * 0.7);

        osc.connect(noteGain);
        noteGain.connect(ctx.destination);

        harmonicOsc.connect(harmonicGain);
        harmonicGain.connect(ctx.destination);

        osc.start(now + time);
        osc.stop(now + time + duration);
        harmonicOsc.start(now + time);
        harmonicOsc.stop(now + time + duration);
      });

      // Celebration sparkle shimmers at the end
      setTimeout(() => {
        if (!this.isMuted) {
          this.playSparkleChime();
        }
      }, 420);
    } catch {
      // ignore
    }
  }

  // Confetti fanfare alias for celebration moments (e.g. e-commerce order confirmation)
  public playConfettiFanfare(): void {
    this.playGiftRevealSound();
  }

  // Celebration bell sound for gift reveal
  public playDivineTempleBell(): void {
    const ctx = this.getContext();
    if (!ctx || this.isMuted) return;

    try {
      const now = ctx.currentTime;
      // Resonant bell frequencies: Fundamental at 528 Hz with authentic brass overtones
      const bellHarmonics = [
        { freq: 528, gain: 0.35, decay: 2.2 },   // Fundamental bell
        { freq: 1056, gain: 0.22, decay: 1.8 },  // Octave
        { freq: 1478, gain: 0.16, decay: 1.4 },  // Minor third overtone
        { freq: 2112, gain: 0.12, decay: 1.1 },  // Upper chime
        { freq: 3168, gain: 0.08, decay: 0.8 }   // Shimmer
      ];

      bellHarmonics.forEach(({ freq, gain, decay }) => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        noteGain.gain.setValueAtTime(0.001, now);
        noteGain.gain.linearRampToValueAtTime(gain, now + 0.015);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

        osc.connect(noteGain);
        noteGain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + decay);
      });

      // Also trigger sparkling confetti chimes
      setTimeout(() => {
        if (!this.isMuted) {
          this.playSparkleChime();
        }
      }, 250);
    } catch {
      // ignore
    }
  }

  // Sparkling celebratory chime shimmer
  private playSparkleChime(): void {
    const ctx = this.getContext();
    if (!ctx || this.isMuted) return;

    try {
      const sparkles = [1567.98, 1760.0, 2093.0, 2637.02];
      const now = ctx.currentTime;

      sparkles.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);

        gain.gain.setValueAtTime(0.001, now + idx * 0.06);
        gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.06 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.4);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.45);
      });
    } catch {
      // ignore
    }
  }

  // Notification Chime: Clean, high-contrast two-tone doorbell chime (F#5 to C#6)
  public playNotificationChime(): void {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const tones = [
        { freq: 739.99, start: 0, duration: 0.28, vol: 0.22 }, // F#5
        { freq: 1108.73, start: 0.14, duration: 0.45, vol: 0.26 } // C#6
      ];

      tones.forEach(({ freq, start, duration, vol }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + start);

        gain.gain.setValueAtTime(0.001, now + start);
        gain.gain.linearRampToValueAtTime(vol, now + start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + start);
        osc.stop(now + start + duration);
      });
    } catch {
      // ignore
    }
  }

  // Simple clean helper for subtle UI button tones
  public playTone(freq: number, duration: number = 0.1, type: OscillatorType = 'sine', volume: number = 0.15): void {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // ignore
    }
  }

  // Melodic signature store opening chime sound ("App open anathum namakunu oru sound varanum")
  public playWelcomeSound(): void {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      // Gentle, pleasant store opening chime: C5 (523Hz) -> E5 (659Hz) -> G5 (784Hz) -> High C6 bell (1046Hz)
      const chord = [
        { freq: 523.25, time: 0, dur: 0.35, vol: 0.16 },
        { freq: 659.25, time: 0.11, dur: 0.35, vol: 0.18 },
        { freq: 783.99, time: 0.22, dur: 0.40, vol: 0.20 },
        { freq: 1046.50, time: 0.35, dur: 0.85, vol: 0.24 }
      ];

      chord.forEach(({ freq, time, dur, vol }) => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + time);

        noteGain.gain.setValueAtTime(0.001, now + time);
        noteGain.gain.linearRampToValueAtTime(vol, now + time + 0.02);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + time + dur);

        osc.connect(noteGain);
        noteGain.connect(ctx.destination);

        osc.start(now + time);
        osc.stop(now + time + dur);
      });
    } catch {
      // ignore
    }
  }
}

export const soundEffects = new SoundManager();
