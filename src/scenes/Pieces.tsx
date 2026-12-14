import { sfx } from '@/systems/audio';
import { Label3D } from './labels';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { GameMap, GameState } from '@/types/game';
import { ModelSlot } from '@/assets/loaders/ModelSlot';
import { Probe } from '@/models/placeholders/Probe';
import { Die } from '@/models/placeholders/Die';
import { quaternionForFace } from '@/models/dice';
import { getTile } from '@/game/movement';
import { animMs, useSettings } from '@/stores/settingsStore';
import { useGame } from '@/stores/gameStore';
import { easeInOut, live, padTop, pathCurve } from './sceneShared';

// 動く駒: 探査機、サイコロ、到着候補、目的地マーカー。

/** 同じマスに複数の探査機がいるときのずらし */
function slotOffset(index: number, count: number): THREE.Vector3 {
  if (count <= 1) return new THREE.Vector3();
  const a = (index / count) * Math.PI * 2 + Math.PI / 4;
  return new THREE.Vector3(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45);
}

function PlayerPiece({ map, game, index }: { map: GameMap; game: GameState; index: number }) {
  const p = game.players[index];
  const ref = useRef<THREE.Group>(null);
  const isCurrent = game.current === index;
  const moving = isCurrent && game.phase === 'moving' && !!game.movingPath;
  const finishMove = useGame((s) => s.finishMove);

  // 停止位置 (同じマスの人数でずらす)
  const sameTile = game.players.filter((o) => o.position === p.position);
  const restPos = useMemo(() => {
    const base = padTop(getTile(map, p.position));
    return base.add(slotOffset(sameTile.findIndex((o) => o.id === p.id), sameTile.length));
  }, [map, p.position, p.id, sameTile]);

  // 移動アニメーション: 経路全体を1本の曲線にして、加速→等速→減速 (easeInOut)
  const anim = useRef<{ curve: THREE.CurvePath<THREE.Vector3>; t: number; duration: number; done: boolean; steps: number; seg: number } | null>(null);
  const pathKey = moving ? game.movingPath!.join('>') : '';
  const lastKey = useRef('');
  if (moving && pathKey !== lastKey.current) {
    lastKey.current = pathKey;
    const ids = [p.position, ...game.movingPath!];
    const curve = pathCurve(map, ids);
    const duration = animMs(Math.min(4200, 380 + 320 * game.movingPath!.length)) / 1000;
    anim.current = { curve, t: 0, duration, done: false, steps: game.movingPath!.length, seg: 0 };
  }
  if (!moving && lastKey.current !== '') {
    lastKey.current = '';
    anim.current = null;
  }

  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const a = anim.current;
    if (a && !a.done) {
      a.t = a.duration <= 0 ? 1 : Math.min(1, a.t + dt / a.duration);
      const k = easeInOut(a.t);
      const pt = a.curve.getPointAt(k);
      // マスを1つ通過するごとに足音 (曲線の長さはマス間でほぼ等しい)
      const seg = Math.min(a.steps, Math.floor(k * a.steps + 0.15));
      if (seg > a.seg) {
        a.seg = seg;
        sfx('step', { minGapMs: 0 });
      }
      g.position.copy(pt);
      const tan = a.curve.getTangentAt(Math.min(0.999, k));
      const yaw = Math.atan2(tan.x, tan.z);
      g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, yaw, Math.min(1, dt * 10));
      live.focus.copy(pt);
      if (a.t >= 1) {
        a.done = true;
        // 着地の余韻を少し置いてから到着処理
        window.setTimeout(() => finishMove(), animMs(180));
      }
      return;
    }
    g.position.lerp(restPos, Math.min(1, dt * 8));
    if (isCurrent) live.focus.copy(g.position);
  });

  return (
    <group ref={ref} position={restPos}>
      <ModelSlot id="VEHICLE_001" playerColor={p.color} clip={moving ? 'Move' : 'Idle'} fallback={<Probe color={p.color} moving={moving} active={isCurrent} />} />
      {isCurrent && (
        <Label3D position={[0, 1.35, 0]} distanceFactor={18}>
          <div className="piece-tag" style={{ borderColor: p.color }}>
            {p.name}
          </div>
        </Label3D>
      )}
    </group>
  );
}

export function Players({ map, game }: { map: GameMap; game: GameState }) {
  return (
    <group>
      {game.players.map((p) => (
        <PlayerPiece key={p.id} map={map} game={game} index={p.id} />
      ))}
    </group>
  );
}

/** サイコロ: 出目は先にエンジンが決め、その目が上になるように回転を補間する (物理で決めない) */
function RollingDie({ value, index, count, rollKey }: { value: number; index: number; count: number; rollKey: string }) {
  const ref = useRef<THREE.Group>(null);
  const reduce = useSettings((s) => s.reduceMotion);
  const st = useMemo(() => {
    const seed = rollKey.split('').reduce((a, c) => (a * 33 + c.charCodeAt(0)) % 100000, index + 1);
    const yaw = ((seed % 628) / 100) * 1;
    return {
      t: 0,
      final: quaternionForFace(value, yaw),
      spin: new THREE.Vector3(((seed % 7) - 3) * 4 + 9, ((seed % 5) - 2) * 3 + 6, ((seed % 3) - 1) * 5 + 7),
      x: (index - (count - 1) / 2) * 0.75,
    };
  }, [value, index, count, rollKey]);
  const total = animMs(1300) / 1000;
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    st.t += dt;
    const k = total <= 0 || reduce ? 1 : Math.min(1, st.t / total);
    // 投げ上げ → 落下 → 2回バウンド
    let y: number;
    if (k < 0.55) y = 1.6 + Math.sin((k / 0.55) * Math.PI) * 1.2 - (k / 0.55) * 1.3;
    else if (k < 0.8) y = 0.3 + Math.sin(((k - 0.55) / 0.25) * Math.PI) * 0.35;
    else y = 0.3 + Math.sin(((k - 0.8) / 0.2) * Math.PI) * 0.08;
    g.position.set(st.x, y, 0);
    if (k < 0.7) {
      g.rotation.x += st.spin.x * dt * (1 - k);
      g.rotation.y += st.spin.y * dt * (1 - k);
      g.rotation.z += st.spin.z * dt * (1 - k);
    } else {
      g.quaternion.slerp(st.final, Math.min(1, (k - 0.7) / 0.3 + dt * 6));
    }
    if (k >= 1) g.quaternion.copy(st.final);
  });
  return (
    <group ref={ref}>
      <ModelSlot id="PROP_001" fallback={<Die />} />
    </group>
  );
}

