import * as THREE from 'three';
import type { GameMap, Tile } from '@/types/game';

// シーン内のコンポーネント間で共有する、描画用の可変データ。
// React の再レンダリングを伴わずに毎フレーム更新したい値 (探査機の現在位置など) を置く。

export const live = {
  /** 現在注目すべき位置 (移動中の探査機など)。CameraRig が追従する */
  focus: new THREE.Vector3(),
  focusVersion: 0,
};

/** マスの上面 (探査機・建物が乗る高さ) */
export const PAD_HEIGHT = 0.3;

export function padTop(tile: Tile): THREE.Vector3 {
  return new THREE.Vector3(tile.pos[0], tile.pos[1] + PAD_HEIGHT, tile.pos[2]);
}

/** 2マス間の橋の曲線 (中央が少したわむ) */
export function bridgeCurve(a: Tile, b: Tile, sag = 0.35): THREE.QuadraticBezierCurve3 {
  const p0 = padTop(a).add(new THREE.Vector3(0, -0.12, 0));
  const p2 = padTop(b).add(new THREE.Vector3(0, -0.12, 0));
  const mid = p0.clone().add(p2).multiplyScalar(0.5);
  mid.y -= sag;
  return new THREE.QuadraticBezierCurve3(p0, mid, p2);
}

/** 経路 (マスIDの列) を通る滑らかな曲線 */
export function pathCurve(map: GameMap, ids: string[]): THREE.CurvePath<THREE.Vector3> {
  const tiles = new Map(map.tiles.map((t) => [t.id, t]));
  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 0; i < ids.length - 1; i++) {
    const a = tiles.get(ids[i])!;
    const b = tiles.get(ids[i + 1])!;
    const linked = a.links.includes(b.id);
    if (linked) {
      const c = bridgeCurve(a, b, 0.2);
      // 橋の少し上を走る
      const lift = new THREE.Vector3(0, 0.12, 0);
      path.add(new THREE.QuadraticBezierCurve3(c.v0.clone().add(lift), c.v1.clone().add(lift), c.v2.clone().add(lift)));
    } else {
      // 転送など隣接していない移動は放物線で跳ぶ
      const p0 = padTop(a);
      const p2 = padTop(b);
      const mid = p0.clone().add(p2).multiplyScalar(0.5);
      mid.y += 6;
      path.add(new THREE.QuadraticBezierCurve3(p0, mid, p2));
    }
  }
  return path;
}

export function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
