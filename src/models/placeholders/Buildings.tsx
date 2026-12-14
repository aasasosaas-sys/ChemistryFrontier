import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import type * as THREE from 'three';
import { M, mat } from '@/assets/materials/palette';

// 研究施設の仮モデル (プロシージャル)。Codex の GLB が届くまでの代替。
// 仕様 (ASSET_SPEC.md): 原点は底面中央、正面 +Z、施設レベル1〜5で累積的に外観が変化。
// 単純な立方体の羅列にならないよう、面取り・基壇・窓・パイプ・屋上設備を組み合わせる。

interface Props {
  level: number;
  ownerColor?: string;
}

/** 石の基壇 (全施設共通) */
function Plinth({ w = 1.9, d = 1.9 }: { w?: number; d?: number }) {
  return (
    <group>
      <RoundedBox args={[w, 0.18, d]} radius={0.06} smoothness={2} position={[0, 0.09, 0]} material={M.stone()} castShadow receiveShadow />
      <RoundedBox args={[w * 0.6, 0.06, 0.3]} radius={0.02} smoothness={2} position={[0, 0.03, d / 2 + 0.1]} material={M.stoneDark()} receiveShadow />
    </group>
  );
}

/** 窓の列 */
function Windows({ y, z, count, spacing = 0.22, lit = true }: { y: number; z: number; count: number; spacing?: number; lit?: boolean }) {
  return (
    <group>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} position={[(i - (count - 1) / 2) * spacing, y, z]} material={lit ? M.windowLit() : M.glass()}>
          <boxGeometry args={[0.12, 0.16, 0.02]} />
        </mesh>
      ))}
    </group>
  );
}

/** 所有者の旗 (レベル5) */
function Flag({ color, position }: { color: string; position: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = Math.sin(clock.elapsedTime * 2) * 0.25;
  });
  return (
    <group position={position}>
      <mesh material={M.metal()} position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.7, 6]} />
      </mesh>
      <mesh ref={ref} material={mat(color, { rough: 0.7 })} position={[0.12, 0.6, 0]}>
        <boxGeometry args={[0.24, 0.14, 0.01]} />
      </mesh>
    </group>
  );
}

/** 回転する装置 (レベル5の象徴) */
function SpinRing({ y, r = 0.35, color = '#f0b35a' }: { y: number; r?: number; color?: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.8;
  });
  return (
    <group ref={ref} position={[0, y, 0]}>
      <mesh rotation={[Math.PI / 2.4, 0, 0]} material={mat(color, { metal: 0.6, rough: 0.35 })}>
        <torusGeometry args={[r, 0.025, 8, 32]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2.4, 0, 0]} material={M.metal()}>
        <torusGeometry args={[r * 0.8, 0.02, 8, 32]} />
      </mesh>
    </group>
  );
}

function Pipe({ from, to, r = 0.035 }: { from: [number, number, number]; to: [number, number, number]; r?: number }) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const len = Math.hypot(dx, dy, dz);
  const mid: [number, number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
  // Y軸方向の円柱を (dx,dy,dz) の向きへ回す
  const yaw = Math.atan2(dx, dz);
  const pitch = Math.acos(dy / len);
  return (
    <mesh position={mid} rotation={[pitch, yaw, 0, 'YXZ']} material={M.copper()} castShadow>
      <cylinderGeometry args={[r, r, len, 8]} />
    </mesh>
  );
}

/** レベルに応じて子要素を出し分ける */
function Lv({ need, level, children }: { need: number; level: number; children: ReactNode }) {
  return level >= need ? <>{children}</> : null;
}

