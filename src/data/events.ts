// ランダムイベント。運だけで決まらず、知識 (クイズ) や準備 (所持元素・カード) で結果を改善できる。

export type EventResolution =
  | { kind: 'gain'; funds?: number; rp?: number }
  /** 準備していれば被害を防げる: holdElement を1つ消費 or シールドで回避 */
  | { kind: 'hazard'; loseFunds: number; preventedBy: string; preventText: string }
  /** クイズに正解すると被害軽減/報酬 */
  | { kind: 'quiz'; correct: { funds?: number; rp?: number }; wrong: { funds?: number; rp?: number } }
  /** 指定元素の所持数に応じて報酬 */
  | { kind: 'market'; symbols: string[]; fundsPerUnit: number }
  | { kind: 'everyone'; selfRp: number; othersRp: number };

export interface GameEventData {
  id: string;
  name: string;
  text: string;
  resolution: EventResolution;
  weight: number;
  tone: 'good' | 'bad' | 'info';
}

export const EVENTS: GameEventData[] = [
  {
    id: 'ev-grant', name: '研究資金の獲得', text: '研究計画が評価され、財団から資金が届いた。',
    resolution: { kind: 'gain', funds: 1500 }, weight: 8, tone: 'good',
  },
  {
    id: 'ev-breakthrough', name: '研究上の大発見', text: '実験ノートを見直していたら、見落としていた規則性に気づいた。',
    resolution: { kind: 'gain', rp: 50 }, weight: 6, tone: 'good',
  },
  {
    id: 'ev-trouble', name: '設備トラブル', text: '測定装置が故障した。原因を正しく突き止められれば修理費を抑えられる。',
    resolution: { kind: 'quiz', correct: { funds: -200 }, wrong: { funds: -1200 } }, weight: 7, tone: 'bad',
  },
  {
    id: 'ev-flare', name: '太陽フレア', text: '強い放射線が研究島を襲う。ヘリウムを使うゲーム内のシールド装置で防げる (ゲーム上の演出。He が反応しにくいことと、放射線を防ぐことは別の話)。',
    resolution: { kind: 'hazard', loseFunds: 1000, preventedBy: 'He', preventText: 'ヘリウム (He) を1つ消費して防いだ。' }, weight: 5, tone: 'bad',
  },
  {
    id: 'ev-metal-market', name: '金属価格の高騰', text: '金属資源の価格が急上昇。保有している対象の金属資源に応じて、研究島から臨時の助成金を受け取った。',
    resolution: { kind: 'market', symbols: ['Fe', 'Cu', 'Al', 'Au'], fundsPerUnit: 500 }, weight: 5, tone: 'info',
  },
  {
    id: 'ev-contest', name: '科学コンテスト', text: '飛び入りで科学コンテストに参加! 正解すれば賞金がもらえる。',
    resolution: { kind: 'quiz', correct: { funds: 2000, rp: 40 }, wrong: { rp: 5 } }, weight: 6, tone: 'info',
  },
  {
    id: 'ev-joint', name: '共同研究の提案', text: '他の研究者たちと成果を共有した。全員の研究が少しずつ進む。',
    resolution: { kind: 'everyone', selfRp: 40, othersRp: 10 }, weight: 5, tone: 'good',
  },
  {
    id: 'ev-storm', name: '異常気象', text: '研究島に架空の「電子雲の嵐」が発生し、探査機が損傷。不動態の盾があればゲーム内で被害を防げる。',
    resolution: { kind: 'hazard', loseFunds: 800, preventedBy: 'shield', preventText: 'シールドで嵐を防いだ。' }, weight: 4, tone: 'bad',
  },
];

export const EVENT_MAP: Record<string, GameEventData> = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
