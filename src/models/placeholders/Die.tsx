import { RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';
import { M, mat } from '@/assets/materials/palette';
import { DIE_FACE_NORMALS, PIP_LAYOUT } from '../dice';

// オリジナルサイコロの仮モデル (PROP_001)。原点は中心、一辺 0.5。
// 目は「電子殻の点」をモチーフにした半球の凸。1 の目は原子核のような金色。

const SIZE = 0.5;

export function Die() {
  const pips = useMemo(() => {
    const out: { pos: THREE.Vector3; big: boolean }[] = [];
    for (const [valueStr, normal] of Object.entries(DIE_FACE_NORMALS)) {
      const value = Number(valueStr);
      const n = new THREE.Vector3(...normal);
      // 面内の2軸
      const u = Math.abs(n.y) > 0.5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const v = new THREE.Vector3().crossVectors(n, u);
      for (const [a, b] of PIP_LAYOUT[value]) {
        const pos = n.clone().multiplyScalar(SIZE / 2).add(u.clone().multiplyScalar(a * SIZE * 0.32)).add(v.clone().multiplyScalar(b * SIZE * 0.32));
        out.push({ pos, big: value === 1 });
      }
    }
    return out;
  }, []);
  const pipMat = mat('#2b4a66', { rough: 0.4, metal: 0.2 });
  return (
    <group>
      <RoundedBox args={[SIZE, SIZE, SIZE]} radius={0.07} smoothness={3} material={mat('#f7f4ec', { rough: 0.35 })} castShadow />
      {pips.map((p, i) => (
        <mesh key={i} position={p.pos} material={p.big ? M.accent() : pipMat}>
          <sphereGeometry args={[p.big ? 0.075 : 0.042, 12, 8]} />
        </mesh>
      ))}
    </group>
  );
}