// ---------------------------------------------------------------
// 基礎研究所 (BUILDING_001)
// ---------------------------------------------------------------
export function BasicLab({ level, ownerColor = '#ffffff' }: Props) {
  return (
    <group>
      <Plinth />
      {/* LV1: 銅屋根の事務棟 + ガラスの実験温室 */}
      <RoundedBox args={[0.8, 0.6, 0.7]} radius={0.05} smoothness={2} position={[-0.38, 0.48, -0.1]} material={M.stone()} castShadow />
      <mesh position={[-0.38, 0.92, -0.1]} rotation={[0, 0, 0]} material={M.copper()} castShadow>
        <cylinderGeometry args={[0.001, 0.56, 0.3, 4, 1]} />
      </mesh>
      <Windows y={0.55} z={0.26} count={3} />
      <group position={[0.42, 0.18, 0.05]}>
        <mesh position={[0, 0.25, 0]} material={M.glass()}>
          <boxGeometry args={[0.6, 0.5, 0.8]} />
        </mesh>
        <mesh position={[0, 0.5, 0]} rotation={[0, 0, Math.PI / 2]} material={M.glass()}>
          <cylinderGeometry args={[0.3, 0.3, 0.6, 12, 1, false, 0, Math.PI]} />
        </mesh>
        {[-0.3, 0.3].map((x) => (
          <mesh key={x} position={[x, 0.25, 0]} material={M.metal()}>
            <boxGeometry args={[0.03, 0.5, 0.82]} />
          </mesh>
        ))}
        <mesh position={[0, 0.12, 0]} material={M.moss()}>
          <boxGeometry args={[0.5, 0.12, 0.7]} />
        </mesh>
      </group>
      <mesh position={[-0.7, 0.75, -0.35]} material={M.metal()} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 0.6, 8]} />
      </mesh>
      <Lv need={2} level={level}>
        <RoundedBox args={[0.5, 0.4, 0.5]} radius={0.04} smoothness={2} position={[-0.45, 0.38, 0.6]} material={M.stone()} castShadow />
        <Windows y={0.42} z={0.86} count={2} />
      </Lv>
      <Lv need={3} level={level}>
        <mesh position={[-0.38, 1.12, -0.1]} material={M.glass()}>
          <sphereGeometry args={[0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      </Lv>
      <Lv need={4} level={level}>
        <mesh position={[0.65, 1.0, -0.55]} material={M.metal()} castShadow>
          <cylinderGeometry args={[0.025, 0.04, 1.2, 6]} />
        </mesh>
        <mesh position={[0.65, 1.62, -0.55]} rotation={[0.6, 0, 0]} material={M.metal()}>
          <cylinderGeometry args={[0.16, 0.02, 0.08, 16]} />
        </mesh>
      </Lv>
      <Lv need={5} level={level}>
        <SpinRing y={1.55} />
        <Flag color={ownerColor} position={[0.8, 0.18, 0.75]} />
      </Lv>
    </group>
  );
}

// ---------------------------------------------------------------
// 元素分析センター (BUILDING_002)
// ---------------------------------------------------------------
export function ElementCenter({ level, ownerColor = '#ffffff' }: Props) {
  return (
    <group>
      <Plinth />
      <mesh position={[0, 0.5, 0]} material={M.stone()} castShadow>
        <cylinderGeometry args={[0.7, 0.75, 0.65, 16]} />
      </mesh>
      <mesh position={[0, 0.84, 0]} material={M.copper()} castShadow>
        <cylinderGeometry args={[0.74, 0.74, 0.05, 16]} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        return (
          <mesh key={i} position={[Math.sin(a) * 0.71, 0.52, Math.cos(a) * 0.71]} rotation={[0, a, 0]} material={M.windowLit()}>
            <boxGeometry args={[0.16, 0.24, 0.02]} />
          </mesh>
        );
      })}
      {/* 分光器: レンズ筒とプリズム */}
      <mesh position={[-0.15, 1.02, 0]} rotation={[0, 0, Math.PI / 2]} material={M.metal()} castShadow>
        <cylinderGeometry args={[0.09, 0.12, 0.6, 12]} />
      </mesh>
      <mesh position={[0.25, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.crystal()} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.18, 3]} />
      </mesh>
      <Lv need={2} level={level}>
        <RoundedBox args={[0.45, 0.35, 0.45]} radius={0.04} smoothness={2} position={[0.62, 0.36, 0.55]} material={M.stone()} castShadow />
        <Pipe from={[0.4, 0.5, 0.4]} to={[0.62, 0.5, 0.55]} />
      </Lv>
      <Lv need={3} level={level}>
        <mesh position={[0, 0.9, 0]} material={M.glass()}>
          <torusGeometry args={[0.55, 0.06, 8, 24]} />
        </mesh>
      </Lv>
      <Lv need={4} level={level}>
        <group position={[-0.55, 0.86, -0.4]}>
          <mesh position={[0, 0.25, 0]} material={M.metal()}>
            <cylinderGeometry args={[0.03, 0.03, 0.5, 6]} />
          </mesh>
          <mesh position={[0, 0.55, 0]} rotation={[0.9, 0, 0]} material={M.metal()}>
            <sphereGeometry args={[0.22, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3]} />
          </mesh>
        </group>
      </Lv>
      <Lv need={5} level={level}>
        <SpinRing y={1.5} r={0.4} color="#7fd3c8" />
        <Flag color={ownerColor} position={[0.8, 0.18, -0.75]} />
      </Lv>
    </group>
  );
}

