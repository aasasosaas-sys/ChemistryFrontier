import { describe, expect, it } from 'vitest';
import * as E from '@/game/engine';
import { cpuStep } from '@/ai/cpu';
import { BALANCE } from '@/data/balance';
import { CARDS } from '@/data/cards';
import { COMPOUNDS } from '@/chemistry/compounds';
import { ELEMENT_MAP } from '@/chemistry/elements';
import { getMap } from '@/game/maps';
import { getTile } from '@/game/movement';
import { FACILITY_MAP } from '@/data/facilities';
import { deserialize, serialize } from '@/systems/save';
import type { GameState, PlayerSetup } from '@/types/game';

// ファズテスト: 「人間」役をでたらめに操作させ、あらゆる操作の組み合わせで
// ゲームの不変条件 (お金が負にならない・存在しないマスにいない・進行が止まらない等) が守られるかを調べる。

/** テスト側の乱数 (ゲームの乱数とは独立) */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const human = (name: string): PlayerSetup => ({ name, isCpu: false, color: '#e66' });
const cpu = (name: string, personality: PlayerSetup['personality']): PlayerSetup => ({ name, isCpu: true, personality, color: '#888' });

/** 不変条件。破れていたら説明文を返す */
function violations(s: GameState): string[] {
  const out: string[] = [];
  const map = getMap(s.mapId);
  const ids = new Set(map.tiles.map((t) => t.id));
  const json = JSON.stringify(s);
  if (json.includes('null') && /"(funds|rp)":null/.test(json)) out.push('資金/研究が null');
  if (/NaN|Infinity/.test(json) || s.players.some((p) => !Number.isFinite(p.funds) || !Number.isFinite(p.rp))) out.push('NaN/Infinity');
  if (s.current < 0 || s.current >= s.players.length) out.push(`current 不正 ${s.current}`);
  if (s.config.maxTurns > 0 && s.turn > s.config.maxTurns) out.push(`turn 超過 ${s.turn}`);
  if (!ids.has(s.destination)) out.push(`目的地が存在しない ${s.destination}`);
  for (const p of s.players) {
    if (p.funds < 0) out.push(`${p.name} 資金が負 ${p.funds}`);
    if (p.rp < 0) out.push(`${p.name} 研究が負 ${p.rp}`);
    if (!Number.isInteger(p.funds)) out.push(`${p.name} 資金が整数でない ${p.funds}`);
    if (!ids.has(p.position)) out.push(`${p.name} 位置が存在しない ${p.position}`);
    const area = getTile(map, p.position).area;
    if (!s.unlockedAreas.includes(area)) out.push(`${p.name} が未解放エリア ${area} にいる`);
    for (const [k, n] of Object.entries(p.elements)) {
      if (!ELEMENT_MAP[k]) out.push(`未知の元素 ${k}`);
      if (!(n > 0) || !Number.isInteger(n)) out.push(`${p.name} 元素 ${k}=${n}`);
    }
    for (const k of Object.keys(p.elements)) if (!p.discovered.includes(k)) out.push(`${p.name} ${k} を持っているのに未発見扱い`);
    const discardPending = s.current === p.id && s.pending.some((x) => x.kind === 'discard');
    if (p.hand.length > BALANCE.handLimit && !discardPending && !(s.current === p.id && s.pending[0]?.kind === 'shop')) out.push(`${p.name} 手札超過 ${p.hand.length} (捨てる処理なし)`);
    for (const c of p.hand) if (!CARDS.some((x) => x.id === c)) out.push(`未知のカード ${c}`);
    if (p.quizCorrect > p.quizTotal) out.push('正解数 > 解答数');
    if (new Set(p.discovered).size !== p.discovered.length) out.push(`${p.name} 発見元素が重複`);
  }
  // 捨てる処理は手札が上限を超えているときだけ (ショップ中を除く)
  if (s.pending[0]?.kind === 'discard' && s.players[s.current].hand.length <= BALANCE.handLimit) out.push(`手札 ${s.players[s.current].hand.length} 枚なのに捨てる処理が出ている`);
  for (const [tid, f] of Object.entries(s.facilities)) {
    if (!ids.has(tid)) out.push(`施設が存在しないマスに ${tid}`);
    else if (!FACILITY_MAP[getTile(map, tid).facility ?? '']) out.push(`施設マスでない ${tid}`);
    if (f.level < 1 || f.level > BALANCE.facility.maxLevel) out.push(`施設レベル ${f.level}`);
    if (f.owner < 0 || f.owner >= s.players.length) out.push(`施設の所有者 ${f.owner}`);
  }
  if (s.phase === 'choosePath' && s.moveOptions.length === 0) out.push('choosePath なのに候補がない');
  if (s.phase === 'resolve' && s.pending.length === 0) out.push('resolve なのに pending がない');
  if (s.phase === 'moving' && !s.movingPath?.length) out.push('moving なのに経路がない');
  if (s.phase === 'gameOver' && s.winner === null) out.push('勝者なし');
  for (const o of s.moveOptions) if (!ids.has(o.end) || o.path.some((x) => !ids.has(x))) out.push('移動候補に存在しないマス');
  return out;
}

