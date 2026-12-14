import { useMemo } from 'react';
import * as THREE from 'three';
import { M } from '@/assets/materials/palette';

// 浮遊する研究島の岩盤。シードでわずかに形を変え、同じ形の量産感を避ける。
// ローポリの面を活かすため flatShading。

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function useRockGeometry(radius: number, depth: number, seed: number): THREE.BufferGeometry {
  return useMemo(() => {
    const rnd = seeded(seed + 7);
    // 下に向かって尖る円錐を基本に、頂点をランダムにずらす
    const g = new THREE.ConeGeometry(radius, depth, 9, 3, false);
    g.rotateX(Math.PI); // 先端を下に
    g.translate(0, -depth / 2, 0);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y > -0.01) continue; // 上面は平らに保つ
      const k = 1 + (rnd() - 0.5) * 0.35;
      pos.setX(i, pos.getX(i) * k);
      pos.setZ(i, pos.getZ(i) * k);
      pos.setY(i, y * (1 + (rnd() - 0.5) * 0.2));
    }
    g.computeVertexNormals();
    return g;
  }, [radius, depth, seed]);
}

/** 1マス分の小島 (上面は y=0) */
export function Islet({ radius = 1.45, depth = 2.2, seed = 1, crystals = 0 }: { radius?: number; depth?: number; seed?: number; crystals?: number }) {
  const rock = useRockGeometry(radius, depth, seed);
  const rnd = useMemo(() => seeded(seed * 31 + 3), [seed]);
  const shards = useMemo(
    () =>
      Array.from({ length: crystals }, () => ({
        a: rnd() * Math.PI * 2,
        r: radius * (0.55 + rnd() * 0.25),
        y: -depth * (0.25 + rnd() * 0.3),
        s: 0.12 + rnd() * 0.12,
        tilt: (rnd() - 0.5) * 0.9,
      })),
    [crystals, radius, depth, rnd],
  );
  return (
    <group>
      <mesh geometry={rock} material={M.rock()} castShadow receiveShadow />
      <mesh position={[0, 0.02, 0]} material={M.moss()} receiveShadow>
        <cylinderGeometry args={[radius * 1.01, radius * 0.97, 0.08, 9]} />
      </mesh>
      {shards.map((c, i) => (
        <mesh
          key={i}
          position={[Math.cos(c.a) * c.r, c.y, Math.sin(c.a) * c.r]}
          rotation={[c.tilt, c.a, Math.PI + c.tilt]}
          scale={[c.s, c.s * 2.4, c.s]}
          material={i % 2 ? M.crystal() : M.crystalLilac()}
          castShadow
        >
          <octahedronGeometry args={[1, 0]} />
        </mesh>
      ))}
    </group>
  );
}
