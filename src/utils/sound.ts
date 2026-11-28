/**
 * Minimalist synthesized Web Audio API sound engine + subtle mobile haptic feedback.
 * Zero external audio assets; unlocks automatically on first user gesture and respects Mute.
 */

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

/**
 * Safe cross-browser haptic helper.
 * Guards navigator.vibrate() inside try/catch so iOS Safari and unsupported browsers never throw.
 */
export function triggerHaptic(pattern: number | number[]): void {
  try {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore vibration errors on iOS Safari or restricted browsing contexts
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private vibrate(pattern: number | number[]): void {
    if (this.muted) return;
    triggerHaptic(pattern);
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay resume errors prior to user interaction
      });
    }

    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    options?: {
      type?: OscillatorType;
      gain?: number;
      delaySec?: number;
      endFreq?: number;
    }
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + (options?.delaySec ?? 0);
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = options?.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (options?.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(options.endFreq, now + durationSec);
    }

    const peakGain = options?.gain ?? 0.08;
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(peakGain, now + 0.012);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playTap(): void {
    this.playTone(420, 0.055, { type: 'sine', gain: 0.045, endFreq: 480 });
  }

  public playCorrect(streak = 1): void {
    this.vibrate(15);
    const idx = Math.min(Math.max(streak - 1, 0), PENTATONIC_HZ.length - 1);
    const base = PENTATONIC_HZ[idx];
    this.playTone(base, 0.14, { type: 'sine', gain: 0.075 });
    this.playTone(base * 1.5, 0.11, { type: 'triangle', gain: 0.025, delaySec: 0.02 });
  }

  public playWrong(): void {
    this.vibrate([40, 35, 40]);
    this.playTone(175, 0.16, { type: 'triangle', gain: 0.085, endFreq: 112 });
    this.playTone(130, 0.14, { type: 'sine', gain: 0.05, delaySec: 0.025, endFreq: 96 });
  }

  public playLevelUp(): void {
    this.vibrate(60);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.2, {
        type: i === notes.length - 1 ? 'sine' : 'triangle',
        gain: 0.065,
        delaySec: i * 0.055,
      });
    });
  }

  public playVictory(): void {
    this.vibrate(60);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.28, {
        type: i >= 3 ? 'sine' : 'triangle',
        gain: 0.06,
        delaySec: i * 0.06,
      });
    });
  }

  public playRoundComplete(): void {
    this.vibrate(60);
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((freq, i) => {
      this.playTone(freq, 0.36, {
        type: 'sine',
        gain: 0.055,
        delaySec: i * 0.06,
      });
    });
  }

  public playTick(urgent = false): void {
    this.playTone(urgent ? 880 : 660, 0.04, {
      type: 'sine',
      gain: urgent ? 0.04 : 0.025,
    });
  }

  /** Crisp optical mirror click + 12ms haptic pulse for Laser Bounce */
  public playLaserClick(): void {
    this.vibrate(12);
    this.playTone(760, 0.045, { type: 'triangle', gain: 0.055, endFreq: 1380 });
    this.playTone(1520, 0.035, { type: 'sine', gain: 0.025, delaySec: 0.012, endFreq: 1180 });
  }

  /** Satisfying Target Core charge-up burst + celebration haptic pulse */
  public playLaserBurst(): void {
    this.vibrate(60);
    this.playTone(392, 0.22, { type: 'sawtooth', gain: 0.032, endFreq: 880 });
    const chord = [587.33, 783.99, 1046.5, 1318.51];
    chord.forEach((freq, i) => {
      this.playTone(freq, 0.26, {
        type: i >= 2 ? 'sine' : 'triangle',
        gain: 0.055,
        delaySec: 0.04 + i * 0.045,
      });
    });
  }
}

export const soundEngine = new SoundEngine();
