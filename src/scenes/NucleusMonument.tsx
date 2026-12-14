import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type * as THREE from 'three';
import { M, mat, PALETTE } from '@/assets/materials/palette';
import { ModelSlot } from '@/assets/loaders/ModelSlot';

// 原子核シティ中央のモニュメント (CHEM_001 原子構造モデルの仮版)。
// 注意: これは模式図。実際の原子核は原子の約10万分の1の大きさで、電子は軌道上の粒ではなく確率的に分布する。

function NucleusFallback() {
  const rings = useRef<THREE.Group>(null);
  const core = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (rings.current) rings.current.children.forEach((r, i) => (r.rotation.z += dt * (0.5 + i * 0.25)));
    if (core.current) core.current.rotation.y += dt * 0.2;
  });
  // 陽子6・中性子6 (炭素12 をイメージ) をフィボナッチ球面に並べる
  const nucleons = useMemo(() => {
    const n = 12;
    return Array.from({ length: n }, (_, i) => {
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = i * 2.399963;
      return { p: [Math.cos(th) * r * 0.42, y * 0.42, Math.sin(th) * r * 0.42] as [number, number, number], proton: i % 2 === 0 };
    });
  }, []);
  const shells = [
    { r: 1.6, tilt: [Math.PI / 2.2, 0, 0], electrons: 2 },
    { r: 2.4, tilt: [Math.PI / 3, 0.7, 0], electrons: 4 },
    { r: 2.4, tilt: [Math.PI / 1.6, -0.7, 0], electrons: 0 },
  ] as const;
  return (
    <group>
      <group ref={core}>
        {nucleons.map((n, i) => (
          <mesh key={i} position={n.p} material={n.proton ? mat(PALETTE.proton, { rough: 0.4, metal: 0.1 }) : mat(PALETTE.neutron, { rough: 0.5 })} castShadow>
            <sphereGeometry args={[0.32, 16, 12]} />
          </mesh>
        ))}
      </group>
      <group ref={rings}>
        {shells.map((s, i) => (
          <group key={i} rotation={s.tilt as unknown as [number, number, number]}>
            <mesh material={mat('#dfe8ef', { metal: 0.5, rough: 0.3 })}>
              <torusGeometry args={[s.r, 0.025, 8, 64]} />
            </mesh>
            {Array.from({ length: s.electrons }, (_, k) => {
              const a = (k / s.electrons) * Math.PI * 2;
              return (
                <mesh key={k} position={[Math.cos(a) * s.r, Math.sin(a) * s.r, 0]}>
                  <sphereGeometry args={[0.12, 12, 8]} />
                  <meshStandardMaterial color={PALETTE.electron} emissive={PALETTE.electron} emissiveIntensity={0.5} />
                </mesh>
              );
            })}
          </group>
        ))}
      </group>
    </group>
  );
}

export function NucleusMonument() {
  const float = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (float.current) float.current.position.y = 3.6 + Math.sin(clock.elapsedTime * 0.8) * 0.15;
  });
  return (
    <group>
      {/* 台座: 段のある円形広場 */}
      <mesh position={[0, 0.12, 0]} material={M.stone()} receiveShadow castShadow>
        <cylinderGeometry args={[2.6, 2.8, 0.24, 24]} />
      </mesh>
      <mesh position={[0, 0.3, 0]} material={M.stoneDark()} receiveShadow castShadow>
        <cylinderGeometry args={[1.6, 1.8, 0.16, 24]} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 2.1, 0.24, Math.sin(a) * 2.1]}>
            <mesh position={[0, 0.6, 0]} material={M.stone()} castShadow>
              <cylinderGeometry args={[0.09, 0.12, 1.2, 8]} />
            </mesh>
            <mesh position={[0, 1.25, 0]} material={M.windowLit()}>
              <sphereGeometry args={[0.1, 10, 8]} />
            </mesh>
          </group>
        );
      })}
      <group ref={float} position={[0, 3.6, 0]}>
        <ModelSlot id="CHEM_001" fallback={<NucleusFallback />} />
      </group>
    </group>
  );
}
