import type {
  Buff, GameMap, GameState, LogEntry, Pending, Player, PlayerSetup, Reward, SettlementReport, SettlementRow, Tile,
} from '@/types/game';
import { BALANCE, type GameLength } from '@/data/balance';
import { CARD_MAP, CARDS, UNCOMMON_POOL } from '@/data/cards';
import { EVENTS, EVENT_MAP } from '@/data/events';
import { FACILITY_MAP } from '@/data/facilities';
import { SCIENTISTS, SCIENTIST_MAP } from '@/data/scientists';
import { ELEMENT_MAP, ELEMENTS } from '@/chemistry/elements';
import { COMPOUND_MAP } from '@/chemistry/compounds';
import { COLLECTIONS } from '@/data/collections';
import { QUESTIONS } from '@/questions/bank';
import { checkCondition, computeMoveOptions, distance, getTile, shortestPath } from './movement';
import { nextFloat, pick, rollDie, weightedPick, type Rng } from './rng';
import { computeScore, totalAssets } from './scoring';
import { getMap } from './maps';

// ゲームエンジン本体。すべて純粋関数 (入力の state を変更せず、新しい state を返す)。
// 描画・UI はこのモジュールに依存するが、このモジュールは描画に依存しない。

export const SAVE_VERSION = 1;

// ------------------------------------------------------------------
// 内部ヘルパー
// ------------------------------------------------------------------

function clone(s: GameState): GameState {
  return structuredClone(s);
}

/** state の乱数を使う。使い終わったら rngState に書き戻す */
function withRng<T>(d: GameState, fn: (rng: Rng) => T): T {
  const rng = { state: d.rngState };
  const out = fn(rng);
  d.rngState = rng.state;
  return out;
}

function cur(d: GameState): Player {
  return d.players[d.current];
}

function log(d: GameState, text: string, player = d.current) {
  const entry: LogEntry = { turn: d.turn, player, text };
  d.log.push(entry);
  if (d.log.length > 200) d.log.splice(0, d.log.length - 200);
}

function notice(d: GameState, title: string, lines: string[], tone: 'good' | 'bad' | 'info' = 'info', big?: string) {
  d.pending.push(big ? { kind: 'notice', title, lines, tone, big } : { kind: 'notice', title, lines, tone });
}

function addFunds(p: Player, amount: number) {
  p.funds = Math.max(0, Math.round(p.funds + amount));
}

function applyReward(p: Player, r: Reward | undefined): string[] {
  const lines: string[] = [];
  if (!r) return lines;
  if (r.funds) {
    addFunds(p, r.funds);
    lines.push(`研究資金 ${r.funds > 0 ? '+' : ''}${r.funds.toLocaleString()}`);
  }
  if (r.rp) {
    p.rp = Math.max(0, p.rp + r.rp);
    lines.push(`研究ポイント ${r.rp > 0 ? '+' : ''}${r.rp}`);
  }
  return lines;
}

/** 元素を得る。初発見ならボーナス。戻り値は表示用の文 */
function gainElement(d: GameState, p: Player, symbol: string): string {
  p.elements[symbol] = (p.elements[symbol] ?? 0) + 1;
  const name = ELEMENT_MAP[symbol]?.nameJa ?? symbol;
  if (!p.discovered.includes(symbol)) {
    p.discovered.push(symbol);
    addFunds(p, BALANCE.tiles.discoveryFunds);
    p.rp += BALANCE.tiles.discoveryRp;
    log(d, `${p.name} が新元素 ${name} (${symbol}) を発見`, p.id);
    checkCollections(d, p);
    return `${name} (${symbol}) を新発見! 資金+${BALANCE.tiles.discoveryFunds} 研究ポイント+${BALANCE.tiles.discoveryRp}`;
  }
  return `${name} (${symbol}) を入手`;
}

/** 新しく完成した元素コレクションを祝う */
function checkCollections(d: GameState, p: Player) {
  const done = (p.collections ??= []);
  for (const c of COLLECTIONS) {
    if (done.includes(c.id) || !c.members.every((m) => p.discovered.includes(m))) continue;
    done.push(c.id);
    addFunds(p, BALANCE.collection.funds);
    p.rp += BALANCE.collection.rp;
    log(d, `${p.name} が元素コレクション「${c.name}」を達成`, p.id);
    notice(
      d,
      `コレクション達成: ${c.name}`,
      [`${c.members.join(' ・ ')} がそろった!`, c.science, `研究資金 +${BALANCE.collection.funds.toLocaleString()}  研究ポイント +${BALANCE.collection.rp}`],
      'good',
      'コンプリート!',
    );
  }
}

/** 最終決戦 (最後の数ターン) か */
export function isFinale(s: GameState): boolean {
  return s.config.maxTurns > 0 && s.turn > s.config.maxTurns - BALANCE.finale.turns;
}

/** ターンを1つ進める。最終決戦に入った瞬間は大きく告知する */
function advanceTurn(d: GameState) {
  const before = isFinale(d);
  d.turn += 1;
  if (!before && isFinale(d)) {
    log(d, `最終決戦! 残り${BALANCE.finale.turns}ターン`);
    notice(
      d,
      '最終決戦',
      [`残り${BALANCE.finale.turns}ターン。ここからは目的地の報酬が${BALANCE.finale.destinationMultiplier}倍!`, '最後まで逆転のチャンスがある。'],
      'info',
      '最終決戦!',
    );
  }
}

function drawCard(d: GameState, p: Player): string {
  const card = withRng(d, (rng) => weightedPick(rng, CARDS));
  p.hand.push(card.id);
  if (p.hand.length > BALANCE.handLimit && !d.pending.some((x) => x.kind === 'discard')) d.pending.push({ kind: 'discard' });
  return `カード「${card.name}」を入手`;
}

