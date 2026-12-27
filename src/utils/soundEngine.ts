import { StudyArt } from '../types';

/**
 * 書齋聲景與互動音效。
 * 優先使用 public/sounds/ 裡的 CC0 真實錄音（來源見 public/sounds/CREDITS.md）；
 * 錄音還沒載完或載入失敗時，退回原本的 Web Audio 合成音。
 * 處理自動播放解鎖、音樂播放時環境音淡出、總靜音與日夜聲景切換。
 */

type SampleName =
  | 'day' | 'brush' | 'brush2' | 'go' | 'blow' | 'blow2'
  | 'leaf' | 'sip' | 'zheng' | 'chime';

/** 錄音音效整體音量（霜試聽後覺得偏大聲） */
const SAMPLE_SFX_SCALE = 0.55;
/** 兩段一組的錄音響度不同，個別修正讓聽起來一樣大 */
const SAMPLE_TRIM: Partial<Record<SampleName, number>> = { brush: 0.5, blow: 0.75 };
/** 白天竹林環境音的音量 */
const DAY_AMBIENT_GAIN = 0.6;

const SAMPLE_NAMES: SampleName[] = [
  'day', 'brush', 'brush2', 'go', 'blow', 'blow2',
  'leaf', 'sip', 'zheng', 'chime',
];
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private windModGain: GainNode | null = null;
  private ambientRunning = false;

  private eventTimer: number | null = null;
  private stopTimer: number | null = null;
  private isNight = false;
  private isSleeping = false;
  private musicPlaying = false;
  private masterMuted = false;
  private ambientEnabled = true;
  private ambientVolume = 0.25;
  private sfxEnabled = true;
  private sfxVolume = 0.55;
  private unlocked = false;

  private samples: Partial<Record<SampleName, AudioBuffer>> = {};
  private samplesLoading = false;
  private sampleAmbient: {
    day: AudioBufferSourceNode; dayGain: GainNode;
  } | null = null;

  private loadSamples(): void {
    if (!this.ctx || this.samplesLoading) return;
    this.samplesLoading = true;
    const ctx = this.ctx;
    const base = import.meta.env.BASE_URL;
    let pending = SAMPLE_NAMES.length;
    SAMPLE_NAMES.forEach((name) => {
      fetch(`${base}sounds/${name}.mp3`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((ab) => ctx.decodeAudioData(ab))
        .then((buf) => {
          this.samples[name] = buf;
        })
        .catch(() => {
          // 留給合成音當備援
        })
        .finally(() => {
          pending--;
          if (pending === 0 && this.ambientRunning && !this.sampleAmbient && this.samples.day) {
            // 錄音載好了，把合成風聲換成真實環境音
            this.stopAmbientNodes();
            this.startAmbientNodes();
          }
        });
    });
  }

  /** 播放一段錄音，rate 可微調音高讓每次聽起來略有不同 */
  private playSample(
    name: SampleName,
    opts: { gain?: number; rate?: number; delay?: number; fadeIn?: number } = {},
  ): boolean {
    const buf = this.samples[name];
    if (!buf || !this.ctx || !this.sfxGain) return false;
    const t = this.ctx.currentTime + (opts.delay ?? 0);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const rate = opts.rate ?? 1;
    src.playbackRate.value = rate;
    // 錄音整體壓低，並加淡入淡出，避免突兀的開頭和尾巴
    const peak = (opts.gain ?? 1) * SAMPLE_SFX_SCALE * (SAMPLE_TRIM[name] ?? 1);
    const dur = buf.duration / rate;
    const fadeIn = Math.min(opts.fadeIn ?? 0.02, dur * 0.3);
    const fadeOut = Math.min(0.4, dur * 0.35);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + fadeIn);
    g.gain.setValueAtTime(peak, t + Math.max(fadeIn, dur - fadeOut));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    src.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    return true;
  }

  private jitter(amount = 0.06): number {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.ambientGain.gain.value = 0;
      this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0;
      this.masterGain.gain.value = this.masterMuted ? 0 : 1;

      this.ambientGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.loadSamples();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        this.unlocked = true;
        this.syncAmbientState(0.6);
      });
    } else {
      this.unlocked = true;
      this.syncAmbientState(0.6);
    }
  }

  public isUnlocked(): boolean {
    return this.unlocked && this.ctx?.state === 'running';
  }

  public updateConfig(config: {
    isNight: boolean;
    isSleeping: boolean;
    musicPlaying: boolean;
    masterMuted: boolean;
    ambientEnabled: boolean;
    ambientVolume: number;
    sfxEnabled: boolean;
    sfxVolume: number;
  }): void {
    const modeChanged = this.isNight !== config.isNight || this.isSleeping !== config.isSleeping;
    const musicChanged = this.musicPlaying !== config.musicPlaying;

    this.isNight = config.isNight;
    this.isSleeping = config.isSleeping;
    this.musicPlaying = config.musicPlaying;
    this.masterMuted = config.masterMuted;
    this.ambientEnabled = config.ambientEnabled;
    this.ambientVolume = config.ambientVolume;
    this.sfxEnabled = config.sfxEnabled;
    this.sfxVolume = config.sfxVolume;

    if (!this.ctx || !this.masterGain || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.masterMuted ? 0 : 1, now, 0.06);

    // Lower SFX subtly when music is playing so it never overpowers the user's track
    const effectiveSfx = this.sfxEnabled
      ? this.sfxVolume * (this.musicPlaying ? 0.42 : 1)
      : 0;
    this.sfxGain.gain.setTargetAtTime(effectiveSfx, now, 0.06);

    if (musicChanged) {
      // 播放本機音樂時於 1 秒內（0.85s）自動淡出；暫停時平滑恢復（1.0s）
      this.syncAmbientState(this.musicPlaying ? 0.85 : 1.0);
    } else if (modeChanged) {
      this.updateWindTone();
      this.updateSampleMix(1.2);
      this.syncAmbientState(0.7);
    } else {
      this.syncAmbientState(0.35);
    }
  }

  private createNoiseBuffer(durationSeconds = 4): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * durationSeconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Pink-ish warm noise for natural wind & crackle
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private startAmbientNodes(): void {
    if (!this.ctx || !this.ambientGain || this.ambientRunning) return;

    const buffer = this.createNoiseBuffer(5);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = this.isNight ? 280 : 520;
    filter.Q.value = this.isNight ? 0.9 : 1.4;

    const windModGain = this.ctx.createGain();
    // 白天有竹林錄音時，合成風聲只在夜裡出來（夜晚霜選留原本的合成音）
    windModGain.gain.value = this.samples.day && !this.isNight ? 0 : 0.72;

    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.value = 240;

    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);

    source.connect(filter);
    filter.connect(windModGain);
    windModGain.connect(this.ambientGain);

    source.start();
    lfo.start();

    this.windSource = source;
    this.windFilter = filter;
    this.windLfo = lfo;
    this.windModGain = windModGain;
    this.ambientRunning = true;

    if (this.samples.day) this.startSampleAmbient();
    this.scheduleNextAmbientEvent();
  }

  private startSampleAmbient(): void {
    const ctx = this.ctx!;
    const mk = (buf: AudioBuffer, offset: number) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(g);
      g.connect(this.ambientGain!);
      src.start(0, offset % buf.duration);
      return { src, g };
    };
    const day = mk(this.samples.day!, Math.random() * this.samples.day!.duration);
    this.sampleAmbient = { day: day.src, dayGain: day.g };
    // 竹林聲慢慢淡入
    this.updateSampleMix(2.4);
  }

  private updateSampleMix(fade: number): void {
    const a = this.sampleAmbient;
    if (!a || !this.ctx) return;
    const now = this.ctx.currentTime;
    const tc = Math.max(0.02, fade / 3);
    a.dayGain.gain.setTargetAtTime(this.isNight ? 0 : DAY_AMBIENT_GAIN, now, tc);
    // 夜裡改回合成風聲、蟲鳴與燭芯聲
    this.windModGain?.gain.setTargetAtTime(this.isNight ? 0.72 : 0, now, tc);
  }

  private stopAmbientNodes(): void {
    if (this.eventTimer !== null) {
      window.clearTimeout(this.eventTimer);
      this.eventTimer = null;
    }
    if (this.sampleAmbient) {
      const a = this.sampleAmbient;
      try { a.day.stop(); } catch { /* ignore */ }
      a.day.disconnect();
      a.dayGain.disconnect();
      this.sampleAmbient = null;
    }
    try {
      this.windSource?.stop();
      this.windLfo?.stop();
    } catch {
      // Ignore already stopped
    }
    this.windSource?.disconnect();
    this.windFilter?.disconnect();
    this.windLfo?.disconnect();
    this.windModGain?.disconnect();
    this.windModGain = null;
    this.windSource = null;
    this.windFilter = null;
    this.windLfo = null;
    this.ambientRunning = false;
  }

  private updateWindTone(): void {
    if (!this.ctx || !this.windFilter) return;
    const now = this.ctx.currentTime;
    this.windFilter.frequency.setTargetAtTime(this.isNight ? 260 : 500, now, 0.8);
    this.windFilter.Q.setTargetAtTime(this.isNight ? 0.8 : 1.3, now, 0.8);
  }

  private syncAmbientState(fadeSeconds: number): void {
    if (!this.ctx || !this.ambientGain || !this.unlocked) return;

    const shouldPlay = this.ambientEnabled && !this.masterMuted && !this.musicPlaying;
    const now = this.ctx.currentTime;

    if (shouldPlay) {
      if (this.stopTimer !== null) {
        window.clearTimeout(this.stopTimer);
        this.stopTimer = null;
      }
      if (!this.ambientRunning) {
        this.startAmbientNodes();
      }
      const target = this.ambientVolume * (this.isSleeping ? 0.45 : 0.85);
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
      this.ambientGain.gain.linearRampToValueAtTime(target, now + Math.max(0.15, fadeSeconds));
    } else if (this.ambientRunning) {
      if (this.stopTimer !== null) {
        window.clearTimeout(this.stopTimer);
      }
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
      this.ambientGain.gain.linearRampToValueAtTime(0, now + Math.max(0.2, fadeSeconds));
      // Pause ambient oscillator/timer shortly after fade-out completes (<= 1s)
      const pauseDelay = Math.ceil(Math.max(0.2, fadeSeconds) * 1000) + 80;
      this.stopTimer = window.setTimeout(() => {
        this.stopTimer = null;
        if (!this.ambientEnabled || this.masterMuted || this.musicPlaying) {
          this.stopAmbientNodes();
        }
      }, pauseDelay);
    }
  }

  private scheduleNextAmbientEvent(): void {
    if (!this.ambientRunning) return;
    const delay = this.isNight
      ? 1400 + Math.random() * 2600
      : 2800 + Math.random() * 4800;

    this.eventTimer = window.setTimeout(() => {
      if (!this.ambientRunning || !this.ctx || !this.ambientGain) return;
      if (this.ambientEnabled && !this.masterMuted && !this.musicPlaying) {
        if (this.isNight) {
          if (Math.random() < 0.68) this.playCricketChirp();
          else if (!this.isSleeping) this.playCandleCrackle();
        } else if (!this.sampleAmbient) {
          this.playDistantBird();
        }
      }
      this.scheduleNextAmbientEvent();
    }, delay);
  }

  private playDistantBird(): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const notes = Math.random() < 0.5 ? 2 : 3;
    const baseFreq = 1850 + Math.random() * 750;
    for (let i = 0; i < notes; i++) {
      const start = now + i * (0.14 + Math.random() * 0.08);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * (i % 2 === 0 ? 1 : 1.18), start);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (i % 2 === 0 ? 1.25 : 0.92), start + 0.09);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.032, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);

      osc.connect(gain);
      gain.connect(this.ambientGain);
      osc.start(start);
      osc.stop(start + 0.18);
    }
  }

  private playCricketChirp(): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const pulses = 3 + Math.floor(Math.random() * 3);
    const freq = 3850 + Math.random() * 480;
    for (let i = 0; i < pulses; i++) {
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.016, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.038);

      osc.connect(gain);
      gain.connect(this.ambientGain);
      osc.start(t);
      osc.stop(t + 0.045);
    }
  }

  private playCandleCrackle(): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.03);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2100;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.045, now);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambientGain);
    src.start(now);
  }

  // ===== Interaction SFX (automatically attenuated when music plays) =====

  public playBrushRustle(): void {
    if (!this.sfxEnabled || this.masterMuted) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    if (this.playSample(Math.random() < 0.5 ? 'brush' : 'brush2', { gain: 0.9, rate: this.jitter(0.08), fadeIn: 0.05 })) return;

    const now = this.ctx.currentTime;
    const dur = 0.24;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.22;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(2900, now + dur);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.35, now);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  public playFeedSound(food?: string): void {
    if (!this.sfxEnabled || this.masterMuted) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    // 清茶用啜茶錄音；其他食物霜選留原本的合成音
    if (food === 'tea' && this.playSample('sip', { gain: 0.9, fadeIn: 0.04 })) return;

    const now = this.ctx.currentTime;
    const freqs = [392, 523.25];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.1;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.08, t + 0.08);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playGuqinHarmonic(): void {
    if (!this.sfxEnabled || this.masterMuted) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    // 真實古箏單音錄音，用播放速度移到五聲音階上，彈出一小段琶音
    if (this.samples.zheng) {
      [1, 1.335, 1.498, 2].forEach((r, i) => this.playSample('zheng', { gain: 0.75 - i * 0.08, rate: r, delay: i * 0.16, fadeIn: 0.006 }));
      this.playSample('chime', { gain: 0.25, delay: 0.5, fadeIn: 0.01 });
      return;
    }

    // Pentatonic harmonic shimmer: D5 - A5 - D6
    const now = this.ctx.currentTime;
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, i) => {
      const t = now + i * 0.14;
      const osc = this.ctx!.createOscillator();
      const overtone = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const filter = this.ctx!.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, t);
      filter.frequency.exponentialRampToValueAtTime(900, t + 1.8);

      const overGain = this.ctx!.createGain();
      overGain.gain.value = 0.12;

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.26, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);

      osc.connect(filter);
      overtone.connect(overGain);
      overGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(t);
      overtone.start(t);
      osc.stop(t + 2.5);
      overtone.stop(t + 2.5);
    });
  }

  public playStudySound(art: StudyArt): void {
    if (!this.sfxEnabled || this.masterMuted) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;

    if (art === 'qin' && this.playSample('zheng', { gain: 0.85, rate: [1, 1.125, 1.335, 1.498][Math.floor(Math.random() * 4)], fadeIn: 0.006 })) return;
    if (art === 'qi' && this.playSample('go', { gain: 1, rate: this.jitter(0.04), fadeIn: 0.004 })) return;

    const now = this.ctx.currentTime;
    if (art === 'qin') {
      // Plucked guqin note glide
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(293.66, now);
      osc.frequency.exponentialRampToValueAtTime(329.63, now + 0.28);
      osc.frequency.exponentialRampToValueAtTime(293.66, now + 0.65);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.35);
    } else if (art === 'qi') {
      // Crisp wooden stone clack on Go board
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.08);
    } else {
      // Calligraphy / Painting brush stroke
      this.playBrushRustle();
      window.setTimeout(() => this.playBrushRustle(), 180);
    }
  }

  public playLeafCatch(): void {
    if (!this.sfxEnabled || this.masterMuted) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    if (this.samples.leaf) {
      this.playSample('leaf', { gain: 0.8, rate: this.jitter(0.1), fadeIn: 0.08 });
      // 接到時配一聲輕柔的古箏音，五聲音階隨機
      this.playSample('zheng', { gain: 0.35, rate: [1.498, 1.682, 2, 2.245][Math.floor(Math.random() * 4)], fadeIn: 0.006 });
      return;
    }

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880];
    const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)];
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playCandlePuff(): void {
    if (!this.sfxEnabled || this.masterMuted) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    if (this.playSample(Math.random() < 0.5 ? 'blow' : 'blow2', { gain: 0.9, fadeIn: 0.03 })) return;

    const now = this.ctx.currentTime;
    const dur = 0.35;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }
  // ───────────── 小遊戲（古箏音遊、象棋殘局）專用 ─────────────
  // 走 masterGain 而不是 sfxGain：關掉「互動音效」時音遊仍要聽得到，只有總靜音會讓它靜音。
  private gameGain: GainNode | null = null;

  private ensureGameBus(): GainNode | null {
    this.unlock();
    if (!this.ctx || !this.masterGain) return null;
    if (!this.gameGain) {
      this.gameGain = this.ctx.createGain();
      this.gameGain.gain.value = 0.9;
      this.gameGain.connect(this.masterGain);
    }
    return this.gameGain;
  }

  /** 音遊的時鐘：AudioContext 的時間（秒），比 rAF 更準 */
  public gameTime(): number {
    return this.ctx ? this.ctx.currentTime : performance.now() / 1000;
  }

  public gameAudioReady(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }

  /**
   * 彈一根琵琶弦。以古箏單音錄音為底，縮短餘韻、提亮高頻，再加一點撥片的「顆粒」，
   * 讓聲音短促清脆、像琵琶。rate 是相對錄音（A3，約 220Hz）的音高倍率。
   * 回傳 push()：左手推弦時把音高往上推（倍率，例如 1.1225 = 全音）。
   */
  public pluckPipa(rate: number, opts: { when?: number; gain?: number; ring?: number } = {}): { push: (ratio: number) => void } {
    const bus = this.ensureGameBus();
    const noop = { push: () => {} };
    if (!bus || !this.ctx) return noop;
    const ctx = this.ctx;
    const t = Math.max(ctx.currentTime, opts.when ?? ctx.currentTime);
    const peak = opts.gain ?? 0.85;
    const ring = opts.ring ?? 0.75; // 琵琶餘音短
    const out = ctx.createGain();
    out.gain.value = 1;
    out.connect(bus);

    // 撥片觸弦的瞬間：極短的帶通雜訊
    const nLen = Math.floor(ctx.sampleRate * 0.012);
    const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const nd = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) nd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / nLen, 3);
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = nBuf;
    const nBp = ctx.createBiquadFilter();
    nBp.type = 'bandpass';
    nBp.frequency.value = 220 * rate * 6;
    nBp.Q.value = 2.5;
    const nG = ctx.createGain();
    nG.gain.value = peak * 0.22;
    nSrc.connect(nBp);
    nBp.connect(nG);
    nG.connect(out);
    nSrc.start(t);

    const buf = this.samples.zheng;
    let target: AudioParam;
    let base: number;
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.setValueAtTime(rate, t);
      const shelf = ctx.createBiquadFilter();
      shelf.type = 'highshelf';
      shelf.frequency.value = 2200;
      shelf.gain.value = 7;
      const body = ctx.createBiquadFilter();
      body.type = 'peaking';
      body.frequency.value = 1100;
      body.Q.value = 1.1;
      body.gain.value = 3;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.002);
      g.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, t + ring);
      src.connect(shelf);
      shelf.connect(body);
      body.connect(g);
      g.connect(out);
      src.start(t);
      src.stop(t + ring + 0.05);
      target = src.playbackRate;
      base = rate;
    } else {
      // 錄音沒載到時的備援：鋸齒波撥弦
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      base = 220 * rate;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(base, t);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(base * 8, t);
      lp.frequency.exponentialRampToValueAtTime(base * 1.5, t + ring);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak * 0.3, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + ring);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + ring + 0.05);
      target = osc.frequency;
    }
    return {
      push: (ratio: number) => {
        const bt = ctx.currentTime;
        target.cancelScheduledValues(bt);
        target.setValueAtTime(base, bt);
        target.linearRampToValueAtTime(base * ratio, bt + 0.18);
      },
    };
  }

  /** 掃弦：四根空弦由低到高快速掃過 */
  public strumPipa(rates: number[], gain = 0.6): void {
    const now = this.gameTime();
    rates.forEach((r, i) => this.pluckPipa(r, { when: now + i * 0.014, gain: gain * (0.8 + i * 0.07), ring: 0.9 }));
  }

  // ───── 背景伴奏（全部即時合成，沒有版權問題）─────
  // 《弦索十三套》本來就是琵琶、三弦、胡琴、箏一起合奏的譜，大家奏同一條旋律、各自加花。
  // 玩家負責琵琶，背景由胡琴拉旋律、三弦撥低音、堂鼓與小鑼點段落。

  /** 胡琴（二胡）：兩支鋸齒波疊在一起、低通濾掉刺耳高頻，慢起音加延遲的揉弦，模擬拉弓的長音 */
  public playErhu(rate: number, when: number, dur: number, gain = 0.1): void {
    const bus = this.ensureGameBus();
    if (!bus || !this.ctx) return;
    const ctx = this.ctx;
    const t = Math.max(ctx.currentTime, when);
    const f = 219.4 * rate;
    const len = Math.max(0.12, dur);
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(gain, t + Math.min(0.07, len * 0.3));
    out.gain.setValueAtTime(gain, t + len * 0.85);
    out.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.12);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.min(3200, f * 5);
    lp.Q.value = 0.8;
    const body = ctx.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.value = 900;
    body.Q.value = 1.2;
    body.gain.value = 4;
    lp.connect(body);
    body.connect(out);
    out.connect(bus);
    // 揉弦：音頭穩一下再開始微微抖動
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.6;
    const vibG = ctx.createGain();
    vibG.gain.setValueAtTime(0, t);
    vibG.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.25, len * 0.6));
    vib.connect(vibG);
    [0, 4].forEach((cents) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * Math.pow(2, cents / 1200), t);
      vibG.connect(o.frequency);
      o.connect(lp);
      o.start(t);
      o.stop(t + len + 0.15);
    });
    vib.start(t);
    vib.stop(t + len + 0.15);
  }

  /** 三弦：用同一份撥弦錄音降八度、悶一點，當低音 */
  public pluckSanxian(rate: number, when: number, gain = 0.32): void {
    const bus = this.ensureGameBus();
    if (!bus || !this.ctx) return;
    const ctx = this.ctx;
    const t = Math.max(ctx.currentTime, when);
    const buf = this.samples.zheng;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    lp.connect(g);
    g.connect(bus);
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      src.connect(lp);
      src.start(t);
      src.stop(t + 0.6);
    } else {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = 219.4 * rate;
      o.connect(lp);
      o.start(t);
      o.stop(t + 0.6);
    }
  }

  /** 堂鼓：低沉的一聲「咚」（正弦波往下滑 + 一點皮面雜音） */
  public hitDrum(when: number, accent = false): void {
    const bus = this.ensureGameBus();
    if (!bus || !this.ctx) return;
    const ctx = this.ctx;
    const t = Math.max(ctx.currentTime, when);
    const peak = accent ? 0.42 : 0.26;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(accent ? 120 : 105, t);
    o.frequency.exponentialRampToValueAtTime(58, t + 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + 0.4);
    const len = Math.floor(ctx.sampleRate * 0.04);
    const nb = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
    const n = ctx.createBufferSource();
    n.buffer = nb;
    const nlp = ctx.createBiquadFilter();
    nlp.type = 'lowpass';
    nlp.frequency.value = 700;
    const ng = ctx.createGain();
    ng.gain.value = peak * 0.5;
    n.connect(nlp);
    nlp.connect(ng);
    ng.connect(bus);
    n.start(t);
  }

  /** 小鑼：幾個不成整數倍的泛音一起慢慢消失，帶一點往上滑的「嗆」 */
  public hitGong(when: number, gain = 0.12): void {
    const bus = this.ensureGameBus();
    if (!bus || !this.ctx) return;
    const ctx = this.ctx;
    const t = Math.max(ctx.currentTime, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    g.connect(bus);
    [1, 1.47, 2.09, 2.76, 3.4].forEach((m, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(560 * m, t);
      o.frequency.linearRampToValueAtTime(560 * m * 1.03, t + 0.25);
      const og = ctx.createGain();
      og.gain.value = 1 / (i + 1.5);
      o.connect(og);
      og.connect(g);
      o.start(t);
      o.stop(t + 1.45);
    });
  }

  /** 拍板：每拍擊一板，讓玩家聽得到節奏 */
  public tapClapper(when: number, accent = false): void {
    const bus = this.ensureGameBus();
    if (!bus || !this.ctx) return;
    const ctx = this.ctx;
    const t = Math.max(ctx.currentTime, when);
    const len = Math.floor(ctx.sampleRate * 0.05);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = accent ? 1900 : 2400;
    bp.Q.value = 5;
    const g = ctx.createGain();
    g.gain.value = accent ? 0.55 : 0.32;
    src.connect(bp);
    bp.connect(g);
    g.connect(bus);
    src.start(t);
  }

  /** 象棋落子：木頭棋子敲在棋盤上的聲音 */
  public playChessPiece(capture = false): void {
    const bus = this.ensureGameBus();
    if (!bus || !this.ctx) return;
    if (this.samples.go && this.sfxEnabled) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.samples.go;
      src.playbackRate.value = capture ? 0.82 : 0.92 * this.jitter(0.03);
      const g = this.ctx.createGain();
      g.gain.value = capture ? 0.75 : 0.55;
      src.connect(g);
      g.connect(this.sfxGain!);
      src.start();
      return;
    }
    if (!this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(capture ? 620 : 780, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.05);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(now);
    osc.stop(now + 0.09);
  }
}

export const soundEngine = new SoundEngine();
