import type { Area, Gate, GameMap, Tile, TileType, Vec3 } from '@/types/game';

// WORLD 1「原子の世界」
// 中心の原子核シティ (K殻リング) → 電子殻リング (L殻) → 外周の未探索エリア、という同心円構造。
// 座標系: Y-up, 1単位 = 1m (ゲーム用デフォルメスケール)。北 = -Z。

const R_K = 5;
const R_SPOKE = 9.5;
const R_L = 15;

/** 角度 (度, 東=0 反時計回り) と半径から XZ 座標を得る */
function polar(deg: number, r: number, y = 0): Vec3 {
  const t = (deg * Math.PI) / 180;
  return [round(r * Math.cos(t)), y, round(-r * Math.sin(t))];
}
function round(v: number): number {
  return Math.round(v * 100) / 100;
}

const areas: Area[] = [
  { id: 'nucleus', name: '原子核シティ', description: '陽子と中性子をかたどった中央研究都市。すべての探査はここから始まる。', topic: 'atom-structure', center: [0, 0, 0], radius: 7 },
  { id: 'shell', name: '電子殻リング', description: '原子核を取り巻く電子殻をモチーフにした環状の研究島群。', topic: 'electron-config', center: [0, 0, 0], radius: 17 },
  {
    id: 'isotope', name: '同位体諸島', description: '質量だけがわずかに違う双子の島々。元素を4種類発見すると霧が晴れる。',
    unlock: { kind: 'elementsDiscovered', min: 4 }, topic: 'isotope', center: [24, 0, 0], radius: 7,
  },
  {
    id: 'periodic', name: '周期表テラス', description: '周期と族の規則性が段々畑のように刻まれた高地。研究ポイント250で解放。',
    unlock: { kind: 'researchPoints', min: 250 }, topic: 'periodic-table', center: [-24, 1.5, 0], radius: 7,
  },
  { id: 'crystal', name: '結晶の橋', description: 'ダイヤモンド結晶でできた危険な空中回廊。炭素 (C) を持つ探査機だけが渡れる。', topic: 'bonding', center: [0, 1, -21], radius: 6 },
];

interface TileDef {
  id: string;
  type: TileType;
  name: string;
  pos: Vec3;
  area: string;
  elementPool?: string[];
  facility?: string;
  warpTo?: string;
  landmark?: boolean;
  topic?: string;
}