function hasBuff(p: Player, kind: Buff['kind']): boolean {
  return p.buffs.some((b) => b.kind === kind);
}

function takeBuff<K extends Buff['kind']>(p: Player, kind: K): Extract<Buff, { kind: K }> | null {
  const i = p.buffs.findIndex((b) => b.kind === kind);
  if (i < 0) return null;
  return p.buffs.splice(i, 1)[0] as Extract<Buff, { kind: K }>;
}

/** 妨害を受ける側の防御判定 (シールド → He の順に消費) */
function tryBlock(p: Player): string | null {
  if (takeBuff(p, 'shield')) return 'シールドで防いだ';
  return null;
}

function areaMultiplier(tile: Tile): number {
  return BALANCE.tiles.areaMultiplier[tile.area] ?? 1;
}

function pickQuestion(d: GameState, topic?: string): string {
  const pool = QUESTIONS.filter((q) => !d.askedQuestions.includes(q.id));
  const usable = pool.length > 0 ? pool : QUESTIONS;
  const topical = topic ? usable.filter((q) => q.unit === topic) : [];
  const q = withRng(d, (rng) => pick(rng, topical.length > 0 && nextFloat(rng) < 0.7 ? topical : usable));
  d.askedQuestions.push(q.id);
  return q.id;
}

/** 新しい目的地を選ぶ: 解放済みエリアのランドマークで、基準地点から一定距離以上 */
function chooseDestination(d: GameState, map: GameMap, from: string): string {
  const candidates = map.tiles.filter((t) => t.landmark && d.unlockedAreas.includes(t.area) && t.id !== d.destination && t.id !== from);
  const far = candidates.filter((t) => {
    const dist = distance(map, d, null, from, t.id);
    return dist >= BALANCE.destination.minDistance && dist !== Infinity;
  });
  const pool = far.length > 0 ? far : candidates;
  return withRng(d, (rng) => pick(rng, pool)).id;
}

/** エリア解放のチェック (いずれかのプレイヤーが条件を満たすと、世界全体で解放される) */
function checkUnlocks(d: GameState, map: GameMap) {
  for (const area of map.areas) {
    if (!area.unlock || d.unlockedAreas.includes(area.id)) continue;
    const opener = d.players.find((p) => checkCondition(area.unlock!, p));
    if (opener) {
      d.unlockedAreas.push(area.id);
      d.newlyUnlocked.push(area.id);
      addFunds(opener, 1000);
      opener.rp += 30;
      log(d, `${opener.name} の研究により「${area.name}」が解放された`, opener.id);
      notice(d, '新エリア解放', [`${opener.name} の研究により「${area.name}」への道が開かれた。`, area.description, `${opener.name}: 開拓ボーナス 資金+1,000 研究ポイント+30`], 'good');
    }
  }
}

// ------------------------------------------------------------------
// ゲーム開始
// ------------------------------------------------------------------

export function createGame(setups: PlayerSetup[], length: GameLength, seed: number, mapId = 'world1'): GameState {
  if (setups.length < 1 || setups.length > BALANCE.maxPlayers) throw new Error('プレイヤー人数は1〜4人');
  const map = getMap(mapId);
  const lenCfg = BALANCE.lengths[length];
  const d: GameState = {
    version: SAVE_VERSION,
    mapId,
    seed,
    rngState: seed,
    players: setups.map((s, i) => ({
      ...s,
      id: i,
      funds: BALANCE.startFunds,
      rp: BALANCE.startRp,
      position: map.startTile,
      prevPosition: null,
      elements: {},
      discovered: [],
      compounds: {},
      hand: [],
      destinationsReached: 0,
      quizCorrect: 0,
      quizTotal: 0,
      buffs: [],
      history: [BALANCE.startFunds],
    })),
    current: 0,
    turn: 1,
    phase: 'action',
    config: { length, maxTurns: lenCfg.maxTurns },
    destination: '',
    facilities: {},
    unlockedAreas: map.areas.filter((a) => !a.unlock).map((a) => a.id),
    dice: null,
    moveOptions: [],
    movingPath: null,
    pending: [],
    bonusSteps: 0,
    log: [],
    settlementsDone: 0,
    askedQuestions: [],
    winner: null,
    lastSettlement: null,
    newlyUnlocked: [],
  };
  // 初期カード配布
  for (const p of d.players) {
    for (let i = 0; i < BALANCE.startCards; i++) {
      const c = withRng(d, (rng) => weightedPick(rng, CARDS));
      p.hand.push(c.id);
    }
  }
  d.destination = chooseDestination(d, map, map.startTile);
  log(d, `ゲーム開始。最初の目的地は「${getTile(map, d.destination).name}」`);
  return d;
}

export function settlementInterval(s: GameState): number {
  return BALANCE.lengths[s.config.length].settlementInterval;
}

// ------------------------------------------------------------------
// 行動フェーズ: 元素能力・カード・サイコロ
// ------------------------------------------------------------------

export function canAct(s: GameState): boolean {
  return s.phase === 'action' && s.pending.length === 0;
}

/** 元素の能力を今使えるか。使えないなら理由 (UI のボタン無効化と説明に使う) */
export function elementBlockReason(s: GameState, symbol: string): string | null {
  if (!canAct(s)) return '自分の行動フェーズでのみ使える';
  const p = s.players[s.current];
  if ((p.elements[symbol] ?? 0) <= 0) return '持っていない';
  const el = ELEMENT_MAP[symbol];
  if (!el) return '不明な元素';
  if (el.ability.kind === 'sabotage') {
    const target = leadingOpponent(s, p.id);
    if (!target) return '対象となる相手がいない';
    // 相手の最後の1個は奪わない (研究計画が完全に止まらないように)
    if (!Object.values(target.elements).some((n) => n >= 2)) return `${target.name} は2個以上持っている元素がない`;
  }
  return null;
}

