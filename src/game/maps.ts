import type { GameMap } from '@/types/game';
import { WORLD1 } from '@/data/maps/world1';

// マップの登録。ワールドを追加したらここに登録する。
const MAPS: Record<string, GameMap> = { world1: WORLD1 };

export function getMap(id: string): GameMap {
  const m = MAPS[id];
  if (!m) throw new Error(`未知のマップ: ${id}`);
  return m;
}
