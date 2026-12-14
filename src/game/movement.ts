import type { Condition, GameMap, GameState, MoveOption, Player, Tile } from '@/types/game';

// 移動ルールとグラフ探索。
// ルール: 1回の移動の中では同じマスを再訪しない (逆走禁止を含む)。
//         ターン開始時はどの方向にも出発できる。
//         目的地を通過する経路は、目的地で停止する。
//         行き止まりで歩数が余った場合はそこで停止する。

export function tileIndex(map: GameMap): Map<string, Tile> {
  const cached = indexCache.get(map);
  if (cached) return cached;
  const m = new Map(map.tiles.map((t) => [t.id, t]));
  indexCache.set(map, m);
  return m;
}
const indexCache = new WeakMap<GameMap, Map<string, Tile>>();

export function getTile(map: GameMap, id: string): Tile {
  const t = tileIndex(map).get(id);
  if (!t) throw new Error(`存在しないマス: ${id}`);
  return t;
}

export function checkCondition(cond: Condition, player: Player): boolean {
  switch (cond.kind) {
    case 'elementsDiscovered':
      return player.discovered.length >= cond.min;
    case 'researchPoints':
      return player.rp >= cond.min;
    case 'holdElement':
      return (player.elements[cond.symbol] ?? 0) > 0;
    case 'compoundsMade':
      return Object.keys(player.compounds).length >= cond.min;
  }
}

export function conditionText(cond: Condition): string {
  switch (cond.kind) {
    case 'elementsDiscovered':
      return `元素を${cond.min}種類発見する`;
    case 'researchPoints':
      return `研究ポイント${cond.min}以上`;
    case 'holdElement':
      return `${cond.symbol} を所持している`;
    case 'compoundsMade':
      return `化合物を${cond.min}種類合成する`;
  }
}

/** from → to へ進めるか (エリア解放とゲート条件) */
export function canTraverse(map: GameMap, state: Pick<GameState, 'unlockedAreas'>, player: Player | null, from: string, to: string): boolean {
  const target = getTile(map, to);
  if (!state.unlockedAreas.includes(target.area)) return false;
  for (const g of map.gates) {
    if ((g.a === from && g.b === to) || (g.b === from && g.a === to)) {
      // 入口方向にだけ条件を課す (橋の上で条件を失っても閉じ込められないように)
      if (g.into && g.into !== to) continue;
      if (!player || !checkCondition(g.condition, player)) return false;
    }
  }
  return true;
}

/** 出目 steps での到着候補を列挙する */
export function computeMoveOptions(
  map: GameMap,
  state: Pick<GameState, 'unlockedAreas' | 'destination'>,
  player: Player,
  steps: number,
): MoveOption[] {
  const results = new Map<string, MoveOption>();
  const start = player.position;
  const path: string[] = [];
  const visited = new Set<string>([start]);

  const record = (hits: boolean) => {
    const end = path[path.length - 1] ?? start;
    const key = `${end}|${hits}`;
    if (!results.has(key)) results.set(key, { path: [...path], end, hitsDestination: hits });
  };

  const dfs = (current: string, remaining: number) => {
    if (remaining === 0) {
      record(false);
      return;
    }
    const next = getTile(map, current).links.filter((n) => !visited.has(n) && canTraverse(map, state, player, current, n));
    if (next.length === 0) {
      // 行き止まり: ここで停止
      record(false);
      return;
    }
    for (const n of next) {
      path.push(n);
      visited.add(n);
      if (n === state.destination) record(true);
      else dfs(n, remaining - 1);
      visited.delete(n);
      path.pop();
    }
  };

  if (steps <= 0) return [];
  dfs(start, steps);
  // 目的地に止まれる候補を先頭に、あとは経路の短い順
  return [...results.values()]
    .filter((o) => o.path.length > 0)
    .sort((a, b) => Number(b.hitsDestination) - Number(a.hitsDestination) || a.path.length - b.path.length || a.end.localeCompare(b.end));
}

/** 最短経路 (BFS)。player を渡すとゲート条件も考慮する。到達不能なら null */
export function shortestPath(
  map: GameMap,
  state: Pick<GameState, 'unlockedAreas'>,
  player: Player | null,
  from: string,
  to: string,
): string[] | null {
  if (from === to) return [];
  const prev = new Map<string, string>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const cur = queue.shift()!;
    for (const n of getTile(map, cur).links) {
      if (seen.has(n) || !canTraverse(map, state, player, cur, n)) continue;
      seen.add(n);
      prev.set(n, cur);
      if (n === to) {
        const out = [n];
        let p = cur;
        while (p !== from) {
          out.unshift(p);
          p = prev.get(p)!;
        }
        return out;
      }
      queue.push(n);
    }
  }
  return null;
}

export function distance(map: GameMap, state: Pick<GameState, 'unlockedAreas'>, player: Player | null, from: string, to: string): number {
  const p = shortestPath(map, state, player, from, to);
  return p ? p.length : Infinity;
}