/** 元素の能力を使う (1つ消費) */
export function useElement(s: GameState, symbol: string): GameState {
  if (elementBlockReason(s, symbol)) return s;
  const d = clone(s);
  const map = getMap(d.mapId);
  const p = cur(d);
  if ((p.elements[symbol] ?? 0) <= 0) return s;
  const el = ELEMENT_MAP[symbol];
  if (!el) return s;
  p.elements[symbol] -= 1;
  if (p.elements[symbol] === 0) delete p.elements[symbol];
  const a = el.ability;
  const lines: string[] = [];
  switch (a.kind) {
    case 'extraDice':
      p.buffs.push({ kind: 'extraDice', count: a.count });
      lines.push(`次のサイコロ +${a.count}個`);
      break;
    case 'shield':
      p.buffs.push({ kind: 'shield' });
      lines.push('シールドを展開した');
      break;
    case 'funds':
      addFunds(p, a.amount);
      lines.push(`研究資金 +${a.amount.toLocaleString()}`);
      break;
    case 'rp':
      p.rp += a.amount;
      lines.push(`研究ポイント +${a.amount}`);
      break;
    case 'ionMove':
      d.bonusSteps += a.steps;
      lines.push(`次の移動 +${a.steps}マス (${el.ions[0]})`);
      break;
    case 'facilityDiscount':
      p.buffs.push({ kind: 'facilityDiscount', rate: a.rate });
      lines.push(`次の施設購入・強化 ${Math.round(a.rate * 100)}%引き`);
      break;
    case 'catalyst':
      p.buffs.push({ kind: 'catalyst' });
      lines.push('次の合成報酬が2倍');
      break;
    case 'sabotage': {
      const target = leadingOpponent(d, p.id);
      if (!target) {
        lines.push('対象となる相手がいない');
        break;
      }
      const blocked = tryBlock(target);
      if (blocked) {
        lines.push(`${target.name} は${blocked}`);
        break;
      }
      const owned = Object.keys(target.elements).filter((k) => target.elements[k] >= 2);
      if (owned.length === 0) {
        lines.push(`${target.name} は元素を持っていなかった`);
        break;
      }
      const sym = withRng(d, (rng) => pick(rng, owned));
      target.elements[sym] -= 1;
      if (target.elements[sym] === 0) delete target.elements[sym];
      // 奪った元素も「入手」として扱う (初めてなら発見ボーナスと図鑑登録)
      const got = gainElement(d, p, sym);
      lines.push(`${target.name} から ${sym} を1つ奪った${got.includes('新発見') ? ` (${got})` : ''}`);
      break;
    }
  }
  log(d, `${p.name} が ${el.nameJa} の「${el.abilityName}」を使用: ${lines.join(' / ')}`);
  checkUnlocks(d, map);
  return d;
}

function leadingOpponent(d: GameState, self: number): Player | null {
  const others = d.players.filter((p) => p.id !== self);
  if (others.length === 0) return null;
  return others.reduce((a, b) => (computeScore(d, b).total > computeScore(d, a).total ? b : a));
}

/** 手札のカードを使う。fixedSteps は精密ナビゲーション用 (1〜6) */
export function useCard(s: GameState, handIndex: number, fixedSteps?: number): GameState {
  if (!canAct(s)) return s;
  const d = clone(s);
  const map = getMap(d.mapId);
  const p = cur(d);
  const cardId = p.hand[handIndex];
  const card = cardId ? CARD_MAP[cardId] : undefined;
  if (!card) return s;
  const e = card.effect;
  if (e.kind === 'fixedMove' && (fixedSteps === undefined || fixedSteps < 1 || fixedSteps > 6)) return s;
  p.hand.splice(handIndex, 1);
  log(d, `${p.name} がカード「${card.name}」を使用`);
  switch (e.kind) {
    case 'rollDice':
      return startMove(d, map, rollDice(d, p, e.count));
    case 'fixedMove':
      return startMove(d, map, [fixedSteps!]);
    case 'towardDestination': {
      const path = shortestPath(map, d, p, p.position, d.destination);
      if (!path || path.length === 0) {
        // 到達不能なら通常のサイコロ移動に切り替え
        return startMove(d, map, rollDice(d, p, 1));
      }
      const steps = path.slice(0, e.steps);
      d.dice = [steps.length];
      d.moveOptions = [{ path: steps, end: steps[steps.length - 1], hitsDestination: steps[steps.length - 1] === d.destination }];
      d.phase = 'choosePath';
      return d;
    }
    case 'gainRp':
      p.rp += e.amount;
      break;
    case 'gainFunds':
      addFunds(p, e.amount);
      break;
    case 'gainElements': {
      const tile = getTile(map, p.position);
      const areaPool = map.tiles.filter((t) => t.area === tile.area && t.elementPool).flatMap((t) => t.elementPool!);
      const pool = e.pool === 'uncommon' ? UNCOMMON_POOL : areaPool.length > 0 ? areaPool : ['H', 'C', 'O'];
      const lines: string[] = [];
      for (let i = 0; i < e.count; i++) lines.push(gainElement(d, p, withRng(d, (rng) => pick(rng, pool))));
      notice(d, card.name, lines, 'good');
      break;
    }
    case 'shield':
      p.buffs.push({ kind: 'shield' });
      break;
    case 'audit': {
      const target = leadingOpponent(d, p.id);
      if (target) {
        const blocked = tryBlock(target);
        if (blocked) notice(d, card.name, [`${target.name} は${blocked}。`], 'info');
        else {
          const loss = Math.min(e.max, Math.round(target.funds * e.rate));
          addFunds(target, -loss);
          notice(d, card.name, [`${target.name} の研究資金 -${loss.toLocaleString()}`], 'info');
          log(d, `${target.name} は監査で ${loss} を失った`);
        }
      }
      break;
    }
  }
  checkUnlocks(d, map);
  return d;
}

