import { BgmTrackId, BiomeId, GameAudioEvents, GameMode } from '../game/types';

interface SongScore {
  tempo: number;
  leadWave: OscillatorType;
  arpWave: OscillatorType;
  lead: number[];
  arp: number[];
  bass: number[];
  drums: string; // 'K'=kick, 'S'=snare/rim, 'H'=hat, '.'=rest
}

// 6 distinct 64-step (A + B section) musical arrangements + intense Boss theme!
const BIOME_SONGS: Record<BiomeId, SongScore> = {
  // 1. 晨曦农场: Bright C-major pastoral marimba & flute melody
  farm: {
    tempo: 0.175,
    leadWave: 'triangle',
    arpWave: 'sine',
    lead: [
      72, 0, 74, 76, 79, 0, 76, 74, 72, 0, 69, 72, 74, 0, 0, 0,
      76, 0, 79, 81, 84, 0, 81, 79, 76, 0, 74, 72, 74, 0, 0, 0,
      84, 0, 81, 79, 76, 0, 79, 81, 79, 0, 76, 74, 72, 0, 69, 0,
      74, 0, 76, 79, 81, 0, 79, 76, 74, 0, 72, 0, 72, 0, 0, 0,
    ],
    arp: [
      60, 64, 67, 64, 60, 64, 67, 64, 57, 60, 64, 60, 55, 59, 62, 59,
      60, 64, 67, 64, 65, 69, 72, 69, 60, 64, 67, 64, 55, 59, 62, 67,
      65, 69, 72, 69, 60, 64, 67, 64, 57, 60, 64, 60, 53, 57, 60, 57,
      62, 65, 69, 65, 55, 59, 62, 67, 60, 64, 67, 72, 67, 64, 60, 0,
    ],
    bass: [
      48, 0, 0, 55, 48, 0, 52, 0, 45, 0, 0, 52, 43, 0, 50, 0,
      48, 0, 0, 55, 53, 0, 57, 0, 48, 0, 52, 0, 43, 0, 50, 0,
      53, 0, 0, 60, 48, 0, 55, 0, 45, 0, 0, 52, 41, 0, 48, 0,
      50, 0, 57, 0, 43, 0, 50, 0, 48, 0, 55, 0, 48, 0, 0, 0,
    ],
    drums: 'K.H.S.H.K.H.S.H.K.H.S.H.K.H.S.HHK.H.S.H.K.H.S.H.K.H.S.H.K.S.K.H.',
  },

  // 2. 盛夏海滩码头: Breezy G-major seaside ukulele/steel-drum bounce
  dock: {
    tempo: 0.165,
    leadWave: 'triangle',
    arpWave: 'triangle',
    lead: [
      79, 0, 83, 0, 86, 83, 79, 0, 81, 0, 79, 76, 74, 0, 0, 0,
      79, 0, 83, 86, 91, 0, 86, 83, 81, 0, 79, 78, 79, 0, 0, 0,
      88, 0, 86, 83, 81, 0, 83, 86, 83, 0, 79, 76, 74, 0, 79, 0,
      81, 83, 86, 0, 83, 81, 79, 76, 74, 0, 79, 0, 79, 0, 0, 0,
    ],
    arp: [
      67, 71, 74, 71, 67, 71, 74, 71, 64, 67, 71, 67, 62, 66, 69, 66,
      67, 71, 74, 71, 60, 64, 67, 64, 62, 66, 69, 66, 67, 71, 74, 71,
      60, 64, 67, 72, 67, 71, 74, 71, 64, 67, 71, 67, 62, 66, 69, 66,
      60, 64, 67, 64, 62, 66, 69, 74, 67, 71, 74, 79, 74, 71, 67, 0,
    ],
    bass: [
      43, 0, 50, 0, 43, 0, 47, 50, 40, 0, 47, 0, 50, 0, 45, 0,
      43, 0, 50, 0, 48, 0, 52, 0, 50, 0, 54, 0, 43, 0, 50, 0,
      48, 0, 55, 0, 43, 0, 50, 0, 40, 0, 47, 0, 50, 0, 45, 0,
      48, 0, 52, 0, 50, 0, 54, 0, 43, 0, 50, 0, 43, 0, 0, 0,
    ],
    drums: 'K.H.S.H.K.HK.SH.K.H.S.H.K.H.SS.HK.H.S.H.K.HK.SH.K.H.S.H.K.H.S.H.',
  },

  // 3. 萤火蘑菇林: Dreamy celestial music-box waltz
  forest: {
    tempo: 0.195,
    leadWave: 'sine',
    arpWave: 'triangle',
    lead: [
      76, 0, 79, 83, 0, 81, 79, 0, 76, 74, 0, 0, 72, 0, 76, 79,
      0, 76, 74, 0, 71, 69, 0, 0, 81, 0, 83, 84, 0, 83, 81, 0,
      79, 76, 0, 0, 74, 0, 76, 79, 0, 76, 74, 0, 72, 71, 0, 0,
      76, 0, 81, 83, 0, 84, 83, 0, 79, 76, 0, 74, 72, 0, 69, 0,
    ],
    arp: [
      57, 60, 64, 69, 64, 60, 55, 59, 62, 67, 62, 59, 53, 57, 60, 65,
      60, 57, 52, 55, 59, 64, 59, 55, 57, 60, 64, 69, 64, 60, 53, 57,
      60, 65, 60, 57, 55, 59, 62, 67, 62, 59, 52, 56, 59, 64, 59, 56,
      57, 60, 64, 69, 64, 60, 55, 59, 62, 67, 62, 59, 57, 60, 64, 0,
    ],
    bass: [
      45, 0, 0, 52, 0, 0, 43, 0, 0, 50, 0, 0, 41, 0, 0, 48,
      0, 0, 40, 0, 0, 47, 0, 0, 45, 0, 0, 52, 0, 0, 41, 0,
      0, 48, 0, 0, 43, 0, 0, 50, 0, 0, 40, 0, 0, 47, 0, 0,
      45, 0, 0, 52, 0, 0, 43, 0, 0, 50, 0, 0, 45, 0, 0, 0,
    ],
    drums: 'K..H..K..H..K..H..K..H.HK..H..K..H..K..H..K..H.HK..H..K..H..K...',
  },

  // 4. 星露晶石矿洞: Mysterious shimmering crystal cavern glockenspiel
  mine: {
    tempo: 0.18,
    leadWave: 'sine',
    arpWave: 'square',
    lead: [
      74, 0, 77, 81, 0, 79, 77, 74, 72, 0, 76, 79, 0, 77, 76, 0,
      74, 0, 81, 86, 0, 84, 81, 79, 77, 0, 76, 74, 73, 0, 0, 0,
      86, 0, 84, 81, 77, 0, 79, 81, 82, 0, 81, 79, 77, 0, 74, 0,
      76, 0, 79, 81, 85, 0, 81, 79, 77, 0, 74, 0, 74, 0, 0, 0,
    ],
    arp: [
      62, 65, 69, 65, 62, 65, 69, 65, 60, 64, 67, 64, 60, 64, 67, 64,
      58, 62, 65, 62, 58, 62, 65, 62, 57, 61, 64, 61, 57, 61, 64, 69,
      62, 65, 69, 74, 65, 69, 74, 69, 58, 62, 65, 70, 62, 65, 70, 65,
      60, 64, 67, 64, 57, 61, 64, 69, 62, 65, 69, 65, 62, 0, 0, 0,
    ],
    bass: [
      50, 0, 0, 57, 50, 0, 0, 53, 48, 0, 0, 55, 48, 0, 52, 0,
      46, 0, 0, 53, 46, 0, 50, 0, 45, 0, 0, 52, 45, 0, 49, 0,
      50, 0, 57, 0, 50, 0, 53, 0, 46, 0, 53, 0, 46, 0, 50, 0,
      48, 0, 55, 0, 45, 0, 52, 0, 50, 0, 57, 0, 50, 0, 0, 0,
    ],
    drums: 'K..HK.S.K..HK.S.K..HK.S.K.H.S.H.K..HK.S.K..HK.S.K..HK.S.K.S.S.H.',
  },

  // 5. 熔岩火山口: High-energy E-minor driving volcanic rock-chiptune!
  volcano: {
    tempo: 0.145,
    leadWave: 'sawtooth',
    arpWave: 'square',
    lead: [
      76, 0, 76, 79, 83, 0, 81, 79, 78, 0, 76, 74, 76, 0, 71, 0,
      76, 0, 79, 83, 88, 0, 86, 83, 81, 0, 79, 78, 79, 0, 0, 0,
      88, 0, 86, 83, 81, 0, 83, 86, 83, 0, 79, 78, 76, 0, 71, 0,
      79, 78, 76, 74, 72, 0, 74, 76, 78, 0, 79, 83, 76, 0, 0, 0,
    ],
    arp: [
      64, 67, 71, 67, 64, 67, 71, 67, 62, 66, 69, 66, 64, 67, 71, 67,
      60, 64, 67, 64, 62, 66, 69, 66, 59, 63, 66, 63, 64, 67, 71, 76,
      60, 64, 67, 72, 62, 66, 69, 74, 64, 67, 71, 67, 59, 63, 66, 63,
      60, 64, 67, 64, 62, 66, 69, 66, 59, 63, 66, 71, 64, 67, 71, 0,
    ],
    bass: [
      40, 40, 47, 40, 40, 40, 47, 43, 38, 38, 45, 38, 40, 40, 47, 40,
      48, 48, 55, 48, 50, 50, 57, 50, 47, 47, 54, 47, 40, 40, 47, 40,
      48, 48, 55, 48, 50, 50, 57, 50, 40, 40, 47, 43, 47, 47, 54, 47,
      48, 48, 55, 48, 50, 50, 57, 50, 47, 47, 54, 47, 40, 0, 40, 0,
    ],
    drums: 'K.H.S.H.KKH.S.H.K.H.S.H.KKH.S.SHK.H.S.H.KKH.S.H.K.H.S.H.KKS.S.SH',
  },

  // 6. 黄昏古遗迹: Noble sunset temple anthem
  ruins: {
    tempo: 0.165,
    leadWave: 'triangle',
    arpWave: 'sine',
    lead: [
      72, 0, 75, 79, 80, 0, 79, 75, 77, 0, 75, 74, 72, 0, 67, 0,
      72, 0, 75, 79, 84, 0, 82, 80, 79, 0, 77, 75, 74, 0, 0, 0,
      84, 0, 82, 80, 79, 0, 77, 75, 77, 0, 79, 80, 79, 0, 74, 0,
      75, 0, 77, 79, 80, 0, 79, 75, 74, 0, 72, 0, 72, 0, 0, 0,
    ],
    arp: [
      60, 63, 67, 63, 56, 60, 63, 60, 53, 56, 60, 56, 55, 59, 62, 59,
      60, 63, 67, 63, 56, 60, 63, 68, 58, 62, 65, 62, 55, 59, 62, 67,
      56, 60, 63, 68, 58, 62, 65, 70, 53, 56, 60, 65, 55, 59, 62, 67,
      60, 63, 67, 63, 56, 60, 63, 60, 55, 59, 62, 67, 60, 63, 67, 0,
    ],
    bass: [
      48, 0, 55, 0, 44, 0, 51, 0, 41, 0, 48, 0, 43, 0, 50, 0,
      48, 0, 55, 0, 44, 0, 51, 0, 46, 0, 53, 0, 43, 0, 50, 0,
      44, 0, 51, 0, 46, 0, 53, 0, 41, 0, 48, 0, 43, 0, 50, 0,
      48, 0, 55, 0, 44, 0, 51, 0, 43, 0, 50, 0, 48, 0, 0, 0,
    ],
    drums: 'K.H.S.H.K.H.S.H.K.H.S.H.K.H.SS.HK.H.S.H.K.H.S.H.K.H.S.H.K.S.S.H.',
  },
};

