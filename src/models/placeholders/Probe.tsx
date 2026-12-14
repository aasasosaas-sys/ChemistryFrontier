import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type * as THREE from 'three';
import { M, mat } from '@/assets/materials/palette';

// 研究探査機の仮モデル (VEHICLE_001)。原点は接地点、正面 +Z。
// 卵形のボディ + ガラスのキャノピー + 左右のホバーリング + 背面の採取アーム。

export function Probe({ color, moving = false, active = false }: { color: string; moving?: boolean; active?: boolean }) {
  const body = useRef<THREE.Group>(null);
  const thrust = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (body.current) {
      body.current.position.y = 0.32 + Math.sin(t * (moving ? 9 : 2.2)) * (moving ? 0.015 : 0.035);
      body.current.rotation.z = Math.sin(t * 1.3) * 0.03;
    }
    if (thrust.current) thrust.current.scale.setScalar(moving ? 1 + Math.sin(t * 30) * 0.15 : 0.001);
  });
  const band = mat(color, { rough: 0.45, metal: 0.25 });
  return (
    <group>
      {/* 接地影の代わりの柔らかい円 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.18} depthWrite={false} />
      </mesh>
      {active && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.5, 0.58, 32]} />
          <meshBasicMaterial color={color} transparent opacity={0.85} depthWrite={false} />
        </mesh>
      )}
      <group ref={body} position={[0, 0.32, 0]}>
        {/* ボディ */}
        <mesh scale={[0.34, 0.26, 0.44]} material={mat('#f4f1ea', { rough: 0.45, metal: 0.1 })} castShadow>
          <sphereGeometry args={[1, 20, 14]} />
        </mesh>
        {/* プレイヤー色の帯 */}
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.3, 1]} material={band}>
          <torusGeometry args={[0.33, 0.035, 8, 28]} />
        </mesh>
        {/* キャノピー */}
        <mesh position={[0, 0.12, 0.12]} scale={[0.2, 0.16, 0.22]} material={M.glass()}>
          <sphereGeometry args={[1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <mesh position={[0, 0.13, 0.12]} material={M.windowLit()}>
          <sphereGeometry args={[0.04, 8, 6]} />
        </mesh>
        {/* ホバーリング */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.4, -0.08, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={M.metal()} castShadow>
              <torusGeometry args={[0.12, 0.03, 8, 20]} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={band}>
              <circleGeometry args={[0.09, 16]} />
            </mesh>
          </group>
        ))}
        {/* アンテナ */}
        <mesh position={[-0.12, 0.3, -0.15]} rotation={[-0.3, 0, 0.2]} material={M.metal()}>
          <cylinderGeometry args={[0.008, 0.008, 0.25, 4]} />
        </mesh>
        <mesh position={[-0.15, 0.42, -0.19]} material={band}>
          <sphereGeometry args={[0.025, 8, 6]} />
        </mesh>
        {/* 採取アーム */}
        <mesh position={[0.1, -0.05, -0.42]} rotation={[0.8, 0, 0]} material={M.copper()}>
          <cylinderGeometry args={[0.02, 0.02, 0.22, 6]} />
        </mesh>
        {/* スラスターの炎 (移動中のみ) */}
        <group ref={thrust} position={[0, -0.02, -0.45]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.07, 0.2, 10]} />
            <meshBasicMaterial color="#9fdcff" transparent opacity={0.75} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
