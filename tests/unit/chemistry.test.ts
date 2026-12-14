import { describe, expect, it } from 'vitest';
import { ELEMENTS, parseIonCharge } from '@/chemistry/elements';
import { COMPOUNDS } from '@/chemistry/compounds';
import { chargeSum, countSide, formatEquation, isBalanced, parseFormula, subscript } from '@/chemistry/formula';

describe('化学式パーサ', () => {
  it('単純な化学式', () => {
    expect(parseFormula('H2O')).toEqual({ H: 2, O: 1 });
    expect(parseFormula('Al2O3')).toEqual({ Al: 2, O: 3 });
    expect(parseFormula('NaCl')).toEqual({ Na: 1, Cl: 1 });
  });
  it('括弧つき', () => {
    expect(parseFormula('Ca(OH)2')).toEqual({ Ca: 1, O: 2, H: 2 });
  });
  it('不正な式は例外', () => {
    expect(() => parseFormula('H2O+')).toThrow();
    expect(() => parseFormula('Ca(OH')).toThrow();
  });
  it('係数つきの原子数', () => {
    expect(countSide([[2, 'H2'], [1, 'O2']])).toEqual({ H: 4, O: 2 });
  });
  it('表示用の変換', () => {
    expect(subscript('Al2O3')).toBe('Al₂O₃');
    expect(formatEquation({ reactants: [[2, 'H2'], [1, 'O2']], products: [[2, 'H2O']] })).toBe('2H2 + O2 → 2H2O');
  });
});

describe('元素データの整合性', () => {
  it('電子殻の電子数の合計 = 原子番号', () => {
    for (const e of ELEMENTS) expect(e.shells.reduce((a, b) => a + b, 0), e.symbol).toBe(e.z);
  });
  it('K殻は最大2、L殻は最大8', () => {
    for (const e of ELEMENTS) {
      expect(e.shells[0]).toBeLessThanOrEqual(2);
      if (e.shells[1] !== undefined) expect(e.shells[1]).toBeLessThanOrEqual(8);
    }
  });
  it('典型元素の価電子数 = 最外殻電子数 (貴ガスは0)', () => {
    for (const e of ELEMENTS) {
      if (e.valenceElectrons === null) continue;
      const outer = e.shells[e.shells.length - 1];
      expect(e.valenceElectrons, e.symbol).toBe(e.category === 'noble-gas' ? 0 : outer);
    }
  });
  it('元素記号と原子番号が重複しない', () => {
    expect(new Set(ELEMENTS.map((e) => e.symbol)).size).toBe(ELEMENTS.length);
    expect(new Set(ELEMENTS.map((e) => e.z)).size).toBe(ELEMENTS.length);
  });
  it('イオン移動能力の歩数 = 代表イオンの価数', () => {
    for (const e of ELEMENTS) {
      if (e.ability.kind !== 'ionMove') continue;
      expect(e.ions.length, e.symbol).toBe(1);
      expect(parseIonCharge(e.ions[0])).toBe(e.ability.steps);
    }
  });
  it('元素カードは10種類以上', () => {
    expect(ELEMENTS.length).toBeGreaterThanOrEqual(10);
  });
});

describe('化合物データ', () => {
  it('生成反応式は原子数が保存されている', () => {
    for (const c of COMPOUNDS) expect(isBalanced(c.formationEquation), c.id).toBe(true);
  });
  it('組成 (composition) と化学式が一致する', () => {
    for (const c of COMPOUNDS) expect(parseFormula(c.formula), c.id).toEqual(c.composition);
  });
  it('生成物にその化合物が含まれる', () => {
    for (const c of COMPOUNDS) expect(c.formationEquation.products.some(([, f]) => f === c.formula), c.id).toBe(true);
  });
  it('イオン結晶は電荷の総和が0', () => {
    for (const c of COMPOUNDS) if (c.ions) expect(chargeSum(c.ions, c.composition), c.id).toBe(0);
  });
  it('構成元素はすべて元素データにある', () => {
    const syms = new Set(ELEMENTS.map((e) => e.symbol));
    for (const c of COMPOUNDS) for (const k of Object.keys(c.composition)) expect(syms.has(k), `${c.id}:${k}`).toBe(true);
  });
});

import { prettyChem, superscriptIon } from '@/chemistry/formula';
describe('イオン表記', () => {
  it('上付き', () => {
    expect(superscriptIon('Al3+')).toBe('Al³⁺');
    expect(superscriptIon('O2-')).toBe('O²⁻');
    expect(superscriptIon('Na+')).toBe('Na⁺');
  });
  it('文中のイオン表記', () => {
    expect(prettyChem('Al3+ と O2- が 2:3')).toBe('Al³⁺ と O²⁻ が 2:3');
    expect(prettyChem('H-O-H の角')).toBe('H-O-H の角');
    expect(prettyChem('Cl- 2個')).toBe('Cl⁻ 2個');
  });
});