const HOMESTEAD_SONG: SongScore = {
  // Warm F-major Stardew acoustic lullaby (guitar arpeggios + soft flute + cozy heartbeat bass!)
  tempo: 0.21,
  leadWave: 'sine',
  arpWave: 'triangle',
  lead: [
    77, 0, 81, 0, 84, 0, 81, 79, 77, 0, 74, 77, 79, 0, 0, 0,
    81, 0, 84, 86, 89, 0, 86, 84, 81, 0, 79, 77, 79, 0, 0, 0,
    86, 0, 84, 81, 79, 0, 81, 84, 81, 0, 77, 74, 72, 0, 74, 0,
    77, 0, 79, 81, 84, 0, 81, 79, 77, 0, 77, 0, 0, 0, 0, 0,
  ],
  arp: [
    65, 69, 72, 69, 65, 69, 72, 69, 62, 65, 69, 65, 60, 64, 67, 64,
    65, 69, 72, 69, 70, 74, 77, 74, 65, 69, 72, 69, 60, 64, 67, 72,
    70, 74, 77, 74, 65, 69, 72, 69, 62, 65, 69, 65, 58, 62, 65, 62,
    67, 70, 74, 70, 60, 64, 67, 72, 65, 69, 72, 77, 72, 69, 65, 0,
  ],
  bass: [
    53, 0, 0, 60, 53, 0, 57, 0, 50, 0, 0, 57, 48, 0, 55, 0,
    53, 0, 0, 60, 58, 0, 62, 0, 53, 0, 57, 0, 48, 0, 55, 0,
    58, 0, 0, 65, 53, 0, 60, 0, 50, 0, 0, 57, 46, 0, 53, 0,
    55, 0, 62, 0, 48, 0, 55, 0, 53, 0, 60, 0, 53, 0, 0, 0,
  ],
  drums: 'K...H...K...H...K...H...K...H.H.K...H...K...H...K...H...K...H...',
};