// ---------------------------------------------------------------
// 製鉄所 = 化学工場 (BUILDING_003)
// ---------------------------------------------------------------
export function SteelMill({ level, ownerColor = '#ffffff' }: Props) {
  const smoke = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!smoke.current) return;
    smoke.current.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.35 + i / 3) % 1;
      c.position.y = 1.65 + t * 0.7;
      c.scale.setScalar(0.08 + t * 0.14);
      ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity = 0.5 * (1 - t);
    });
  });
  return (
    <group>
      <Plinth w={2.1} d={2.0} />
      {/* 高炉 */}
      <mesh position={[-0.35, 0.65, -0.1]} material={M.stoneDark()} castShadow>
        <cylinderGeometry args={[0.32, 0.42, 0.95, 12]} />
      </mesh>
      <mesh position={[-0.35, 1.22, -0.1]} material={M.metal()} castShadow>
        <cylinderGeometry args={[0.16, 0.3, 0.25, 12]} />
      </mesh>
      <mesh position={[-0.35, 0.45, 0.32]} material={mat('#ff9a4a', { emissive: '#ff7a2a', emissiveIntensity: 0.7 })}>
        <boxGeometry args={[0.18, 0.14, 0.02]} />
      </mesh>
      {/* 煙突 */}
      <mesh position={[0.45, 0.9, -0.5]} material={M.stone()} castShadow>
        <cylinderGeometry args={[0.09, 0.12, 1.45, 10]} />
      </mesh>
      <mesh position={[0.45, 1.58, -0.5]} material={M.copper()}>
        <cylinderGeometry args={[0.11, 0.11, 0.06, 10]} />
      </mesh>
      <group ref={smoke} position={[0.45, 0, -0.5]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[1, 8, 6]} />
            {/* 煙は個別に透明度を変えるので共有マテリアルを使わない */}
            <meshStandardMaterial color="#f2f2f2" transparent opacity={0.4} roughness={1} depthWrite={false} />
          </mesh>
        ))}
      </group>
      {/* ベルトコンベアと貯蔵タンク */}
      <mesh position={[0.25, 0.32, 0.45]} rotation={[0, 0, -0.25]} material={M.metal()} castShadow>
        <boxGeometry args={[0.9, 0.05, 0.22]} />
      </mesh>
      <mesh position={[0.6, 0.45, 0.25]} material={M.metal()} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.5, 12]} />
      </mesh>
      <mesh position={[0.6, 0.72, 0.25]} material={M.metal()}>
        <sphereGeometry args={[0.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <Pipe from={[-0.1, 0.8, -0.1]} to={[0.6, 0.6, 0.25]} />
      <Lv need={2} level={level}>
        <mesh position={[0.05, 0.9, -0.62]} material={M.stone()} castShadow>
          <cylinderGeometry args={[0.08, 0.1, 1.25, 10]} />
        </mesh>
      </Lv>
      <Lv need={3} level={level}>
        <mesh position={[-0.75, 0.42, 0.55]} material={M.metal()} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 0.45, 12]} />
        </mesh>
        <Pipe from={[-0.75, 0.55, 0.55]} to={[-0.35, 0.7, 0.2]} />
      </Lv>
      <Lv need={4} level={level}>
        <RoundedBox args={[0.6, 0.4, 0.45]} radius={0.04} smoothness={2} position={[-0.6, 0.38, -0.65]} material={M.stone()} castShadow />
        <Windows y={0.4} z={-0.42} count={2} />
      </Lv>
      <Lv need={5} level={level}>
        <SpinRing y={1.55} r={0.3} />
        <Flag color={ownerColor} position={[0.9, 0.18, 0.8]} />
      </Lv>
    </group>
  );
}