const defs: TileDef[] = [
  // ---- 原子核シティ: K殻リング (4マス) ----
  { id: 'K-S', type: 'start', name: '原子核ターミナル', pos: polar(270, R_K, 0.6), area: 'nucleus' },
  { id: 'K-E', type: 'research', name: '陽子観測所', pos: polar(0, R_K, 0.6), area: 'nucleus' },
  { id: 'K-N', type: 'facility', name: '陽子研究所', pos: polar(90, R_K, 0.6), area: 'nucleus', facility: 'basic-lab', landmark: true },
  { id: 'K-W', type: 'shop', name: '中性子マーケット', pos: polar(180, R_K, 0.6), area: 'nucleus' },
  // ---- スポーク (K殻とL殻をつなぐ) ----
  { id: 'S-E', type: 'quiz', name: '質量数ゲート', pos: polar(0, R_SPOKE, 0.3), area: 'nucleus', topic: 'atom-structure' },
  { id: 'S-N', type: 'element', name: '水素の泉', pos: polar(90, R_SPOKE, 0.3), area: 'nucleus', elementPool: ['H', 'H', 'He'] },
  { id: 'S-W', type: 'card', name: '研究資料庫', pos: polar(180, R_SPOKE, 0.3), area: 'nucleus' },
  { id: 'S-S', type: 'funds', name: '原子力ファンド', pos: polar(270, R_SPOKE, 0.3), area: 'nucleus' },
  // ---- 電子殻リング: L殻 (16マス, 22.5° 間隔) ----
  { id: 'L0', type: 'element', name: 'アルカリ鉱床', pos: polar(0, R_L), area: 'shell', elementPool: ['Li', 'Na', 'Na', 'K'] },
  { id: 'L1', type: 'funds', name: '東の交易港', pos: polar(22.5, R_L), area: 'shell' },
  { id: 'L2', type: 'facility', name: '電池研究所', pos: polar(45, R_L), area: 'shell', facility: 'battery-lab', landmark: true },
  { id: 'L3', type: 'warp', name: '量子トンネル北', pos: polar(67.5, R_L), area: 'shell', warpTo: 'L11' },
  { id: 'L4', type: 'quiz', name: '電子配置の門', pos: polar(90, R_L), area: 'shell', topic: 'electron-config', landmark: true },
  { id: 'L5', type: 'element', name: '第2周期の森', pos: polar(112.5, R_L), area: 'shell', elementPool: ['C', 'N', 'O', 'O'] },
  { id: 'L6', type: 'card', name: '北西の図書館', pos: polar(135, R_L), area: 'shell' },
  { id: 'L7', type: 'facility', name: '元素分析センター', pos: polar(157.5, R_L), area: 'shell', facility: 'element-center', landmark: true },
  { id: 'L8', type: 'event', name: '電子雲の谷', pos: polar(180, R_L), area: 'shell' },
  { id: 'L9', type: 'research', name: '価電子研究棟', pos: polar(202.5, R_L), area: 'shell' },
  { id: 'L10', type: 'element', name: '酸素の高原', pos: polar(225, R_L), area: 'shell', elementPool: ['O', 'Mg', 'Ca', 'S'] },
  { id: 'L11', type: 'warp', name: '量子トンネル南', pos: polar(247.5, R_L), area: 'shell', warpTo: 'L3' },
  { id: 'L12', type: 'synth', name: '合成ラボ', pos: polar(270, R_L), area: 'shell', landmark: true },
  { id: 'L13', type: 'quiz', name: 'イオンの関所', pos: polar(292.5, R_L), area: 'shell', topic: 'ion' },
  { id: 'L14', type: 'facility', name: '結晶研究所', pos: polar(315, R_L), area: 'shell', facility: 'crystal-lab', landmark: true },
  { id: 'L15', type: 'scientist', name: '科学者のサロン', pos: polar(337.5, R_L), area: 'shell' },
  // ---- 同位体諸島 (東, 解放条件あり) ----
  { id: 'I1', type: 'element', name: '重水素の浜', pos: [20, 0.4, -9.5], area: 'isotope', elementPool: ['H', 'C', 'Cl', 'Cl'] },
  { id: 'I2', type: 'quiz', name: '質量分析の塔', pos: [25, 0.8, -6.5], area: 'isotope', topic: 'isotope' },
  { id: 'I3', type: 'facility', name: '同位体研究所', pos: [27.5, 1.0, 0], area: 'isotope', facility: 'isotope-lab', landmark: true },
  { id: 'I4', type: 'funds', name: '放射年代の遺跡', pos: [25, 0.8, 6.5], area: 'isotope' },
  { id: 'I5', type: 'event', name: '半減期の浅瀬', pos: [20, 0.4, 9.5], area: 'isotope' },
  // ---- 周期表テラス (西, 解放条件あり) ----
  { id: 'P1', type: 'element', name: '第3周期の段丘', pos: [-20, 1, -10], area: 'periodic', elementPool: ['Al', 'S', 'Cl', 'Mg'] },
  { id: 'P2', type: 'quiz', name: '周期律の碑', pos: [-25, 2, -8], area: 'periodic', topic: 'periodic-table' },
  { id: 'P3', type: 'facility', name: '製鉄所', pos: [-28.5, 3, -3], area: 'periodic', facility: 'steel-mill', landmark: true },
  { id: 'P4', type: 'element', name: '遷移金属の鉱山', pos: [-28.5, 3, 3], area: 'periodic', elementPool: ['Fe', 'Fe', 'Cu', 'Cu'] },
  { id: 'P5', type: 'scientist', name: '周期表の書斎', pos: [-25, 2, 8], area: 'periodic' },
  { id: 'P6', type: 'synth', name: '高原の合成炉', pos: [-20, 1, 10], area: 'periodic' },
  // ---- 結晶の橋 (北, 炭素を持っていると通行可) ----
  { id: 'B1', type: 'event', name: '結晶の回廊', pos: [9.5, 1.5, -20], area: 'crystal' },
  { id: 'B2', type: 'element', name: '貴金属の鉱脈', pos: [0, 2.2, -23], area: 'crystal', elementPool: ['Pt', 'Au', 'Ne', 'Cu'] },
  { id: 'B3', type: 'funds', name: '宝石の展望台', pos: [-9.5, 1.5, -20], area: 'crystal' },
];

/** 無向エッジ */
const edges: [string, string][] = [
  // K殻リング
  ['K-S', 'K-E'], ['K-E', 'K-N'], ['K-N', 'K-W'], ['K-W', 'K-S'],
  // スポーク
  ['K-E', 'S-E'], ['S-E', 'L0'],
  ['K-N', 'S-N'], ['S-N', 'L4'],
  ['K-W', 'S-W'], ['S-W', 'L8'],
  ['K-S', 'S-S'], ['S-S', 'L12'],
  // L殻リング
  ...Array.from({ length: 16 }, (_, i) => [`L${i}`, `L${(i + 1) % 16}`] as [string, string]),
  // 同位体諸島
  ['L1', 'I1'], ['I1', 'I2'], ['I2', 'I3'], ['I3', 'I4'], ['I4', 'I5'], ['I5', 'L15'],
  // 周期表テラス
  ['L7', 'P1'], ['P1', 'P2'], ['P2', 'P3'], ['P3', 'P4'], ['P4', 'P5'], ['P5', 'P6'], ['P6', 'L9'],
  // 結晶の橋
  ['L2', 'B1'], ['B1', 'B2'], ['B2', 'B3'], ['B3', 'L6'],
];

const gates: Gate[] = [
  { a: 'L2', b: 'B1', condition: { kind: 'holdElement', symbol: 'C' }, label: '炭素(C)が必要', into: 'B1' },
  { a: 'B3', b: 'L6', condition: { kind: 'holdElement', symbol: 'C' }, label: '炭素(C)が必要', into: 'B3' },
];

function build(): GameMap {
  const linkMap = new Map<string, string[]>();
  for (const d of defs) linkMap.set(d.id, []);
  for (const [a, b] of edges) {
    linkMap.get(a)!.push(b);
    linkMap.get(b)!.push(a);
  }
  const tiles: Tile[] = defs.map((d) => ({ ...d, links: linkMap.get(d.id)!, cost: 1 }));
  return { id: 'world1', name: 'WORLD 1 原子の世界', startTile: 'K-S', areas, tiles, gates };
}

export const WORLD1: GameMap = build();
