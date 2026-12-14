import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type * as THREE from 'three';
import type { TileType } from '@/types/game';
import { M, mat } from '@/assets/materials/palette';

// マスの上に載るエンブレム (種類ごとに形を変える: 色だけに頼らない区別)。
// 絵文字は使わず、立体の小物で表現する。

export function TileEmblem({ type, color }: { type: TileType; color: string }) {
  const spin = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (spin.current) spin.current.rotation.y += dt * 0.6;
  });
  const c = mat(color, { rough: 0.5, metal: 0.2 });
  switch (type) {
    case 'element':
      return (
        <group ref={spin} position={[0, 0.42, 0]}>
          <mesh material={c} castShadow>
            <sphereGeometry args={[0.1, 12, 8]} />
          </mesh>
          <mesh rotation={[Math.PI / 2.5, 0, 0]} material={M.metal()}>
            <torusGeometry args={[0.24, 0.012, 6, 28]} />
          </mesh>
          <mesh rotation={[-Math.PI / 2.5, 0.6, 0]} material={M.metal()}>
            <torusGeometry args={[0.24, 0.012, 6, 28]} />
          </mesh>
        </group>
      );
    case 'funds':
      return (
        <group position={[0, 0.2, 0]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[i === 2 ? 0.08 : 0, 0.05 + i * 0.07, i === 2 ? 0.05 : 0]} rotation={[0, 0, i === 2 ? 0.2 : 0]} material={mat('#e2b23e', { metal: 0.7, rough: 0.35 })} castShadow>
              <cylinderGeometry args={[0.16, 0.16, 0.05, 18]} />
            </mesh>
          ))}
        </group>
      );
    case 'research':
      return (
        <group position={[0, 0.2, 0]}>
          <mesh position={[0, 0.13, 0]} material={M.glass()}>
            <sphereGeometry args={[0.15, 14, 10]} />
          </mesh>
          <mesh position={[0, 0.1, 0]} material={c}>
            <sphereGeometry args={[0.12, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          </mesh>
          <mesh position={[0, 0.33, 0]} material={M.glass()}>
            <cylinderGeometry args={[0.04, 0.05, 0.16, 10]} />
          </mesh>
        </group>
      );
    case 'card':
      return (
        <group position={[0, 0.22, 0]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[(i - 1) * 0.06, 0.13, (i - 1) * 0.02]} rotation={[-0.2, 0, (i - 1) * 0.25]} material={i === 1 ? c : M.stone()} castShadow>
              <boxGeometry args={[0.2, 0.28, 0.02]} />
            </mesh>
          ))}
        </group>
      );
    case 'quiz':
      // 開いた本
      return (
        <group position={[0, 0.25, 0]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.12, 0.04, 0]} rotation={[0, 0, -s * 0.25]} material={M.stone()} castShadow>
              <boxGeometry args={[0.24, 0.02, 0.3]} />
            </mesh>
          ))}
          <mesh position={[0, 0.0, 0]} material={c}>
            <boxGeometry args={[0.5, 0.03, 0.33]} />
          </mesh>
        </group>
      );
    case 'event':
      return (
        <group ref={spin} position={[0, 0.45, 0]}>
          <mesh scale={[0.12, 0.2, 0.12]} material={c} castShadow>
            <octahedronGeometry args={[1, 0]} />
          </mesh>
        </group>
      );
    case 'synth':
      // 2つのフラスコ
      return (
        <group position={[0, 0.22, 0]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.13, 0, 0]}>
              <mesh position={[0, 0.1, 0]} material={M.glass()}>
                <coneGeometry args={[0.1, 0.2, 12]} />
              </mesh>
              <mesh position={[0, 0.05, 0]} material={s < 0 ? c : mat('#6b8fd6', { rough: 0.4 })}>
                <coneGeometry args={[0.075, 0.1, 12]} />
              </mesh>
            </group>
          ))}
        </group>
      );
    case 'shop':
      return (
        <group position={[0, 0.22, 0]}>
          <mesh position={[0, 0.1, 0]} material={M.copper()} castShadow>
            <boxGeometry args={[0.3, 0.2, 0.24]} />
          </mesh>
          <mesh position={[0, 0.25, 0]} rotation={[0, 0, Math.PI / 2]} material={c}>
            <cylinderGeometry args={[0.13, 0.13, 0.32, 3, 1, false, 0, Math.PI]} />
          </mesh>
        </group>
      );
    case 'warp':
      return (
        <group ref={spin} position={[0, 0.55, 0]}>
          <mesh material={c}>
            <torusGeometry args={[0.28, 0.035, 8, 32]} />
          </mesh>
          <mesh>
            <circleGeometry args={[0.25, 24]} />
            <meshBasicMaterial color={color} transparent opacity={0.25} side={2} depthWrite={false} />
          </mesh>
        </group>
      );
    case 'scientist':
      // 胸像
      return (
        <group position={[0, 0.2, 0]}>
          <mesh position={[0, 0.06, 0]} material={M.stone()}>
            <cylinderGeometry args={[0.12, 0.14, 0.12, 8]} />
          </mesh>
          <mesh position={[0, 0.2, 0]} scale={[1, 0.7, 0.8]} material={c} castShadow>
            <sphereGeometry args={[0.13, 12, 8]} />
          </mesh>
          <mesh position={[0, 0.36, 0]} material={c} castShadow>
            <sphereGeometry args={[0.09, 12, 8]} />
          </mesh>
        </group>
      );
    case 'start':
      return (
        <group ref={spin} position={[0, 0.45, 0]}>
          {[[0, 0, 0], [0.08, 0.05, 0], [-0.06, 0.06, 0.05], [0.02, -0.06, 0.07], [-0.04, -0.03, -0.07]].map((p, i) => (
            <mesh key={i} position={p as [number, number, number]} material={i % 2 ? mat('#a8b0b8') : c}>
              <sphereGeometry args={[0.07, 10, 8]} />
            </mesh>
          ))}
        </group>
      );
    case 'facility':
      return null; // 施設マスは建物 or 工事予定地を表示する
  }
}
