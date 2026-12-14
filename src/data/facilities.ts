// 研究施設データ。modelId は src/assets/registry/models.ts のモデルIDに対応する。

export type FacilitySpecial =
  | { kind: 'none' }
  | { kind: 'extraElement' } // 所有者が元素マスに止まると元素+1
  | { kind: 'synthBoost'; rate: number } // 合成報酬アップ
  | { kind: 'settlementElement'; symbol: string } // 決算時に元素を産出
  | { kind: 'quizBoost'; rate: number }; // クイズ正解報酬アップ

export interface FacilityData {
  id: string;
  name: string;
  price: number;
  /** 決算1回あたりの収益 = price × incomeRate × level */
  incomeRate: number;
  /** 決算1回あたりの研究ポイント = rp × level */
  rp: number;
  field: string;
  special: FacilitySpecial;
  specialText: string;
  modelId: string;
  description: string;
}

export const FACILITIES: FacilityData[] = [
  {
    id: 'basic-lab', name: '基礎研究所', price: 3000, incomeRate: 0.25, rp: 20, field: '元素分析',
    special: { kind: 'quizBoost', rate: 0.5 }, specialText: '所有者のクイズ正解報酬+50%',
    modelId: 'BUILDING_001', description: '小さな研究所。すべての研究はここから始まる。',
  },
  {
    id: 'element-center', name: '元素分析センター', price: 5000, incomeRate: 0.18, rp: 40, field: '元素分析',
    special: { kind: 'extraElement' }, specialText: '所有者が元素マスに止まると元素+1',
    modelId: 'BUILDING_002', description: '分光装置で未知の試料に含まれる元素を調べる。',
  },
  {
    id: 'battery-lab', name: '電池研究所', price: 4000, incomeRate: 0.3, rp: 15, field: '電気化学',
    special: { kind: 'settlementElement', symbol: 'Li' }, specialText: '決算ごとにリチウム (Li) を産出',
    modelId: 'BUILDING_004', description: '電子の流れをエネルギーに変える研究を行う。',
  },
  {
    id: 'crystal-lab', name: '結晶研究所', price: 6000, incomeRate: 0.2, rp: 35, field: '結晶解析',
    special: { kind: 'synthBoost', rate: 0.3 }, specialText: '所有者の化合物合成報酬+30%',
    modelId: 'BUILDING_005', description: 'X線で結晶内部の粒子の並びを解析する。',
  },
  {
    id: 'isotope-lab', name: '同位体研究所', price: 7000, incomeRate: 0.22, rp: 50, field: '元素分析',
    special: { kind: 'quizBoost', rate: 0.3 }, specialText: '所有者のクイズ正解報酬+30%',
    modelId: 'BUILDING_006', description: '質量のわずかな違いから同位体を分離・分析する。',
  },
  {
    id: 'steel-mill', name: '製鉄所', price: 8000, incomeRate: 0.35, rp: 5, field: '材料科学',
    special: { kind: 'settlementElement', symbol: 'Fe' }, specialText: '決算ごとに鉄 (Fe) を産出',
    modelId: 'BUILDING_003', description: '鉄鉱石をコークスで還元して鉄をつくる化学工場。',
  },
];

export const FACILITY_MAP: Record<string, FacilityData> = Object.fromEntries(FACILITIES.map((f) => [f.id, f]));
