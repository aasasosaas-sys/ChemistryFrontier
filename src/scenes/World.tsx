import { Label3D } from './labels';

import { useFrame } from '@react-three/fiber';
import { memo, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Area, GameMap, GameState, Tile } from '@/types/game';
import { M, mat, PALETTE, TILE_COLORS, TILE_COLORS_CB, TILE_LABEL } from '@/assets/materials/palette';
import { getModelEntry, ModelSlot } from '@/assets/loaders/ModelSlot';
import type { TileType } from '@/types/game';

/** マスの種類 → 台座モデル。元素・施設・カード以外は元素マスの形を流用 */
function padModel(t: TileType): string {
  return t === 'facility' ? 'TILE_002' : t === 'card' ? 'TILE_003' : 'TILE_001';
}
/** 台座モデルのエンブレムをそのまま使う種類 */
function ownEmblem(t: TileType): boolean {
  return t === 'element' || t === 'card';
}
import { FACILITY_MAP } from '@/data/facilities';
import { BUILDING_BY_FACILITY, ConstructionSite } from '@/models/placeholders/Buildings';
import { Islet } from '@/models/placeholders/Island';
import { TileEmblem } from '@/models/placeholders/TileEmblem';
import { NucleusMonument } from './NucleusMonument';
import { bridgeCurve, PAD_HEIGHT } from './sceneShared';
import { conditionText } from '@/game/movement';
import { useSettings } from '@/stores/settingsStore';

// ワールドの静的な部分: 島・マス・橋・施設・未探索エリアの霧。

interface WorldProps {
  map: GameMap;
  game: GameState | null;
  onTileClick?: (id: string) => void;
  onTileHover?: (id: string | null) => void;
  hoveredTile?: string | null;
}

