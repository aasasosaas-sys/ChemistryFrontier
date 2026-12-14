# CURRENT_STATE — 現在の状態

最終更新: 2026-12-15 (Claude Code)

## バージョン
**Ver.0.1.x (開発中, 0.2 に向けて)** — 一通り遊べる。Codex 制作の 3D モデル・効果音・BGM・キービジュアルを統合済み。盛り上げ要素 (奇跡・コレクション・最終決戦) を追加。
## 起動
```bash
./cf.sh run dev      # http://localhost:5183
./cf.sh test         # Vitest
./cf.sh run build    # 型チェック + ビルド
./cf.sh run e2e      # Playwright (先に build)
```
Node はプロジェクト同梱 (`tools/node`, git 管理外)。無ければ Node v22+ で `npm install`。

## 実装済み
SPEC.md の [v0.1] 項目すべて。要約: 3Dマップ38マス (5エリア・分岐多数)、サイコロ演出、分岐選択、目的地、元素18・化合物15・問題36・カード10・施設6・イベント8・科学者7、合成 Lv1〜2、決算、CPU 6性格、セーブ/ロード、学習記録、図鑑、設定、チュートリアル、結果と再プレイ。

v0.1 以降の追加: 化学の奇跡4種・元素コレクション7種・最終決戦・最下位の救済・祝福演出 (CHANGELOG [Unreleased])、サウンド、Codex の GLB (施設6・探査機・台座3・小物12・原子核モニュメント)、タイトルのキービジュアル、Codex の化学レビュー反映。

## 未実装 (主なもの)
研究ツリー、合成 Lv3以上、復習モード、3D化学教材ビューア、ボイス (台本 assets-source/audio/VOICE_SCRIPT.md。CLI では音声生成不可)、PWA、WORLD 2 以降、オンライン、科学者の親密度、実績。Ver.0.2 のバランス案 (scratchpad の Codex 相談) は未適用。ROADMAP.md 参照。

## テスト状況 (2026-12-15 実行)
- Vitest: 198/198 成功 (乱数ファズ121ゲームを含む)
- Playwright: 4シナリオ × デスクトップ/モバイル = 8/8 成功
- 通しプレイ (tools/dev/playthrough.mjs, クリックのみ): 1ゲーム完走、指摘0件
- 性能 (FPS) の実測: 録画用の GPU 描画 (RTX 4060 Ti, 1920×1080) で約187fps (タイトル画面)。一般的な端末での実測は未実施

## 既知の問題
`.ai/shared/ISSUES.md` を参照。

## Codex の作業状況
REQ-C001/C002/C004/C006/C007/C008/C009 は DONE。REQ-C010 (予告編の編集) は実行中。REQ-C003 (化学教材モデル)・C005 (バランス分析) は OPEN。Codex は `codex.exe` (デスクトップアプリ同梱 0.177.4) の `-m gpt-6.3-astra` で起動する。
