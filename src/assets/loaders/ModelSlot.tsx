import { useGLTF } from '@react-three/drei';
import { Component, Suspense, useMemo, type ReactNode } from 'react';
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

function GltfModel({ entry, level, playerColor }: { entry: ModelEntry; level?: number; playerColor?: string }) {
  // Draco デコーダを外部 CDN から取得しないよう useDraco=false
  const gltf = useGLTF(entry.file, false);
  const scene = useMemo(() => {
    const root = gltf.scene.clone(true);
    root.traverse((o) => {
      // レベル差分ノード LV1〜LV5: 現在レベル以下を表示
      const m = /^LV(\d)$/.exec(o.name);
      if (m && level !== undefined) o.visible = Number(m[1]) <= level;
      if ((o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (playerColor && mat?.name === 'PlayerColor') {
          const c = mat.clone();
          c.color = new THREE.Color(playerColor);
          mesh.material = c;
        }
      }
    });
    return root;
  }, [gltf.scene, level, playerColor]);
  return <primitive object={scene} />;
}

export function ModelSlot({ id, fallback, level, playerColor }: { id: string; fallback: ReactNode; level?: number; playerColor?: string }) {
  const entry = ENTRIES.get(id);
  if (!entry || entry.status !== 'ready') return <>{fallback}</>;
  return (
    <ModelErrorBoundary fallback={fallback} id={id}>
      <Suspense fallback={fallback}>
        <GltfModel entry={entry} level={level} playerColor={playerColor} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