/** 出現アニメーション (下から浮かび上がる) */
function Appear({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(-delay);
  const reduce = useSettings((s) => s.reduceMotion);
  useFrame((_, dt) => {
    if (!ref.current) return;
    if (reduce) {
      ref.current.scale.setScalar(1);
      ref.current.position.y = 0;
      return;
    }
    if (t.current >= 1) return;
    t.current = Math.min(1, t.current + dt * 1.6);
    const k = Math.max(0, t.current);
    const e = 1 - Math.pow(1 - k, 3);
    ref.current.scale.setScalar(0.001 + e * 0.999);
    ref.current.position.y = (1 - e) * -3;
  });
  return (
    <group ref={ref} scale={reduce ? 1 : 0.001}>
      {children}
    </group>
  );
}

const TilePad = memo(function TilePad({
  tile,
  color,
  owner,
  level,
  ownerColor,
  hovered,
  labels,
  onClick,
  onHover,
  bigIsland,
}: {
  tile: Tile;
  color: string;
  owner: number | null;
  level: number;
  ownerColor?: string;
  hovered: boolean;
  labels: boolean;
  onClick?: (id: string) => void;
  onHover?: (id: string | null) => void;
  bigIsland: boolean;
}) {
  const fac = tile.facility ? FACILITY_MAP[tile.facility] : undefined;
  const seed = useMemo(() => tile.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 9973, [tile.id]);
  const Building = fac ? BUILDING_BY_FACILITY[fac.id] : undefined;
  return (
    <group position={tile.pos}>
      {!bigIsland && <Islet seed={seed} radius={1.45} depth={1.6 + (seed % 5) * 0.25} crystals={tile.area === 'crystal' ? 4 : seed % 3 === 0 ? 2 : 0} />}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onClick?.(tile.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover?.(tile.id);
        }}
        onPointerOut={() => onHover?.(null)}
      >
        {/* 六角形の台座 (Codex の TILE_00x。Accent をマスの種類の色に置き換え、専用でない種類はエンブレムを隠す) */}
        <ModelSlot
          id={padModel(tile.type)}
          accentColor={color}
          hide={tile.type === 'facility' ? ['Emblem', 'Pavilion', 'RoofVent'] : ownEmblem(tile.type) ? undefined : ['Emblem']}
          fallback={
            <mesh position={[0, PAD_HEIGHT / 2, 0]} material={M.stone()} castShadow receiveShadow>
              <cylinderGeometry args={[1.05, 1.12, PAD_HEIGHT, 6]} />
            </mesh>
          }
        />
        {/* マスの種類の色: 縁取りの帯 (遊ぶうえで最も大事な情報なので、台座モデルの上にも必ず描く) */}
        <mesh position={[0, PAD_HEIGHT + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat(color, { rough: 0.6 })} receiveShadow>
          <ringGeometry args={[0.8, 0.98, 6]} />
        </mesh>
        {hovered && (
          <mesh position={[0, PAD_HEIGHT + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.0, 1.14, 6]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.8} depthWrite={false} />
          </mesh>
        )}
      </group>
      <group position={[0, PAD_HEIGHT, 0]}>
        {tile.type === 'facility' && fac && Building ? (
          owner === null ? (
            <ConstructionSite />
          ) : (
            <group scale={0.92}>
              <ModelSlot id={fac.modelId} level={level} playerColor={ownerColor} fallback={<Building level={level} ownerColor={ownerColor} />} />
            </group>
          )
        ) : ownEmblem(tile.type) && getModelEntry(padModel(tile.type))?.status === 'ready' ? null : (
          <TileEmblem type={tile.type} color={color} />
        )}
      </group>
      {(hovered || labels || tile.landmark) && (
        <Label3D position={[0, tile.type === 'facility' ? 2.6 : 1.5, 0]} distanceFactor={22} zRange={[10, 0]}>
          <div className={`tile-label${hovered ? ' is-hovered' : ''}${tile.landmark && !hovered && !labels ? ' is-landmark' : ''}`}>
            <span className="tile-label__type" style={{ background: color }}>{TILE_LABEL[tile.type]}</span>
            {tile.name}
            {owner !== null && fac && <span className="tile-label__lv">Lv.{level}</span>}
          </div>
        </Label3D>
      )}
    </group>
  );
});

function Bridges({ map, unlocked }: { map: GameMap; unlocked: Set<string> }) {
  const edges = useMemo(() => {
    const out: { a: Tile; b: Tile; gated: boolean }[] = [];
    const byId = new Map(map.tiles.map((t) => [t.id, t]));
    for (const t of map.tiles) {
      for (const l of t.links) {
        if (t.id < l) {
          const b = byId.get(l)!;
          const gated = map.gates.some((g) => (g.a === t.id && g.b === l) || (g.b === t.id && g.a === l));
          out.push({ a: t, b, gated });
        }
      }
    }
    return out;
  }, [map]);
  const visible = edges.filter((e) => unlocked.has(e.a.area) && unlocked.has(e.b.area));
  return (
    <group>
      {visible.map(({ a, b, gated }) => (
        <Bridge key={`${a.id}-${b.id}`} a={a} b={b} gated={gated} />
      ))}
    </group>
  );
}

const Bridge = memo(function Bridge({ a, b, gated }: { a: Tile; b: Tile; gated: boolean }) {
  const { geo, posts } = useMemo(() => {
    const curve = bridgeCurve(a, b);
    const geo = new THREE.TubeGeometry(curve, 16, gated ? 0.13 : 0.16, 6, false);
    // 両端と中間の支柱
    const posts = [0.22, 0.5, 0.78].map((t) => curve.getPoint(t));
    return { geo, posts };
  }, [a, b, gated]);
  return (
    <group>
      <mesh geometry={geo} material={gated ? M.crystal() : mat(PALETTE.bridge, { rough: 0.85 })} castShadow receiveShadow />
      {!gated &&
        posts.map((p, i) => (
          <mesh key={i} position={[p.x, p.y + 0.12, p.z]} material={M.copper()}>
            <sphereGeometry args={[0.07, 8, 6]} />
          </mesh>
        ))}
    </group>
  );
});

/** 未探索エリアの霧 */
function FogCloud({ area }: { area: Area }) {
  const ref = useRef<THREE.Group>(null);
  const puffs = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const r = area.radius * (0.3 + ((i * 37) % 10) / 14);
        return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: ((i * 13) % 5) * 0.4 - 0.5, s: 1.6 + ((i * 7) % 5) * 0.35 };
      }),
    [area],
  );
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = area.center[1] + Math.sin(clock.elapsedTime * 0.4) * 0.3;
  });
  return (
    <group position={[area.center[0], area.center[1], area.center[2]]}>
      <group ref={ref}>
        {puffs.map((p, i) => (
          <mesh key={i} position={[p.x, p.y, p.z]} scale={[p.s, p.s * 0.6, p.s]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#ffffff" emissive="#dfe9f0" emissiveIntensity={0.35} transparent opacity={0.32} roughness={1} depthWrite={false} />
          </mesh>
        ))}
      </group>
      <Label3D position={[0, 3.2, 0]} distanceFactor={26}>
        <div className="fog-label">
          <div className="fog-label__title">未探索: {area.name}</div>
          {area.unlock && <div className="fog-label__cond">解放条件: {conditionText(area.unlock)}</div>}
        </div>
      </Label3D>
    </group>
  );
}

export function World({ map, game, onTileClick, onTileHover, hoveredTile }: WorldProps) {
  const unlocked = useMemo(() => new Set(game ? game.unlockedAreas : map.areas.filter((a) => !a.unlock).map((a) => a.id)), [game, map]);
  const colorblind = useSettings((s) => s.colorblind);
  const labels = useSettings((s) => s.showTileLabels);
  const colors = colorblind ? TILE_COLORS_CB : TILE_COLORS;
  const nucleus = map.areas.find((a) => a.id === 'nucleus');
  return (
    <group>
      {/* 原子核シティの大きな島 */}
      {nucleus && (
        <group position={[0, 0.6, 0]}>
          <Islet radius={7.2} depth={6} seed={3} crystals={7} />
          <NucleusMonument />
        </group>
      )}
      <Bridges map={map} unlocked={unlocked} />
      {map.tiles
        .filter((t) => unlocked.has(t.area))
        .map((t, i) => {
          const own = game?.facilities[t.id];
          return (
            <Appear key={t.id} delay={(i % 12) * 0.04}>
              <TilePad
                tile={t}
                color={colors[t.type]}
                owner={own ? own.owner : null}
                level={own?.level ?? 0}
                ownerColor={own && game ? game.players[own.owner]?.color : undefined}
                hovered={hoveredTile === t.id}
                labels={labels}
                onClick={onTileClick}
                onHover={onTileHover}
                bigIsland={t.area === 'nucleus' && t.id.startsWith('K-')}
              />
            </Appear>
          );
        })}
      {map.areas
        .filter((a) => !unlocked.has(a.id))
        .map((a) => (
          <FogCloud key={a.id} area={a} />
        ))}
    </group>
  );
}
