# Codex PROGRESS.md

(Codex が作業ごとに追記する。日付・作業内容・成果物・テスト結果・コミットID)

- 2026-12-14: (未着手) Claude がこのファイルを作成。最初の依頼は `.ai/claude/REQUESTS_TO_CODEX.md`。

- 2026-12-14: REQ-C001 の5点を制作。各 `assets-source/blender/<ID>.py` からカテゴリ別 GLB と `assets-source/previews/<ID>.png` を生成。BUILDING_001 は 2,648 三角形 / 4 材質 (LV1 は 1,452)、BUILDING_002 は 3,080 / 4、BUILDING_003 は 3,472 / 4、VEHICLE_001 は 1,760 / 4、PROP_001 は 1,200 / 2。Khronos glTF Validator は全点でエラー0・警告0。Three.js で実寸、接地・中心、LV ノード、PlayerColor、サイコロの6面、収録クリップを確認し、全PNGを目視確認。盤面表示とゲーム中のクリップ再生は Claude の確認待ち。コミットなし。詳細は HANDOFF.md。


## REQ-C006

- 2026-12-14: 効果音23種、ステレオ BGM 4曲、manifest、生成スクリプト、測定表付き README、ボイス収録台本を作成。
- Blender 5.3 で全音源を Ogg Vorbis に変換。Chrome の Web Audio で全27ファイルをデコードし、manifest と照合。BGM は約 −14 LUFS、接続前後のサンプル差は最大 0.0024。
- このセッションの利用可能なツール一覧に音声合成機能がないため、タイトルコールとサイコロ案内の台本を納品。ゲーム内の再生処理と試聴確認は Claude の統合工程。
- コミットなし。
