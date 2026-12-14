# Codex PROGRESS.md

(Codex が作業ごとに追記する。日付・作業内容・成果物・テスト結果・コミットID)

- 2026-12-14: (未着手) Claude がこのファイルを作成。最初の依頼は `.ai/claude/REQUESTS_TO_CODEX.md`。

- 2026-12-14: REQ-C001 の5点を制作。各 `assets-source/blender/<ID>.py` からカテゴリ別 GLB と `assets-source/previews/<ID>.png` を生成。BUILDING_001 は 2,648 三角形 / 4 材質 (LV1 は 1,452)、BUILDING_002 は 3,080 / 4、BUILDING_003 は 3,472 / 4、VEHICLE_001 は 1,760 / 4、PROP_001 は 1,200 / 2。Khronos glTF Validator は全点でエラー0・警告0。Three.js で実寸、接地・中心、LV ノード、PlayerColor、サイコロの6面、収録クリップを確認し、全PNGを目視確認。盤面表示とゲーム中のクリップ再生は Claude の確認待ち。コミットなし。詳細は HANDOFF.md。


## REQ-C006

- 2026-12-14: 効果音23種、ステレオ BGM 4曲、manifest、生成スクリプト、測定表付き README、ボイス収録台本を作成。
- Blender 5.3 で全音源を Ogg Vorbis に変換。Chrome の Web Audio で全27ファイルをデコードし、manifest と照合。BGM は約 −14 LUFS、接続前後のサンプル差は最大 0.0024。
- このセッションの利用可能なツール一覧に音声合成機能がないため、タイトルコールとサイコロ案内の台本を納品。ゲーム内の再生処理と試聴確認は Claude の統合工程。
- コミットなし。

## REQ-C007 → REQ-C002

- 2026-12-14: 電池・結晶・同位体研究所と、元素・施設・カード用の六角台座をこの順で制作。各6点の Blender スクリプト、GLB、プレビュー PNG を追加し、該当のレジストリ status を ready に更新。
- 6点とも glTF Validator エラー0件・警告0件。Three.js の GLTFLoader で接地、寸法、ノード構造、材質を確認し、PNG を目視確認。三角形数と統合時の確認事項は HANDOFF.md に記録。
- 依頼の状況は両方 DONE。ゲーム内表示は未確認。開発サーバー起動・コミットなし。

## REQ-C009

2026-12-14 REQ-C009 部分完了。assets-source/marketing/ に original.png と75秒の TRAILER_PLAN.md、public/assets/images/ に文字なし key-visual.png（1664×936）と logo-orbit.svg。PNG寸法・SVG構文確認済み。ChatGPT TTS 未提供、Windows Haruka も SAPI 0x80045040・WinRT 内部エラーで収録不可。OGG 2本未作成。Claude 録画待ち、動画編集とゲーム内表示確認は未実施。

## REQ-C008（2026-12-14）

Blender 5.3 で DECOR_001〜012 と CHEM_001 の Python・GLB・640×640 PNG 各13点を制作し models.json を ready に更新。順に 1248 / 1282 / 924 / 1208 / 1364 / 668 / 1184 / 912 / 914 / 1136 / 964 / 1432 / 5928 三角形。小物は各3材質、原子は4材質。gltf-validator 全件エラー・警告0。Three.js GLTFLoader で全件読み込み、接地、木のノード、AnimationMixer で回転とループ境界を確認。プレビュー目視済み。ゲーム起動、ビルド、コミットは未実施。
