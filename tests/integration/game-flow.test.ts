import { describe, expect, it } from 'vitest';
import * as E from '@/game/engine';
import { cpuStep } from '@/ai/cpu';
import { BALANCE } from '@/data/balance';
import { computeScore } from '@/game/scoring';
import type { GameState, PlayerSetup } from '@/types/game';
import { memoryStorage, SaveManager, deserialize, serialize } from '@/systems/save';

const cpu = (name: string, personality: PlayerSetup['personality']): PlayerSetup => ({ name, isCpu: true, personality, color: '#888' });

/** CPU だけでゲームを最後まで進める。移動アニメーションと決算画面は即時処理 */
function runToEnd(s: GameState, maxSteps = 20000): { s: GameState; steps: number } {
  let steps = 0;
  while (s.phase !== 'gameOver' && steps < maxSteps) {
    steps++;
    if (s.phase === 'moving') s = E.arrive(s);
    else if (s.phase === 'settlement') s = E.finishSettlement(s);
    else {
      const next = cpuStep(s);
      if (next === s) throw new Error(`CPU が進めない: phase=${s.phase} pending=${JSON.stringify(s.pending[0])}`);
      s = next;
    }
    // 不変条件
    for (const p of s.players) {
      expect(p.funds).toBeGreaterThanOrEqual(0);
      for (const n of Object.values(p.elements)) expect(n).toBeGreaterThan(0);
    }
  }
  return { s, steps };
}

describe('ゲーム進行 (CPU 同士)', () => {
  for (const seed of [1, 7, 42, 2026, 99999]) {
    it(`seed ${seed}: ショートゲームが最後まで終わる`, () => {
      const start = E.createGame([cpu('A', 'balanced'), cpu('B', 'investor'), cpu('C', 'research'), cpu('D', 'saboteur')], 'short', seed);
      const { s } = runToEnd(start);
      expect(s.phase).toBe('gameOver');
      expect(s.winner).not.toBeNull();
      expect(s.turn).toBe(BALANCE.lengths.short.maxTurns);
      expect(s.settlementsDone).toBe(BALANCE.lengths.short.maxTurns / BALANCE.lengths.short.settlementInterval);
      const scores = s.players.map((p) => computeScore(s, p).total);
      expect(scores[s.winner!]).toBe(Math.max(...scores));
      // 手札上限は守られている
      for (const p of s.players) expect(p.hand.length).toBeLessThanOrEqual(BALANCE.handLimit);
    });
  }

  it('同じシードなら同じ結果 (決定的)', () => {
    const a = runToEnd(E.createGame([cpu('A', 'balanced'), cpu('B', 'explorer')], 'short', 123)).s;
    const b = runToEnd(E.createGame([cpu('A', 'balanced'), cpu('B', 'explorer')], 'short', 123)).s;
    expect(a.players.map((p) => p.funds)).toEqual(b.players.map((p) => p.funds));
  });

  it('CPU は目的地に到達し、施設を購入する (スタンダード)', () => {
    let reached = 0;
    let bought = 0;
    for (const seed of [3, 4, 5]) {
      const { s } = runToEnd(E.createGame([cpu('A', 'balanced'), cpu('B', 'investor')], 'standard', seed));
      reached += s.players.reduce((a, p) => a + p.destinationsReached, 0);
      bought += Object.keys(s.facilities).length;
    }
    expect(reached).toBeGreaterThan(0);
    expect(bought).toBeGreaterThan(0);
  });
});

