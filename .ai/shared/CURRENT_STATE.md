# CURRENT_STATE — 現在の状態

最終更新: 2026-12-14 (Claude Code)

## バージョン
**Ver.0.1.0** — 一通り遊べる最初の版。3Dモデルはすべてコードで作った仮モデル (Codex の GLB 待ち)。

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

## 未実装 (主なもの)
研究ツリー、合成 Lv3以上、復習モード、3D化学教材ビューア、サウンド、PWA、WORLD 2 以降、オンライン、科学者の親密度、実績。ROADMAP.md 参照。

## テスト状況 (2026-12-14 実行)
- Vitest: 63/63 成功
- Playwright: 4シナリオ × デスクトップ/モバイル = 8/8 成功 (headless Chrome, SwiftShader)
- `npm run build` 成功 (three/r3f チャンク約 1.2MB, gzip 約 340kB)
- 性能 (FPS) の実測: **未実施**

## 既知の問題
`.ai/shared/ISSUES.md` を参照。

## Codex の作業状況
REQ-C001〜C005 はすべて OPEN (未着手)。モデルは `public/assets/models/**` に GLB を置き、`src/assets/registry/models.json` の status を `ready` にすると自動で差し替わる。
