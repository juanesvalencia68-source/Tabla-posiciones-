/**
 * Web Audio API Sound Synthesizer
 * Realistic Money / Coins Clinking Sound ("Sonido de dinero de monedas") & Victory Fanfare
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private volume: number = 0.9;
  private motivationAudioBytes: ArrayBuffer | null = null;
  private motivationFetchPromise: Promise<ArrayBuffer> | null = null;
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private activeVoiceElement: HTMLAudioElement | null = null;

  constructor() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const savedMuted = localStorage.getItem('sound_muted');
        if (savedMuted !== null) {
          this.isMuted = savedMuted === 'true';
        }
        const savedVolume = localStorage.getItem('sound_volume');
        if (savedVolume !== null) {
          this.volume = parseFloat(savedVolume);
        }
      }
    } catch (err) {
      console.warn('Smart TV restricted localStorage access:', err);
    }
  }

  private initContext(): AudioContext | null {
    try {
      if (!this.ctx && typeof window !== 'undefined') {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) {
          this.ctx = new AudioContextClass();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch (err) {
      console.warn('AudioContext not available on this TV:', err);
      return null;
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    localStorage.setItem('sound_muted', String(muted));
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    localStorage.setItem('sound_volume', String(this.volume));
  }

  public getVolume(): number {
    return this.volume;
  }

  /**
   * Realistic Money / Coins Clinking Sound ("Sonido de dinero de monedas"):
   * Synthesizes cascading metallic coin impacts, bounces and ringing gold/silver clinks.
   */
  public playCoinMoneySound() {
    if (this.isMuted) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(this.volume * 0.85, now);
      masterGain.connect(ctx.destination);

      // Streamlined 3-coin cascade optimized for low-power TV audio processors
      const coinDrops = [
        { time: 0.000, freq: 4186, dur: 0.20, gain: 0.75 },
        { time: 0.055, freq: 4978, dur: 0.24, gain: 0.80 },
        { time: 0.120, freq: 5587, dur: 0.36, gain: 0.70 },
      ];

      coinDrops.forEach(({ time, freq, dur, gain: coinGain }) => {
        const start = now + time;

        // 1. Sharp coin impact
        const clickOsc = ctx.createOscillator();
        const clickGain = ctx.createGain();
        clickOsc.type = 'triangle';
        clickOsc.frequency.setValueAtTime(freq * 1.3, start);
        clickOsc.frequency.exponentialRampToValueAtTime(freq * 0.8, start + 0.02);

        clickGain.gain.setValueAtTime(0, now);
        clickGain.gain.setValueAtTime(coinGain * 0.5, start);
        clickGain.gain.exponentialRampToValueAtTime(0.001, start + 0.025);

        clickOsc.connect(clickGain);
        clickGain.connect(masterGain);

        clickOsc.start(start);
        clickOsc.stop(start + 0.03);

        // 2. Pure metallic coin chime
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        g.gain.setValueAtTime(0, now);
        g.gain.setValueAtTime(coinGain, start);
        g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        osc.connect(g);
        g.connect(masterGain);

        osc.start(start);
        osc.stop(start + dur + 0.01);
      });
    } catch (e) {
      console.warn('Coin audio playback failed:', e);
    }
  }

  /**
   * Cash register sound alias pointing to the realistic coin sound
   */
  public playCashRegisterSound() {
    this.playCoinMoneySound();
  }

  /**
   * Deposit sound alias
   */
  public playDepositSound(_amount?: number) {
    this.playCoinMoneySound();
  }

  /**
   * Triumphant fanfare sound effect when someone reaches or overtakes Top 1.
   */
  public playTop1Fanfare() {
    if (this.isMuted) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(this.volume * 0.7, now);
      masterGain.connect(ctx.destination);

      const notes = [
        { freq: 523.25, time: 0.0, dur: 0.14 },
        { freq: 659.25, time: 0.14, dur: 0.14 },
        { freq: 783.99, time: 0.28, dur: 0.18 },
        { freq: 1046.5, time: 0.46, dur: 0.75 },
      ];

      notes.forEach(({ freq, time, dur }) => {
        const start = now + time;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, start);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2600, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.7, start + 0.02);
        gain.gain.setValueAtTime(0.65, start + dur * 0.7);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);

        osc.start(start);
        osc.stop(start + dur + 0.05);
      });

      // Shimmering chimes at peak
      const sparkleTimes = [0.55, 0.7, 0.85, 1.0];
      sparkleTimes.forEach((sTime, idx) => {
        const start = now + sTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1568 * (1 + idx * 0.25), start);

        gain.gain.setValueAtTime(0.4, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);

        osc.connect(gain);
        gain.connect(masterGain);

        osc.start(start);
        osc.stop(start + 0.3);
      });
    } catch (e) {
      console.warn('Fanfare playback error:', e);
    }
  }

  /**
   * Grand celebration sound when Retención reaches the $550,000 target:
   * triumphant fanfare followed by a celebratory coin cascade.
   */
  public playTargetReachedCelebration() {
    if (this.isMuted) return;
    this.playTop1Fanfare();
    setTimeout(() => this.playCoinMoneySound(), 550);
    setTimeout(() => this.playCoinMoneySound(), 1150);
    setTimeout(() => this.playTop1Fanfare(), 1650);
  }

  private async fetchMotivationAudioBytes(): Promise<ArrayBuffer> {
    if (this.motivationAudioBytes) {
      return this.motivationAudioBytes;
    }
    if (this.motivationFetchPromise) {
      return this.motivationFetchPromise;
    }

    this.motivationFetchPromise = (async () => {
      const response = await fetch('/api/voice/motivation', {
        method: 'GET',
        headers: { Accept: 'audio/wav' },
      });

      if (!response.ok) {
        let errorMessage = `Error ${response.status} al cargar la voz femenina.`;
        try {
          const data = await response.json();
          if (data && typeof data.error === 'string' && data.error.trim()) {
            errorMessage = data.error;
          }
        } catch {
          // ignore JSON parse errors
        }
        throw new Error(errorMessage);
      }

      const bytes = await response.arrayBuffer();
      if (bytes.byteLength <= 44) {
        throw new Error('El audio de voz recibido está vacío.');
      }
      this.motivationAudioBytes = bytes;
      return bytes;
    })();

    try {
      return await this.motivationFetchPromise;
    } finally {
      this.motivationFetchPromise = null;
    }
  }

  /**
   * Plays the female motivational voice ("¡A meter pasta, chicos!") generated by Gemini TTS.
   * Uses AudioContext (best Smart TV compatibility) with HTMLAudioElement fallback.
   */
  public async playMotivationVoice(): Promise<{ ok: boolean; error?: string }> {
    if (this.isMuted) {
      return { ok: true };
    }

    try {
      const bytes = await this.fetchMotivationAudioBytes();

      // Stop any previous overlapping playback
      try {
        this.activeVoiceSource?.stop();
      } catch {
        // ignore if already stopped
      }
      this.activeVoiceSource = null;

      if (this.activeVoiceElement) {
        try {
          this.activeVoiceElement.pause();
          this.activeVoiceElement.currentTime = 0;
        } catch {
          // ignore
        }
        this.activeVoiceElement = null;
      }

      // Primary path: Web Audio API (reliable across Smart TVs & avoids repeated URL creation)
      const ctx = this.initContext();
      if (ctx) {
        try {
          if (ctx.state === 'suspended') {
            await ctx.resume();
          }
          const decoded = await ctx.decodeAudioData(bytes.slice(0));
          const source = ctx.createBufferSource();
          source.buffer = decoded;
          const gainNode = ctx.createGain();
          gainNode.gain.setValueAtTime(Math.min(1, this.volume * 1.05), ctx.currentTime);
          source.connect(gainNode);
          gainNode.connect(ctx.destination);
          source.onended = () => {
            if (this.activeVoiceSource === source) {
              this.activeVoiceSource = null;
            }
          };
          this.activeVoiceSource = source;
          source.start(0);
          return { ok: true };
        } catch {
          // Fall through to HTMLAudioElement playback
        }
      }

      // Secondary path: standard HTMLAudioElement with Blob URL
      const blob = new Blob([bytes], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.volume = Math.min(1, this.volume);
      this.activeVoiceElement = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        if (this.activeVoiceElement === audio) {
          this.activeVoiceElement = null;
        }
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
      };
      await audio.play();
      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'No se pudo reproducir la voz femenina.';
      console.warn('Motivation voice playback failed:', err);
      return { ok: false, error: msg };
    }
  }
}

export const soundEngine = new SoundEngine();
