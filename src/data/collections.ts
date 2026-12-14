// 元素コレクション: 同じ族・同じ周期の元素をそろえるとボーナス。
// 周期表の並びを知っているほど「次に何を集めればいいか」が分かる (学習とゲームの一致)。
// 発見済み (discovered) の元素で判定する。

export interface ElementCollection {
  id: string;
  name: string;
  members: string[];
  /** 達成時に表示する化学の一言 */
  science: string;
}

export const COLLECTIONS: ElementCollection[] = [
  {
    id: 'alkali',
    name: 'アルカリ金属トリオ',
    members: ['Li', 'Na', 'K'],
    science: '1族の金属元素 (H を除く) はアルカリ金属。価電子1個で、1価の陽イオンになりやすい。',
  },
  {
    id: 'noble',
    name: '貴ガスの静けさ',
    members: ['He', 'Ne'],
    science: '18族の貴ガスは最外殻が閉殻で安定。単原子分子として存在し、ほとんど反応しない。',
  },
  {
    id: 'alkaline-earth',
    name: '2族のなかま',
    members: ['Mg', 'Ca'],
    science: '2族の元素は価電子2個で、2価の陽イオンになりやすい。',
  },
  {
    id: 'chalcogen',
    name: '16族 酸素と硫黄',
    members: ['O', 'S'],
    science: 'O と S は同じ16族。価電子6個で、2価の陰イオン (O²⁻, S²⁻) になりやすい。',
  },
  {
    id: 'period2',
    name: '第2周期の探究者',
    members: ['Li', 'C', 'N', 'O', 'Ne'],
    science: '第2周期の元素は L殻に電子が入っていく。左から右へ価電子が増える。',
  },
  {
    id: 'period3',
    name: '第3周期の探究者',
    members: ['Na', 'Mg', 'Al', 'S', 'Cl'],
    science: '第3周期の元素は M殻に電子が入っていく。左ほど陽イオン、右ほど陰イオンになりやすい。',
  },
  {
    id: 'transition',
    name: '遷移金属コレクター',
    members: ['Fe', 'Cu', 'Pt', 'Au'],
    science: '遷移元素はすべて金属元素。複数の酸化数をとるものが多い (Fe²⁺/Fe³⁺、Cu⁺/Cu²⁺ など)。',
  },
];