describe('ターン進行と各処理', () => {
  const human: PlayerSetup = { name: 'P1', isCpu: false, color: '#fff' };
  it('初期状態', () => {
    const s = E.createGame([human, cpu('C', 'balanced')], 'standard', 5);
    expect(s.players[0].funds).toBe(BALANCE.startFunds);
    expect(s.players[0].rp).toBe(BALANCE.startRp);
    expect(s.players[0].hand.length).toBe(BALANCE.startCards);
    expect(s.destination).not.toBe('');
    expect(s.phase).toBe('action');
  });
  it('サイコロ → 経路選択 → 到着 で次のフェーズへ', () => {
    let s = E.createGame([human, cpu('C', 'balanced')], 'standard', 5);
    s = E.roll(s);
    expect(s.phase).toBe('choosePath');
    expect(s.dice!.length).toBe(1);
    expect(s.dice![0]).toBeGreaterThanOrEqual(1);
    expect(s.dice![0]).toBeLessThanOrEqual(6);
    s = E.chooseMove(s, 0);
    expect(s.phase).toBe('moving');
    s = E.arrive(s);
    expect(['resolve', 'action']).toContain(s.phase);
  });
  it('水素の能力でサイコロが増える', () => {
    let s = E.createGame([human], 'short', 8);
    s.players[0].elements.H = 1;
    s = E.useElement(s, 'H');
    expect(s.players[0].elements.H).toBeUndefined();
    s = E.roll(s);
    expect(s.dice!.length).toBe(2);
  });
  it('イオン推進で移動数が価数だけ増える', () => {
    let s = E.createGame([human], 'short', 8);
    s.players[0].elements.Al = 1;
    s = E.useElement(s, 'Al');
    expect(s.bonusSteps).toBe(3);
  });
  it('合成: 正しい組成なら成功し元素を消費する', () => {
    const s = E.createGame([human], 'short', 8);
    s.players[0].elements = { H: 2, O: 1 };
    s.phase = 'resolve';
    s.pending = [{ kind: 'synth' }];
    const bad = E.synthesize(s, 'H2O', { H: 1, O: 1 });
    expect(bad.result.ok).toBe(false);
    expect(bad.result.reason).toBe('wrong-ratio');
    const wrongEl = E.synthesize(s, 'H2O', { H: 2, C: 1 });
    expect(wrongEl.result.reason).toBe('wrong-elements');
    const ok = E.synthesize(s, 'H2O', { H: 2, O: 1 });
    expect(ok.result.ok).toBe(true);
    expect(ok.state.players[0].compounds.H2O).toBe(1);
    expect(ok.state.players[0].elements.H).toBeUndefined();
    expect(ok.state.players[0].funds).toBeGreaterThan(s.players[0].funds);
  });
  it('施設の購入と利用料', () => {
    let s = E.createGame([human, { ...human, name: 'P2' }], 'short', 8);
    s.phase = 'resolve';
    s.pending = [{ kind: 'facility', tileId: 'K-N' }];
    const before = s.players[0].funds;
    s = E.buyOrUpgradeFacility(s);
    expect(s.facilities['K-N']).toEqual({ owner: 0, level: 1 });
    expect(s.players[0].funds).toBe(before - 3000);
  });
  it('クイズ正解で報酬', () => {
    let s = E.createGame([human], 'short', 8);
    s.phase = 'resolve';
    s.pending = [{ kind: 'quiz', questionId: 'CB-ATOM-001', reward: { funds: 1000, rp: 10 }, source: 'tile', title: 't' }];
    const f = s.players[0].funds;
    s = E.answerQuiz(s, true);
    expect(s.players[0].funds).toBe(f + 1000);
    expect(s.players[0].quizCorrect).toBe(1);
  });
  it('元素を4種類発見すると同位体諸島が解放される', () => {
    let s = E.createGame([human], 'short', 8);
    s.players[0].discovered = ['H', 'He', 'C', 'O'];
    s.players[0].elements = { Li: 1 };
    s = E.useElement(s, 'Li'); // 何かの行動で解放チェックが走る
    expect(s.unlockedAreas).toContain('isotope');
  });
  it('妨害はシールドで防げる', () => {
    let s = E.createGame([human, { ...human, name: 'P2' }], 'short', 8);
    s.players[0].elements = { Cl: 1 };
    s.players[1].elements = { O: 2 };
    s.players[1].buffs = [{ kind: 'shield' }];
    s = E.useElement(s, 'Cl');
    expect(s.players[1].elements.O).toBe(2);
    expect(s.players[1].buffs.length).toBe(0);
  });
});

