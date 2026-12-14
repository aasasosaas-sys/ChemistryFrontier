// ゲームバランスの数値はすべてここで管理する (BALANCE.md と同期)。
// コード中に数値を直書きしないこと。

export const BALANCE = {
  startFunds: 10000,
  startRp: 100,
  startCards: 3,
  handLimit: 8,
  diceSides: 6,
  maxPlayers: 4,

  /** ゲームの長さ: 総ターン数と決算間隔 */
  lengths: {
    short: { maxTurns: 12, settlementInterval: 6, label: 'ショート (約10〜15分)' },
    standard: { maxTurns: 24, settlementInterval: 12, label: 'スタンダード (約20〜40分)' },
    long: { maxTurns: 48, settlementInterval: 12, label: 'ロング (60分以上)' },
    endless: { maxTurns: 0, settlementInterval: 12, label: 'エンドレス' },
  },

  tiles: {
    fundsBase: 1000,
    fundsPerTurn: 40,
    researchBase: 30,
    researchPerTurn: 2,
    /** エリアごとの報酬倍率 (危険・遠いエリアほど高い) */
    areaMultiplier: { nucleus: 1, shell: 1, isotope: 1.5, periodic: 1.4, crystal: 2 } as Record<string, number>,
    discoveryFunds: 300,
    discoveryRp: 20,
  },

  quiz: {
    correctFunds: 1200,
    correctRp: 40,
    wrongRp: 5, // 解説を読んだぶんの学習ボーナス
  },

  destination: {
    funds: 3000,
    fundsPerTurn: 60,
    rp: 60,
    /** 新しい目的地は現在地からこのマス数以上離れた候補から選ぶ */
    minDistance: 5,
  },

  facility: {
    usageFeeRate: 0.1, // 他人の施設に止まったときの利用料 (価格 × 率 × レベル)
    upgradeCostRate: 0.6, // 強化費用 = 価格 × 率 × 現在レベル
    maxLevel: 5,
    synergyBonus: 0.2, // 同じエリアに2施設以上で収益+20%
  },

  synth: {
    fundsPerAtom: 350,
    rpPerAtom: 15,
    firstTimeBonusRp: 40,
    wrongPenaltyRp: 0,
  },

  shop: {
    offers: 3,
  },

  score: {
    rpValue: 10,
    discoveredValue: 400,
    compoundKindValue: 600,
    compoundCountValue: 150,
    destinationValue: 1500,
    quizCorrectValue: 150,
    elementHeldValue: 100,
    goldHeldValue: 1500,
  },

  cpu: {
    /** 施設購入後に残しておきたい資金 */
    reserveFunds: 2500,
    /** CPU のクイズ正答率 (性格で補正) */
    quizAccuracy: 0.65,
    thinkDelayMs: 650,
  },
} as const;

export type GameLength = keyof typeof BALANCE.lengths;