function rollDice(d: GameState, p: Player, base: number): number[] {
  let count = base;
  let extra: Extract<Buff, { kind: 'extraDice' }> | null;
  while ((extra = takeBuff(p, 'extraDice'))) count += extra.count;
  return withRng(d, (rng) => Array.from({ length: count }, () => rollDie(rng, BALANCE.diceSides)));
}

function startMove(d: GameState, map: GameMap, dice: number[]): GameState {
  const p = cur(d);
  d.dice = dice;
  const steps = dice.reduce((a, b) => a + b, 0) + d.bonusSteps;
  d.moveOptions = computeMoveOptions(map, d, p, steps);
  if (d.moveOptions.length === 0) {
    // 動けない (理論上は起きないがゲームを止めない)
    notice(d, '移動できない', ['進める道がなかった。']);
    d.phase = 'resolve';
    return d;
  }
  d.phase = 'choosePath';
  log(d, `${p.name} の出目: ${dice.join(' + ')}${d.bonusSteps ? ` (+${d.bonusSteps})` : ''}`);
  // 奇跡: ゾロ目
  if (dice.length >= 2 && dice.every((x) => x === dice[0])) {
    const got = Array.from({ length: BALANCE.miracle.doublesCards }, () => drawCard(d, p));
    log(d, `${p.name} がゾロ目 (${dice.join('・')})`);
    notice(d, 'ゾロ目', [`${dice.length}個のサイコロがすべて ${dice[0]}!`, ...got], 'good', 'ゾロ目!');
  }
  return d;
}

/** 通常のサイコロ */
export function roll(s: GameState): GameState {
  if (!canAct(s)) return s;
  const d = clone(s);
  const map = getMap(d.mapId);
  return startMove(d, map, rollDice(d, cur(d), 1));
}

/** 到着候補を選ぶ → 移動アニメーションへ */
export function chooseMove(s: GameState, optionIndex: number): GameState {
  if (s.phase !== 'choosePath') return s;
  const opt = s.moveOptions[optionIndex];
  if (!opt) return s;
  const d = clone(s);
  d.movingPath = opt.path;
  d.phase = 'moving';
  return d;
}

// ------------------------------------------------------------------
// 到着とマスイベント
// ------------------------------------------------------------------

/** 移動アニメーション完了後に呼ぶ */
export function arrive(s: GameState): GameState {
  if (s.phase !== 'moving' || !s.movingPath || s.movingPath.length === 0) return s;
  const d = clone(s);
  const map = getMap(d.mapId);
  const p = cur(d);
  const path = d.movingPath!;
  const end = path[path.length - 1];
  const steps = (d.dice ?? []).reduce((a, b) => a + b, 0) + d.bonusSteps;
  p.prevPosition = path.length >= 2 ? path[path.length - 2] : p.position;
  p.position = end;
  d.movingPath = null;
  d.moveOptions = [];
  d.bonusSteps = 0;
  d.phase = 'resolve';

  // 目的地到着
  if (end === d.destination) {
    const mult = isFinale(d) ? BALANCE.finale.destinationMultiplier : 1;
    const funds = (BALANCE.destination.funds + BALANCE.destination.fundsPerTurn * d.turn) * mult;
    addFunds(p, funds);
    p.rp += BALANCE.destination.rp * mult;
    p.destinationsReached += 1;
    const old = getTile(map, end).name;
    d.destination = chooseDestination(d, map, end);
    // 奇跡: 出目ぴったりで到着 (途中で止まらずに残り歩数0)
    const exact = path.length === steps;
    if (exact) {
      addFunds(p, BALANCE.miracle.exactArrivalFunds);
      p.rp += BALANCE.miracle.exactArrivalRp;
    }
    log(d, `${p.name} が目的地「${old}」に一番乗り!${exact ? ' (出目ぴったり)' : ''}`);
    notice(
      d,
      '目的地に到着!',
      [
        `「${old}」に一番乗りした。${mult > 1 ? ` (最終決戦で報酬${mult}倍)` : ''}`,
        `研究資金 +${funds.toLocaleString()}`,
        `研究ポイント +${BALANCE.destination.rp * mult}`,
        ...(exact ? [`出目ぴったりボーナス: 研究資金 +${BALANCE.miracle.exactArrivalFunds.toLocaleString()} 研究ポイント +${BALANCE.miracle.exactArrivalRp}`] : []),
        `次の目的地:「${getTile(map, d.destination).name}」`,
      ],
      'good',
      exact ? 'ぴったり到着!' : '一番乗り!',
    );
  }

  // 奇跡: 3人以上が同じマスにそろった
  if (d.players.length >= 3 && d.players.every((x) => x.position === end)) {
    for (const x of d.players) x.rp += BALANCE.miracle.gatherRp;
    log(d, `全員が「${getTile(map, end).name}」に集合`);
    notice(d, '全員集合', [`${d.players.length}人全員が同じマスにそろった!`, `全員に研究ポイント +${BALANCE.miracle.gatherRp}`, '共同研究の始まり?'], 'good', '全員集合!');
  }

  resolveTile(d, map, getTile(map, end));
  checkUnlocks(d, map);
  return finishIfDone(d);
}

