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
    if (float.current) float.current.position.y = 5.4 + Math.sin(clock.elapsedTime * 0.8) * 0.15;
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
      <mesh position={[0, 2.6, 0]}>
        <cylinderGeometry args={[0.18, 0.5, 4.6, 16, 1, true]} />
        <meshBasicMaterial color="#ffe2a8" transparent opacity={0.18} side={2} depthWrite={false} />
      </mesh>
      <CityDecor />
      <group ref={float} position={[0, 5.4, 0]} scale={0.85}>
        <ModelSlot id="CHEM_001" fallback={<NucleusFallback />} />
      </group>
    </group>
  );
}

/** 原子核シティの島の上の小物。マスと橋を避けた位置に置く。
 *  Codex (GPT-6.3-Astra) の DECOR_0xx があればそれを、無ければ簡易形状を表示する */
function CityDecor() {
  const spots: { a: number; r: number; k: string; rot?: number }[] = [
    { a: 45, r: 6.2, k: 'tree' }, { a: 135, r: 6.2, k: 'crystal' }, { a: 225, r: 6.2, k: 'tree' }, { a: 315, r: 6.2, k: 'crystal' },
    { a: 22, r: 6.5, k: 'lamp' }, { a: 112, r: 6.5, k: 'tree' }, { a: 202, r: 6.5, k: 'lamp' }, { a: 292, r: 6.5, k: 'tree' },
    { a: 68, r: 6.4, k: 'bush' }, { a: 158, r: 6.4, k: 'bush' }, { a: 248, r: 6.4, k: 'bush' }, { a: 352, r: 6.6, k: 'bush' },
    // 研究の街らしい小物 (広場の外周、マスと道の間)
    { a: 30, r: 4.1, k: 'DECOR_001' }, { a: 60, r: 4.2, k: 'DECOR_003' }, { a: 120, r: 4.2, k: 'DECOR_004' }, { a: 150, r: 4.1, k: 'DECOR_010' },
    { a: 210, r: 4.1, k: 'DECOR_005' }, { a: 240, r: 4.2, k: 'DECOR_002' }, { a: 338, r: 5.5, k: 'DECOR_011' }, { a: 330, r: 4.1, k: 'DECOR_012' },
  ];
  return (
    <group>
      {spots.map((s, i) => {
        const t = (s.a * Math.PI) / 180;
        const pos: [number, number, number] = [Math.cos(t) * s.r, 0.05, -Math.sin(t) * s.r];
        // 小物の正面 (+Z) は既定のカメラ (南側) に向け、少しだけ角度をばらつかせる
        const face = ((i % 5) - 2) * 0.18;
        if (s.k.startsWith('DECOR_'))
          return (
            <group key={i} position={pos} rotation={[0, face, 0]} scale={1.5}>
              <ModelSlot id={s.k} fallback={null} />
            </group>
          );
        if (s.k === 'tree')
          return (
            <group key={i} position={pos} rotation={[0, i, 0]}>
              {/* DECOR_008 は Tree_A / Tree_B が左右に並ぶので、片方だけ表示して中心に寄せる */}
              <group position={[i % 2 ? -0.38 : 0.38, 0, 0]} scale={1.6}>
                <ModelSlot id="DECOR_008" hide={[i % 2 ? 'Tree_A' : 'Tree_B']} fallback={<PlainTree />} />
              </group>
            </group>
          );
        if (s.k === 'crystal')
          return (
            <group key={i} position={pos} rotation={[0, i, 0]} scale={1.4}>
              <ModelSlot id="DECOR_009" fallback={<PlainCrystal />} />
            </group>
          );
        if (s.k === 'lamp')
          return (
            <group key={i} position={pos}>
              <ModelSlot id="DECOR_007" fallback={<PlainLamp />} />
            </group>
          );
        return (
          <mesh key={i} position={[pos[0], 0.18, pos[2]]} scale={[1, 0.6, 1]} material={mat('#86b47f', { rough: 1, flat: true })} castShadow>
            <icosahedronGeometry args={[0.3, 0]} />
          </mesh>
        );
      })}
    </group>
  );
}

function PlainTree() {
  return (
    <group scale={0.62}>
      <mesh position={[0, 0.3, 0]} material={M.copper()}>
        <cylinderGeometry args={[0.06, 0.09, 0.6, 6]} />
      </mesh>
      <mesh position={[0, 0.85, 0]} material={mat('#79a874', { rough: 1, flat: true })} castShadow>
        <icosahedronGeometry args={[0.45, 0]} />
      </mesh>
      <mesh position={[0.15, 1.2, 0.05]} material={mat('#8fb98b', { rough: 1, flat: true })} castShadow>
        <icosahedronGeometry args={[0.3, 0]} />
      </mesh>
    </group>
  );
}

function PlainCrystal() {
  return (
    <group>
      {[0, 1, 2].map((j) => (
        <mesh key={j} position={[(j - 1) * 0.22, 0.3 + j * 0.05, (j % 2) * 0.15]} rotation={[0.2 * (j - 1), j, 0.25 * (j - 1)]} scale={[0.14, 0.4 - j * 0.06, 0.14]} material={j % 2 ? M.crystalLilac() : M.crystal()} castShadow>
          <octahedronGeometry args={[1, 0]} />
        </mesh>
      ))}
    </group>
  );
}

function PlainLamp() {
  return (
    <group>
      <mesh position={[0, 0.5, 0]} material={M.metal()}>
        <cylinderGeometry args={[0.03, 0.04, 1, 6]} />
      </mesh>
      <mesh position={[0, 1.05, 0]} material={M.windowLit()}>
        <sphereGeometry args={[0.1, 10, 8]} />
      </mesh>
    </group>
  );
}
