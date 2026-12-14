// サウンド再生 (Web Audio API)。音源は Codex が制作 (REQ-C006): public/assets/audio/manifest.json
// ブラウザの自動再生制限があるため、最初のユーザー操作で AudioContext を作る。
// ゲームロジックには依存しない (どの音を鳴らすかは src/hooks/useGameAudio.ts が決める)。

export type SfxId =
  | 'dice_roll' | 'dice_land' | 'step' | 'select' | 'confirm' | 'cancel' | 'coin' | 'research'
  | 'element_get' | 'element_new' | 'card_get' | 'card_use' | 'quiz_correct' | 'quiz_wrong'
  | 'synth_success' | 'build' | 'upgrade' | 'unlock' | 'destination' | 'sabotage' | 'shield'
  | 'settlement' | 'victory';
export type BgmId = 'title' | 'board' | 'settlement' | 'result';

interface Manifest {
  sfx: Record<string, { file: string; volume: number }>;
  bgm: Record<string, { file: string; volume: number; loopStart?: number; loopEnd?: number }>;
}

const BASE = `${import.meta.env.BASE_URL}assets/audio/`;

let ctx: AudioContext | null = null;
let sfxBus: GainNode | null = null;
let bgmBus: GainNode | null = null;
let manifest: Manifest | null = null;
let manifestPromise: Promise<Manifest | null> | null = null;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let volumes = { sfx: 0.7, bgm: 0.5 };
let wantedBgm: BgmId | null = null;
let current: { id: BgmId; src: AudioBufferSourceNode; gain: GainNode } | null = null;
/** 同じ効果音の連打を間引く */
const lastPlayed = new Map<string, number>();

function loadManifest(): Promise<Manifest | null> {
  manifestPromise ??= fetch(`${BASE}manifest.json`)
    .then((r) => (r.ok ? (r.json() as Promise<Manifest>) : null))
    .then((m) => (manifest = m))
    .catch(() => null);
  return manifestPromise;
}

function load(file: string): Promise<AudioBuffer | null> {
  let p = buffers.get(file);
  if (!p) {
    p = fetch(BASE + file)
      .then((r) => r.arrayBuffer())
      .then((b) => (ctx ? ctx.decodeAudioData(b) : null))
      .catch(() => null);
    buffers.set(file, p);
  }
  return p;
}

/** 最初のユーザー操作で呼ぶ (App が pointerdown/keydown で呼ぶ) */
export function unlockAudio(): void {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return;
  if (!ctx) {
    ctx = new AudioContext();
    sfxBus = ctx.createGain();
    bgmBus = ctx.createGain();
    sfxBus.connect(ctx.destination);
    bgmBus.connect(ctx.destination);
    applyVolumes();
    void loadManifest().then(() => {
      // 効果音は先に読み込んでおく (初回の遅延を避ける)
      if (manifest) for (const s of Object.values(manifest.sfx)) void load(s.file);
      if (wantedBgm) void startBgm(wantedBgm);
    });
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

function applyVolumes() {
  if (!ctx || !sfxBus || !bgmBus) return;
  sfxBus.gain.setTargetAtTime(volumes.sfx, ctx.currentTime, 0.05);
  bgmBus.gain.setTargetAtTime(volumes.bgm, ctx.currentTime, 0.2);
}

export function setVolumes(sfx: number, bgm: number): void {
  volumes = { sfx, bgm };
  applyVolumes();
}

export function sfx(id: SfxId, opts: { volume?: number; minGapMs?: number } = {}): void {
  if (!ctx || !sfxBus || !manifest || volumes.sfx <= 0) return;
  const entry = manifest.sfx[id];
  if (!entry) return;
  const now = performance.now();
  if (now - (lastPlayed.get(id) ?? -1e9) < (opts.minGapMs ?? 60)) return;
  lastPlayed.set(id, now);
  void load(entry.file).then((buf) => {
    if (!buf || !ctx || !sfxBus) return;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    g.gain.value = entry.volume * (opts.volume ?? 1);
    src.buffer = buf;
    src.connect(g).connect(sfxBus);
    src.start();
  });
}

async function startBgm(id: BgmId) {
  if (!ctx || !bgmBus || !manifest) return;
  const entry = manifest.bgm[id];
  if (!entry) return;
  const buf = await load(entry.file);
  // 読み込み中に別の曲に切り替わっていたら何もしない
  if (!buf || !ctx || !bgmBus || wantedBgm !== id || current?.id === id) return;
  const fadeOld = current;
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  src.buffer = buf;
  src.loop = true;
  if (entry.loopStart !== undefined) src.loopStart = entry.loopStart;
  if (entry.loopEnd !== undefined) src.loopEnd = entry.loopEnd;
  g.gain.setValueAtTime(0, ctx.currentTime);
  g.gain.linearRampToValueAtTime(entry.volume, ctx.currentTime + 1.2);
  src.connect(g).connect(bgmBus);
  src.start();
  current = { id, src, gain: g };
  if (fadeOld) fadeOut(fadeOld);
}

function fadeOut(t: { src: AudioBufferSourceNode; gain: GainNode }) {
  if (!ctx) return;
  t.gain.gain.cancelScheduledValues(ctx.currentTime);
  t.gain.gain.setValueAtTime(t.gain.gain.value, ctx.currentTime);
  t.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.0);
  t.src.stop(ctx.currentTime + 1.1);
}

/** 流す BGM を指定する (null で停止)。AudioContext ができる前に呼んでもよい */
export function playBgm(id: BgmId | null): void {
  wantedBgm = id;
  if (!ctx) return;
  if (id === null) {
    if (current) fadeOut(current);
    current = null;
    return;
  }
  if (current?.id === id) return;
  void startBgm(id);
}