function resolveTile(d: GameState, map: GameMap, tile: Tile) {
  const p = cur(d);
  const mult = areaMultiplier(tile);
  switch (tile.type) {
    case 'start':
    case 'funds': {
      const amount = Math.round((BALANCE.tiles.fundsBase + BALANCE.tiles.fundsPerTurn * d.turn) * mult);
      addFunds(p, amount);
      notice(d, tile.name, [`研究資金 +${amount.toLocaleString()}`], 'good');
      break;
    }
    case 'research': {
      const amount = Math.round((BALANCE.tiles.researchBase + BALANCE.tiles.researchPerTurn * d.turn) * mult);
      p.rp += amount;
      notice(d, tile.name, [`研究ポイント +${amount}`], 'good');
      break;
    }
    case 'element': {
      const pool = tile.elementPool ?? ['H'];
      const sym = withRng(d, (rng) => pick(rng, pool));
      const lines = [gainElement(d, p, sym)];
      // 奇跡: 出目の合計 = 得た元素の原子番号 (原子番号は陽子の数)
      const diceSum = (d.dice ?? []).reduce((a, b) => a + b, 0);
      const el = ELEMENT_MAP[sym];
      if (el && diceSum === el.z) {
        for (let i = 0; i < BALANCE.miracle.atomicSyncExtra; i++) p.elements[sym] = (p.elements[sym] ?? 0) + 1;
        lines.push(`原子番号シンクロ! 出目 ${diceSum} = ${el.nameJa}の原子番号 (陽子の数 ${el.z}個)。${sym} をもう${BALANCE.miracle.atomicSyncExtra}個入手`);
        log(d, `${p.name} が原子番号シンクロ (${sym}, ${diceSum})`);
      }
      // 元素分析センターの所有者ボーナス
      const ownsCenter = Object.entries(d.facilities).some(([tid, f]) => f.owner === p.id && FACILITY_MAP[getTile(map, tid).facility ?? '']?.special.kind === 'extraElement');
      if (ownsCenter) lines.push(gainElement(d, p, withRng(d, (rng) => pick(rng, pool))) + ' (元素分析センター)');
      notice(d, tile.name, lines, 'good');
      break;
    }
    case 'card':
      notice(d, tile.name, [drawCard(d, p)], 'good');
      break;
    case 'quiz': {
      const qid = pickQuestion(d, tile.topic);
      const boost = quizBoost(d, map, p.id);
      d.pending.push({
        kind: 'quiz', questionId: qid, source: 'tile', title: tile.name,
        reward: { funds: Math.round(BALANCE.quiz.correctFunds * mult * (1 + boost)), rp: Math.round(BALANCE.quiz.correctRp * mult) },
        penalty: { rp: BALANCE.quiz.wrongRp },
      });
      break;
    }
    case 'facility': {
      const own = d.facilities[tile.id];
      const fac = FACILITY_MAP[tile.facility ?? ''];
      if (!fac) break;
      if (own && own.owner !== p.id) {
        const fee = Math.round(fac.price * BALANCE.facility.usageFeeRate * own.level);
        const paid = Math.min(fee, p.funds);
        addFunds(p, -paid);
        addFunds(d.players[own.owner], paid);
        notice(d, tile.name, [`${d.players[own.owner].name} の${fac.name} (Lv.${own.level}) を利用した。`, `利用料 ${paid.toLocaleString()} を支払った`], 'bad');
      } else if (!own || own.level < BALANCE.facility.maxLevel) {
        d.pending.push({ kind: 'facility', tileId: tile.id });
      } else {
        notice(d, tile.name, [`${fac.name} は最大レベル。`], 'info');
      }
      break;
    }
    case 'synth':
      d.pending.push({ kind: 'synth' });
      break;
    case 'shop': {
      const offers = withRng(d, (rng) => {
        const out: string[] = [];
        while (out.length < BALANCE.shop.offers) {
          const c = weightedPick(rng, CARDS).id;
          if (!out.includes(c)) out.push(c);
        }
        return out;
      });
      d.pending.push({ kind: 'shop', offers });
      break;
    }
    case 'event': {
      const ev = withRng(d, (rng) => weightedPick(rng, EVENTS));
      d.pending.push({ kind: 'event', eventId: ev.id });
      break;
    }
    case 'scientist': {
      const sc = withRng(d, (rng) => pick(rng, SCIENTISTS));
      d.pending.push({ kind: 'scientist', scientistId: sc.id });
      break;
    }
    case 'warp': {
      if (tile.warpTo) {
        p.prevPosition = null;
        p.position = tile.warpTo;
        notice(d, tile.name, [`量子トンネルを抜けて「${getTile(map, tile.warpTo).name}」へ転送された。`], 'info');
      }
      break;
    }
  }
}

function quizBoost(d: GameState, map: GameMap, playerId: number): number {
  let boost = 0;
  for (const [tid, f] of Object.entries(d.facilities)) {
    if (f.owner !== playerId) continue;
    const sp = FACILITY_MAP[getTile(map, tid).facility ?? '']?.special;
    if (sp?.kind === 'quizBoost') boost = Math.max(boost, sp.rate);
  }
  return boost;
}

// ------------------------------------------------------------------
// 保留中の処理 (UI / CPU から呼ぶ)
// ------------------------------------------------------------------

export function topPending(s: GameState): Pending | null {
  return s.pending[0] ?? null;
}

function popPending(d: GameState) {
  d.pending.shift();
}

/** 解決待ちが無くなったらターン終了 */
function finishIfDone(d: GameState): GameState {
  if (d.phase === 'resolve' && d.pending.length === 0) return endTurnInternal(d);
  return d;
}

export function dismissNotice(s: GameState): GameState {
  const top = topPending(s);
  if (!top || top.kind !== 'notice') return s;
  const d = clone(s);
  popPending(d);
  return finishIfDone(d);
}

