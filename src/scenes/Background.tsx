import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mat, PALETTE } from '@/assets/materials/palette';
import type { Quality } from '@/stores/settingsStore';

// 背景: グラデーションの空、遠景に浮かぶ原子・分子、ただよう微粒子。

const skyVert = /* glsl */ `
varying vec3 vPos;
void main() {
  vPos = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}`;
const skyFrag = /* glsl */ `
uniform vec3 top;
uniform vec3 horizon;
uniform vec3 bottom;
varying vec3 vPos;
void main() {
  float h = normalize(vPos).y;
  vec3 c = h > 0.0 ? mix(horizon, top, pow(h, 0.7)) : mix(horizon, bottom, pow(-h, 0.6));
  gl_FragColor = vec4(c, 1.0);
}`;

function Sky() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVert,
        fragmentShader: skyFrag,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          top: { value: new THREE.Color('#7fa6c4') },
          horizon: { value: new THREE.Color('#dbe8ee') },
          bottom: { value: new THREE.Color('#a9bccb') },
        },
      }),
    [],
  );
  return (
    <mesh material={material} renderOrder={-1}>
      <sphereGeometry args={[300, 32, 16]} />
    </mesh>
  );
}

/** 遠景の原子 (原子核 + 軌道リング) */
function DistantAtom({ position, scale, speed }: { position: [number, number, number]; scale: number; speed: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.rotation.y += dt * speed;
    ref.current.rotation.x += dt * speed * 0.3;
  });
  return (
    <group position={position} scale={scale}>
      <group ref={ref}>
        <mesh material={mat(PALETTE.proton, { rough: 0.5 })}>
          <icosahedronGeometry args={[0.8, 1]} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation={[i * 1.05, i * 0.6, 0]} material={mat('#ffffff', { opacity: 0.5, rough: 0.6 })}>
            <torusGeometry args={[2.4, 0.06, 6, 48]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** 遠景の分子 (水分子の形: 正確な角度 104.5°) */
function DistantWater({ position, scale }: { position: [number, number, number]; scale: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.15;
  });
  const half = ((104.5 / 2) * Math.PI) / 180;
  return (
    <group position={position} scale={scale}>
      <group ref={ref}>
        <mesh material={mat('#e57373', { rough: 0.5 })}>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[Math.sin(half) * s * 1.5, -Math.cos(half) * 1.5, 0]} material={mat('#f4f4f4', { rough: 0.5 })}>
            <sphereGeometry args={[0.65, 16, 12]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

let dot: THREE.Texture | null = null;
/** 丸い粒子用のテクスチャ (外部画像を使わず生成) */
function dotTexture(): THREE.Texture {
  if (dot) return dot;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 32, 32);
  dot = new THREE.CanvasTexture(c);
  return dot;
}

function Motes({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // カメラの近くに来ると大きな四角に見えるので、盤面から離れた外周だけに置く
      const r = 38 + Math.random() * 50;
      const a = Math.random() * Math.PI * 2;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = -6 + Math.random() * 22;
      arr[i * 3 + 2] = Math.sin(a) * r;
    }
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, [count]);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.01;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color="#ffffff" size={0.35} map={dotTexture()} alphaTest={0.05} transparent opacity={0.75} sizeAttenuation depthWrite={false} />
    </points>
  );
}

export function Background({ quality }: { quality: Quality }) {
  return (
    <group>
      <Sky />
      <DistantAtom position={[-55, 18, -60]} scale={2.2} speed={0.12} />
      <DistantAtom position={[60, 10, -45]} scale={1.4} speed={0.2} />
      <DistantAtom position={[40, 22, 70]} scale={1.8} speed={0.1} />
      <DistantWater position={[-60, 6, 45]} scale={1.6} />
      <DistantWater position={[10, 28, -75]} scale={1.2} />
      {quality !== 'low' && <Motes count={quality === 'high' ? 600 : 250} />}
    </group>
  );
}