/** 人間役の1手 (でたらめ) */
function randomHumanStep(s: GameState, r: () => number): GameState {
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const p = s.players[s.current];
  if (s.phase === 'action' && s.pending.length === 0) {
    const x = r();
    if (x < 0.15 && Object.keys(p.elements).length) {
      const n = E.useElement(s, pick(Object.keys(p.elements)));
      if (n !== s) return n;
    }
    if (x < 0.3 && p.hand.length) {
      const n = E.useCard(s, Math.floor(r() * p.hand.length), 1 + Math.floor(r() * 6));
      if (n !== s) return n;
    }
    return E.roll(s);
  }
  if (s.phase === 'choosePath') return E.chooseMove(s, Math.floor(r() * s.moveOptions.length));
  if (s.phase === 'moving') return E.arrive(s);
  if (s.phase === 'settlement') return E.finishSettlement(s);
  // ここから pending の処理 (行動フェーズ中のカード効果のお知らせも含む)
  const top = E.topPending(s);
  if (!top) throw new Error(`pending なしで phase=${s.phase}`);
  switch (top.kind) {
    case 'notice':
      return E.dismissNotice(s);
    case 'quiz':
      return E.answerQuiz(s, r() < 0.5);
    case 'facility': {
      if (r() < 0.6) {
        const n = E.buyOrUpgradeFacility(s);
        if (n !== s) return n;
      }
      return E.skipPending(s);
    }
    case 'synth': {
      // 間違った組み立ても試す (状態が変わってはいけない)
      const c = pick(COMPOUNDS);
      const wrong = { ...c.composition, H: (c.composition.H ?? 0) + 1 };
      const bad = E.synthesize(s, c.id, wrong);
      expect(bad.result.ok).toBe(false);
      expect(bad.state).toBe(s);
      const ok = E.synthesize(s, c.id, c.composition);
      if (ok.result.ok) return ok.state;
      return E.skipPending(s);
    }
    case 'shop': {
      if (top.offers.length && r() < 0.7) {
        const n = E.buyCard(s, pick(top.offers));
        if (n !== s) return n;
      }
      return E.skipPending(s);
    }
    case 'event':
      return E.resolveEvent(s);
    case 'scientist':
      return E.resolveScientist(s);
    case 'discard':
      return E.discardCard(s, Math.floor(r() * p.hand.length));
  }
}

function play(s: GameState, r: () => number, maxSteps = 60000) {
  let steps = 0;
  let stuck = 0;
  while (s.phase !== 'gameOver' && steps < maxSteps) {
    steps++;
    const before = s;
    const next = s.players[s.current].isCpu && s.phase !== 'moving' && s.phase !== 'settlement' ? cpuStep(s) : randomHumanStep(s, r);
    if (next === before) {
      // 状態が変わらない操作は「何もしない」扱い。何度も続くなら進行不能
      stuck++;
      if (stuck > 50) throw new Error(`進行不能: phase=${s.phase} pending=${JSON.stringify(s.pending[0])} hand=${s.players[s.current].hand.length}`);
      continue;
    }
    stuck = 0;
    s = next;
    const v = violations(s);
    if (v.length) throw new Error(`step ${steps} turn ${s.turn} phase ${s.phase}: ${v.join(' / ')}\nlog: ${s.log.slice(-6).map((l) => l.text).join(' | ')}`);
    // ときどきセーブ→ロードで同じ状態に戻るか
    if (steps % 97 === 0 && s.phase !== 'moving') {
      const back = deserialize(serialize(s)).state;
      expect(back).toEqual(s);
    }
  }
  return { s, steps };
}

describe('ファズテスト (でたらめな人間 + CPU)', () => {
  const lineups: PlayerSetup[][] = [
    [human('H1'), cpu('C1', 'saboteur')],
    [human('H1'), human('H2'), cpu('C1', 'collector'), cpu('C2', 'explorer')],
    [human('H1'), human('H2'), human('H3'), human('H4')],
    [human('H1')],
  ];
  for (let seed = 1; seed <= 120; seed++) {
    const lineup = lineups[seed % lineups.length];
    const length = (['short', 'standard', 'long'] as const)[seed % 3];
    it(`seed ${seed} ${length} ${lineup.length}人`, () => {
      const r = rng(seed * 7919);
      const { s } = play(E.createGame(lineup, length, seed), r);
      expect(s.phase).toBe('gameOver');
      expect(s.turn).toBe(s.config.maxTurns);
    });
  }
  it('エンドレスは手動終了できる', () => {
    const r = rng(5);
    let s = E.createGame([human('H1'), cpu('C', 'balanced')], 'endless', 5);
    s = play(s, r, 3000).s;
    expect(s.phase).not.toBe('gameOver');
    if (s.phase === 'moving') s = E.arrive(s);
    const end = E.endGame(s);
    expect(end.phase).toBe('gameOver');
    expect(end.winner).not.toBeNull();
  });
});
