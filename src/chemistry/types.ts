// 化学データの型。科学的データ (検証対象) とゲーム用データ (ability など) を分けて持つ。

export type ElementCategory =
  | 'nonmetal' // 非金属元素
  | 'noble-gas' // 貴ガス
  | 'alkali-metal' // アルカリ金属
  | 'alkaline-earth-metal' // アルカリ土類金属 (Be, Mg を含む: 現行教科書の扱い)
  | 'halogen' // ハロゲン
  | 'post-transition-metal' // 典型金属 (Al など)
  | 'transition-metal'; // 遷移元素

export type Phase25C = 'gas' | 'liquid' | 'solid';

export type VerificationStatus = 'unverified' | 'claude-checked' | 'codex-checked' | 'human-checked';

/** ゲーム内の元素能力 (データ駆動。効果の解釈は src/game/cards.ts) */
export type ElementAbility =
  | { kind: 'extraDice'; count: number }
  | { kind: 'shield' }
  | { kind: 'funds'; amount: number }
  | { kind: 'rp'; amount: number }
  | { kind: 'ionMove'; steps: number }
  | { kind: 'facilityDiscount'; rate: number }
  | { kind: 'catalyst' }
  | { kind: 'sabotage'; stealElement: true };

export interface ElementData {
  // ---- 科学的データ (CHEMISTRY.md で出典・検証状況を管理) ----
  z: number; // 原子番号
  symbol: string;
  nameJa: string;
  nameEn: string;
  group: number;
  period: number;
  /** 原子量 (IUPAC 標準原子量の慣用値, 有効数字は表示用) */
  atomicWeight: number;
  /** 電子殻ごとの電子数 K, L, M, N, ... */
  shells: number[];
  /** 価電子数。貴ガスは0。遷移元素は高校化学基礎の範囲で定義しないため null */
  valenceElectrons: number | null;
  category: ElementCategory;
  /** 代表的な酸化数 */
  oxidationStates: number[];
  /** 代表的な単原子イオン (例 'Na+', 'Fe2+') */
  ions: string[];
  /** 25 °C, 1.013×10^5 Pa における単体の状態 */
  stateAtRT: Phase25C;
  properties: string;
  uses: string;
  relatedCompounds: string[];
  // ---- ゲーム用データ (創作) ----
  ability: ElementAbility;
  abilityName: string;
  abilityText: string;
  rarity: 'common' | 'uncommon' | 'rare';
  flavor: string;
  // ---- 管理用 ----
  references: string[];
  verification: VerificationStatus;
}

export interface CompoundData {
  id: string;
  formula: string;
  nameJa: string;
  /** 構成元素と原子数 (化学式の組み立て用) */
  composition: Record<string, number>;
  /** イオン結晶なら構成イオンと価数 (電荷の釣り合いチェック用) */
  ions?: { symbol: string; charge: number }[];
  bonding: 'ionic' | 'covalent-molecule' | 'covalent-network' | 'metallic';
  /** 単体から生成する反応式 (係数付き)。原子数保存はテストで検証 */
  formationEquation: { reactants: [number, string][]; products: [number, string][] };
  /** 反応式についての注記 (教科書での扱いなど) */
  equationNote?: string;
  description: string;
  difficulty: 1 | 2 | 3;
  verification: VerificationStatus;
}
