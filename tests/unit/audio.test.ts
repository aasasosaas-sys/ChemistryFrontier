import { describe, expect, it } from 'vitest';
import * as E from '@/game/engine';
import { pickSfx } from '@/hooks/useGameAudio';

const two = () => E.createGame([{ name: 'A', isCpu: false, color: '#e66' }, { name: 'B', isCpu: false, color: '#66e' }], 'short', 3);

describe('効果音の選択 (状態の差分から)', () => {
  it('変化がなければ鳴らさない', () => {
    const s = two();
    expect(pickSfx(s, structuredClone(s))).toBeNull();
  });
  it('新元素の発見は入手より優先', () => {
    const a = two();
    const b = structuredClone(a);
    b.players[0].elements.H = 1;
    b.players[0].discovered.push('H');
    b.players[0].funds += 300;
    expect(pickSfx(a, b)).toBe('element_new');
  });
  it('施設の建設・ゲーム終了', () => {
    const a = two();
    const b = structuredClone(a);
    b.facilities['K-N'] = { owner: 0, level: 1 };
    b.players[0].funds -= 3000;
    expect(pickSfx(a, b)).toBe('build');
    const c = structuredClone(b);
    c.phase = 'gameOver';
    expect(pickSfx(b, c)).toBe('victory');
  });
  it('手番以外の資金が減ったら妨害音、シールドで防いだらシールド音', () => {
    const a = two();
    const b = structuredClone(a);
    b.players[1].funds -= 1000;
    expect(pickSfx(a, b)).toBe('sabotage');
    a.players[1].buffs = [{ kind: 'shield' }];
    const c = structuredClone(a);
    c.players[1].buffs = [];
    expect(pickSfx(a, c)).toBe('shield');
  });
});
