import { describe, expect, it } from 'vitest';
import * as E from '@/game/engine';
import { BALANCE } from '@/data/balance';
import { getMap } from '@/game/maps';
import { getTile, shortestPath } from '@/game/movement';
import type { GameState, Pending, PlayerSetup } from '@/types/game';

// ゲーム実況の分析から入れた盛り上げ要素 (奇跡・コレクション・最終決戦・巻き返し) のテスト
const human = (name: string): PlayerSetup => ({ name, isCpu: false, color: '#fff' });
const bigs = (s: GameState) => s.pending.flatMap((p: Pending) => (p.kind === 'notice' && p.big ? [p.big] : []));

function moveTo(s: GameState, path: string[], dice: number[]): GameState {
  return E.arrive({ ...s, phase: 'moving', movingPath: path, dice, moveOptions: [], bonusSteps: 0 });
}

describe('化学の奇跡', () => {
  it('出目ぴったりで目的地に着くとボーナスと大きな演出', () => {
    const s = E.createGame([human('A')], 'standard', 3);
    const map = getMap(s.mapId);
    const path = shortestPath(map, s, s.players[0], s.players[0].position, s.destination)!;
    expect(path.length).toBeGreaterThan(0);
    const exact = moveTo(s, path, [path.length]);
    expect(bigs(exact)).toContain('ぴったり到着!');
    const over = moveTo(s, path, [path.length + 1]);
    expect(bigs(over)).toContain('一番乗り!');
    expect(bigs(over)).not.toContain('ぴったり到着!');
    expect(exact.players[0].funds - over.players[0].funds).toBe(BALANCE.miracle.exactArrivalFunds);
  });

  it('3人以上が同じマスにそろうと全員に研究ポイント', () => {
    const s = E.createGame([human('A'), human('B'), human('C')], 'standard', 4);
    const map = getMap(s.mapId);
    const target = getTile(map, s.players[0].position).links.find((t) => t !== s.destination)!;
    s.players[1].position = target;
    s.players[2].position = target;
    const before = s.players.map((p) => p.rp);
    const t = moveTo(s, [target], [1]);
    expect(bigs(t)).toContain('全員集合!');
    expect(t.players[1].rp - before[1]).toBe(BALANCE.miracle.gatherRp);
    expect(t.players[2].rp - before[2]).toBe(BALANCE.miracle.gatherRp);
  });

  it('ゾロ目でカードを得る', () => {
    let found = false;
    for (let seed = 1; seed < 200 && !found; seed++) {
      const s = E.createGame([human('A')], 'standard', seed);
      s.players[0].buffs.push({ kind: 'extraDice', count: 1 });
      const t = E.roll(s);
      if (t.dice && t.dice.length === 2 && t.dice[0] === t.dice[1]) {
        found = true;
        expect(bigs(t)).toContain('ゾロ目!');
        expect(t.players[0].hand.length).toBe(s.players[0].hand.length + BALANCE.miracle.doublesCards);
      } else if (t.dice) {
        expect(bigs(t)).not.toContain('ゾロ目!');
      }
    }
    expect(found).toBe(true);
  });
});

describe('元素コレクション', () => {
  it('塩素で奪った元素でも族がそろえば達成し、2度目は出ない', () => {
    const s = E.createGame([human('A'), human('B')], 'standard', 6);
    const a = s.players[0];
    a.elements = { Cl: 2 };
    a.discovered = ['Cl', 'Li', 'Na'];
    s.players[1].elements = { K: 3 };
    s.players[1].discovered = ['K'];
    const t = E.useElement(s, 'Cl');
    expect(t.players[0].discovered).toContain('K');
    expect(t.players[0].collections).toContain('alkali');
    expect(bigs(t)).toContain('コンプリート!');
    // もう一度奪っても再達成しない
    const t2 = E.useElement({ ...t, pending: [] }, 'Cl');
    expect(bigs(t2)).not.toContain('コンプリート!');
  });
});

describe('最終決戦と巻き返し', () => {
  it('最後の3ターンに入ると告知され、目的地の報酬が増える', () => {
    const s = E.createGame([human('A')], 'short', 7);
    const max = s.config.maxTurns;
    const pre: GameState = { ...s, turn: max - BALANCE.finale.turns - 0, phase: 'resolve', pending: [{ kind: 'notice', title: 'x', lines: [], tone: 'info' }] };
    // turn = max-3 は決算ターンでない前提 (short: 12ターン・6ごと → 9)
    expect(pre.turn % E.settlementInterval(pre)).not.toBe(0);
    expect(E.isFinale(pre)).toBe(false);
    const t = E.dismissNotice(pre);
    expect(t.turn).toBe(max - BALANCE.finale.turns + 1);
    expect(E.isFinale(t)).toBe(true);
    expect(bigs(t)).toContain('最終決戦!');

    // 目的地の報酬が倍率どおり
    const map = getMap(t.mapId);
    const base: GameState = { ...t, pending: [], phase: 'action' };
    const path = shortestPath(map, base, base.players[0], base.players[0].position, base.destination)!;
    const fin = moveTo(base, path, [path.length + 1]);
    const normal = moveTo({ ...base, turn: 2 }, path, [path.length + 1]);
    const gainFin = fin.players[0].rp - base.players[0].rp;
    const gainNormal = normal.players[0].rp - base.players[0].rp;
    expect(gainFin).toBe(BALANCE.destination.rp * BALANCE.finale.destinationMultiplier);
    expect(gainNormal).toBe(BALANCE.destination.rp);
  });

  it('決算で最下位はカードを1枚引く', () => {
    const s = E.createGame([human('A'), human('B')], 'short', 9);
    s.players[1].funds = 0;
    const pre: GameState = { ...s, turn: 6, current: 1, phase: 'resolve', pending: [{ kind: 'notice', title: 'x', lines: [], tone: 'info' }] };
    const handBefore = pre.players[1].hand.length;
    const t = E.dismissNotice(pre);
    expect(t.phase).toBe('settlement');
    const row = t.lastSettlement!.rows.find((r) => r.player === 1)!;
    expect(row.rank).toBe(2);
    expect(row.catchUpCard).toBeTruthy();
    expect(t.players[1].hand.length).toBe(handBefore + BALANCE.catchUpCards);
    expect(t.lastSettlement!.rows.find((r) => r.player === 0)!.catchUpCard).toBeUndefined();
  });
});
