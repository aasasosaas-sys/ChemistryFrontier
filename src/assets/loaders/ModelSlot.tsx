import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useSettings } from '@/stores/settingsStore';
import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import registry from '@/assets/registry/models.json';

// モデルの差し替え口。
// models.json で status が "ready" のモデルだけ GLB を読み込み、それ以外は仮モデル (fallback) を表示する。
// 読み込み中・読み込み失敗時も fallback を表示するので、モデルの不具合でゲームが止まらない。

export interface ModelEntry {
  id: string;
  name: string;
  category: string;
  file: string;
  status: 'placeholder' | 'ready' | string;
  radius: number;
  height: number;
  levels: boolean;
}

const ENTRIES = new Map<string, ModelEntry>((registry.models as ModelEntry[]).map((m) => [m.id, m]));

export function getModelEntry(id: string): ModelEntry | undefined {
  return ENTRIES.get(id);
}

class ModelErrorBoundary extends Component<{ fallback: ReactNode; id: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn(`[ModelSlot] ${this.props.id} の読み込みに失敗。仮モデルを表示します`, err);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

interface SlotOptions {
  level?: number;
  playerColor?: string;
  /** マテリアル名 Accent を置き換える色 (マスの種類の色など) */
  accentColor?: string;
  /** 表示しないノード名 (例: 'Emblem') */
  hide?: string[];
  /** 再生するアニメーションクリップ名 (GLB に含まれていれば。例: 'Idle' 'Move') */
  clip?: string;
}

function GltfModel({ entry, level, playerColor, accentColor, hide, clip }: { entry: ModelEntry } & SlotOptions) {
  // Draco デコーダを外部 CDN から取得しないよう useDraco=false
  // models.json のパスは "/assets/..." 形式。GitHub Pages などサブパス配信でも動くよう BASE_URL を前置する
  const gltf = useGLTF(`${import.meta.env.BASE_URL}${entry.file.replace(/^\//, '')}`, false);
  const hideKey = hide?.join(',') ?? '';
  const scene = useMemo(() => {
    const root = gltf.scene.clone(true);
    const hidden = new Set(hideKey ? hideKey.split(',') : []);
    root.traverse((o) => {
      // レベル差分ノード LV1〜LV5: 現在レベル以下を表示
      const m = /^LV(\d)$/.exec(o.name);
      if (m && level !== undefined) o.visible = Number(m[1]) <= level;
      if (hidden.has(o.name)) o.visible = false;
      if ((o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        const replace = mat?.name === 'PlayerColor' ? playerColor : mat?.name === 'Accent' ? accentColor : undefined;
        if (replace) {
          const c = mat.clone();
          c.color = new THREE.Color(replace);
          mesh.material = c;
        }
      }
    });
    return root;
  }, [gltf.scene, level, playerColor, accentColor, hideKey]);

  // アニメーション (複製したシーンごとにミキサーを持つ)。動き軽減の設定では止める
  const reduce = useSettings((st) => st.reduceMotion);
  const mixer = useRef<THREE.AnimationMixer | null>(null);
  useEffect(() => {
    const name = clip ?? 'Idle';
    const anim = gltf.animations.find((a) => a.name === name);
    if (!anim || reduce) {
      mixer.current = null;
      return;
    }
    const mx = new THREE.AnimationMixer(scene);
    mx.clipAction(anim).play();
    mixer.current = mx;
    return () => {
      mx.stopAllAction();
      mixer.current = null;
    };
  }, [scene, gltf.animations, clip, reduce]);
  useFrame((_, dt) => mixer.current?.update(dt));

  return <primitive object={scene} />;
}

export function ModelSlot({ id, fallback, ...opts }: { id: string; fallback: ReactNode } & SlotOptions) {
  const entry = ENTRIES.get(id);
  if (!entry || entry.status !== 'ready') return <>{fallback}</>;
  return (
    <ModelErrorBoundary fallback={fallback} id={id}>
      <Suspense fallback={fallback}>
        <GltfModel entry={entry} {...opts} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
