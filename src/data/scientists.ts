// 科学者データ。facts は史実 (CHEMISTRY.md で検証管理)、support と gameLine は創作。

export type ScientistSupport =
  | { kind: 'rp'; amount: number }
  | { kind: 'funds'; amount: number }
  | { kind: 'discover' } // 未発見の元素を1つ得る
  | { kind: 'extraDice' }
  | { kind: 'card'; cardId: string };

export interface ScientistData {
  id: string;
  nameJa: string;
  nameEn: string;
  lifespan: string;
  nationality: string;
  field: string;
  /** 史実 */
  facts: string[];
  /** ゲーム内の創作セリフ */
  gameLine: string;
  support: ScientistSupport;
  supportText: string;
  verification: 'claude-checked' | 'unverified';
}

export const SCIENTISTS: ScientistData[] = [
  {
    id: 'mendeleev', nameJa: 'メンデレーエフ', nameEn: 'Dmitri Mendeleev', lifespan: '1834–1907', nationality: 'ロシア', field: '周期表',
    facts: ['1869年に元素の周期表を発表した。', '空欄を残し、未発見元素 (エカケイ素 = のちのゲルマニウム など) の性質を予言した。'],
    gameLine: '空欄こそが発見への地図だ。まだ見ぬ元素を探しに行こう。',
    support: { kind: 'discover' }, supportText: 'まだ発見していない元素を1つ得る', verification: 'claude-checked',
  },
  {
    id: 'dalton', nameJa: 'ドルトン', nameEn: 'John Dalton', lifespan: '1766–1844', nationality: 'イギリス', field: '原子説',
    facts: ['1803年ごろ原子説を提唱した。', '倍数比例の法則を発見した。'],
    gameLine: '私の原子説では、化学反応で原子の組み合わせが変わる。原子がどんな整数比で結びつくか考えてみよう。',
    support: { kind: 'rp', amount: 50 }, supportText: '研究ポイント+50', verification: 'claude-checked',
  },
  {
    id: 'avogadro', nameJa: 'アボガドロ', nameEn: 'Amedeo Avogadro', lifespan: '1776–1856', nationality: 'イタリア', field: '分子説',
    facts: ['1811年に分子説 (アボガドロの法則) を提唱した。', 'アボガドロ定数は彼の名にちなむが、値を測定したのは彼ではない。'],
    gameLine: '同温・同圧で同じ体積の気体には、同じ数の分子がある。数えることが理解の第一歩だ。',
    support: { kind: 'card', cardId: 'law-avogadro' }, supportText: '「アボガドロの法則」カードを得る', verification: 'claude-checked',
  },
  {
    id: 'rutherford', nameJa: 'ラザフォード', nameEn: 'Ernest Rutherford', lifespan: '1871–1937', nationality: 'ニュージーランド出身 (イギリスで活躍)', field: '原子核',
    facts: ['α粒子の散乱実験の結果から、1911年に原子の中心に小さな原子核があることを示した。', '1908年にノーベル化学賞を受賞した。'],
    gameLine: '原子の中身はほとんどすき間だ。だが中心には驚くほど重い核がある。',
    support: { kind: 'rp', amount: 70 }, supportText: '研究ポイント+70', verification: 'claude-checked',
  },
  {
    id: 'bohr', nameJa: 'ボーア', nameEn: 'Niels Bohr', lifespan: '1885–1962', nationality: 'デンマーク', field: '原子模型',
    facts: ['1913年、電子が決まったエネルギーの軌道だけを回る原子模型を提案した。', '1922年にノーベル物理学賞を受賞した。'],
    gameLine: '電子は好きな場所にはいられない。決まった殻を飛び移るんだ。',
    support: { kind: 'extraDice' }, supportText: '次のサイコロを1個追加', verification: 'claude-checked',
  },
  {
    id: 'faraday', nameJa: 'ファラデー', nameEn: 'Michael Faraday', lifespan: '1791–1867', nationality: 'イギリス', field: '電気化学',
    facts: ['1833年ごろ電気分解の法則を発表した。', '電磁誘導を発見した。「ロウソクの科学」の講演でも知られる。'],
    gameLine: '電気と化学はつながっている。その力で研究所を動かそう。',
    support: { kind: 'funds', amount: 1800 }, supportText: '研究資金+1800', verification: 'claude-checked',
  },
  {
    id: 'lavoisier', nameJa: 'ラボアジェ', nameEn: 'Antoine Lavoisier', lifespan: '1743–1794', nationality: 'フランス', field: '質量保存の法則',
    facts: ['化学反応の前後を定量的に調べ、質量保存の考えを1789年刊行の『化学原論』で述べた。', '燃焼を酸素との結合として説明した。'],
    gameLine: '何も失われず、何も創られない。正確に量ることから化学は始まる。',
    support: { kind: 'rp', amount: 50 }, supportText: '研究ポイント+50', verification: 'claude-checked',
  },
];

export const SCIENTIST_MAP: Record<string, ScientistData> = Object.fromEntries(SCIENTISTS.map((s) => [s.id, s]));