/** クイズの結果を反映 (正誤判定は UI 側で checkAnswer を使って行う) */
export function answerQuiz(s: GameState, correct: boolean): GameState {
  const top = topPending(s);
  if (!top || top.kind !== 'quiz') return s;
  const d = clone(s);
  const map = getMap(d.mapId);
  const p = cur(d);
  p.quizTotal += 1;
  if (correct) p.quizCorrect += 1;
  const lines = applyReward(p, correct ? top.reward : top.penalty);
  log(d, `${p.name} はクイズに${correct ? '正解' : '不正解'}${lines.length ? ` (${lines.join(', ')})` : ''}`);
  popPending(d);
  checkUnlocks(d, map);
  return finishIfDone(d);
}

export function facilityCost(s: GameState, tileId: string): { kind: 'buy' | 'upgrade'; cost: number; discount: number } | null {
  const map = getMap(s.mapId);
  const fac = FACILITY_MAP[getTile(map, tileId).facility ?? ''];
  if (!fac) return null;
  const own = s.facilities[tileId];
  const p = s.players[s.current];
  const disc = p.buffs.find((b) => b.kind === 'facilityDiscount');
  const discount = disc && disc.kind === 'facilityDiscount' ? disc.rate : 0;
  if (!own) return { kind: 'buy', cost: Math.round(fac.price * (1 - discount)), discount };
  if (own.owner !== p.id || own.level >= BALANCE.facility.maxLevel) return null;
  return { kind: 'upgrade', cost: Math.round(fac.price * BALANCE.facility.upgradeCostRate * own.level * (1 - discount)), discount };
}

/** 施設を購入または強化する。資金不足なら何もしない */
export function buyOrUpgradeFacility(s: GameState): GameState {
  const top = topPending(s);
  if (!top || top.kind !== 'facility') return s;
  const info = facilityCost(s, top.tileId);
  const p0 = s.players[s.current];
  if (!info || p0.funds < info.cost) return s;
  const d = clone(s);
  const map = getMap(d.mapId);
  const p = cur(d);
  const tile = getTile(map, top.tileId);
  const fac = FACILITY_MAP[tile.facility!];
  addFunds(p, -info.cost);
  if (info.discount > 0) takeBuff(p, 'facilityDiscount');
  if (info.kind === 'buy') {
    d.facilities[top.tileId] = { owner: p.id, level: 1 };
    log(d, `${p.name} が${fac.name}を購入 (${info.cost.toLocaleString()})`);
  } else {
    d.facilities[top.tileId].level += 1;
    log(d, `${p.name} が${fac.name}を Lv.${d.facilities[top.tileId].level} に強化`);
  }
  popPending(d);
  return finishIfDone(d);
}

export function skipPending(s: GameState): GameState {
  const top = topPending(s);
  if (!top || top.kind === 'quiz' || top.kind === 'discard') return s;
  if (top.kind === 'event' || top.kind === 'scientist') return s; // これらは必ず解決する
  const d = clone(s);
  popPending(d);
  return finishIfDone(d);
}

export interface SynthResult {
  ok: boolean;
  reason: 'ok' | 'wrong-elements' | 'wrong-ratio' | 'not-simplest' | 'not-enough';
  message: string;
}

/** 化合物を合成する。counts はプレイヤーが組み立てた原子数 */
export function synthesize(s: GameState, compoundId: string, counts: Record<string, number>): { state: GameState; result: SynthResult } {
  const top = topPending(s);
  const compound = COMPOUND_MAP[compoundId];
  if (!top || top.kind !== 'synth' || !compound) return { state: s, result: { ok: false, reason: 'wrong-elements', message: '合成できない' } };
  const want = compound.composition;
  const keys = new Set([...Object.keys(want), ...Object.keys(counts).filter((k) => counts[k] > 0)]);
  const sameElements = [...keys].every((k) => (want[k] ?? 0) > 0 && (counts[k] ?? 0) > 0);
  if (!sameElements) {
    return { state: s, result: { ok: false, reason: 'wrong-elements', message: `${compound.nameJa}を構成する元素の組み合わせが違う。` } };
  }
  const sameRatio = [...keys].every((k) => (want[k] ?? 0) === (counts[k] ?? 0));
  if (!sameRatio) {
    // 比は合っているが整数倍になっている (例: Mg2O2)
    const first = Object.keys(want)[0];
    const k = (counts[first] ?? 0) / want[first];
    const multiple = Number.isInteger(k) && k >= 2 && [...keys].every((e) => (counts[e] ?? 0) === want[e] * k);
    if (multiple && compound.bonding === 'ionic') {
      return { state: s, result: { ok: false, reason: 'not-simplest', message: '電荷は釣り合っている。ただしイオン結晶の組成式は、最も簡単な整数比で書く。' } };
    }
    if (multiple) {
      return { state: s, result: { ok: false, reason: 'wrong-ratio', message: '分子式は分子1個に含まれる原子の種類と数を表す。例えば水分子2個は 2H₂O と書く。分子1個の式になるように原子数を見直そう。' } };
    }
    return { state: s, result: { ok: false, reason: 'wrong-ratio', message: `元素は正しいが、原子数の比が違う。` } };
  }
  const p0 = s.players[s.current];
  const lacking = Object.entries(want).filter(([k, n]) => (p0.elements[k] ?? 0) < n);
  if (lacking.length > 0) {
    return { state: s, result: { ok: false, reason: 'not-enough', message: `元素が足りない: ${lacking.map(([k, n]) => `${k} ×${n - (p0.elements[k] ?? 0)}`).join(', ')}` } };
  }
  const d = clone(s);
  const map = getMap(d.mapId);
  const p = cur(d);
  for (const [k, n] of Object.entries(want)) {
    p.elements[k] -= n;
    if (p.elements[k] === 0) delete p.elements[k];
  }
  const atoms = Object.values(want).reduce((a, b) => a + b, 0);
  const first = !p.compounds[compoundId];
  p.compounds[compoundId] = (p.compounds[compoundId] ?? 0) + 1;
  let mult = 1;
  if (takeBuff(p, 'catalyst')) mult *= 2;
  for (const [tid, f] of Object.entries(d.facilities)) {
    if (f.owner !== p.id) continue;
    const sp = FACILITY_MAP[getTile(map, tid).facility ?? '']?.special;
    if (sp?.kind === 'synthBoost') mult *= 1 + sp.rate;
  }
  const funds = Math.round(BALANCE.synth.fundsPerAtom * atoms * compound.difficulty * mult);
  const rp = Math.round((BALANCE.synth.rpPerAtom * atoms + (first ? BALANCE.synth.firstTimeBonusRp : 0)) * mult);
  addFunds(p, funds);
  p.rp += rp;
  log(d, `${p.name} が ${compound.formula} (${compound.nameJa}) を合成`);
  popPending(d);
  notice(d, `${compound.nameJa}の合成に成功`, [`研究資金 +${funds.toLocaleString()}`, `研究ポイント +${rp}${first ? ' (初合成ボーナス込み)' : ''}`, mult > 1 ? `報酬倍率 ×${mult.toFixed(2)}` : ''].filter(Boolean), 'good');
  checkUnlocks(d, map);
  return { state: finishIfDone(d), result: { ok: true, reason: 'ok', message: '合成成功' } };
}

