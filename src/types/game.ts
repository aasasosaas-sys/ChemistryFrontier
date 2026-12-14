// ゲーム全体で共有する型定義。
// ゲームロジック (src/game) と描画 (src/scenes, src/components) はこの型だけを介してやり取りする。

export type Vec3 = [number, number, number];

/** マスの種類 (SPEC.md §マスの種類) */
export type TileType =
  | 'start'
  | 'element'
  | 'funds'
  | 'research'
  | 'card'
  | 'facility'
  | 'quiz'
  | 'event'
  | 'synth'
  | 'shop'
  | 'warp'
  | 'scientist';

/** 通行・解放条件 */
export type Condition =
  | { kind: 'elementsDiscovered'; min: number } // 発見した元素の種類数
  | { kind: 'researchPoints'; min: number }
  | { kind: 'holdElement'; symbol: string } // 指定元素を1つ以上所持
  | { kind: 'compoundsMade'; min: number };

export interface Area {
  id: string;
  name: string;
  description: string;
  /** 未解放エリアは霧に包まれて表示されない。undefined なら最初から解放 */
  unlock?: Condition;
  /** 関連する化学分野 (CHEMISTRY.md の単元ID) */
  topic: string;
  /** 島の中心と大きさ (描画用) */
  center: Vec3;
  radius: number;
}

export interface Tile {
  id: string;
  type: TileType;
  name: string;
  pos: Vec3;
  area: string;
  /** 隣接マス (無向グラフ。対称性はテストで保証) */
  links: string[];
  /** 移動コスト (v0.1 は全て1) */
  cost?: number;
  /** 元素マス: 出現する元素記号の候補 */
  elementPool?: string[];
  /** 施設マス: 建設できる施設ID */
  facility?: string;
  /** 転送マス: 転送先 */
  warpTo?: string;
  /** 目的地候補か */
  landmark?: boolean;
  /** 関連する化学分野 */
  topic?: string;
}

/** 片方向ではなく、マスAとマスBの間の通行条件 */
export interface Gate {
  a: string;
  b: string;
  condition: Condition;
  label: string;
  /** 条件が必要なのはこのマスに「入る」ときだけ (出るときは不要)。省略時は双方向 */
  into?: string;
}

export interface GameMap {
  id: string;
  name: string;
  startTile: string;
  areas: Area[];
  tiles: Tile[];
  gates: Gate[];
}

export type CpuPersonality = 'balanced' | 'research' | 'investor' | 'collector' | 'explorer' | 'saboteur';

export interface PlayerSetup {
  name: string;
  isCpu: boolean;
  personality?: CpuPersonality;
  color: string;
}

export interface Player extends PlayerSetup {
  id: number;
  funds: number;
  rp: number;
  position: string;
  /** 直前にいたマス (同一移動内の逆走禁止に使う) */
  prevPosition: string | null;
  /** 元素ストック: 元素記号 → 個数 */
  elements: Record<string, number>;
  /** 一度でも入手した元素 (図鑑・総合評価) */
  discovered: string[];
  /** 生成した化合物ID → 回数 */
  compounds: Record<string, number>;
  /** 手札 (行動カードID)。上限は config.handLimit */
  hand: string[];
  destinationsReached: number;
  quizCorrect: number;
  quizTotal: number;
  /** 持続効果 */
  buffs: Buff[];
  /** 決算ごとの総資産の推移 */
  history: number[];
  /** 達成した元素コレクションID (古いセーブには無い) */
  collections?: string[];
}

export type Buff =
  | { kind: 'shield' } // 次の妨害を1回防ぐ
  | { kind: 'facilityDiscount'; rate: number } // 次の施設購入を割引
  | { kind: 'catalyst' } // 次の合成報酬2倍
  | { kind: 'extraDice'; count: number }; // 次のサイコロを追加

export interface FacilityOwnership {
  owner: number;
  level: number; // 1..5
}

/** マス到着後などに解決待ちの処理。UIはこれを見てモーダルを出し、CPUは自動で解決する */
export type Pending =
  | { kind: 'quiz'; questionId: string; reward: Reward; penalty?: Reward; source: 'tile' | 'event'; title: string }
  | { kind: 'facility'; tileId: string }
  | { kind: 'synth' }
  | { kind: 'shop'; offers: string[] }
  | { kind: 'event'; eventId: string }
  | { kind: 'scientist'; scientistId: string }
  | { kind: 'notice'; title: string; lines: string[]; tone: 'good' | 'bad' | 'info'; /** 大きな祝福演出の見出し (奇跡・最終決戦など) */ big?: string }
  | { kind: 'discard' };

export interface Reward {
  funds?: number;
  rp?: number;
  card?: boolean;
}

export type Phase =
  | 'action' // カード使用 or サイコロ
  | 'rolling'
  | 'choosePath'
  | 'moving'
  | 'resolve' // pending を処理中
  | 'settlement'
  | 'gameOver';

export interface MoveOption {
  path: string[]; // 出発マスを含まない
  end: string;
  /** 途中で目的地を通過/到着して停止したか */
  hitsDestination: boolean;
}

export interface LogEntry {
  turn: number;
  player: number;
  text: string;
}

export interface GameConfigSnapshot {
  length: 'short' | 'standard' | 'long' | 'endless';
  maxTurns: number; // 0 = 無制限
}

export interface GameState {
  version: number;
  mapId: string;
  seed: number;
  rngState: number;
  players: Player[];
  current: number;
  /** 全員が1回ずつ行動すると1ターン進む (1始まり) */
  turn: number;
  phase: Phase;
  config: GameConfigSnapshot;
  destination: string;
  facilities: Record<string, FacilityOwnership>;
  unlockedAreas: string[];
  dice: number[] | null;
  moveOptions: MoveOption[];
  /** アニメーション中の移動経路 */
  movingPath: string[] | null;
  pending: Pending[];
  /** 実行中の追加移動 (陽イオンの価数など) */
  bonusSteps: number;
  log: LogEntry[];
  settlementsDone: number;
  /** ゲーム全体の質問出題履歴 (重複を避けるため) */
  askedQuestions: string[];
  winner: number | null;
  /** 直近の決算結果 (決算画面の表示用) */
  lastSettlement: SettlementReport | null;
  /** 直近に解放されたエリア (演出用) */
  newlyUnlocked: string[];
}

export interface SettlementRow {
  player: number;
  facilityIncome: number;
  facilityRp: number;
  produced: string[];
  totalAssets: number;
  score: number;
  rank: number;
  prevRank: number;
  /** 最下位への救済で引いたカード名 */
  catchUpCard?: string;
}

export interface SettlementReport {
  turn: number;
  index: number;
  rows: SettlementRow[];
}
