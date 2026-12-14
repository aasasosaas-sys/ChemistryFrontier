import type { CpuPersonality, GameState, MoveOption, Player } from '@/types/game';
import { BALANCE } from '@/data/balance';
import { CARD_MAP } from '@/data/cards';
import { FACILITY_MAP } from '@/data/facilities';
import { COMPOUNDS } from '@/chemistry/compounds';
import { ELEMENT_MAP } from '@/chemistry/elements';
import * as E from '@/game/engine';
import { getMap } from '@/game/maps';
import { distance, getTile } from '@/game/movement';
import { computeScore } from '@/game/scoring';

// CPU の思考。公開情報 (マップ・全員の資金/位置・目的地) だけを使い、出目や山札の中身は見ない。
// cpuStep は「1手」だけ進めた新しい state を返す。UI 側で間隔をあけて繰り返し呼ぶ。

interface Weights {
  destination: number;
  facility: number;
  element: number;
  research: number;
  card: number;
  quiz: number;
  funds: number;
  risk: number;
}

const PERSONALITY: Record<CpuPersonality, Weights> = {
  balanced: { destination: 1, facility: 1, element: 1, research: 1, card: 1, quiz: 1, funds: 1, risk: 1 },
  research: { destination: 0.8, facility: 0.8, element: 1.2, research: 1.6, card: 0.8, quiz: 1.5, funds: 0.7, risk: 0.8 },
  investor: { destination: 1, facility: 1.8, element: 0.7, research: 0.7, card: 0.8, quiz: 0.8, funds: 1.5, risk: 0.8 },
  collector: { destination: 0.8, facility: 0.8, element: 1.8, research: 1, card: 1.5, quiz: 1, funds: 0.8, risk: 1.2 },
  explorer: { destination: 1.6, facility: 0.8, element: 1.2, research: 1, card: 1, quiz: 1, funds: 1, risk: 1.4 },
  saboteur: { destination: 1, facility: 1, element: 1, research: 0.8, card: 1.4, quiz: 0.8, funds: 1, risk: 1.2 },
};

export const PERSONALITY_LABEL: Record<CpuPersonality, string> = {
  balanced: 'バランス型',
  research: '研究重視型',
  investor: '資産経営型',
  collector: 'カード収集型',
  explorer: '探索型',
  saboteur: '妨害重視型',
};

function weightsOf(p: Player): Weights {
  return PERSONALITY[p.personality ?? 'balanced'];
}

