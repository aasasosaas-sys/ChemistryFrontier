import { describe, expect, it } from 'vitest';
import { QUESTIONS } from '@/questions/bank';
import { checkAnswer } from '@/questions/types';
import { WORLD1 } from '@/data/maps/world1';
import { CARDS } from '@/data/cards';
import { FACILITY_MAP } from '@/data/facilities';
import { ELEMENT_MAP } from '@/chemistry/elements';
import { SCIENTISTS } from '@/data/scientists';

describe('問題データ', () => {
  it('30問以上ある', () => expect(QUESTIONS.length).toBeGreaterThanOrEqual(30));
  it('IDが重複しない', () => expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length));
  it('各問題の形式が正しい', () => {
    for (const q of QUESTIONS) {
      expect(q.prompt.length, q.id).toBeGreaterThan(5);
      expect(q.explanation.length, q.id).toBeGreaterThan(5);
      expect(q.difficulty).toBeGreaterThanOrEqual(1);
      expect(q.difficulty).toBeLessThanOrEqual(6);
      if (q.type === 'choice') {
        expect(q.choices.length, q.id).toBeGreaterThanOrEqual(2);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.choices.length);
        expect(q.wrongReasons.length, q.id).toBe(q.choices.length);
        q.wrongReasons.forEach((r, i) => (i === q.answer ? expect(r, q.id).toBe('') : expect(r.length, `${q.id}#${i}`).toBeGreaterThan(3)));
        expect(new Set(q.choices).size, q.id).toBe(q.choices.length);
      }
    }
  });
  it('正誤判定', () => {
    for (const q of QUESTIONS) {
      if (q.type === 'choice') {
        expect(checkAnswer(q, q.answer)).toBe(true);
        expect(checkAnswer(q, (q.answer + 1) % q.choices.length)).toBe(false);
      } else if (q.type === 'truefalse') {
        expect(checkAnswer(q, q.answer)).toBe(true);
        expect(checkAnswer(q, !q.answer)).toBe(false);
      } else {
        expect(checkAnswer(q, q.answer)).toBe(true);
        expect(checkAnswer(q, q.answer + q.tolerance + 1)).toBe(false);
        expect(checkAnswer(q, Number.NaN)).toBe(false);
      }
    }
  });
});

describe('マップデータ (WORLD 1)', () => {
  const ids = new Set(WORLD1.tiles.map((t) => t.id));
  it('30〜50マス', () => {
    expect(WORLD1.tiles.length).toBeGreaterThanOrEqual(30);
    expect(WORLD1.tiles.length).toBeLessThanOrEqual(50);
  });
  it('接続は双方向で、存在するマスを指す', () => {
    for (const t of WORLD1.tiles) {
      for (const l of t.links) {
        expect(ids.has(l), `${t.id}->${l}`).toBe(true);
        expect(WORLD1.tiles.find((x) => x.id === l)!.links.includes(t.id), `${l}->${t.id}`).toBe(true);
      }
    }
  });
  it('行き止まりがない (全マスの接続数 ≥ 2)', () => {
    for (const t of WORLD1.tiles) expect(t.links.length, t.id).toBeGreaterThanOrEqual(2);
  });
  it('分岐点が3か所以上', () => {
    expect(WORLD1.tiles.filter((t) => t.links.length >= 3).length).toBeGreaterThanOrEqual(3);
  });
  it('全マスがスタートから到達可能', () => {
    const seen = new Set([WORLD1.startTile]);
    const q = [WORLD1.startTile];
    while (q.length) {
      const id = q.shift();
      for (const n of WORLD1.tiles.find((t) => t.id === id)!.links) if (!seen.has(n)) (seen.add(n), q.push(n));
    }
    expect(seen.size).toBe(WORLD1.tiles.length);
  });
  it('マスの参照データが存在する', () => {
    for (const t of WORLD1.tiles) {
      if (t.type === 'facility') expect(FACILITY_MAP[t.facility ?? ''], t.id).toBeTruthy();
      if (t.type === 'element') for (const s of t.elementPool ?? []) expect(ELEMENT_MAP[s], `${t.id}:${s}`).toBeTruthy();
      if (t.type === 'warp') expect(ids.has(t.warpTo ?? ''), t.id).toBe(true);
      expect(WORLD1.areas.some((a) => a.id === t.area), t.id).toBe(true);
    }
  });
  it('目的地候補が初期解放エリアに3つ以上', () => {
    const open = WORLD1.areas.filter((a) => !a.unlock).map((a) => a.id);
    expect(WORLD1.tiles.filter((t) => t.landmark && open.includes(t.area)).length).toBeGreaterThanOrEqual(3);
  });
  it('同じ座標に2つのマスがない', () => {
    const keys = WORLD1.tiles.map((t) => `${t.pos[0]},${t.pos[2]}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('その他のデータ', () => {
  it('カードIDが重複しない', () => expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length));
  it('科学者に史実が記載されている', () => {
    for (const s of SCIENTISTS) expect(s.facts.length, s.id).toBeGreaterThan(0);
  });
});
