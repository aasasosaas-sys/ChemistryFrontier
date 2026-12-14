import * as THREE from 'three';
import type { TileType } from '@/types/game';

// 共通パレット (.ai/shared/ASSET_SPEC.md と同期)。
// マテリアルは使い回してドローコールとメモリを節約する。

export const PALETTE = {
  stone: '#d6cfc0',
  stoneDark: '#7d756b',
  rock: '#9a8f82',
  moss: '#8fb98b',
  mossDark: '#6f9c74',
  metal: '#b8c0c8',
  copper: '#c47a4a',
  glass: '#a9dcea',
  crystal: '#7fd3c8',
  crystalLilac: '#b9a3e8',
  accent: '#f0b35a',
  navy: '#14283c',
  sky: '#cfe3ee',
  skyDeep: '#8fb3c9',
  bridge: '#e7e0d2',
  proton: '#e8925b',
  neutron: '#a8b0b8',
  electron: '#8fd0ff',
};

export const TILE_COLORS: Record<TileType, string> = {
  start: '#f0b35a',
  element: '#5fb3a1',
  funds: '#e2b23e',
  research: '#6b8fd6',
  card: '#b07cc6',
  facility: '#d07a4f',
  quiz: '#4fa3d0',
  event: '#d0605e',
  synth: '#7cbf5a',
  shop: '#c9a46b',
  warp: '#8e7ad6',
  scientist: '#e0905a',
};

/** 色覚多様性に配慮した配色 (Okabe-Ito ベース)。形のエンブレムと併用する */
export const TILE_COLORS_CB: Record<TileType, string> = {
  start: '#E69F00',
  element: '#009E73',
  funds: '#F0E442',
  research: '#0072B2',
  card: '#CC79A7',
  facility: '#D55E00',
  quiz: '#56B4E9',
  event: '#882255',
  synth: '#44AA99',
  shop: '#999933',
  warp: '#332288',
  scientist: '#DDCC77',
};

export const TILE_LABEL: Record<TileType, string> = {
  start: 'スタート',
  element: '元素',
  funds: '研究資金',
  research: '研究',
  card: 'カード',
  facility: '研究施設',
  quiz: 'クイズ',
  event: 'イベント',
  synth: '合成',
  shop: 'ショップ',
  warp: '転送',
  scientist: '科学者',
};

const cache = new Map<string, THREE.Material>();

/** 標準マテリアルをキャッシュして返す */
export function mat(color: string, opts: { metal?: number; rough?: number; opacity?: number; emissive?: string; emissiveIntensity?: number; flat?: boolean } = {}): THREE.MeshStandardMaterial {
  const key = JSON.stringify([color, opts]);
  const hit = cache.get(key);
  if (hit) return hit as THREE.MeshStandardMaterial;
  const m = new THREE.MeshStandardMaterial({
    color,
    metalness: opts.metal ?? 0,
    roughness: opts.rough ?? 0.85,
    transparent: opts.opacity !== undefined && opts.opacity < 1,
    opacity: opts.opacity ?? 1,
    emissive: opts.emissive ?? '#000000',
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    flatShading: opts.flat ?? false,
    depthWrite: opts.opacity === undefined || opts.opacity >= 1,
  });
  cache.set(key, m);
  return m;
}

export const M = {
  stone: () => mat(PALETTE.stone, { rough: 0.9 }),
  stoneDark: () => mat(PALETTE.stoneDark, { rough: 0.95, flat: true }),
  rock: () => mat(PALETTE.rock, { rough: 0.95, flat: true }),
  moss: () => mat(PALETTE.moss, { rough: 1, flat: true }),
  metal: () => mat(PALETTE.metal, { metal: 0.75, rough: 0.35 }),
  copper: () => mat(PALETTE.copper, { metal: 0.85, rough: 0.4 }),
  glass: () => mat(PALETTE.glass, { rough: 0.05, opacity: 0.45 }),
  crystal: () => mat(PALETTE.crystal, { rough: 0.15, emissive: PALETTE.crystal, emissiveIntensity: 0.12, flat: true }),
  crystalLilac: () => mat(PALETTE.crystalLilac, { rough: 0.15, emissive: PALETTE.crystalLilac, emissiveIntensity: 0.1, flat: true }),
  accent: () => mat(PALETTE.accent, { metal: 0.3, rough: 0.5 }),
  windowLit: () => mat('#ffe2a8', { emissive: '#ffcf7a', emissiveIntensity: 0.6, rough: 0.4 }),
};
