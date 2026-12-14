import type { ElementData } from './types';

// 元素データ (v0.1: 18元素)。
// 原子量は IUPAC 標準原子量の慣用値 (高校教科書の巻末表と同程度の桁)。
// 不明・高校範囲外の値は推測で埋めず null / 空配列にする (CHEMISTRY.md 参照)。
// ability 以降はゲーム用の創作データ。

const REF = ['IUPAC Standard Atomic Weights (CIAAW)', '高校化学基礎 教科書 周期表'];

export const ELEMENTS: ElementData[] = [
  {
    z: 1, symbol: 'H', nameJa: '水素', nameEn: 'Hydrogen', group: 1, period: 1, atomicWeight: 1.008,
    shells: [1], valenceElectrons: 1, category: 'nonmetal', oxidationStates: [1, -1], ions: ['H+'],
    stateAtRT: 'gas', properties: '最も軽い気体。無色・無臭。単体は二原子分子 H2。',
    uses: '燃料電池、アンモニア合成の原料', relatedCompounds: ['H2O', 'NH3', 'CH4', 'HCl'],
    ability: { kind: 'extraDice', count: 1 }, abilityName: '水素燃料', abilityText: '次のサイコロを1個追加する。',
    rarity: 'common', flavor: '宇宙で最も多い元素。小さな探査機の燃料にぴったり。', references: REF, verification: 'claude-checked',
  },
  {
    z: 2, symbol: 'He', nameJa: 'ヘリウム', nameEn: 'Helium', group: 18, period: 1, atomicWeight: 4.003,
    shells: [2], valenceElectrons: 0, category: 'noble-gas', oxidationStates: [0], ions: [],
    stateAtRT: 'gas', properties: '貴ガス。K殻が閉殻で化学的に極めて安定。単原子分子。',
    uses: '風船・飛行船、超伝導磁石の冷却', relatedCompounds: [],
    ability: { kind: 'shield' }, abilityName: '不活性シールド', abilityText: '次に受ける妨害を1回無効にする。',
    rarity: 'common', flavor: 'ほとんど反応しない、頼れる守り手。', references: REF, verification: 'claude-checked',
  },
  {
    z: 3, symbol: 'Li', nameJa: 'リチウム', nameEn: 'Lithium', group: 1, period: 2, atomicWeight: 6.94,
    shells: [2, 1], valenceElectrons: 1, category: 'alkali-metal', oxidationStates: [1], ions: ['Li+'],
    stateAtRT: 'solid', properties: '最も軽い金属。水と反応して水素を発生する。炎色反応は赤。',
    uses: 'リチウムイオン電池', relatedCompounds: [],
    ability: { kind: 'funds', amount: 800 }, abilityName: '電力貯蔵', abilityText: '蓄えた電力を売却し、研究資金+800。',
    rarity: 'common', flavor: '電池の主役。エネルギーを貯めておける。', references: REF, verification: 'claude-checked',
  },
  {
    z: 6, symbol: 'C', nameJa: '炭素', nameEn: 'Carbon', group: 14, period: 2, atomicWeight: 12.011,
    shells: [2, 4], valenceElectrons: 4, category: 'nonmetal', oxidationStates: [4, 2, -4], ions: [],
    stateAtRT: 'solid', properties: '同素体にダイヤモンド・黒鉛・フラーレンなどがある。価電子4個で多様な共有結合をつくる。',
    uses: '有機化合物の骨格、鉄の製錬 (コークス)', relatedCompounds: ['CO2', 'CH4'],
    ability: { kind: 'rp', amount: 30 }, abilityName: '炭素骨格研究', abilityText: '研究ポイント+30。化合物の合成でも多く使う。',
    rarity: 'common', flavor: '結合の手が4本。合成ルートを大きく広げる。', references: REF, verification: 'claude-checked',
  },
  {
    z: 7, symbol: 'N', nameJa: '窒素', nameEn: 'Nitrogen', group: 15, period: 2, atomicWeight: 14.007,
    shells: [2, 5], valenceElectrons: 5, category: 'nonmetal', oxidationStates: [5, 3, -3], ions: [],
    stateAtRT: 'gas', properties: '空気の体積の約78%を占める。N2 は三重結合をもち安定。',
    uses: 'アンモニア・肥料の原料、食品の酸化防止', relatedCompounds: ['NH3'],
    ability: { kind: 'rp', amount: 25 }, abilityName: '窒素固定研究', abilityText: '研究ポイント+25。',
    rarity: 'common', flavor: '空気中にたっぷり。でも三重結合は手ごわい。', references: REF, verification: 'claude-checked',
  },
  {
    z: 8, symbol: 'O', nameJa: '酸素', nameEn: 'Oxygen', group: 16, period: 2, atomicWeight: 15.999,
    shells: [2, 6], valenceElectrons: 6, category: 'nonmetal', oxidationStates: [-2, -1], ions: ['O2-'],
    stateAtRT: 'gas', properties: '空気の体積の約21%。同素体にオゾン O3 がある。電気陰性度が大きい。',
    uses: '呼吸、燃焼、製鋼', relatedCompounds: ['H2O', 'CO2', 'MgO', 'Al2O3', 'CuO', 'Fe2O3'],
    ability: { kind: 'rp', amount: 30 }, abilityName: '酸化研究', abilityText: '研究ポイント+30。酸化物の合成に必須。',
    rarity: 'common', flavor: '酸化物の合成には欠かせない。', references: REF, verification: 'claude-checked',
  },
  {
    z: 10, symbol: 'Ne', nameJa: 'ネオン', nameEn: 'Neon', group: 18, period: 2, atomicWeight: 20.180,
    shells: [2, 8], valenceElectrons: 0, category: 'noble-gas', oxidationStates: [0], ions: [],
    stateAtRT: 'gas', properties: '貴ガス。L殻まで閉殻で安定。放電管で赤橙色に光る。',
    uses: 'ネオンサイン', relatedCompounds: [],
    ability: { kind: 'funds', amount: 600 }, abilityName: '発光広告', abilityText: '研究所の宣伝で研究資金+600。',
    rarity: 'uncommon', flavor: '光る看板で研究所をアピール。', references: REF, verification: 'claude-checked',
  },
  {
    z: 11, symbol: 'Na', nameJa: 'ナトリウム', nameEn: 'Sodium', group: 1, period: 3, atomicWeight: 22.990,
    shells: [2, 8, 1], valenceElectrons: 1, category: 'alkali-metal', oxidationStates: [1], ions: ['Na+'],
    stateAtRT: 'solid', properties: '価電子1個を放出して Na+ になりやすい。水と激しく反応。灯油中に保存。炎色反応は黄。',
    uses: '食塩 NaCl、ナトリウムランプ', relatedCompounds: ['NaCl'],
    ability: { kind: 'ionMove', steps: 1 }, abilityName: 'イオン推進 (Na+)', abilityText: '価数1のぶん、次の移動を+1マス。',
    rarity: 'common', flavor: '電子を1個手放すと身軽になる。', references: REF, verification: 'claude-checked',
  },
  {
    z: 12, symbol: 'Mg', nameJa: 'マグネシウム', nameEn: 'Magnesium', group: 2, period: 3, atomicWeight: 24.305,
    shells: [2, 8, 2], valenceElectrons: 2, category: 'alkaline-earth-metal', oxidationStates: [2], ions: ['Mg2+'],
    stateAtRT: 'solid', properties: '空気中で強い白色光を出して燃え、主に酸化マグネシウム MgO ができる。炎色反応では特徴的な色を示さない。',
    uses: '軽量合金、花火', relatedCompounds: ['MgO', 'MgCl2'],
    ability: { kind: 'ionMove', steps: 2 }, abilityName: 'イオン推進 (Mg2+)', abilityText: '価数2のぶん、次の移動を+2マス。',
    rarity: 'common', flavor: '2価の陽イオン。推進力も2倍。', references: REF, verification: 'claude-checked',
  },
  {
    z: 13, symbol: 'Al', nameJa: 'アルミニウム', nameEn: 'Aluminium', group: 13, period: 3, atomicWeight: 26.982,
    shells: [2, 8, 3], valenceElectrons: 3, category: 'post-transition-metal', oxidationStates: [3], ions: ['Al3+'],
    stateAtRT: 'solid', properties: '両性金属。濃硝酸中では表面に緻密な酸化被膜ができ不動態となる。',
    uses: '1円硬貨、アルミ缶、建材', relatedCompounds: ['Al2O3'],
    ability: { kind: 'ionMove', steps: 3 }, abilityName: 'イオン推進 (Al3+)', abilityText: '価数3のぶん、次の移動を+3マス。',
    rarity: 'uncommon', flavor: '3価の陽イオン。大きく前進できる。', references: REF, verification: 'claude-checked',
  },
  {
    z: 16, symbol: 'S', nameJa: '硫黄', nameEn: 'Sulfur', group: 16, period: 3, atomicWeight: 32.06,
    shells: [2, 8, 6], valenceElectrons: 6, category: 'nonmetal', oxidationStates: [-2, 4, 6], ions: ['S2-'],
    stateAtRT: 'solid', properties: '黄色の固体。同素体に斜方硫黄・単斜硫黄・ゴム状硫黄がある。',
    uses: '硫酸の原料、ゴムの加硫', relatedCompounds: ['SO2'],
    ability: { kind: 'rp', amount: 20 }, abilityName: '火山調査', abilityText: '研究ポイント+20。',
    rarity: 'common', flavor: '火山地帯でよく見つかる黄色い結晶。', references: REF, verification: 'claude-checked',
  },
  {
    z: 17, symbol: 'Cl', nameJa: '塩素', nameEn: 'Chlorine', group: 17, period: 3, atomicWeight: 35.45,
    shells: [2, 8, 7], valenceElectrons: 7, category: 'halogen', oxidationStates: [-1, 1, 5, 7], ions: ['Cl-'],
    stateAtRT: 'gas', properties: '黄緑色・刺激臭の有毒な気体。電子1個を受け取り Cl- になりやすい。酸化力が強い。',
    uses: '水道水の殺菌、塩化ビニルの原料', relatedCompounds: ['NaCl', 'HCl', 'MgCl2', 'KCl', 'CaCl2'],
    ability: { kind: 'sabotage', stealElement: true }, abilityName: '酸化アタック', abilityText: '相手が2個以上持っている種類の元素を1個奪う。対象がなければ使えず、シールドで防がれる。',
    rarity: 'common', flavor: '強い酸化力で相手の資源を奪う。', references: REF, verification: 'claude-checked',
  },
  {
    z: 19, symbol: 'K', nameJa: 'カリウム', nameEn: 'Potassium', group: 1, period: 4, atomicWeight: 39.098,
    shells: [2, 8, 8, 1], valenceElectrons: 1, category: 'alkali-metal', oxidationStates: [1], ions: ['K+'],
    stateAtRT: 'solid', properties: 'Na よりさらに陽イオンになりやすい。炎色反応は赤紫。',
    uses: '肥料 (カリ)', relatedCompounds: ['KCl'],
    ability: { kind: 'ionMove', steps: 1 }, abilityName: 'イオン推進 (K+)', abilityText: '価数1のぶん、次の移動を+1マス。',
    rarity: 'common', flavor: '肥料の三要素のひとつ。', references: REF, verification: 'claude-checked',
  },
  {
    z: 20, symbol: 'Ca', nameJa: 'カルシウム', nameEn: 'Calcium', group: 2, period: 4, atomicWeight: 40.078,
    shells: [2, 8, 8, 2], valenceElectrons: 2, category: 'alkaline-earth-metal', oxidationStates: [2], ions: ['Ca2+'],
    stateAtRT: 'solid', properties: '常温の水と反応して水素を発生する。炎色反応は橙赤。',
    uses: 'セメント、石灰', relatedCompounds: ['CaO', 'CaCl2'],
    ability: { kind: 'ionMove', steps: 2 }, abilityName: 'イオン推進 (Ca2+)', abilityText: '価数2のぶん、次の移動を+2マス。',
    rarity: 'common', flavor: '骨や貝殻をつくる元素。', references: REF, verification: 'claude-checked',
  },
  {
    z: 26, symbol: 'Fe', nameJa: '鉄', nameEn: 'Iron', group: 8, period: 4, atomicWeight: 55.845,
    shells: [2, 8, 14, 2], valenceElectrons: null, category: 'transition-metal', oxidationStates: [2, 3], ions: ['Fe2+', 'Fe3+'],
    stateAtRT: 'solid', properties: '遷移元素。Fe2+ と Fe3+ の2種類のイオンをとる。湿った空気中でさびる。',
    uses: '鋼 (建築・機械)', relatedCompounds: ['Fe2O3'],
    ability: { kind: 'facilityDiscount', rate: 0.3 }, abilityName: '鉄骨建築', abilityText: '次の施設購入・強化費用を30%割引。(価数によらず一定)',
    rarity: 'uncommon', flavor: '頑丈な鉄骨で研究所を安く建てる。', references: REF, verification: 'claude-checked',
  },
  {
    z: 29, symbol: 'Cu', nameJa: '銅', nameEn: 'Copper', group: 11, period: 4, atomicWeight: 63.546,
    shells: [2, 8, 18, 1], valenceElectrons: null, category: 'transition-metal', oxidationStates: [1, 2], ions: ['Cu+', 'Cu2+'],
    stateAtRT: 'solid', properties: '赤みを帯びた金属。電気や熱をよく導く。炎色反応は青緑色。',
    uses: '電線、10円硬貨 (青銅)', relatedCompounds: ['CuO'],
    ability: { kind: 'rp', amount: 50 }, abilityName: '電気伝導研究', abilityText: '電力関連の研究が進み、研究ポイント+50。(価数によらず一定)',
    rarity: 'uncommon', flavor: '電気を運ぶ導線の主役。', references: REF, verification: 'claude-checked',
  },
  {
    z: 78, symbol: 'Pt', nameJa: '白金', nameEn: 'Platinum', group: 10, period: 6, atomicWeight: 195.08,
    shells: [2, 8, 18, 32, 17, 1], valenceElectrons: null, category: 'transition-metal', oxidationStates: [2, 4], ions: [],
    stateAtRT: 'solid', properties: '貴金属。化学的に安定で、多くの反応の触媒になる。王水に溶ける。',
    uses: '自動車の排ガス浄化触媒、電極', relatedCompounds: [],
    ability: { kind: 'catalyst' }, abilityName: '白金触媒', abilityText: '次の化合物合成の報酬が2倍になる。',
    rarity: 'rare', flavor: '反応の途中で働き、全体としては消費されずに反応を速める。', references: REF, verification: 'claude-checked',
  },
  {
    z: 79, symbol: 'Au', nameJa: '金', nameEn: 'Gold', group: 11, period: 6, atomicWeight: 196.97,
    shells: [2, 8, 18, 32, 18, 1], valenceElectrons: null, category: 'transition-metal', oxidationStates: [1, 3], ions: [],
    stateAtRT: 'solid', properties: '貴金属。展性・延性が非常に大きく、イオン化傾向は小さい。塩酸や硝酸には単独では溶けにくいが、王水には溶ける。',
    uses: '装飾品、電子部品の接点', relatedCompounds: [],
    ability: { kind: 'funds', amount: 2500 }, abilityName: '資産売却', abilityText: '金を売却して研究資金+2500。持っているだけでも総合評価に加算。',
    rarity: 'rare', flavor: '資産価値は抜群。このワールドでは合成レシピに使わない。', references: REF, verification: 'claude-checked',
  },
];

export const ELEMENT_MAP: Record<string, ElementData> = Object.fromEntries(ELEMENTS.map((e) => [e.symbol, e]));

export function getElement(symbol: string): ElementData {
  const e = ELEMENT_MAP[symbol];
  if (!e) throw new Error(`未知の元素記号: ${symbol}`);
  return e;
}

/** 陽イオン/陰イオンの価数を 'Na+' 'Mg2+' 'O2-' 形式から取り出す */
export function parseIonCharge(ion: string): number {
  const m = /^([A-Z][a-z]?)(\d*)([+-])$/.exec(ion);
  if (!m) throw new Error(`イオン表記を解釈できない: ${ion}`);
  const n = m[2] ? Number(m[2]) : 1;
  return m[3] === '+' ? n : -n;
}

export const CATEGORY_JA: Record<ElementData['category'], string> = {
  nonmetal: '非金属元素',
  'noble-gas': '貴ガス',
  'alkali-metal': 'アルカリ金属',
  'alkaline-earth-metal': 'アルカリ土類金属',
  halogen: 'ハロゲン',
  'post-transition-metal': '典型金属元素',
  'transition-metal': '遷移元素',
};

export const SHELL_NAMES = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];
