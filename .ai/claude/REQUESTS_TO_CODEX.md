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
- **状況**: DONE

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
- **状況**: DONE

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
- **状況**: DONE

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

## REQ-C006 サウンド: 効果音・BGM (・音声の可否調査)

- **目的**: ゲームに音をつける (T-025)。ユーザーの希望で ChatGPT (Codex) 側で制作する。
- **対象ファイル (新規)**: `assets-source/audio/*.py` (生成スクリプト)、`public/assets/audio/sfx/*.ogg`、`public/assets/audio/bgm/*.ogg`、`public/assets/audio/manifest.json`、`assets-source/audio/README.md`
- **必要な仕様**:
  - 外部素材のダウンロードや有料APIは使わない。Python (numpy は要確認) で波形を合成し、WAV を作ってから **Blender 同梱の ffmpeg** で OGG Vorbis に変換する (`bpy` のシーケンサーに音を置いて `bpy.ops.sound.mixdown(filepath=..., container='OGG', codec='VORBIS')` など。システムに ffmpeg は無い)。
  - 世界観: 明るい科学ジオラマ。ガラス・金属・結晶の澄んだ音。うるさい電子音や過剰なネオン感は避ける。
  - 効果音 (各 0.1〜1.5 秒, モノラル可, -1 dBFS 以下, 頭の無音なし): `dice_roll` `dice_land` `step` (移動1マス) `select` (UI) `confirm` `cancel` `coin` (資金獲得) `research` (研究ポイント) `element_get` `element_new` (新元素発見, 少し華やか) `card_get` `card_use` `quiz_correct` `quiz_wrong` `synth_success` (分子が結合する感じ) `build` (施設建設) `upgrade` `unlock` (新エリア解放) `destination` (目的地到着, ファンファーレ短め) `sabotage` `shield` `settlement` (決算開始) `victory`
  - BGM (ループ可能、つなぎ目で音飛びしないこと、各 60〜120 秒, ステレオ, -14 LUFS 程度の控えめな音量): `title` (期待感・穏やか), `board` (考える時間を邪魔しない軽いループ), `settlement` (決算の高揚感、短め), `result` (結果発表)
  - `manifest.json`: `{ "sfx": { "<id>": { "file": "sfx/<id>.ogg", "volume": 0-1 } }, "bgm": { "<id>": { "file": "bgm/<id>.ogg", "volume": 0-1, "loopStart": 秒, "loopEnd": 秒 } } }`
- **音声 (ナレーション・キャラボイス) について**: ユーザーは ChatGPT の新しい音声 (ユーザーいわく「アストラ音声」) での制作を希望している。この CLI 環境から音声生成機能を使えるか (有料APIキーなしで) を調べ、使えるなら `public/assets/audio/voice/` に試作 (タイトルコール「ケミストリー・フロンティア」と「サイコロを振ろう」程度)。使えない場合は、ユーザーが ChatGPT アプリで生成するための **台本 (セリフ一覧・話者・トーン・ファイル名)** を `assets-source/audio/VOICE_SCRIPT.md` に書く。
- **変更可能な範囲**: 上記の新規ファイルのみ。ゲームへの組み込み (再生処理) は Claude が `src/systems/audio.ts` で行う。
- **完成条件**: 全ファイルが生成され、manifest と一致。`assets-source/audio/README.md` に生成方法・長さ・ピーク値を記録。
- **優先度**: P2
- **状況**: DONE

## REQ-C007 3Dモデル: 施設 BUILDING_004〜006

- **目的**: まだ仮モデルの施設 (電池研究所・結晶研究所・同位体研究所) を REQ-C001 と同じ品質にそろえる。
- **対象ファイル (新規)**: `assets-source/blender/BUILDING_00{4,5,6}.py`、`public/assets/models/buildings/BUILDING_00{4,5,6}.glb`、`assets-source/previews/BUILDING_00{4,5,6}.png`
- **必要な仕様**: ASSET_SPEC.md と REQ-C001 で作った BUILDING_001〜003 のスタイル (統一感)。LV1〜LV5 の累積ノード、PlayerColor マテリアル、+Z 正面、原点接地。
  デザインの手がかり: 電池研究所 = 電極と電池セル・銅線・充電ランプ / 結晶研究所 = 透明な結晶の温室・六方晶の柱 / 同位体研究所 = 原子核を模した球の集まりと測定装置 (放射線マークは使わない)。
  既存の仮モデル src/models/placeholders/Buildings.tsx の BatteryLab / CrystalLab / IsotopeLab も参考に。
- **変更可能な範囲**: 新規ファイルと models.json の該当 status のみ。
- **完成条件**: REQ-C001 と同じ (Validator エラーなし、三角形数上限内、プレビュー PNG)。
- **優先度**: P1
- **状況**: DONE