/** 合成画面で間違えたとき: 記録だけしてペナルティは与えない (BALANCE.synth.wrongPenaltyRp) */
export function buyCard(s: GameState, cardId: string): GameState {
  const top = topPending(s);
  if (!top || top.kind !== 'shop' || !top.offers.includes(cardId)) return s;
  const card = CARD_MAP[cardId];
  const p0 = s.players[s.current];
  if (!card || p0.funds < card.price) return s;
  const d = clone(s);
  const p = cur(d);
  addFunds(p, -card.price);
  p.hand.push(cardId);
  const t = d.pending[0];
  if (t.kind === 'shop') t.offers = t.offers.filter((c) => c !== cardId);
  log(d, `${p.name} がカード「${card.name}」を購入`);
  // 手札が上限を超えたら、ショップを出た後に捨てる処理を1回だけ入れる
  // (discardCard は上限以下になるまで閉じないので、2枚超過しても1回でよい)
  if (p.hand.length > BALANCE.handLimit && !d.pending.some((x) => x.kind === 'discard')) d.pending.splice(1, 0, { kind: 'discard' });
  return d;
}

export function discardCard(s: GameState, handIndex: number): GameState {
  const top = topPending(s);
  if (!top || top.kind !== 'discard') return s;
  if (handIndex < 0 || handIndex >= s.players[s.current].hand.length) return s;
  const d = clone(s);
  const p = cur(d);
  p.hand.splice(handIndex, 1);
  if (p.hand.length <= BALANCE.handLimit) popPending(d);
  return finishIfDone(d);
}

/** ランダムイベントを解決する */
export function resolveEvent(s: GameState): GameState {
  const top = topPending(s);
  if (!top || top.kind !== 'event') return s;
  const ev = EVENT_MAP[top.eventId];
  const d = clone(s);
  const map = getMap(d.mapId);
  const p = cur(d);
  popPending(d);
  const r = ev.resolution;
  switch (r.kind) {
    case 'gain':
      notice(d, ev.name, applyReward(p, { funds: r.funds, rp: r.rp }), 'good');
      break;
    case 'hazard': {
      // 備え: 指定元素 → シールドの順に消費して被害を防ぐ
      let preventedText: string | null = null;
      if (r.preventedBy !== 'shield' && (p.elements[r.preventedBy] ?? 0) > 0) {
        p.elements[r.preventedBy] -= 1;
        if (p.elements[r.preventedBy] === 0) delete p.elements[r.preventedBy];
        preventedText = r.preventText;
      } else if (hasBuff(p, 'shield')) {
        takeBuff(p, 'shield');
        preventedText = 'シールドで被害を防いだ。';
      }
      if (preventedText) notice(d, ev.name, [preventedText], 'good');
      else notice(d, ev.name, [`備えがなかった……`, ...applyReward(p, { funds: -r.loseFunds })], 'bad');
      break;
    }
    case 'quiz':
      d.pending.unshift({ kind: 'quiz', questionId: pickQuestion(d), source: 'event', title: ev.name, reward: r.correct, penalty: r.wrong });
      break;
    case 'market': {
      const units = r.symbols.reduce((a, sym) => a + (p.elements[sym] ?? 0), 0);
      const gain = units * r.fundsPerUnit;
      addFunds(p, gain);
      notice(d, ev.name, units > 0 ? [`金属元素 ${units}個ぶん: 研究資金 +${gain.toLocaleString()}`] : ['金属元素を持っていなかった。']);
      break;
    }
    case 'everyone':
      p.rp += r.selfRp;
      for (const o of d.players) if (o.id !== p.id) o.rp += r.othersRp;
      notice(d, ev.name, [`研究ポイント +${r.selfRp} (他の研究者も +${r.othersRp})`], 'good');
      break;
  }
  log(d, `${p.name}: イベント「${ev.name}」`);
  checkUnlocks(d, map);
  return finishIfDone(d);
}

