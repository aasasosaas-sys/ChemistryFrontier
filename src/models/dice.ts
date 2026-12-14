import * as THREE from 'three';

// サイコロの面配置 (ASSET_SPEC.md と一致させる): +Y=1, -Y=6, +Z=2, -Z=5, +X=3, -X=4 (向かい合う面の和は7)

export const DIE_FACE_NORMALS: Record<number, [number, number, number]> = {
  1: [0, 1, 0],
  6: [0, -1, 0],
  2: [0, 0, 1],
  5: [0, 0, -1],
  3: [1, 0, 0],
  4: [-1, 0, 0],
};

/** 指定の目が真上 (+Y) を向き、Y軸まわりに yaw だけ回った姿勢 */
export function quaternionForFace(value: number, yaw = 0): THREE.Quaternion {
  // 範囲外の値 (データの不整合など) で 3D 表示全体が止まらないよう、1〜6 に丸める
  const face = DIE_FACE_NORMALS[value] ?? DIE_FACE_NORMALS[Math.min(6, Math.max(1, Math.round(value) || 1))];
  const n = new THREE.Vector3(...face);
  const q = new THREE.Quaternion().setFromUnitVectors(n, new THREE.Vector3(0, 1, 0));
  const yawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  return yawQ.multiply(q);
}

/** 各面の目 (ピップ) の位置。面の中心から見た 2D 座標 (-1..1) */
export const PIP_LAYOUT: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-0.5, -0.5], [0.5, 0.5]],
  3: [[-0.5, -0.5], [0, 0], [0.5, 0.5]],
  4: [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]],
  5: [[-0.5, -0.5], [0.5, -0.5], [0, 0], [-0.5, 0.5], [0.5, 0.5]],
  6: [[-0.5, -0.55], [0.5, -0.55], [-0.5, 0], [0.5, 0], [-0.5, 0.55], [0.5, 0.55]],
};