// ---------------------------------------------------------------
// 電池研究所 (BUILDING_004)
// ---------------------------------------------------------------
export function BatteryLab({ level, ownerColor = '#ffffff' }: Props) {
  return (
    <group>
      <Plinth />
      <RoundedBox args={[1.2, 0.55, 0.8]} radius={0.05} smoothness={2} position={[0, 0.45, -0.25]} material={M.stone()} castShadow />
      <Windows y={0.5} z={0.16} count={4} />
      {/* 巨大な電池セル */}
      {[-0.45, 0, 0.45].map((x, i) => (
        <group key={x} position={[x, 0.18, 0.5]}>
          <mesh position={[0, 0.25, 0]} material={mat(i === 1 ? '#5fb3a1' : '#6b8fd6', { rough: 0.5, metal: 0.2 })} castShadow>
            <cylinderGeometry args={[0.13, 0.13, 0.5, 14]} />
          </mesh>
          <mesh position={[0, 0.53, 0]} material={M.copper()}>
            <cylinderGeometry args={[0.05, 0.05, 0.06, 8]} />
          </mesh>
        </group>
      ))}
      <Lv need={2} level={level}>
        <Pipe from={[-0.45, 0.74, 0.5]} to={[0.45, 0.74, 0.5]} r={0.02} />
      </Lv>
      <Lv need={3} level={level}>
        <mesh position={[0, 0.85, -0.25]} material={M.glass()}>
          <cylinderGeometry args={[0.35, 0.35, 0.25, 16]} />
        </mesh>
      </Lv>
      <Lv need={4} level={level}>
        <mesh position={[-0.6, 1.0, -0.5]} material={M.metal()}>
          <cylinderGeometry args={[0.03, 0.05, 1.0, 6]} />
        </mesh>
      </Lv>
      <Lv need={5} level={level}>
        <SpinRing y={1.3} r={0.3} color="#8fd0ff" />
        <Flag color={ownerColor} position={[0.8, 0.18, -0.75]} />
      </Lv>
    </group>
  );
}

