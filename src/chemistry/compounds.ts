import type { CompoundData } from './types';

// 化合物データ (v0.1: 15種)。
// composition は「化学式の組み立て」用、formationEquation は「実際の反応」用。
// 両者の違い (化学式は物質の組成、反応式は粒子の組み換え) をUIで明示する。
// 反応式の原子数保存は tests/unit/chemistry.test.ts で検証する。

export const COMPOUNDS: CompoundData[] = [
  {
    id: 'H2O', formula: 'H2O', nameJa: '水', composition: { H: 2, O: 1 }, bonding: 'covalent-molecule',
    formationEquation: { reactants: [[2, 'H2'], [1, 'O2']], products: [[2, 'H2O']] },
    description: '折れ線形の極性分子 (H-O-H 約104.5°)。分子間に水素結合をつくる。', difficulty: 1, verification: 'claude-checked',
  },
  {
    id: 'CO2', formula: 'CO2', nameJa: '二酸化炭素', composition: { C: 1, O: 2 }, bonding: 'covalent-molecule',
    formationEquation: { reactants: [[1, 'C'], [1, 'O2']], products: [[1, 'CO2']] },
    description: '直線形 (O=C=O, 180°)。C=O 結合に極性はあるが、分子全体では無極性。', difficulty: 1, verification: 'claude-checked',
  },
  {
    id: 'NH3', formula: 'NH3', nameJa: 'アンモニア', composition: { N: 1, H: 3 }, bonding: 'covalent-molecule',
    formationEquation: { reactants: [[1, 'N2'], [3, 'H2']], products: [[2, 'NH3']] },
    equationNote: '画面の矢印はアンモニアが生成する向きを表す。反応は可逆で、平衡を示す式は N₂ + 3H₂ ⇌ 2NH₃。工業的には高温・高圧で鉄系触媒を用いるハーバー・ボッシュ法で合成する。',
    description: '三角錐形の極性分子 (H-N-H 約106.7°)。非共有電子対を1組もつ。', difficulty: 1, verification: 'claude-checked',
  },
  {
    id: 'CH4', formula: 'CH4', nameJa: 'メタン', composition: { C: 1, H: 4 }, bonding: 'covalent-molecule',
    formationEquation: { reactants: [[1, 'C'], [2, 'H2']], products: [[1, 'CH4']] },
    equationNote: 'C (黒鉛) + 2H₂ → CH₄ は単体からメタン1 molが生成するときの熱化学上の関係を表す式で、一般的な製法を示すものではない。完全燃焼の反応式は CH₄ + 2O₂ → CO₂ + 2H₂O。',
    description: '正四面体形 (H-C-H 約109.5°)。無極性分子。天然ガスの主成分。', difficulty: 1, verification: 'claude-checked',
  },
  {
    id: 'NaCl', formula: 'NaCl', nameJa: '塩化ナトリウム', composition: { Na: 1, Cl: 1 },
    ions: [{ symbol: 'Na', charge: 1 }, { symbol: 'Cl', charge: -1 }], bonding: 'ionic',
    formationEquation: { reactants: [[2, 'Na'], [1, 'Cl2']], products: [[2, 'NaCl']] },
    description: 'イオン結晶。Na+ と Cl- が 1:1。配位数は6。', difficulty: 1, verification: 'claude-checked',
  },
  {
    id: 'HCl', formula: 'HCl', nameJa: '塩化水素', composition: { H: 1, Cl: 1 }, bonding: 'covalent-molecule',
    formationEquation: { reactants: [[1, 'H2'], [1, 'Cl2']], products: [[2, 'HCl']] },
    description: '極性分子。水に溶けると塩酸になり、強酸としてはたらく。', difficulty: 1, verification: 'claude-checked',
  },
  {
    id: 'MgO', formula: 'MgO', nameJa: '酸化マグネシウム', composition: { Mg: 1, O: 1 },
    ions: [{ symbol: 'Mg', charge: 2 }, { symbol: 'O', charge: -2 }], bonding: 'ionic',
    formationEquation: { reactants: [[2, 'Mg'], [1, 'O2']], products: [[2, 'MgO']] },
    description: 'イオン結晶。Mg2+ と O2- が 1:1。融点が非常に高い。', difficulty: 2, verification: 'claude-checked',
  },
  {
    id: 'MgCl2', formula: 'MgCl2', nameJa: '塩化マグネシウム', composition: { Mg: 1, Cl: 2 },
    ions: [{ symbol: 'Mg', charge: 2 }, { symbol: 'Cl', charge: -1 }], bonding: 'ionic',
    formationEquation: { reactants: [[1, 'Mg'], [1, 'Cl2']], products: [[1, 'MgCl2']] },
    description: 'イオン結晶。Mg2+ 1個に対し Cl- 2個で電荷がつり合う。にがりの主成分。', difficulty: 2, verification: 'claude-checked',
  },
  {
    id: 'Al2O3', formula: 'Al2O3', nameJa: '酸化アルミニウム', composition: { Al: 2, O: 3 },
    ions: [{ symbol: 'Al', charge: 3 }, { symbol: 'O', charge: -2 }], bonding: 'ionic',
    formationEquation: { reactants: [[4, 'Al'], [3, 'O2']], products: [[2, 'Al2O3']] },
    description: 'Al3+ と O2- が 2:3 (電荷 +6 と -6)。アルミナ。ルビーやサファイアの主成分。', difficulty: 3, verification: 'claude-checked',
  },
  {
    id: 'CuO', formula: 'CuO', nameJa: '酸化銅(II)', composition: { Cu: 1, O: 1 },
    ions: [{ symbol: 'Cu', charge: 2 }, { symbol: 'O', charge: -2 }], bonding: 'ionic',
    formationEquation: { reactants: [[2, 'Cu'], [1, 'O2']], products: [[2, 'CuO']] },
    description: '黒色の固体。銅を空気中で加熱すると生じる。(II) は Cu の酸化数 +2 を表す。', difficulty: 2, verification: 'claude-checked',
  },
  {
    id: 'Fe2O3', formula: 'Fe2O3', nameJa: '酸化鉄(III)', composition: { Fe: 2, O: 3 },
    ions: [{ symbol: 'Fe', charge: 3 }, { symbol: 'O', charge: -2 }], bonding: 'ionic',
    formationEquation: { reactants: [[4, 'Fe'], [3, 'O2']], products: [[2, 'Fe2O3']] },
    equationNote: 'この式は酸化鉄(III) Fe₂O₃ の生成を表す。湿った空気中でできる赤さびには鉄(III)のオキシ水酸化物や水和酸化物などが含まれ、組成は一定ではない。',
    description: '赤褐色。Fe3+ と O2- が 2:3。鉄鉱石 (赤鉄鉱) の主成分。', difficulty: 3, verification: 'claude-checked',
  },
  {
    id: 'KCl', formula: 'KCl', nameJa: '塩化カリウム', composition: { K: 1, Cl: 1 },
    ions: [{ symbol: 'K', charge: 1 }, { symbol: 'Cl', charge: -1 }], bonding: 'ionic',
    formationEquation: { reactants: [[2, 'K'], [1, 'Cl2']], products: [[2, 'KCl']] },
    description: 'イオン結晶。K+ と Cl- が 1:1。カリ肥料に使われる。', difficulty: 1, verification: 'claude-checked',
  },
  {
    id: 'CaO', formula: 'CaO', nameJa: '酸化カルシウム', composition: { Ca: 1, O: 1 },
    ions: [{ symbol: 'Ca', charge: 2 }, { symbol: 'O', charge: -2 }], bonding: 'ionic',
    formationEquation: { reactants: [[2, 'Ca'], [1, 'O2']], products: [[2, 'CaO']] },
    description: '生石灰。水を加えると発熱して水酸化カルシウム (消石灰) になる。乾燥剤。', difficulty: 2, verification: 'claude-checked',
  },
  {
    id: 'CaCl2', formula: 'CaCl2', nameJa: '塩化カルシウム', composition: { Ca: 1, Cl: 2 },
    ions: [{ symbol: 'Ca', charge: 2 }, { symbol: 'Cl', charge: -1 }], bonding: 'ionic',
    formationEquation: { reactants: [[1, 'Ca'], [1, 'Cl2']], products: [[1, 'CaCl2']] },
    description: 'Ca2+ 1個に Cl- 2個。吸湿性が強く乾燥剤や融雪剤に使う。', difficulty: 2, verification: 'claude-checked',
  },
  {
    id: 'SO2', formula: 'SO2', nameJa: '二酸化硫黄', composition: { S: 1, O: 2 }, bonding: 'covalent-molecule',
    formationEquation: { reactants: [[1, 'S'], [1, 'O2']], products: [[1, 'SO2']] },
    description: '刺激臭のある有毒な気体。折れ線形の極性分子。硫黄の燃焼で生じる。', difficulty: 2, verification: 'claude-checked',
  },
];

export const COMPOUND_MAP: Record<string, CompoundData> = Object.fromEntries(COMPOUNDS.map((c) => [c.id, c]));

export function getCompound(id: string): CompoundData {
  const c = COMPOUND_MAP[id];
  if (!c) throw new Error(`未知の化合物: ${id}`);
  return c;
}
