import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { create } from 'zustand';

// 3D空間に浮かぶ HTML ラベル。
// drei の <Html> はラベルごとに React のルートを作り、表示/非表示のたびに作り直す
// (描画中のアンマウント警告・ラベルが多いと重い)。ここでは
//   - 3D 側 (<Label3D>): 毎フレーム画面座標を計算して共有の表に書くだけ
//   - DOM 側 (<LabelLayer>): 1つの React ツリーで全ラベルを描き、座標は DOM に直接反映
// という分担にする。

interface LabelEntry {
  node: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** 手前のラベルほど上に重ねる範囲 [max, min] */
  zRange: [number, number];
  interactive: boolean;
}

interface LabelStore {
  labels: Record<string, LabelEntry>;
  set: (id: string, e: LabelEntry | null) => void;
}

const useLabels = create<LabelStore>((set) => ({
  labels: {},
  set: (id, e) =>
    set((s) => {
      const next = { ...s.labels };
      if (e) next[id] = e;
      else delete next[id];
      return { labels: next };
    }),
}));

/** 画面上の位置 (React を通さずに毎フレーム更新) */
interface ScreenPos {
  x: number;
  y: number;
  scale: number;
  depth: number;
  visible: boolean;
}
const positions = new Map<string, ScreenPos>();

const tmp = new THREE.Vector3();
const camPos = new THREE.Vector3();

export function Label3D({
  position = [0, 0, 0],
  distanceFactor,
  visible = true,
  className,
  style,
  zRange = [10, 0],
  interactive = false,
  children,
}: {
  position?: [number, number, number];
  /** 指定するとカメラからの距離に応じて拡大縮小する (drei の Html と同じ意味) */
  distanceFactor?: number;
  visible?: boolean;
  className?: string;
  style?: CSSProperties;
  zRange?: [number, number];
  interactive?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  const ref = useRef<THREE.Group>(null);
  const setLabel = useLabels((s) => s.set);

  // 内容の登録 (親が再描画されたときだけ更新)
  useEffect(() => {
    setLabel(id, { node: children, className, style, zRange, interactive });
  });
  const alive = useRef(false);
  useLayoutEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      // アンマウント時の登録解除は描画が終わってから (描画中に別ツリーを更新しない)。
      // StrictMode の「解除→再マウント」で消さないよう、その時点でまだ解除されているか確認する
      queueMicrotask(() => {
        if (alive.current) return;
        positions.delete(id);
        useLabels.getState().set(id, null);
      });
    };
  }, [id]);

  useFrame(({ camera, size }) => {
    const g = ref.current;
    if (!g) return;
    g.getWorldPosition(tmp);
    camera.getWorldPosition(camPos);
    const dist = tmp.distanceTo(camPos);
    let scale = 1;
    if (distanceFactor !== undefined && camera instanceof THREE.PerspectiveCamera) {
      const vFov = (camera.fov * Math.PI) / 180;
      scale = (1 / (2 * Math.tan(vFov / 2) * dist)) * distanceFactor;
    }
    tmp.project(camera);
    const inFront = tmp.z > -1 && tmp.z < 1;
    positions.set(id, {
      x: ((tmp.x + 1) / 2) * size.width,
      y: ((1 - tmp.y) / 2) * size.height,
      scale,
      depth: tmp.z,
      visible: visible && inFront && g.visible,
    });
  });

  return <group ref={ref} position={position} />;
}

/** キャンバスの上に重ねる DOM レイヤー。App で <GameCanvas> の直後に置く */
export function LabelLayer() {
  const labels = useLabels((s) => s.labels);
  const refs = useRef(new Map<string, HTMLDivElement>());

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      for (const [id, el] of refs.current) {
        const p = positions.get(id);
        const entry = useLabels.getState().labels[id];
        if (!p || !p.visible || !entry) {
          if (el.style.display !== 'none') el.style.display = 'none';
          continue;
        }
        if (el.style.display === 'none') el.style.display = '';
        el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${p.scale.toFixed(3)})`;
        const [zMax, zMin] = entry.zRange;
        el.style.zIndex = String(Math.round(zMin + (zMax - zMin) * (1 - (p.depth + 1) / 2)));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="label-layer" aria-hidden={false}>
      {Object.entries(labels).map(([id, e]) => (
        <div
          key={id}
          ref={(el) => {
            if (el) refs.current.set(id, el);
            else refs.current.delete(id);
          }}
          className={`label3d${e.className ? ` ${e.className}` : ''}`}
          style={{ ...e.style, display: 'none', pointerEvents: e.interactive ? 'auto' : 'none' }}
        >
          {e.node}
        </div>
      ))}
    </div>
  );
}
