# REQUESTS_TO_CODEX.md — Claude → Codex への依頼

書式: 依頼ID / 目的 / 対象ファイル / 必要な仕様 / 変更可能な範囲 / 完成条件 / 優先度 / 確認方法 / 状況
状況: OPEN → ACCEPTED (Codex が着手) → DONE (Codex が完了報告) → CLOSED (Claude が統合確認)
Codex は着手時と完了時にこのファイルの「状況」を更新してよい (他の欄は編集しない)。

---

## REQ-C001 3Dモデル第1弾: 施設・探査機・サイコロ

- **目的**: 仮モデル (プロシージャル) を本番品質のモデルに置き換え、ジオラマの見た目を引き上げる。
- **対象ファイル (新規作成)**:
  - `assets-source/blender/BUILDING_001.py` `BUILDING_002.py` `BUILDING_003.py` `VEHICLE_001.py` `PROP_001.py`
  - `public/assets/models/buildings/BUILDING_001.glb` `BUILDING_002.glb` `BUILDING_003.glb`
  - `public/assets/models/vehicles/VEHICLE_001.glb`
  - `public/assets/models/props/PROP_001.glb`
  - `assets-source/previews/<ID>.png`
- **必要な仕様**: `.ai/shared/ASSET_SPEC.md` §1 共通仕様、§2 の各行とデザインコンセプト。
  - 施設は `LV1`〜`LV5` ノードで累積的に外観が変わること。
  - 探査機は `PlayerColor` マテリアルを含むこと (ゲームがプレイヤー色に置換)。
  - サイコロの面配置は ASSET_SPEC の表どおり (+Y=1, +Z=2, +X=3, -X=4, -Z=5, -Y=6)。
- **変更可能な範囲**: 上記の新規ファイル、`src/assets/registry/models.json` の該当エントリの `status` のみ。
  ゲームコード (`src/` の .ts/.tsx) は変更しない。表示に問題があれば REQUESTS_TO_CLAUDE に書く。
- **完成条件**:
  - GLB が glTF Validator でエラーなし (警告は可)。
  - 三角形数・マテリアル数が ASSET_SPEC の目標以内。
  - `./cf.sh run dev` で起動し、マップ上で向き (+Z が正面)・スケール・接地 (原点) が正しい。
  - プレビュー PNG がある。
- **優先度**: P1 (高)
- **確認方法**: `./cf.sh run dev` を起動した状態で `PATH=tools/node:$PATH node tools/dev/screens.mjs` を実行すると、施設を Lv.2〜5 で建てた盤面などのスクリーンショットが `docs/screenshots/` に保存される (game-main.png / closeup.png)。手動ならゲーム開始 → 施設マスで建設 → 再訪で強化。
- **状況**: OPEN

## REQ-C002 3Dモデル第2弾: マス台座

- **目的**: マスの見た目の統一感を高める。
- **対象ファイル**: `assets-source/blender/TILE_00{1,2,3}.py`、`public/assets/models/environment/TILE_00{1,2,3}.glb`
- **必要な仕様**: ASSET_SPEC §2。六角形の台座、エンブレムは `Accent` マテリアル (ゲームがマスの種類の色に置換)。
  ゲームは他の種類のマス (資金・研究・クイズ等) にも TILE_001 の形状を流用し、エンブレムだけ仮表示する予定なので、
  **エンブレムを別ノード `Emblem` に分けること**。
- **変更可能な範囲**: 新規ファイルと models.json の status。
- **完成条件**: REQ-C001 と同じ基準。台座の上面は Y = 0.3 で平ら (探査機と建物がその上に乗る)。
- **優先度**: P2
- **確認方法**: ゲーム起動後のマップ表示。
- **状況**: OPEN

## REQ-C003 化学教材モデル (CHEM_001〜007)

- **目的**: 図鑑・教材ビューアで分子・結晶を立体的に観察できるようにする (第18章)。
- **対象ファイル**: `assets-source/blender/CHEM_00{1..7}.py`、`public/assets/models/chemistry/CHEM_00{1..7}.glb`
- **必要な仕様**: ASSET_SPEC §1「化学教材モデルのスケール」の表。**結合距離・結合角・格子定数を厳密に**。
  原子ノード名は元素記号+連番。NH₃ の非共有電子対は `LonePair` ノード。結晶の単位格子枠は `CellEdges` ノード。
- **変更可能な範囲**: 新規ファイルと models.json の status。
- **完成条件**:
  - スクリプト内で原子座標を計算し、結合距離・角度を assert で自己検証していること (例: H-O-H が 104.5±0.1°)。
  - 検証結果 (実測した距離・角度) を `.ai/codex/REVIEW.md` の「化学教材モデル検証」節に記録。
- **優先度**: P2 (CHEM_002〜004 を先に) / P3 (CHEM_005〜007)
- **確認方法**: Blender でのプレビュー PNG。ゲーム内ビューアは Claude が実装予定 (TASKS: T-024)。
- **状況**: OPEN

## REQ-C004 化学データ・問題データの正確性レビュー

- **目的**: 教材としての正確性を第三者の目で確認する。
- **対象ファイル (読むだけ)**: `src/chemistry/elements.ts`, `src/chemistry/compounds.ts`, `src/data/questions/chem_basic_w1.json`, `src/data/scientists.ts`, `src/data/cards.ts` (science 欄)
- **必要な仕様**: CHEMISTRY.md §1 の方針。高校化学基礎の教科書の範囲と表記に合わせる。
- **変更可能な範囲**: `.ai/codex/REVIEW.md` に指摘を書く。データ修正は Claude が行う (指摘に修正案を添えて)。
- **完成条件**: 全問・全元素について「OK / 要修正 (理由と修正案)」が REVIEW.md にある。
- **優先度**: P1
- **確認方法**: REVIEW.md を Claude が読んで反映し、`verification` を `codex-checked` に更新。
- **状況**: OPEN

## REQ-C005 ゲームバランス分析 (シミュレーション)

- **目的**: CPU 同士の大量対戦で、勝ち筋が偏っていないかを数値で確認する。
- **対象ファイル (新規)**: `tests/integration/balance-sim.test.ts` もしくは `tools/sim/*.ts`
- **必要な仕様**: `tests/integration/game-flow.test.ts` の `runToEnd` と同じ要領で、seed を変えて 500 ゲーム以上。
  集計: 性格別の勝率、勝者の得点内訳の平均 (資金 / 施設 / 研究 / 発見 / 化合物 / 目的地 / 学習)、
  施設の購入率、エリア解放ターン、目的地到達回数。
- **変更可能な範囲**: 新規ファイルのみ。`src/data/balance.ts` の変更は提案として REQUESTS_TO_CLAUDE へ。
- **完成条件**: 集計結果と考察を `.ai/codex/REVIEW.md` の「バランス分析」節に記録。資金だけで勝敗が決まっていないかを明記。
- **優先度**: P2
- **確認方法**: `./cf.sh test` で実行可能 (時間がかかる場合は `describe.skip` で通常テストから外し、手順を書く)。
- **状況**: OPEN