export function resolveScientist(s: GameState): GameState {
  const top = topPending(s);
  if (!top || top.kind !== 'scientist') return s;
  const sc = SCIENTIST_MAP[top.scientistId];
  const d = clone(s);
  const map = getMap(d.mapId);
  const p = cur(d);
  popPending(d);
  const sp = sc.support;
  const lines: string[] = [];
  switch (sp.kind) {
    case 'rp':
      p.rp += sp.amount;
      lines.push(`研究ポイント +${sp.amount}`);
      break;
    case 'funds':
      addFunds(p, sp.amount);
      lines.push(`研究資金 +${sp.amount.toLocaleString()}`);
      break;
    case 'discover': {
      const unknown = ELEMENTS.filter((e) => !p.discovered.includes(e.symbol) && e.rarity !== 'rare').map((e) => e.symbol);
      lines.push(gainElement(d, p, withRng(d, (rng) => pick(rng, unknown.length ? unknown : ['C']))));
      break;
    }
    case 'extraDice':
      p.buffs.push({ kind: 'extraDice', count: 1 });
      lines.push('次のサイコロ +1個');
      break;
    case 'card':
      p.hand.push(sp.cardId);
      if (p.hand.length > BALANCE.handLimit) d.pending.push({ kind: 'discard' });
      lines.push(`カード「${CARD_MAP[sp.cardId].name}」を入手`);
      break;
  }
  log(d, `${p.name} は${sc.nameJa}と共同研究: ${lines.join(', ')}`);
  notice(d, `${sc.nameJa}の研究支援`, lines, 'good');
  checkUnlocks(d, map);
  return finishIfDone(d);
}

// ------------------------------------------------------------------
// ターン終了・決算・終了判定
// ------------------------------------------------------------------

function endTurnInternal(d: GameState): GameState {
  d.dice = null;
  d.newlyUnlocked = [];
  const next = d.current + 1;
  if (next < d.players.length) {
    d.current = next;
    d.phase = 'action';
    return d;
  }
  // 全員が行動した → ターン経過
  d.current = 0;
  if (d.turn % settlementInterval(d) === 0) {
    runSettlement(d);
    d.phase = 'settlement';
    return d;
  }
  advanceTurn(d);
  d.phase = 'action';
  return d;
}

function runSettlement(d: GameState) {
  const map = getMap(d.mapId);
  const prevRanks = rankPlayers(d);
  const rows = d.players.map((p): SettlementRow => {
    let income = 0;
    let rp = 0;
    const produced: string[] = [];
    const owned = Object.entries(d.facilities).filter(([, f]) => f.owner === p.id);
    const areaCount = new Map<string, number>();
    for (const [tid] of owned) {
      const a = getTile(map, tid).area;
      areaCount.set(a, (areaCount.get(a) ?? 0) + 1);
    }
    for (const [tid, f] of owned) {
      const tile = getTile(map, tid);
      const fac = FACILITY_MAP[tile.facility!];
      const synergy = (areaCount.get(tile.area) ?? 0) >= 2 ? 1 + BALANCE.facility.synergyBonus : 1;
      income += Math.round(fac.price * fac.incomeRate * f.level * synergy);
      rp += fac.rp * f.level;
      if (fac.special.kind === 'settlementElement') {
        p.elements[fac.special.symbol] = (p.elements[fac.special.symbol] ?? 0) + 1;
        if (!p.discovered.includes(fac.special.symbol)) p.discovered.push(fac.special.symbol);
        produced.push(fac.special.symbol);
      }
    }
    addFunds(p, income);
    p.rp += rp;
    return { player: p.id, facilityIncome: income, facilityRp: rp, produced, totalAssets: 0, score: 0, rank: 0, prevRank: prevRanks[p.id] };
  });
  const ranks = rankPlayers(d);
  // 最下位への救済: カードを引く (手札に空きがあるときだけ。手番でない人に捨て札の選択を出さないため)
  if (d.players.length >= 2) {
    const last = d.players.find((x) => ranks[x.id] === d.players.length);
    const row = last && rows.find((r) => r.player === last.id);
    if (last && row && last.hand.length + BALANCE.catchUpCards <= BALANCE.handLimit) {
      for (let i = 0; i < BALANCE.catchUpCards; i++) {
        const card = withRng(d, (rng) => weightedPick(rng, CARDS));
        last.hand.push(card.id);
        row.catchUpCard = card.name;
      }
      log(d, `${last.name} は巻き返しのカード「${row.catchUpCard}」を得た`, last.id);
    }
  }
  for (const row of rows) {
    const p = d.players[row.player];
    row.totalAssets = totalAssets(d, p);
    row.score = computeScore(d, p).total;
    row.rank = ranks[p.id];
    p.history.push(row.totalAssets);
  }
  d.settlementsDone += 1;
  const report: SettlementReport = { turn: d.turn, index: d.settlementsDone, rows };
  d.lastSettlement = report;
  log(d, `第${d.settlementsDone}回 研究成果発表 (決算)`);
  checkUnlocks(d, map);
}

function rankPlayers(d: GameState): Record<number, number> {
  const scored = d.players.map((p) => ({ id: p.id, s: computeScore(d, p).total })).sort((a, b) => b.s - a.s);
  const out: Record<number, number> = {};
  scored.forEach((x, i) => (out[x.id] = i + 1));
  return out;
}

/** 決算画面を閉じたら次のターンへ (最終ターンならゲーム終了) */
export function finishSettlement(s: GameState): GameState {
  if (s.phase !== 'settlement') return s;
  const d = clone(s);
  d.pending = d.pending.filter((p) => p.kind !== 'notice');
  if (d.config.maxTurns > 0 && d.turn >= d.config.maxTurns) {
    return endGame(d);
  }
  advanceTurn(d);
  d.phase = 'action';
  return d;
}

export function endGame(s: GameState): GameState {
  const d = s.phase === 'gameOver' ? s : clone(s);
  const scores = d.players.map((p) => ({ id: p.id, s: computeScore(d, p).total }));
  scores.sort((a, b) => b.s - a.s);
  d.winner = scores[0].id;
  d.phase = 'gameOver';
  log(d, `ゲーム終了。優勝: ${d.players[d.winner].name}`);
  return d;
}

/** 現在のプレイヤーが CPU か */
export function isCpuTurn(s: GameState): boolean {
  return s.players[s.current]?.isCpu ?? false;
}
