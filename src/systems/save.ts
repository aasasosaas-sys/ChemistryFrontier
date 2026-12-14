import type { GameState } from '@/types/game';
import { SAVE_VERSION } from '@/game/engine';

// セーブデータ管理。
// - 保存先は StorageAdapter で差し替え可能 (ブラウザ: IndexedDB / テスト: メモリ)
// - データには version を持たせ、migrate() で旧バージョンから移行する
// - 自動保存は1世代前をバックアップとして残し、破損時に復元できるようにする

export type SlotId = 'auto' | 'slot1' | 'slot2' | 'slot3';
export const SLOTS: SlotId[] = ['auto', 'slot1', 'slot2', 'slot3'];

export interface SaveFile {
  format: 'chemistry-frontier-save';
  version: number;
  savedAt: string;
  summary: string;
  state: GameState;
}

export interface StorageAdapter {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string): Promise<void>;
  del(key: string): Promise<void>;
}

export function memoryStorage(): StorageAdapter {
  const m = new Map<string, string>();
  return {
    get: async (k) => m.get(k),
    set: async (k, v) => void m.set(k, v),
    del: async (k) => void m.delete(k),
  };
}

const KEY = (slot: string) => `cf-save-${slot}`;

export function summarize(s: GameState): string {
  const names = s.players.map((p) => p.name).join(' / ');
  const turn = s.config.maxTurns ? `${s.turn}/${s.config.maxTurns}ターン` : `${s.turn}ターン`;
  return `${turn} ・ ${names}${s.phase === 'gameOver' ? ' (終了)' : ''}`;
}

export function serialize(s: GameState): string {
  const file: SaveFile = { format: 'chemistry-frontier-save', version: SAVE_VERSION, savedAt: new Date().toISOString(), summary: summarize(s), state: s };
  return JSON.stringify(file);
}

/** 旧バージョンのデータを現在の形式へ移行する。移行できなければ例外 */
export function migrate(raw: unknown): SaveFile {
  if (!raw || typeof raw !== 'object') throw new Error('セーブデータの形式が正しくない');
  const f = raw as Partial<SaveFile>;
  if (f.format !== 'chemistry-frontier-save') throw new Error('CHEMISTRY FRONTIER のセーブデータではない');
  if (typeof f.version !== 'number') throw new Error('バージョン情報がない');
  if (f.version > SAVE_VERSION) throw new Error('より新しいバージョンのセーブデータは読み込めない');
  // v1 が最初の形式。今後 version が上がったらここに段階的な変換を追加する。
  const state = f.state as GameState;
  validateState(state);
  // 後から追加したフィールドの補完
  state.newlyUnlocked ??= [];
  state.lastSettlement ??= null;
  return { ...(f as SaveFile), version: SAVE_VERSION, state };
}

export function validateState(s: GameState) {
  const ok =
    s &&
    Array.isArray(s.players) &&
    s.players.length >= 1 &&
    typeof s.turn === 'number' &&
    typeof s.current === 'number' &&
    s.current < s.players.length &&
    typeof s.mapId === 'string' &&
    typeof s.rngState === 'number' &&
    s.players.every((p) => typeof p.funds === 'number' && typeof p.position === 'string' && Array.isArray(p.hand));
  if (!ok) throw new Error('セーブデータが破損している');
}

export function deserialize(text: string): SaveFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('セーブデータを読み取れない (JSON が壊れている)');
  }
  return migrate(raw);
}

/** 移動アニメーション中など不安定な状態は、保存時に安定した状態へ寄せる */
export function stabilize(s: GameState): GameState {
  if (s.phase === 'moving' && s.movingPath) {
    // アニメーション途中で保存された場合は、移動前 (経路選択) に戻す
    return { ...s, phase: 'choosePath', movingPath: null };
  }
  return s;
}

export class SaveManager {
  constructor(private storage: StorageAdapter) {}

  async save(slot: SlotId, s: GameState): Promise<void> {
    const text = serialize(stabilize(s));
    if (slot === 'auto') {
      const prev = await this.storage.get(KEY('auto'));
      if (prev) await this.storage.set(KEY('auto-backup'), prev);
    }
    await this.storage.set(KEY(slot), text);
  }

  /** 読み込み。自動保存が壊れていたらバックアップから復元する */
  async load(slot: SlotId): Promise<SaveFile | null> {
    const text = await this.storage.get(KEY(slot));
    if (!text) return null;
    try {
      return deserialize(text);
    } catch (e) {
      if (slot === 'auto') {
        const backup = await this.storage.get(KEY('auto-backup'));
        if (backup) return deserialize(backup);
      }
      throw e;
    }
  }

  async list(): Promise<{ slot: SlotId; file: SaveFile | null; error?: string }[]> {
    const out: { slot: SlotId; file: SaveFile | null; error?: string }[] = [];
    for (const slot of SLOTS) {
      try {
        out.push({ slot, file: await this.load(slot) });
      } catch (e) {
        out.push({ slot, file: null, error: (e as Error).message });
      }
    }
    return out;
  }

  async remove(slot: SlotId): Promise<void> {
    await this.storage.del(KEY(slot));
  }
}

/** ブラウザ用: IndexedDB (idb-keyval)。使えない環境では localStorage */
export async function browserStorage(): Promise<StorageAdapter> {
  try {
    const idb = await import('idb-keyval');
    await idb.set('cf-probe', '1');
    return {
      get: async (k) => (await idb.get(k)) as string | undefined,
      set: (k, v) => idb.set(k, v),
      del: (k) => idb.del(k),
    };
  } catch {
    return {
      get: async (k) => localStorage.getItem(k) ?? undefined,
      set: async (k, v) => localStorage.setItem(k, v),
      del: async (k) => localStorage.removeItem(k),
    };
  }
}