// ---------------------------------------------------------------
// 結晶研究所 (BUILDING_005)
// ---------------------------------------------------------------
export function CrystalLab({ level, ownerColor = '#ffffff' }: Props) {
  return (
    <group>
      <Plinth />
      <mesh position={[0, 0.45, 0]} material={M.stone()} castShadow>
        <cylinderGeometry args={[0.65, 0.7, 0.55, 6]} />
      </mesh>
      <Windows y={0.48} z={0.6} count={2} spacing={0.3} />
      {[[0, 0.95, 0, 0.32], [0.25, 0.85, 0.15, 0.2], [-0.22, 0.85, -0.12, 0.22]].map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} scale={[s, s * 1.8, s]} rotation={[0, i, 0.15 * (i - 1)]} material={i === 0 ? M.crystal() : M.crystalLilac()} castShadow>
          <octahedronGeometry args={[1, 0]} />
        </mesh>
      ))}
      <Lv need={2} level={level}>
        <mesh position={[0.65, 0.35, 0.55]} material={M.stone()} castShadow>
          <cylinderGeometry args={[0.22, 0.25, 0.35, 6]} />
        </mesh>
      </Lv>
      <Lv need={3} level={level}>
        <mesh position={[0, 1.0, 0]} material={M.glass()}>
          <sphereGeometry args={[0.55, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      </Lv>
      <Lv need={4} level={level}>
        <mesh position={[-0.65, 0.5, 0.5]} scale={[0.12, 0.3, 0.12]} material={M.crystal()}>
          <octahedronGeometry args={[1, 0]} />
        </mesh>
      </Lv>
      <Lv need={5} level={level}>
        <SpinRing y={1.75} r={0.35} color="#b9a3e8" />
        <Flag color={ownerColor} position={[0.8, 0.18, -0.75]} />
      </Lv>
    </group>
  );
}

// ---------------------------------------------------------------
// 同位体研究所 (BUILDING_006): 質量の違う「双子の塔」
// ---------------------------------------------------------------
export function IsotopeLab({ level, ownerColor = '#ffffff' }: Props) {
  return (
    <group>
      <Plinth />
      {[-0.35, 0.35].map((x, i) => (
        <group key={x} position={[x, 0.18, 0]}>
          <mesh position={[0, 0.45 + i * 0.08, 0]} material={M.stone()} castShadow>
            <cylinderGeometry args={[0.26, 0.3, 0.9 + i * 0.16, 12]} />
          </mesh>
          <mesh position={[0, 0.95 + i * 0.16, 0]} material={M.copper()} castShadow>
            <coneGeometry args={[0.3, 0.3, 12]} />
          </mesh>
          <Windows y={0.6} z={0.27} count={1} />
        </group>
      ))}
      <mesh position={[0, 0.85, 0]} material={M.metal()}>
        <boxGeometry args={[0.5, 0.06, 0.12]} />
      </mesh>
      <Lv need={2} level={level}>
        <RoundedBox args={[0.9, 0.3, 0.35]} radius={0.04} smoothness={2} position={[0, 0.33, 0.6]} material={M.stone()} castShadow />
      </Lv>
      <Lv need={3} level={level}>
        <mesh position={[0, 1.15, 0]} material={M.glass()}>
          <torusGeometry args={[0.45, 0.04, 8, 24]} />
        </mesh>
      </Lv>
      <Lv need={4} level={level}>
        <Pipe from={[-0.35, 0.4, 0.3]} to={[0.35, 0.4, 0.3]} />
      </Lv>
      <Lv need={5} level={level}>
        <SpinRing y={1.7} r={0.3} />
        <Flag color={ownerColor} position={[0.8, 0.18, -0.75]} />
      </Lv>
    </group>
  );
}

/** 未購入の施設マスに置く工事予定地 */
export function ConstructionSite() {
  return (
    <group>
      <mesh position={[0, 0.04, 0]} material={M.stoneDark()} receiveShadow>
        <cylinderGeometry args={[0.75, 0.8, 0.08, 6]} />
      </mesh>
      {[-0.5, 0.5].map((x) =>
        [-0.5, 0.5].map((z) => (
          <mesh key={`${x}${z}`} position={[x * 0.9, 0.25, z * 0.9]} material={mat('#e2b23e', { rough: 0.7 })} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.42, 6]} />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.45, 0]} material={mat('#e2b23e', { rough: 0.7 })}>
        <torusGeometry args={[0.64, 0.012, 4, 6]} />
      </mesh>
    </group>
  );
}

export const BUILDING_BY_FACILITY: Record<string, (p: Props) => ReactNode> = {
  'basic-lab': BasicLab,
  'element-center': ElementCenter,
  'steel-mill': SteelMill,
  'battery-lab': BatteryLab,
  'crystal-lab': CrystalLab,
  'isotope-lab': IsotopeLab,
};