describe('セーブとロード', () => {
  it('シリアライズして復元すると同じ状態', () => {
    let s = E.createGame([{ name: 'P1', isCpu: false, color: '#fff' }, cpu('C', 'balanced')], 'standard', 77);
    s = E.roll(s);
    const restored = deserialize(serialize(s)).state;
    expect(restored).toEqual(s);
  });
  it('スロットに保存・読み込みできる', async () => {
    const m = new SaveManager(memoryStorage());
    const s = E.createGame([{ name: 'P1', isCpu: false, color: '#fff' }], 'short', 1);
    await m.save('slot1', s);
    const f = await m.load('slot1');
    expect(f?.state.seed).toBe(1);
    expect(await m.load('slot2')).toBeNull();
  });
  it('自動保存が壊れたらバックアップから復元する', async () => {
    const storage = memoryStorage();
    const m = new SaveManager(storage);
    const s1 = E.createGame([{ name: 'P1', isCpu: false, color: '#fff' }], 'short', 11);
    const s2 = E.roll(s1);
    await m.save('auto', s1);
    await m.save('auto', s2);
    await storage.set('cf-save-auto', '{broken');
    const f = await m.load('auto');
    expect(f?.state.seed).toBe(11);
    expect(f?.state.phase).toBe('action');
  });
  it('他形式のデータは拒否', () => {
    expect(() => deserialize('{"format":"other"}')).toThrow();
    expect(() => deserialize('not json')).toThrow();
  });
  it('移動アニメーション中の保存は経路選択に戻す', () => {
    let s = E.createGame([{ name: 'P1', isCpu: false, color: '#fff' }], 'short', 3);
    s = E.chooseMove(E.roll(s), 0);
    const f = deserialize(serialize(s));
    // serialize 自体はそのまま、SaveManager.save が stabilize する
    expect(f.state.phase).toBe('moving');
  });
});

describe('レビュー指摘の修正 (Codex 2026-12-14)', () => {
  const two = () => E.createGame([{ name: 'A', isCpu: false, color: '#e66' }, { name: 'B', isCpu: false, color: '#66e' }], 'short', 11);

  it('結晶の橋: C が無くなっても橋から出られる (入口方向だけ条件)', async () => {
    const { canTraverse } = await import('@/game/movement');
    const { getMap } = await import('@/game/maps');
    const map = getMap('world1');
    const s = two();
    s.unlockedAreas = map.areas.map((a) => a.id);
    const p = s.players[0];
    p.elements = {};
    expect(canTraverse(map, s, p, 'L2', 'B1')).toBe(false); // 入れない
    expect(canTraverse(map, s, p, 'B1', 'L2')).toBe(true); // 出られる
    expect(canTraverse(map, s, p, 'B3', 'L6')).toBe(true);
    p.elements = { C: 1 };
    expect(canTraverse(map, s, p, 'L2', 'B1')).toBe(true);
  });

  it('塩素: 相手が2個以上持つ元素だけを奪い、なければ使えない (消費しない)', () => {
    let s = two();
    s.players[0].elements = { Cl: 1 };
    s.players[0].discovered = ['Cl'];
    s.players[1].elements = { H: 1, O: 1 };
    s.players[1].discovered = ['H', 'O'];
    s.players[1].funds = 99999; // 首位にする
    expect(E.elementBlockReason(s, 'Cl')).toMatch(/2個以上/);
    expect(E.useElement(s, 'Cl')).toBe(s);
    s = structuredClone(s);
    s.players[1].elements = { H: 1, O: 3 };
    const n = E.useElement(s, 'Cl');
    expect(n.players[1].elements).toEqual({ H: 1, O: 2 });
    expect(n.players[0].elements.O).toBe(1);
    expect(n.players[0].discovered).toContain('O');
  });

  it('合成: イオン結晶の整数倍は「最も簡単な整数比」と教える', () => {
    const s = two();
    s.phase = 'resolve';
    s.pending = [{ kind: 'synth' }];
    s.players[0].elements = { Mg: 2, O: 2 };
    const r = E.synthesize(s, 'MgO', { Mg: 2, O: 2 });
    expect(r.result.reason).toBe('not-simplest');
    expect(r.state).toBe(s);
    // 分子では整数倍は別の物質
    s.players[0].elements = { H: 4, O: 2 };
    expect(E.synthesize(s, 'H2O', { H: 4, O: 2 }).result.reason).toBe('wrong-ratio');
  });
});
