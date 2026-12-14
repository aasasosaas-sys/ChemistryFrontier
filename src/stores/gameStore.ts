import { create } from 'zustand';
import type { GameState, PlayerSetup } from '@/types/game';
import type { GameLength } from '@/data/balance';
import * as E from '@/game/engine';
import { cpuStep } from '@/ai/cpu';
import { newSeed } from '@/game/rng';
import { browserStorage, SaveManager, type SlotId, serialize, deserialize } from '@/systems/save';
import { loadLearning, recordAnswer, saveLearning, type AnswerRecord, type LearningData } from '@/systems/learning';
import { animMs, useSettings } from './settingsStore';

// 画面とエンジンをつなぐストア。
// - ゲームの状態 (GameState) は engine の純粋関数でのみ更新する
// - 演出の状態 (サイコロ回転中、移動アニメーション中) はここで持つ
// - CPU の手番は tick() で一定間隔ごとに1手ずつ進める

export type Screen = 'title' | 'setup' | 'game' | 'saves' | 'encyclopedia' | 'settings' | 'learning';
export type CameraMode = 'follow' | 'free' | 'overview';

interface GameStore {
  screen: Screen;
  prevScreen: Screen;
  game: GameState | null;
  /** サイコロ演出中 (dice の値は game.dice) */
  diceAnimating: boolean;
  /** 到着候補のうちホバー中のもの */
  hoverOption: number | null;
  cameraMode: CameraMode;
  cameraResetToken: number;
  menuOpen: boolean;
  learning: LearningData;
  saveManager: SaveManager | null;
  toast: string | null;
  lastSavedAt: number;

  goto: (s: Screen) => void;
  back: () => void;
  newGame: (setups: PlayerSetup[], length: GameLength) => void;
  setGame: (g: GameState) => void;
  apply: (fn: (g: GameState) => GameState) => void;
  rollDice: () => void;
  finishDice: () => void;
  chooseMove: (i: number) => void;
  finishMove: () => void;
  setHover: (i: number | null) => void;
  setCamera: (m: CameraMode) => void;
  resetCamera: () => void;
  setMenu: (open: boolean) => void;
  recordQuiz: (rec: AnswerRecord) => void;
  initStorage: () => Promise<void>;
  save: (slot: SlotId) => Promise<void>;
  load: (slot: SlotId) => Promise<boolean>;
  exportSave: () => string | null;
  importSave: (text: string) => void;
  showToast: (msg: string) => void;
  tickCpu: () => boolean;
}

export const useGame = create<GameStore>((set, get) => ({
  screen: 'title',
  prevScreen: 'title',
  game: null,
  diceAnimating: false,
  hoverOption: null,
  cameraMode: 'follow',
  cameraResetToken: 0,
  menuOpen: false,
  learning: loadLearning(),
  saveManager: null,
  toast: null,
  lastSavedAt: 0,

  goto: (screen) => set((s) => ({ screen, prevScreen: s.screen, menuOpen: false })),
  back: () => set((s) => ({ screen: s.prevScreen === s.screen ? 'title' : s.prevScreen })),

  newGame: (setups, length) => {
    const g = E.createGame(setups, length, newSeed());
    set({ game: g, screen: 'game', diceAnimating: false, hoverOption: null, cameraMode: 'follow', menuOpen: false });
    void get().save('auto');
  },

  setGame: (g) => set({ game: g }),

  apply: (fn) => {
    const g = get().game;
    if (!g) return;
    const next = fn(g);
    if (next === g) return;
    const turnChanged = next.current !== g.current || next.turn !== g.turn || next.phase === 'gameOver';
    set({ game: next });
    // 手番が変わったら自動保存
    if (turnChanged) void get().save('auto');
  },

  rollDice: () => {
    const g = get().game;
    if (!g || !E.canAct(g)) return;
    get().apply(E.roll);
    get().finishDice();
  },

  /** サイコロ (またはサイコロを振る移動カード) の後に呼ぶ: 演出時間だけ待つ */
  finishDice: () => {
    const g = get().game;
    if (!g || g.phase !== 'choosePath') return;
    const ms = animMs(1300);
    if (ms <= 0) return;
    set({ diceAnimating: true });
    window.setTimeout(() => set({ diceAnimating: false }), ms);
  },

  chooseMove: (i) => {
    if (get().diceAnimating) return;
    set({ hoverOption: null });
    get().apply((g) => E.chooseMove(g, i));
    const g = get().game;
    if (g?.phase === 'moving' && animMs(1) <= 0) get().finishMove();
  },

  finishMove: () => get().apply(E.arrive),

  setHover: (i) => set({ hoverOption: i }),
  setCamera: (m) => set({ cameraMode: m }),
  resetCamera: () => set((s) => ({ cameraMode: 'follow', cameraResetToken: s.cameraResetToken + 1 })),
  setMenu: (open) => set({ menuOpen: open }),

  recordQuiz: (rec) => {
    const learning = recordAnswer(get().learning, rec);
    saveLearning(learning);
    set({ learning });
  },

  initStorage: async () => {
    if (get().saveManager) return;
    set({ saveManager: new SaveManager(await browserStorage()) });
  },

  save: async (slot) => {
    const { game, saveManager } = get();
    if (!game) return;
    const m = saveManager ?? new SaveManager(await browserStorage());
    if (!saveManager) set({ saveManager: m });
    try {
      await m.save(slot, game);
      set({ lastSavedAt: Date.now() });
      if (slot !== 'auto') get().showToast('保存しました');
    } catch (e) {
      get().showToast(`保存に失敗しました: ${(e as Error).message}`);
    }
  },

  load: async (slot) => {
    const m = get().saveManager ?? new SaveManager(await browserStorage());
    try {
      const f = await m.load(slot);
      if (!f) return false;
      set({ game: f.state, screen: 'game', diceAnimating: false, hoverOption: null, menuOpen: false, cameraMode: 'follow' });
      get().showToast('ロードしました');
      return true;
    } catch (e) {
      get().showToast(`ロードに失敗しました: ${(e as Error).message}`);
      return false;
    }
  },

  exportSave: () => {
    const g = get().game;
    return g ? serialize(g) : null;
  },

  importSave: (text) => {
    try {
      const f = deserialize(text);
      set({ game: f.state, screen: 'game', menuOpen: false, diceAnimating: false });
      get().showToast('セーブデータを読み込みました');
    } catch (e) {
      get().showToast(`読み込めません: ${(e as Error).message}`);
    }
  },

  showToast: (msg) => {
    set({ toast: msg });
    window.setTimeout(() => {
      if (get().toast === msg) set({ toast: null });
    }, 2600);
  },

  /** CPU の1手。進んだら true */
  tickCpu: () => {
    const { game, diceAnimating } = get();
    if (!game || diceAnimating || !E.isCpuTurn(game)) return false;
    if (game.phase === 'moving' || game.phase === 'settlement' || game.phase === 'gameOver') return false;
    const before = game;
    const next = cpuStep(before);
    if (next === before) return false;
    get().apply(() => next);
    // CPU がサイコロを振った (または移動カードを使った) ときは演出を入れる
    if (before.phase === 'action' && next.phase === 'choosePath') get().finishDice();
    const after = get().game;
    if (after?.phase === 'moving' && animMs(1) <= 0) get().finishMove();
    return true;
  },
}));

/** CPU の思考間隔 */
export function cpuDelay(): number {
  const s = useSettings.getState();
  if (s.skipAnimations) return 120;
  return 700 / s.cpuSpeed;
}
