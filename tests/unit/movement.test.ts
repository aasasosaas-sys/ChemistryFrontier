import { describe, expect, it } from 'vitest';
import { WORLD1 } from '@/data/maps/world1';
import { canTraverse, computeMoveOptions, shortestPath } from '@/game/movement';
import { createGame } from '@/game/engine';
import type { GameState } from '@/types/game';

function game(): GameState {
  return createGame([{ name: 'A', isCpu: false, color: '#fff' }, { name: 'B', isCpu: true, color: '#000' }], 'short', 42);
}

describe('移動', () => {
  it('1マス移動の候補は隣接マス', () => {
    const s = game();
    s.destination = 'L12';
    const p = s.players[0];
    const opts = computeMoveOptions(WORLD1, s, p, 1);
    expect(opts.map((o) => o.end).sort()).toEqual(['K-E', 'K-W', 'S-S'].sort());
  });
  it('同じ移動の中で同じマスを再訪しない', () => {
    const s = game();
    s.destination = 'L12';
    for (let steps = 1; steps <= 12; steps++) {
      for (const o of computeMoveOptions(WORLD1, s, s.players[0], steps)) {
        const all = [s.players[0].position, ...o.path];
        expect(new Set(all).size, o.path.join('>')).toBe(all.length);
        if (!o.hitsDestination) expect(o.path.length).toBeLessThanOrEqual(steps);
      }
    }
  });
  it('目的地を通過する経路は目的地で止まる', () => {
    const s = game();
    s.destination = 'S-S';
    const opts = computeMoveOptions(WORLD1, s, s.players[0], 4);
    const hit = opts.find((o) => o.hitsDestination);
    expect(hit?.end).toBe('S-S');
    expect(hit?.path).toEqual(['S-S']);
    expect(opts[0].hitsDestination).toBe(true);
  });
  it('未解放エリアには入れない', () => {
    const s = game();
    expect(canTraverse(WORLD1, s, s.players[0], 'L1', 'I1')).toBe(false);
    s.unlockedAreas.push('isotope');
    expect(canTraverse(WORLD1, s, s.players[0], 'L1', 'I1')).toBe(true);
  });
  it('結晶の橋は炭素を持っていないと渡れない', () => {
    const s = game();
    const p = s.players[0];
    expect(canTraverse(WORLD1, s, p, 'L2', 'B1')).toBe(false);
    p.elements.C = 1;
    expect(canTraverse(WORLD1, s, p, 'L2', 'B1')).toBe(true);
  });
  it('最短経路', () => {
    const s = game();
    const path = shortestPath(WORLD1, s, s.players[0], 'K-S', 'L12');
    expect(path).toEqual(['S-S', 'L12']);
  });
});
