// Lightweight Web Audio API synthesizer for calm tactile tones (zero external audio files)

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public playTone(frequency: number, durationMs = 140, type: OscillatorType = 'sine', gainPeak = 0.08): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.02);
  }

  // Pleasant pentatonic scale mapped to 3x3 sequence tiles
  public playGridTile(index: number): void {
    const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    const freq = pentatonic[index % pentatonic.length];
    this.playTone(freq, 170, 'triangle', 0.09);
  }

  public playClick(): void {
    this.playTone(480, 55, 'sine', 0.05);
  }

  public playSuccess(): void {
    if (this.muted) return;
    this.playTone(523.25, 110, 'triangle', 0.07);
    window.setTimeout(() => this.playTone(659.25, 150, 'triangle', 0.07), 70);
  }

  public playError(): void {
    this.playTone(175, 200, 'sawtooth', 0.045);
  }
}

export const soundEngine = new SoundEngine();
