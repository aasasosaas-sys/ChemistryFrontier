# ARCHITECTURE.md — システム構成

## 全体像

```
            ┌──────────── UI (React) ─────────────┐   ┌──── 3D (React Three Fiber) ────┐
            │ src/components/screens, hud, modals │   │ src/scenes  (World, Pieces,    │
            │                                     │   │  GameCanvas, Background)       │
            └──────────────┬──────────────────────┘   │ src/models/placeholders (仮)   │
                           │ useGame / useSettings    │ src/assets/loaders/ModelSlot   │
                           ▼                          └──────────────┬─────────────────┘
                 ┌──── src/stores (Zustand) ────┐                   │ 同じストアを読む
                 │ gameStore: GameState + 演出   │◀──────────────────┘
                 │ settingsStore: 設定           │
                 └──────────────┬───────────────┘
                                │ 純粋関数を呼ぶだけ
        ┌───────────────────────▼──────────────────────────┐
        │ ゲームロジック (純粋TS, React/Three 非依存)          │
        │ src/game/engine.ts   状態遷移 (state → 新 state)    │
        │ src/game/movement.ts グラフ探索・到着候補            │
        │ src/game/scoring.ts  総合評価                       │
        │ src/game/rng.ts      決定的乱数 (state に保存)       │
        │ src/ai/cpu.ts        CPU の1手                      │
        │ src/systems/save.ts, learning.ts                   │
        └───────────────────────┬──────────────────────────┘
                                │ 参照のみ
        ┌───────────────────────▼──────────────────────────┐
        │ データ (コードと分離)                               │
        │ src/data/balance.ts  数値                          │
        │ src/data/{cards,events,facilities,scientists}.ts   │
        │ src/data/maps/world1.ts                            │
        │ src/data/questions/*.json  問題                     │
        │ src/chemistry/{elements,compounds}.ts  化学データ    │
        │ src/assets/registry/models.json  3Dモデル登録表      │
        └──────────────────────────────────────────────────┘
```

## 主要な設計

### 1. エンジンは純粋関数
`engine.ts` の関数はすべて `(state, ...args) => newState`。引数の state を変更しない (structuredClone)。
状態が変わらない操作 (不正な操作) は **同じオブジェクトを返す** ので、呼び出し側は `next === prev` で「何も起きなかった」を判定できる (CPU のループ検出にも使用)。

### 2. フェーズと pending
`GameState.phase`: `action` → `choosePath` → `moving` → `resolve` → (次の手番の `action`) / `settlement` / `gameOver`
マス到着で発生した処理は `pending` キューに積まれ、先頭から解決する。

| pending.kind | 人間の UI | 解決関数 |
|---|---|---|
| notice | NoticeModal | dismissNotice |
| quiz | QuizModal (正誤判定は UI 側の checkAnswer) | answerQuiz(correct) |
| facility | FacilityModal | buyOrUpgradeFacility / skipPending |
| synth | SynthModal | synthesize / skipPending |
| shop | ShopModal | buyCard / skipPending |
| event | EventModal | resolveEvent (クイズ型は quiz を差し込む) |
| scientist | ScientistModal | resolveScientist |
| discard | DiscardModal | discardCard |

pending が空になると自動でターン終了 (`finishIfDone`)。CPU は `cpuStep` が同じ関数を呼ぶ。

### 3. 乱数と公平性
`rngState` を GameState に保存。サイコロ・カード抽選・イベント・問題選択はすべてこの乱数列から。
CPU の「迷い」は乱数を消費しない決定的ハッシュ (`hash01`) を使うので、CPU の判断が他プレイヤーの出目に影響しない。

### 4. 演出と状態の分離
- サイコロ: エンジンが出目を決めて `state.dice` に入れる → 3D はその目が上になる回転へ補間 (物理で決めない)
- 移動: エンジンは `phase=moving, movingPath` を設定 → `PlayerPiece` が曲線に沿ってアニメーション → 終了時に `finishMove()` → `arrive()`
- 演出スキップ時は即座に `arrive()`

### 5. 3Dモデルの差し替え
`<ModelSlot id="BUILDING_001" fallback={<BasicLab/>} level={3} playerColor="#..."/>`
models.json の status が `ready` なら GLB (useGLTF, Draco 不使用) を読み込み、`LV1..LV5` ノードの表示切替と `PlayerColor` マテリアルの置換を行う。
読み込み中は Suspense、失敗時は ErrorBoundary で fallback を表示。

### 6. セーブ
`SaveManager(storage)`: storage は IndexedDB (idb-keyval) / localStorage / メモリ (テスト) を差し替え可能。
形式 `{ format, version, savedAt, summary, state }`。`migrate()` で旧版を移行。自動保存は1世代前を `auto-backup` に退避。
学習記録はゲームのセーブとは別 (localStorage `cf-learning`)。

## ディレクトリ

| パス | 内容 |
|---|---|
| src/types/game.ts | GameState などの型 |
| src/game | エンジン・移動・得点・乱数・マップ登録 |
| src/ai | CPU |
| src/chemistry | 元素・化合物データと化学式ユーティリティ |
| src/questions | 問題の型・バンク・単元名 |
| src/data | バランス・カード・イベント・施設・科学者・マップ・問題JSON |
| src/systems | セーブ・学習記録 |
| src/stores | Zustand ストア |
| src/scenes | R3F のシーン |
| src/models | 仮モデル (プロシージャル)・サイコロの面定義 |
| src/assets | モデル登録表・ローダー・共通マテリアル |
| src/components | UI |
| tests/unit, tests/integration | Vitest |
| tests/e2e | Playwright |
| tools/dev | 開発用スクリプト (スクリーンショット) |
| tools/node | ポータブル Node (git 管理外) |

## 依存関係

| パッケージ | 用途 |
|---|---|
| react, react-dom 19 | UI |
| three, @react-three/fiber, @react-three/drei | 3D |
| zustand | 状態管理 |
| idb-keyval | IndexedDB |
| vite 8, typescript 7 | ビルド |
| vitest, @playwright/test, jsdom | テスト |

不採用: Rapier (DECISIONS D-002)、PWA プラグイン (D-008, 今後追加)。