const BOSS_SONG: SongScore = {
  tempo: 0.132,
  leadWave: 'sawtooth',
  arpWave: 'square',
  lead: [
    76, 79, 83, 0, 81, 79, 76, 0, 74, 76, 79, 0, 78, 76, 74, 0,
    76, 79, 83, 86, 88, 0, 86, 83, 81, 0, 83, 81, 79, 78, 76, 0,
    88, 0, 86, 83, 84, 0, 83, 81, 79, 0, 81, 83, 78, 0, 74, 0,
    76, 79, 83, 88, 86, 83, 81, 79, 78, 79, 81, 83, 88, 0, 0, 0,
  ],
  arp: [
    64, 67, 71, 76, 64, 67, 71, 76, 62, 66, 69, 74, 62, 66, 69, 74,
    60, 64, 67, 72, 62, 66, 69, 74, 59, 63, 66, 71, 64, 67, 71, 76,
    60, 64, 67, 72, 60, 64, 67, 72, 62, 66, 69, 74, 59, 63, 66, 71,
    64, 67, 71, 76, 60, 64, 67, 72, 59, 63, 66, 71, 64, 67, 71, 76,
  ],
  bass: [
    40, 40, 47, 40, 40, 40, 47, 43, 38, 38, 45, 38, 38, 38, 45, 42,
    48, 48, 55, 48, 50, 50, 57, 50, 47, 47, 54, 47, 40, 40, 47, 40,
    48, 48, 55, 48, 48, 48, 55, 52, 50, 50, 57, 50, 47, 47, 54, 47,
    40, 40, 47, 40, 48, 48, 55, 48, 47, 47, 54, 47, 40, 47, 40, 0,
  ],
  drums: 'KKH.S.H.KKH.S.SHKKH.S.H.KKS.S.SHKKH.S.H.KKH.S.SHKKH.S.H.KKSSS.SH',
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private echoInput: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private bgmStep = 0;
  private bgmTimer = 0;
  private musicLevel = 0.65;
  private effectsLevel = 0.75;
  private effectsBus?: GainNode;
  private musicBus?: GainNode;
  private playingScore = false;
  private theme?: AudioBufferSourceNode;
  private themeGain?: GainNode;
  private themeLoading = false;
  private themeFailed = false;
  private wantTheme = false;

  public configure(muted: boolean, music: number, effects: number): void {
    this.muted = muted;
    this.musicLevel = music / 100;
    this.effectsLevel = effects / 100;
    if (this.ctx) {
      this.musicBus?.gain.setTargetAtTime(muted ? 0 : this.musicLevel, this.ctx.currentTime, .022);
      this.effectsBus?.gain.setTargetAtTime(muted ? 0 : this.effectsLevel, this.ctx.currentTime, .015);
    }
  }

  public uiTick(confirm = false): void {
    this.playTone(confirm ? 610 : 420, .078, 'sine', .068, confirm ? 850 : 550);
    if (confirm) this.playTone(1060, .12, 'sine', .041, 960, .05);
  }

  public backgrounded(hidden: boolean): void {
    if (!this.ctx) return;
    if (hidden && this.ctx.state === 'running') void this.ctx.suspend().catch(() => {});
    if (!hidden && this.ctx.state === 'suspended') this.unlock();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.configure(!this.muted, this.musicLevel * 100, this.effectsLevel * 100);
    return this.muted;
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.effectsBus = this.ctx.createGain();
        this.musicBus = this.ctx.createGain();
        this.effectsBus.connect(this.ctx.destination);
        this.musicBus.connect(this.ctx.destination);
        this.configure(this.muted, this.musicLevel * 100, this.effectsLevel * 100);
        // Warm acoustic lowpass bus + gentle meadow echo!
        this.masterFilter = this.ctx.createBiquadFilter();
        this.masterFilter.type = 'lowpass';
        this.masterFilter.frequency.value = 3400;
        this.masterFilter.Q.value = 0.7;

        const delay = this.ctx.createDelay(0.5);
        delay.delayTime.value = 0.24;
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.2;
        const wet = this.ctx.createGain();
        wet.gain.value = 0.16;

        this.echoInput = this.ctx.createGain();
        this.echoInput.gain.value = 1.0;
        this.echoInput.connect(this.masterFilter);
        this.echoInput.connect(delay);
        delay.connect(feedback);
        feedback.connect(delay);
        delay.connect(wet);
        wet.connect(this.masterFilter);
        this.masterFilter.connect(this.effectsBus);

        // Pre-bake white noise buffer for soft percussion & explosions
        const sr = this.ctx.sampleRate;
        this.noiseBuffer = this.ctx.createBuffer(1, Math.floor(sr * 0.3), sr);
        const data = this.noiseBuffer.getChannelData(0);
        // Audio initialization must never consume gameplay randomness. On
        // HTTPS, this buffer is created by the first key press, which used to
        // shift boss patterns in deterministic browser replays.
        let noiseSeed = 0x6d2b79f5;
        for (let i = 0; i < data.length; i++) {
          noiseSeed = Math.imul(noiseSeed ^ (noiseSeed >>> 15), 1 | noiseSeed);
          noiseSeed ^= noiseSeed + Math.imul(noiseSeed ^ (noiseSeed >>> 7), 61 | noiseSeed);
          data[i] = ((noiseSeed ^ (noiseSeed >>> 14)) >>> 0) / 2147483648 - 1;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    endFreq?: number,
    delay = 0,
    useEcho = false
  ): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    const dest = this.playingScore && this.musicBus ? this.musicBus
      : useEcho && this.echoInput ? this.echoInput : this.masterFilter ?? this.ctx.destination;
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  private playNoise(duration: number, filterFreq: number, volume: number, delay = 0): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.playingScore && this.musicBus ? this.musicBus : this.masterFilter ?? this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  public updateBgm(
    dt: number,
    biome: BiomeId,
    mode: GameMode,
    bossPhase: 0 | 1 | 2 | 3 = 0,
    isHomestead = false,
    jukeboxTrack: BgmTrackId = 'auto'
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const theme = jukeboxTrack === 'auto' && (mode === 'title' ||
      ((mode === 'playing' || mode === 'paused') && (biome === 'farm' || isHomestead) && bossPhase === 0));
    if (this.wantTheme !== theme) {
      this.wantTheme = theme;
      this.themeGain?.gain.setTargetAtTime(theme ? .53 : 0, this.ctx.currentTime, .17);
      this.bgmTimer = 0;
      this.bgmStep = 0;
    }
    if (this.muted || !this.musicLevel) return;
    if (theme && !this.themeFailed) {
      if (!this.theme && !this.themeLoading) void this.loadTheme(this.ctx);
      return;
    }
    if (mode !== 'playing' && mode !== 'title') return;

    let song: SongScore;
    if (jukeboxTrack !== 'auto') {
      if (jukeboxTrack === 'homestead') song = HOMESTEAD_SONG;
      else if (jukeboxTrack === 'boss') song = BOSS_SONG;
      else song = BIOME_SONGS[jukeboxTrack];
    } else if (bossPhase > 0) {
      song = BOSS_SONG;
    } else if (isHomestead) {
      song = HOMESTEAD_SONG;
    } else {
      song = BIOME_SONGS[biome];
    }

    const tempoScale = bossPhase === 3 ? 0.86 : bossPhase === 2 ? 0.93 : 1.0;
    const stepDur = song.tempo * tempoScale;

    this.bgmTimer += dt;
    if (this.bgmTimer < stepDur) return;
    this.bgmTimer -= stepDur;

    const idx = this.bgmStep % song.lead.length;
    this.bgmStep += 1;

    const pitchShift = bossPhase === 3 ? 2 : bossPhase === 2 ? 1 : 0;
    const volScale = mode === 'title' ? 0.55 : 1.0;

    this.playingScore = true;
    // 1. Warm Lead Voice (with subtle detuned richness!)
    const leadNote = song.lead[idx];
    if (leadNote > 0) {
      const f = midiToFreq(leadNote + pitchShift);
      const leadVol = song.leadWave === 'sawtooth' ? 0.028 : 0.044;
      this.playTone(f, stepDur * 1.15, song.leadWave, leadVol * volScale, undefined, 0, true);
      this.playTone(f * 1.003, stepDur * 0.9, 'sine', 0.018 * volScale, undefined, 0, true);
    }

    // 2. Flowing Arpeggio Chord Accompaniment
    const arpNote = song.arp[idx];
    if (arpNote > 0) {
      const f = midiToFreq(arpNote + pitchShift);
      const arpVol = song.arpWave === 'square' ? 0.014 : 0.022;
      this.playTone(f, stepDur * 0.85, song.arpWave, arpVol * volScale, undefined, 0, true);
    }

    // 3. Groovy Bassline
    const bassNote = song.bass[idx];
    if (bassNote > 0) {
      const f = midiToFreq(bassNote + pitchShift);
      this.playTone(f, stepDur * 1.05, 'triangle', 0.036 * volScale);
    }

    // 4. Soft Rhythmic Percussion
    const drum = song.drums[idx];
    if (drum === 'K') {
      this.playTone(130, 0.08, 'sine', 0.055 * volScale, 44);
    } else if (drum === 'S') {
      this.playNoise(0.07, 1700, 0.028 * volScale);
      this.playTone(210, 0.05, 'triangle', 0.022 * volScale, 120);
    } else if (drum === 'H') {
      this.playNoise(0.035, 5200, 0.013 * volScale);
    }
    this.playingScore = false;
  }

  private async loadTheme(ctx: AudioContext): Promise<void> {
    this.themeLoading = true;
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}music/sunward.mp3`);
      if (!response.ok) throw new Error('Theme unavailable');
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      this.theme = ctx.createBufferSource();
      this.theme.buffer = buffer;
      this.theme.loop = true;
      this.themeGain = ctx.createGain();
      this.themeGain.gain.value = 0;
      this.theme.connect(this.themeGain).connect(this.musicBus!);
      this.themeGain.gain.setTargetAtTime(this.wantTheme ? .53 : 0, ctx.currentTime, .25);
      this.theme.start();
    } catch {
      // Missing offline media falls back to the existing synth arrangement.
      this.themeFailed = true;
    } finally {
      this.themeLoading = false;
    }
  }

  public playEvents(events: GameAudioEvents): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;

    if (events.jump) this.playTone(300, 0.12, 'triangle', 0.085, 590);
    if (events.dash) {
      this.playNoise(0.11, 2200, 0.05);
      this.playTone(540, 0.1, 'triangle', 0.06, 920);
    }
    if (events.slash) this.playTone(520, 0.08, 'sawtooth', 0.045, 200);
    if (events.slashFinisher) {
      this.playTone(680, 0.14, 'sawtooth', 0.06, 220);
      this.playTone(880, 0.16, 'triangle', 0.07, 440, 0.03, true);
    }
    if (events.pogoBounce) {
      this.playTone(480, 0.11, 'triangle', 0.09, 980);
    }
    if (events.shootSlingshot) this.playTone(460, 0.08, 'triangle', 0.075, 760);
    if (events.throwBoomerang) {
      this.playTone(380, 0.12, 'triangle', 0.07, 680);
      this.playTone(680, 0.12, 'triangle', 0.05, 420, 0.09);
    }
    if (events.castWand) {
      this.playTone(720, 0.1, 'sine', 0.075, 1240, 0, true);
      this.playTone(1040, 0.12, 'triangle', 0.055, 1480, 0.05, true);
    }
    if (events.hammerSlam) {
      this.playTone(165, 0.22, 'sawtooth', 0.09, 52);
      this.playNoise(0.14, 650, 0.06);
    }
    if (events.pumpkinShoot) this.playTone(290, 0.12, 'triangle', 0.08, 490);
    if (events.explosion) {
      this.playNoise(0.24, 520, 0.1);
      this.playTone(150, 0.24, 'sawtooth', 0.09, 38);
    }
    if (events.switchWeapon) this.playTone(540, 0.06, 'triangle', 0.06, 700);
    if (events.weaponPickup) {
      [523, 659, 784, 1046].forEach((f, i) =>
        this.playTone(f, 0.14, 'triangle', 0.08, undefined, i * 0.07, true)
      );
    }
    if (events.hitEnemy) this.playTone(220, 0.08, 'square', 0.065, 95);
    if (events.critHit) {
      this.playTone(340, 0.1, 'square', 0.075, 140);
      this.playTone(880, 0.14, 'triangle', 0.08, 1320, 0.02, true);
    }
    if (events.enemyDefeated) {
      this.playTone(340, 0.08, 'square', 0.065, 520);
      this.playTone(520, 0.12, 'triangle', 0.075, 780, 0.07);
    }
    if (events.crateBreak) {
      this.playNoise(0.1, 1400, 0.065);
      this.playTone(280, 0.08, 'triangle', 0.06, 150);
    }
    if (events.pipeWarp) {
      // Classic retro warp-pipe descending sound!
      [680, 520, 390, 290].forEach((f, i) =>
        this.playTone(f, 0.08, 'square', 0.055, f * 0.85, i * 0.065)
      );
    }
    if (events.switchClick) {
      this.playTone(420, 0.07, 'square', 0.06, 620);
      this.playTone(620, 0.12, 'triangle', 0.075, 880, 0.06);
    }
    if (events.playerHurt) {
      this.playTone(230, 0.16, 'sawtooth', 0.085, 105);
      this.playTone(150, 0.18, 'square', 0.055, 85, 0.06);
    }
    if (events.windChime) {
      this.playTone(1050, .65, 'sine', .085, 1040);
      this.playTone(2106, .46, 'sine', .039, 2098, .05);
      this.playTone(1580, .7, 'sine', .042, 1568, .12);
    }
    if (events.jettJump) {
      this.playNoise(.1, 3100, .033);
      this.playTone(490, .12, 'sine', .085, 820);
      this.playTone(860, .17, 'triangle', .046, 1275, .056);
    }
    if (events.perfectDodge) {
      this.playTone(1520, .32, 'sine', .077, 1420);
      this.playTone(740, .41, 'triangle', .067, 718, .045);
      this.playNoise(.15, 5200, .045);
    }
    if (events.scarfParry) {
      this.playNoise(.085, 2700, .088);
      this.playTone(242, .1, 'triangle', .097, 87);
      this.playTone(1302, .38, 'sine', .067, 1236, .018);
      this.playTone(2621, .24, 'sine', .033, 2352, .047);
    }
    if (events.wardBreak) {
      this.playNoise(.125, 5200, .06);
      this.playTone(1690, .26, 'sine', .046, 1490);
      this.playTone(873, .46, 'sine', .043, 758, .051);
    }
    if (events.teamStrike) {
      this.playNoise(.09, 3400, .076);
      this.playTone(390, .14, 'triangle', .08, 92);
      this.playTone(860, .22, 'sine', .055, 640, .04);
    }
    if (events.catMeow) {
      this.playTone(640, 0.08, 'triangle', 0.07, 960);
      this.playTone(940, 0.12, 'triangle', 0.06, 690, 0.07);
    }
    if (events.catPurr) {
      this.playTone(520, 0.1, 'triangle', 0.065, 760);
      this.playTone(760, 0.12, 'sine', 0.065, 660, 0.09);
      this.playTone(880, 0.14, 'triangle', 0.065, 1046, 0.18, true);
    }
    if (events.eatMushroom || events.campfireHeal) {
      [440, 554, 659, 880].forEach((f, i) =>
        this.playTone(f, 0.11, 'triangle', 0.075, undefined, i * 0.06, true)
      );
    }
    if (events.pickupMushroom) {
      this.playTone(523, 0.08, 'triangle', 0.065, 659);
      this.playTone(659, 0.11, 'triangle', 0.065, 784, 0.07);
    }
    if (events.buffPickup) {
      [523, 659, 784, 1046].forEach((f, i) =>
        this.playTone(f, 0.1, 'triangle', 0.075, undefined, i * 0.055, true)
      );
    }
    if (events.chestOpen) {
      this.playTone(340, 0.08, 'square', 0.055, 520);
      this.playTone(660, 0.14, 'triangle', 0.085, 990, 0.07, true);
    }
    if (events.totemPickup) {
      [587, 740, 880, 1175].forEach((f, i) =>
        this.playTone(f, 0.15, 'triangle', 0.085, undefined, i * 0.08, true)
      );
    }
    if (events.totemRevive) {
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) =>
        this.playTone(f, 0.24, 'triangle', 0.095, undefined, i * 0.065, true)
      );
    }
    if (events.checkpointLit) {
      [440, 554, 659, 880].forEach((f, i) =>
        this.playTone(f, 0.14, 'sine', 0.085, undefined, i * 0.07, true)
      );
    }
    if (events.shellWhistle) {
      this.playTone(880, 0.19, 'sine', 0.085, 1046);
      this.playTone(1175, 0.26, 'sine', 0.075, 1046, 0.17, true);
    } else if (events.clueFound || events.sealOpen) {
      [523, 659, 784, 988, 1046].forEach((f, i) =>
        this.playTone(f, 0.16, 'triangle', 0.085, undefined, i * 0.08, true)
      );
    }
    if (events.bossTransform) {
      this.playTone(180, 0.28, 'sawtooth', 0.085, 95);
      this.playTone(360, 0.3, 'square', 0.065, 680, 0.18, true);
    }
    if (events.deflect) this.playTone(720, 0.11, 'square', 0.065, 1180);
    if (events.bossSlam) {
      this.playTone(130, 0.24, 'sawtooth', 0.095, 48);
      this.playNoise(0.16, 480, 0.07);
    }
    if (events.stageClear || events.victory) {
      [523, 659, 784, 1046, 1318].forEach((f, i) =>
        this.playTone(f, 0.2, 'triangle', 0.088, undefined, i * 0.11, true)
      );
    }
    if (events.gameover) {
      [392, 349, 311, 261].forEach((f, i) =>
        this.playTone(f, 0.2, 'triangle', 0.08, undefined, i * 0.14)
      );
    }
    if (events.ultimateCast) {
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) =>
        this.playTone(f, 0.22, 'sawtooth', 0.055, f * 1.04, i * 0.045, true)
      );
      this.playNoise(0.24, 1800, 0.07);
    }
    if (events.upgradeForge) {
      this.playTone(440, 0.09, 'square', 0.06, 880);
      this.playTone(880, 0.14, 'triangle', 0.085, 1318, 0.09, true);
      this.playTone(1318, 0.2, 'triangle', 0.08, undefined, 0.18, true);
    }
    if (events.coinSpend) {
      this.playTone(784, 0.08, 'triangle', 0.075, 1046);
      this.playTone(1046, 0.12, 'triangle', 0.075, 1318, 0.07, true);
    }
    if (events.achievement) {
      [587, 740, 880, 1175, 1480].forEach((f, i) =>
        this.playTone(f, 0.18, 'triangle', 0.09, undefined, i * 0.075, true)
      );
    }
    if (events.jettTreat) {
      [660, 880, 1100].forEach((f, i) =>
        this.playTone(f, 0.12, 'sine', 0.075, f * 1.08, i * 0.07, true)
      );
    }
    if (events.xiaoJingScold) {
      this.playTone(520, 0.08, 'triangle', 0.07, 340);
      this.playTone(420, 0.1, 'triangle', 0.07, 620, 0.09);
    }
    if (events.bossIntro) {
      this.playTone(110, 0.45, 'sawtooth', 0.09, 75);
      this.playTone(220, 0.38, 'triangle', 0.08, 330, 0.16, true);
      this.playNoise(0.22, 600, 0.07, 0.1);
    }
    if (events.scarecrowWindup === 'charge') {
      this.playNoise(0.16, 1050, 0.048);
      this.playTone(186, 0.23, 'triangle', 0.06, 330, 0.04);
    } else if (events.scarecrowWindup === 'toss') {
      this.playTone(392, 0.11, 'triangle', 0.05, 523);
      this.playTone(587, 0.13, 'triangle', 0.06, 784, 0.10);
    }
    if (events.scarecrowLand) {
      this.playNoise(0.1, 800, 0.065);
      this.playTone(120, 0.09, 'triangle', 0.058, 65);
    }
    if (events.armorBlock) {
      this.playTone(610, 0.08, 'triangle', 0.06, 420);
    }
    if (events.captainWindup === 'slam') {
      this.playTone(180, 0.22, 'triangle', 0.07, 80);
      this.playNoise(0.27, 640, 0.045, 0.1);
    } else if (events.captainWindup === 'charge') {
      this.playTone(328, 0.10, 'triangle', 0.06, 480);
      this.playTone(424, 0.09, 'triangle', 0.06, 635, 0.12);
    }
    if (events.captainStagger) {
      this.playTone(820, 0.12, 'triangle', 0.09, 420);
      this.playNoise(0.18, 2050, 0.07);
    }
    if (events.queenWindup) {
      const base = events.queenWindup === 'floor' ? 294 : 587;
      [base, base * 1.25, base * 1.5].forEach((pitch, i) =>
        this.playTone(pitch, 0.19, 'sine', 0.067, undefined, i * 0.09, true)
      );
    }
    if (events.queenBlink) {
      this.playNoise(0.28, 1680, 0.045);
      this.playTone(1175, 0.22, 'sine', 0.062, 587, 0.035, true);
    }
    if (events.golemWindup === 'slam') {
      this.playTone(131, 0.24, 'triangle', 0.07, 70);
      this.playTone(156, 0.18, 'triangle', 0.058, 88, 0.15);
    } else if (events.golemWindup === 'boulder') {
      this.playNoise(0.24, 730, 0.065);
    }
    if (events.golemSeam) {
      [620, 945, 1340].forEach((pitch, i) =>
        this.playTone(pitch, 0.20, 'triangle', 0.085, pitch * 0.8, 0.045 * i, true)
      );
    }
    if (events.lavaWindup === 'rush') {
      this.playNoise(0.25, 1130, 0.053);
      this.playTone(190, 0.17, 'triangle', 0.07, 340, 0.13);
    } else if (events.lavaWindup === 'embers') {
      this.playTone(460, 0.16, 'sine', 0.07, 280);
      this.playNoise(0.24, 1750, 0.055, 0.15);
    }
    if (events.lavaBackStrike) {
      this.playTone(760, 0.18, 'triangle', 0.09, 1180);
      this.playNoise(0.13, 1940, 0.06);
    }
    if (events.finalWindup) {
      const dive = events.finalWindup === 'dive';
      const stars = events.finalWindup === 'stars';
      this.playTone(stars ? 658 : dive ? 480 : 185, 0.25, 'triangle', 0.075, stars ? 880 : dive ? 190 : 112);
      this.playNoise(0.18, stars ? 1830 : 740, 0.048, 0.08);
    }
    if (events.rescueXiaoJing) {
      [392, 523, 659, 784].forEach((tone, i) =>
        this.playTone(tone, 0.32, 'sine', 0.07, undefined, 0.08 * i, true)
      );
    }
    if (events.blessingPick) {
      [523, 659, 784, 1046, 1568].forEach((f, i) =>
        this.playTone(f, 0.16, 'sine', 0.085, undefined, i * 0.06, true)
      );
    }
    if (events.lightningStrike) {
      this.playNoise(0.16, 3600, 0.09);
      this.playTone(960, 0.14, 'sawtooth', 0.06, 180);
    }
  }
}
