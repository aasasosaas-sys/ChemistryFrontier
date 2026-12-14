import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getMap } from '@/game/maps';
import { getTile } from '@/game/movement';
import { useGame } from '@/stores/gameStore';
import { useSettings } from '@/stores/settingsStore';
import { Background } from './Background';
import { World } from './World';
import { DestinationMarker, DiceLayer, MoveOptions, Players } from './Pieces';
import { live, padTop } from './sceneShared';

// 3D キャンバス。タイトル画面では「デモ表示」(自動回転)、ゲーム中は盤面。

const DEFAULT_OFFSET = new THREE.Vector3(0, 13, 15);
const OVERVIEW_POS = new THREE.Vector3(0, 52, 46);

function CameraRig({ attract }: { attract: boolean }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const mode = useGame((s) => s.cameraMode);
  const resetToken = useGame((s) => s.cameraResetToken);
  const game = useGame((s) => s.game);
  const reduce = useSettings((s) => s.reduceMotion);
  // 追従: 手番交代や移動中だけターゲットを寄せる (それ以外は自由にパンできる)
  const followUntil = useRef(0);
  const flyTo = useRef<THREE.Vector3 | null>(null);
  const focusKey = game ? `${game.current}-${game.turn}-${game.phase === 'moving'}` : '';

  useEffect(() => {
    followUntil.current = performance.now() + 1400;
  }, [focusKey]);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    if (mode === 'overview') {
      flyTo.current = OVERVIEW_POS.clone();
      c.target.set(0, 0, 0);
    }
  }, [mode]);

  useEffect(() => {
    const c = controls.current;
    if (!c || resetToken === 0) return;
    const p = game ? padTop(getTile(getMap(game.mapId), game.players[game.current].position)) : new THREE.Vector3();
    c.target.copy(p);
    flyTo.current = p.clone().add(DEFAULT_OFFSET);
    followUntil.current = performance.now() + 800;
  }, [resetToken, game]);

  // タイトル画面からゲームに入ったら、現在のプレイヤーへ寄る
  useEffect(() => {
    const c = controls.current;
    if (!c || attract || !game) return;
    const p = padTop(getTile(getMap(game.mapId), game.players[game.current].position));
    live.focus.copy(p);
    c.target.copy(p);
    flyTo.current = p.clone().add(DEFAULT_OFFSET);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attract]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    if (attract) {
      c.autoRotate = !reduce;
      c.autoRotateSpeed = 0.35;
      c.target.lerp(new THREE.Vector3(0, 0, 0), Math.min(1, dt * 2));
    } else {
      c.autoRotate = false;
      const following = mode === 'follow' && (performance.now() < followUntil.current || game?.phase === 'moving');
      if (following) {
        const k = Math.min(1, dt * (reduce ? 20 : 3.5));
        const delta = live.focus.clone().sub(c.target).multiplyScalar(k);
        c.target.add(delta);
        camera.position.add(delta); // カメラも同じだけ平行移動して視点の角度を保つ
      }
    }
    if (flyTo.current) {
      camera.position.lerp(flyTo.current, Math.min(1, dt * 3));
      if (camera.position.distanceTo(flyTo.current) < 0.1) flyTo.current = null;
    }
    c.update();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={5}
      maxDistance={85}
      minPolarAngle={0.2}
      maxPolarAngle={1.2} // 水平より下に回り込んで島の裏側・建物内部を映さない
      screenSpacePanning={false}
      onStart={() => {
        flyTo.current = null;
      }}
    />
  );
}

/** ホバーしたマス・クリックしたマスの状態 */
function useTileHover() {
  const [hovered, setHovered] = useState<string | null>(null);
  return { hovered, setHovered };
}

export function GameCanvas() {
  const game = useGame((s) => s.game);
  const screen = useGame((s) => s.screen);
  const quality = useSettings((s) => s.quality);
  const map = getMap(game?.mapId ?? 'world1');
  const attract = screen !== 'game' || !game;
  const { hovered, setHovered } = useTileHover();
  const shadows = quality !== 'low';
  const dpr: [number, number] = quality === 'high' ? [1, 2] : quality === 'medium' ? [1, 1.5] : [1, 1];

  return (
    <Canvas
      className="game-canvas"
      shadows={shadows}
      dpr={dpr}
      camera={{ position: [24, 30, 38], fov: 42, near: 0.5, far: 700 }}
      gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      <fog attach="fog" args={['#dbe8ee', 70, 170]} />
      <hemisphereLight args={['#e6f2ff', '#a89478', 0.9]} />
      <directionalLight
        position={[28, 42, 20]}
        intensity={2.1}
        color="#fff1dc"
        castShadow={shadows}
        shadow-mapSize={quality === 'high' ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-far={120}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-20, 15, -25]} intensity={0.35} color="#bcd6ff" />
      <Background quality={quality} />
      <World map={map} game={attract ? null : game} hoveredTile={hovered} onTileHover={setHovered} />
      {!attract && game && (
        <>
          <Players map={map} game={game} />
          <DestinationMarker map={map} game={game} />
          <MoveOptions map={map} game={game} />
          <DiceLayer map={map} game={game} />
        </>
      )}
      <CameraRig attract={attract} />
    </Canvas>
  );
}
