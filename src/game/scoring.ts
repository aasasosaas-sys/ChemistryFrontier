import type { GameState, Player } from '@/types/game';
import { BALANCE } from '@/data/balance';
import { FACILITY_MAP } from '@/data/facilities';
import { getMap } from './maps';
import { getTile } from './movement';

// 総合評価。資金だけで勝敗が決まらないよう、研究・発見・合成・目的地・学習を合算する。

export interface ScoreBreakdown {
  funds: number;
  facilities: number;
  research: number;
  discoveries: number;
  compounds: number;
  destinations: number;
  learning: number;
  elements: number;
  total: number;
}

/** 施設の資産価値 = 購入価格 + これまでの強化費用 */
export function facilityAssetValue(s: GameState, playerId: number): number {
  const map = getMap(s.mapId);
  let v = 0;
  for (const [tid, f] of Object.entries(s.facilities)) {
    if (f.owner !== playerId) continue;
    const fac = FACILITY_MAP[getTile(map, tid).facility ?? ''];
    if (!fac) continue;
    v += fac.price;
    for (let lv = 1; lv < f.level; lv++) v += fac.price * BALANCE.facility.upgradeCostRate * lv;
  }
  return Math.round(v);
}

export function totalAssets(s: GameState, p: Player): number {
  return p.funds + facilityAssetValue(s, p.id);
}

export function computeScore(s: GameState, p: Player): ScoreBreakdown {
  const sc = BALANCE.score;
  const compoundKinds = Object.keys(p.compounds).length;
  const compoundCount = Object.values(p.compounds).reduce((a, b) => a + b, 0);
  const heldElements = Object.entries(p.elements).reduce((a, [sym, n]) => a + n * (sym === 'Au' ? sc.goldHeldValue : sc.elementHeldValue), 0);
  const b = {
    funds: p.funds,
    facilities: facilityAssetValue(s, p.id),
    research: p.rp * sc.rpValue,
    discoveries: p.discovered.length * sc.discoveredValue,
    compounds: compoundKinds * sc.compoundKindValue + compoundCount * sc.compoundCountValue,
    destinations: p.destinationsReached * sc.destinationValue,
    learning: p.quizCorrect * sc.quizCorrectValue,
    elements: heldElements,
  };
  const total = Object.values(b).reduce((a, x) => a + x, 0);
  return { ...b, total };
}

export const SCORE_LABELS: Record<keyof Omit<ScoreBreakdown, 'total'>, string> = {
  funds: '研究資金',
  facilities: '施設の資産価値',
  research: '研究成果 (RP)',
  discoveries: '発見した元素',
  compounds: '生成した化合物',
  destinations: '目的地到達',
  learning: '学習成績',
  elements: '所持元素',
};