export function DiceLayer({ map, game }: { map: GameMap; game: GameState }) {
  const animating = useGame((s) => s.diceAnimating);
  if (!game.dice || (game.phase !== 'choosePath' && game.phase !== 'moving')) return null;
  const p = game.players[game.current];
  const base = padTop(getTile(map, p.position));
  const key = `${game.turn}-${game.current}-${game.dice.join(',')}-${game.rngState}`;
  const total = game.dice.reduce((a, b) => a + b, 0) + game.bonusSteps;
  return (
    <group position={[base.x, base.y + 1.2, base.z]}>
      {game.dice.map((v, i) => (
        <RollingDie key={`${key}-${i}`} value={v} index={i} count={game.dice!.length} rollKey={key} />
      ))}
      {!animating && game.phase === 'choosePath' && (
        <Label3D position={[0, 1.4, 0]} distanceFactor={16}>
          <div className="dice-total">
            {total}
            <small>マス</small>
          </div>
        </Label3D>
      )}
    </group>
  );
}

/** 到着候補のハイライトとホバー中の経路 */
export function MoveOptions({ map, game }: { map: GameMap; game: GameState }) {
  const hover = useGame((s) => s.hoverOption);
  const animating = useGame((s) => s.diceAnimating);
  const choose = useGame((s) => s.chooseMove);
  const setHover = useGame((s) => s.setHover);
  const isHuman = !game.players[game.current].isCpu;
  const hoverPath = useMemo(() => {
    if (hover === null || !game.moveOptions[hover]) return null;
    const ids = [game.players[game.current].position, ...game.moveOptions[hover].path];
    return new THREE.TubeGeometry(pathCurve(map, ids), ids.length * 12, 0.09, 6, false);
  }, [hover, game, map]);
  if (game.phase !== 'choosePath' || animating) return null;
  return (
    <group>
      {hoverPath && (
        <mesh geometry={hoverPath}>
          <meshBasicMaterial color="#ffffff" transparent opacity={0.85} depthWrite={false} />
        </mesh>
      )}
      {game.moveOptions.map((o, i) => {
        const t = getTile(map, o.end);
        return (
          <group key={`${o.end}-${i}`} position={[t.pos[0], t.pos[1], t.pos[2]]}>
            <PulseRing color={o.hitsDestination ? '#f0b35a' : '#ffffff'} strong={hover === i} />
            {isHuman && (
              <mesh
                position={[0, 0.6, 0]}
                visible={false}
                onClick={(e) => {
                  e.stopPropagation();
                  choose(i);
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  setHover(i);
                }}
                onPointerOut={() => setHover(null)}
              >
                <cylinderGeometry args={[1.15, 1.15, 1.2, 6]} />
              </mesh>
            )}
            <Label3D position={[0, 1.9, 0]} distanceFactor={20} zRange={[20, 10]} interactive>
              <button
                className={`option-chip${o.hitsDestination ? ' is-dest' : ''}${hover === i ? ' is-hover' : ''}`}
                disabled={!isHuman}
                onClick={() => choose(i)}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
              >
                {o.hitsDestination ? '目的地' : t.name}
                <span>{o.path.length}マス</span>
              </button>
            </Label3D>
          </group>
        );
      })}
    </group>
  );
}

function PulseRing({ color, strong }: { color: string; strong: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const s = 1 + Math.sin(clock.elapsedTime * 4) * 0.06;
    ref.current.scale.set(s, s, 1);
  });
  return (
    <mesh ref={ref} position={[0, 0.34, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[1.12, strong ? 1.42 : 1.3, 6]} />
      <meshBasicMaterial color={color} transparent opacity={strong ? 0.95 : 0.7} depthWrite={false} />
    </mesh>
  );
}

/** 目的地マーカー: 光の柱と浮かぶ旗 */
export function DestinationMarker({ map, game }: { map: GameMap; game: GameState }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.y = 3.2 + Math.sin(clock.elapsedTime * 1.5) * 0.15;
      ref.current.rotation.y += 0.01;
    }
  });
  if (!game.destination) return null;
  const t = getTile(map, game.destination);
  return (
    <group position={t.pos}>
      <mesh position={[0, 4, 0]}>
        <cylinderGeometry args={[0.5, 0.9, 8, 18, 1, true]} />
        <meshBasicMaterial color="#f0b35a" transparent opacity={0.13} side={2} depthWrite={false} />
      </mesh>
      <group ref={ref}>
        <mesh>
          <octahedronGeometry args={[0.32, 0]} />
          <meshStandardMaterial color="#f0b35a" emissive="#f0b35a" emissiveIntensity={0.35} metalness={0.4} roughness={0.3} />
        </mesh>
      </group>
      <Label3D position={[0, 4.1, 0]} distanceFactor={24}>
        <div className="dest-tag">目的地: {t.name}</div>
      </Label3D>
    </group>
  );
}
