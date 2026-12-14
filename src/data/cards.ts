// 行動カード (手札) のデータ。効果はデータ駆動で src/game/cards.ts が解釈する。
// 元素カードは元素ストックとして別管理 (DECISIONS.md D-010)。

export type CardCategory = 'move' | 'law' | 'defense' | 'sabotage' | 'support' | 'special';

export type CardEffect =
  | { kind: 'rollDice'; count: number } // サイコロを count 個振る
  | { kind: 'fixedMove'; choose: true } // 1〜6を自分で選んで移動
  | { kind: 'towardDestination'; steps: number } // 目的地へ最短経路で進む
  | { kind: 'gainRp'; amount: number }
  | { kind: 'gainFunds'; amount: number }
  | { kind: 'gainElements'; count: number; pool: 'area' | 'uncommon' }
  | { kind: 'shield' }
  | { kind: 'audit'; rate: number; max: number }; // 相手の資金を減らす (妨害)

export interface CardData {
  id: string;
  name: string;
  category: CardCategory;
  effect: CardEffect;
  /** カードを使うとこのターンの移動を兼ねるか (移動カード) */
  replacesRoll: boolean;
  price: number;
  weight: number; // 抽選の重み
  text: string;
  /** 関連する法則や史実 (教材部分) */
  science?: string;
}

export const CARDS: CardData[] = [
  {
    id: 'move-express', name: '急行エンジン', category: 'move', effect: { kind: 'rollDice', count: 2 }, replacesRoll: true,
    price: 1000, weight: 10, text: 'サイコロを2個振って進む。',
  },
  {
    id: 'move-triple', name: 'ジェット推進', category: 'move', effect: { kind: 'rollDice', count: 3 }, replacesRoll: true,
    price: 2000, weight: 4, text: 'サイコロを3個振って進む。',
  },
  {
    id: 'move-precise', name: '精密ナビゲーション', category: 'move', effect: { kind: 'fixedMove', choose: true }, replacesRoll: true,
    price: 1500, weight: 7, text: '1〜6の好きな数だけ進む。',
  },
  {
    id: 'move-tunnel', name: '量子トンネル', category: 'move', effect: { kind: 'towardDestination', steps: 5 }, replacesRoll: true,
    price: 2500, weight: 4, text: '目的地へ向かって最短経路で5マス進む。',
    science: 'トンネル効果は量子力学の現象。ここではゲーム上の演出として使っている。',
  },
  {
    id: 'law-avogadro', name: 'アボガドロの法則', category: 'law', effect: { kind: 'gainRp', amount: 60 }, replacesRoll: false,
    price: 1200, weight: 7, text: '研究ポイント+60。',
    science: '同温・同圧で等しい体積の理想気体には、同数の粒子が含まれる。実在気体でも理想気体に近い条件ではこの関係が近似的に成り立つ。アボガドロは1811年にこの考えを仮説として提唱した。',
  },
  {
    id: 'law-periodic', name: '周期律の発見', category: 'law', effect: { kind: 'gainElements', count: 2, pool: 'area' }, replacesRoll: false,
    price: 1500, weight: 6, text: '現在のエリアに出現する元素を2つ得る。',
    science: 'メンデレーエフは1869年、原子量を手掛かりに、性質の似た元素をまとめた周期表を発表した。現代の周期表は原子番号順で、元素の性質は周期的に変化する。',
  },
  {
    id: 'defense-passivation', name: '不動態の盾', category: 'defense', effect: { kind: 'shield' }, replacesRoll: false,
    price: 800, weight: 7, text: '次に受ける妨害を1回無効にする。',
    science: 'Al や Fe は濃硝酸中で表面に緻密な酸化被膜ができ、それ以上反応しにくくなる (不動態)。',
  },
  {
    id: 'sabotage-audit', name: '研究費監査', category: 'sabotage', effect: { kind: 'audit', rate: 0.1, max: 2000 }, replacesRoll: false,
    price: 1500, weight: 5, text: '総合評価トップの相手の資金を10% (最大2000) 減らす。',
  },
  {
    id: 'support-grant', name: '研究助成金', category: 'support', effect: { kind: 'gainFunds', amount: 2000 }, replacesRoll: false,
    price: 1200, weight: 8, text: '研究資金+2000。',
  },
  {
    id: 'special-discovery', name: '大発見のひらめき', category: 'special', effect: { kind: 'gainElements', count: 1, pool: 'uncommon' }, replacesRoll: false,
    price: 2000, weight: 4, text: '珍しい元素 (Ne, Al, Fe, Cu のいずれか) を1つ得る。',
  },
];

export const CARD_MAP: Record<string, CardData> = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const CATEGORY_LABEL: Record<CardCategory, string> = {
  move: '移動', law: '法則', defense: '防御', sabotage: '妨害', support: '研究支援', special: '特殊',
};

export const UNCOMMON_POOL = ['Ne', 'Al', 'Fe', 'Cu'];
