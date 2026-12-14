// 決定的な乱数 (mulberry32)。状態を GameState.rngState に保存するので、
// セーブ/ロード後も同じ乱数列が続き、テストも再現可能になる。
// 出目操作はしない: CPU も人間も同じ乱数列から引く。

export interface Rng {
  state: number;
}

export function nextFloat(rng: Rng): number {
  rng.state = (rng.state + 0x6d2b79f5) | 0;
  let t = rng.state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** 1..sides の整数 */
export function rollDie(rng: Rng, sides: number): number {
  return 1 + Math.floor(nextFloat(rng) * sides);
}

export function pick<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) throw new Error('空の配列からは選べない');
  return items[Math.floor(nextFloat(rng) * items.length)];
}

export function weightedPick<T extends { weight: number }>(rng: Rng, items: readonly T[]): T {
  const total = items.reduce((a, b) => a + b.weight, 0);
  let r = nextFloat(rng) * total;
  for (const it of items) {
    r -= it.weight;
    if (r < 0) return it;
  }
  return items[items.length - 1];
}

export function newSeed(): number {
  return (Math.random() * 0x7fffffff) | 0;
}
