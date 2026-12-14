import { create } from 'zustand';

// 設定 (アクセシビリティ・演出・画質)。localStorage に保存する。

export type Quality = 'low' | 'medium' | 'high';
export type AnimSpeed = 1 | 2 | 4;

export interface Settings {
  textScale: number; // 0.9 / 1 / 1.15 / 1.3
  animSpeed: AnimSpeed;
  skipAnimations: boolean;
  reduceMotion: boolean;
  quality: Quality;
  colorblind: boolean; // マスの種類を色だけでなく形・記号でも区別 (常時) + 色を色覚多様性に配慮した配色へ
  showTileLabels: boolean;
  sfxVolume: number;
  bgmVolume: number;
  cpuSpeed: AnimSpeed;
  tutorialSeen: boolean;
}

const DEFAULTS: Settings = {
  textScale: 1,
  animSpeed: 1,
  skipAnimations: false,
  reduceMotion: false,
  quality: 'medium',
  colorblind: false,
  showTileLabels: false,
  sfxVolume: 0.7,
  bgmVolume: 0.5,
  cpuSpeed: 2,
  tutorialSeen: false,
};

const KEY = 'cf-settings';

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    const base = { ...DEFAULTS };
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) base.reduceMotion = true;
    if (window.matchMedia?.('(max-width: 820px)').matches) base.quality = 'low';
    return raw ? { ...base, ...(JSON.parse(raw) as Partial<Settings>) } : base;
  } catch {
    return { ...DEFAULTS };
  }
}

interface SettingsStore extends Settings {
  set: (patch: Partial<Settings>) => void;
  reset: () => void;
}

export const useSettings = create<SettingsStore>((set, get) => ({
  ...load(),
  set: (patch) => {
    set(patch);
    const { set: _s, reset: _r, ...rest } = { ...get(), ...patch };
    void _s;
    void _r;
    try {
      localStorage.setItem(KEY, JSON.stringify(rest));
    } catch {
      /* 保存できなくても続行 */
    }
  },
  reset: () => {
    set({ ...DEFAULTS });
    localStorage.removeItem(KEY);
  },
}));

/** 演出時間 (ms) を設定に応じて縮める */
export function animMs(base: number): number {
  const s = useSettings.getState();
  if (s.skipAnimations) return 0;
  return base / s.animSpeed;
}