/** 乱数を消費しない決定的なハッシュ (0..1)。CPU の「迷い」に使う */
function hash01(...parts: (string | number)[]): number {
  let h = 2166136261;
  for (const ch of parts.join('|')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

function distToDest(s: GameState, p: Player, from = p.position): number {
  return distance(getMap(s.mapId), s, p, from, s.destination);
}

/** 到着マスの価値を見積もる */
export function scoreOption(s: GameState, p: Player, opt: MoveOption): number {
  const map = getMap(s.mapId);
  const w = weightsOf(p);
  const tile = getTile(map, opt.end);
  if (opt.hitsDestination) return 10000 * w.destination;
  let v = 0;
  const d = distToDest(s, p, opt.end);
  v -= (d === Infinity ? 40 : d) * 25 * w.destination;
  switch (tile.type) {
    case 'funds':
    case 'start':
      v += 120 * w.funds;
      break;
    case 'research':
      v += 100 * w.research;
      break;
    case 'element':
      v += 130 * w.element;
      break;
    case 'card':
      v += 90 * w.card;
      break;
    case 'quiz':
      v += 110 * w.quiz;
      break;
    case 'synth':
      v += canSynthesizeAny(p) ? 220 : 10;
      break;
    case 'scientist':
      v += 120;
      break;
    case 'event':
      v += 20 * w.risk;
      break;
    case 'shop':
      v += p.funds > 8000 ? 60 : 0;
      break;
    case 'facility': {
      const own = s.facilities[tile.id];
      const fac = FACILITY_MAP[tile.facility ?? ''];
      if (!fac) break;
      if (!own) v += p.funds - fac.price >= BALANCE.cpu.reserveFunds ? 200 * w.facility : 0;
      else if (own.owner === p.id) v += own.level < 5 ? 90 * w.facility : 0;
      else v -= fac.price * BALANCE.facility.usageFeeRate * own.level * 0.12;
      break;
    }
    case 'warp':
      v += 20;
      break;
  }
  return v;
}

export function bestCompound(p: Player): string | null {
  const ok = COMPOUNDS.filter((c) => Object.entries(c.composition).every(([k, n]) => (p.elements[k] ?? 0) >= n));
  if (ok.length === 0) return null;
  ok.sort((a, b) => {
    const va = Object.values(a.composition).reduce((x, y) => x + y, 0) * a.difficulty + (p.compounds[a.id] ? 0 : 3);
    const vb = Object.values(b.composition).reduce((x, y) => x + y, 0) * b.difficulty + (p.compounds[b.id] ? 0 : 3);
    return vb - va;
  });
  return ok[0].id;
}

function canSynthesizeAny(p: Player): boolean {
  return bestCompound(p) !== null;
}

/** 元素ストックのうち、合成に使えない余剰 (ある化合物に必要な最大数を超える分) */
function surplus(p: Player, sym: string): number {
  const need = Math.max(0, ...COMPOUNDS.map((c) => c.composition[sym] ?? 0));
  return (p.elements[sym] ?? 0) - need;
}

/** 行動フェーズでの判断 */
function decideAction(s: GameState): GameState {
  const p = s.players[s.current];
  const w = weightsOf(p);
  const dist = distToDest(s, p);
  const isLeader = s.players.every((o) => o.id === p.id || computeScore(s, o).total <= computeScore(s, p).total);

  // 1) 即効性のある支援カード (1手につき1枚)
  const supportIdx = p.hand.findIndex((id) => {
    const c = CARD_MAP[id];
    if (!c || c.replacesRoll) return false;
    if (c.effect.kind === 'shield') return !p.buffs.some((b) => b.kind === 'shield') && hash01(s.seed, s.turn, p.id, 'sh') < 0.5;
    if (c.effect.kind === 'audit') return !isLeader && hash01(s.seed, s.turn, p.id, 'au') < 0.4 * w.card * (p.personality === 'saboteur' ? 2 : 1);
    return true;
  });
  if (supportIdx >= 0) {
    const next = E.useCard(s, supportIdx);
    if (next !== s) return next;
  }

  // 2) 元素能力 (余剰があるもの、または資金が苦しいとき)
  for (const sym of Object.keys(p.elements)) {
    const el = ELEMENT_MAP[sym];
    if (!el || (p.elements[sym] ?? 0) <= 0) continue;
    const a = el.ability;
    let use = false;
    if (a.kind === 'funds') use = p.funds < 4000 || sym === 'Au' || surplus(p, sym) > 0;
    else if (a.kind === 'rp') use = surplus(p, sym) > 1;
    else if (a.kind === 'extraDice') use = dist > 8 && !p.buffs.some((b) => b.kind === 'extraDice') && surplus(p, sym) > 0;
    else if (a.kind === 'ionMove') use = s.bonusSteps === 0 && dist >= 4 && dist <= 6 + a.steps && surplus(p, sym) > 0;
    else if (a.kind === 'sabotage') use = !isLeader && surplus(p, sym) > 0 && (p.personality === 'saboteur' || hash01(s.seed, s.turn, p.id, 'cl') < 0.3);
    else if (a.kind === 'facilityDiscount') use = false; // 施設マスで判断する
    else if (a.kind === 'catalyst') use = !p.buffs.some((b) => b.kind === 'catalyst') && canSynthesizeAny(p);
    else if (a.kind === 'shield') use = false; // He はイベント対策に温存
    if (use) {
      const next = E.useElement(s, sym);
      if (next !== s) return next;
    }
  }

  // 3) 移動カード: 目的地が遠いときに使う
  const moveIdx = p.hand.findIndex((id) => {
    const c = CARD_MAP[id];
    if (!c || !c.replacesRoll) return false;
    if (c.effect.kind === 'towardDestination') return dist <= c.effect.steps || dist > 10;
    if (c.effect.kind === 'rollDice') return dist > 6;
    if (c.effect.kind === 'fixedMove') return dist >= 1 && dist <= 6;
    return false;
  });
  if (moveIdx >= 0) {
    const c = CARD_MAP[p.hand[moveIdx]];
    const fixed = c.effect.kind === 'fixedMove' ? Math.max(1, Math.min(6, dist)) : undefined;
    const next = E.useCard(s, moveIdx, fixed);
    if (next !== s) return next;
  }
  return E.roll(s);
}

function decidePath(s: GameState): GameState {
  const p = s.players[s.current];
  let best = 0;
  let bestV = -Infinity;
  s.moveOptions.forEach((o, i) => {
    const v = scoreOption(s, p, o) + hash01(s.seed, s.turn, p.id, o.end) * 5;
    if (v > bestV) {
      bestV = v;
      best = i;
    }
  });
  return E.chooseMove(s, best);
}

function decidePending(s: GameState): GameState {
  const top = E.topPending(s);
  const p = s.players[s.current];
  const w = weightsOf(p);
  if (!top) return s;
  switch (top.kind) {
    case 'notice':
      return E.dismissNotice(s);
    case 'quiz': {
      const acc = Math.min(0.95, BALANCE.cpu.quizAccuracy * (0.8 + 0.2 * w.quiz));
      return E.answerQuiz(s, hash01(s.seed, s.turn, p.id, top.questionId) < acc);
    }
    case 'facility': {
      const info = E.facilityCost(s, top.tileId);
      // 鉄の割引があるなら先に使う
      if (info && (p.elements.Fe ?? 0) > 0 && info.discount === 0 && p.funds >= info.cost * 0.7) {
        const t = useElementInResolve(s, 'Fe');
        if (t !== s) return t;
      }
      if (info && p.funds - info.cost >= BALANCE.cpu.reserveFunds / w.facility) {
        const next = E.buyOrUpgradeFacility(s);
        if (next !== s) return next;
      }
      return E.skipPending(s);
    }
    case 'synth': {
      const cid = bestCompound(p);
      if (cid) {
        const comp = COMPOUNDS.find((c) => c.id === cid)!;
        const { state } = E.synthesize(s, cid, comp.composition);
        if (state !== s) return state;
      }
      return E.skipPending(s);
    }
    case 'shop': {
      const affordable = top.offers.map((id) => CARD_MAP[id]).filter((c) => c && p.funds - c.price >= 6000 / w.card && p.hand.length < BALANCE.handLimit);
      if (affordable.length > 0) return E.buyCard(s, affordable[0].id);
      return E.skipPending(s);
    }
    case 'event':
      return E.resolveEvent(s);
    case 'scientist':
      return E.resolveScientist(s);
    case 'discard': {
      // 最も安いカードを捨てる
      let idx = 0;
      p.hand.forEach((id, i) => {
        if ((CARD_MAP[id]?.price ?? 0) < (CARD_MAP[p.hand[idx]]?.price ?? 0)) idx = i;
      });
      return E.discardCard(s, idx);
    }
  }
}

/** resolve フェーズ中に元素能力 (鉄の割引) を使うための特例 */
function useElementInResolve(s: GameState, sym: string): GameState {
  const tmp: GameState = { ...s, phase: 'action', pending: [] };
  const used = E.useElement(tmp, sym);
  if (used === tmp) return s;
  return { ...used, phase: s.phase, pending: s.pending };
}

/** CPU の1手。何もすることが無ければ同じ state を返す */
export function cpuStep(s: GameState): GameState {
  if (!E.isCpuTurn(s)) return s;
  switch (s.phase) {
    case 'action':
      return s.pending.length > 0 ? decidePending(s) : decideAction(s);
    case 'choosePath':
      return decidePath(s);
    case 'resolve':
      return decidePending(s);
    default:
      return s;
  }
}
