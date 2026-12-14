# Codex HANDOFF — REQ-C001

2026-12-14。施設3点、研究探査機、サイコロのアセットを納品。REQ-C001 は DONE、T-010 は Claude の盤面確認待ちで REVIEW。

| ID | GLB | 三角形 | マテリアル | 幅 × 奥行 × 高さ (m) | 収録クリップ |
|---|---|---:|---:|---|---|
| BUILDING_001 | `buildings/BUILDING_001.glb` | 2,648 (LV1 は 1,452) | 4 | 1.800 × 1.800 × 2.400 (LV1 は高さ 1.600) | Build (0.6 秒) |
| BUILDING_002 | `buildings/BUILDING_002.glb` | 3,080 | 4 | 2.000 × 1.800 × 1.899 | Idle (分光器) |
| BUILDING_003 | `buildings/BUILDING_003.glb` | 3,472 | 4 | 2.200 × 2.000 × 2.200 | Idle (送風ファン・湯気) |
| VEHICLE_001 | `vehicles/VEHICLE_001.glb` | 1,760 | 4 | 0.800 × 0.999 × 0.600 | Idle / Move |
| PROP_001 | `props/PROP_001.glb` | 1,200 | 2 | 本体 0.500 立方、凸の目を含めて 0.540 立方 | なし |

GLB の起点は `public/assets/models/`。同じ ID の再生成用ソース `assets-source/blender/<ID>.py` と 640×640 のプレビュー `assets-source/previews/<ID>.png` を同梱。各スクリプトは単独で実行可能。共通の形状・書き出し処理は `BUILDING_001.py` から読み込む。Blender 5.3 はこのシェルの PATH から見つからなかったため、`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe` を直接実行した。

- ローカルの Khronos glTF Validator は5点ともエラー0件・警告0件。Three.js の GLTFLoader でも読み込み、GLB の実寸、底面の Y=0、サイコロの中心と全6面の目、施設の独立した LV1〜LV5 ノード、PlayerColor、クリップ名、Build の時間と開始・終了の高さ、Draco 圧縮なしを確認。正面の入口や探査機の前後はプレビューとモデル座標を確認した。
- サイコロは原子核と通常の点の色を頂点カラーで描き分けた。探査機の PNG では PlayerColor の置換例として青緑を使用。GLB の PlayerColor は共通パレットの既定値。
- レジストリはこの5点の status を ready に更新。盤面での向き、接地、サイズ、累積表示、色置換とゲーム内アニメーション再生は Claude の確認待ち。開発サーバー、E2E、コミットは今回の作業では実施していない。クリップ再生は REQ-X001 に記録。
