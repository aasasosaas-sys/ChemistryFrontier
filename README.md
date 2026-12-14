# CHEMISTRY FRONTIER ― 化学の開拓者 ―

高校化学を題材にした **3D戦略すごろく × 研究経営 × 探索 × カード** のブラウザゲーム。
「ゲームを攻略するために化学を勉強したくなる」ことを目指しています。

![ゲーム画面](docs/screenshots/closeup.png)

## 起動方法

このPCには Node.js がシステムインストールされていないため、**プロジェクト同梱のポータブル Node** (`tools/node`, git 管理外) を使います。

```bash
# bash (Git Bash)
./cf.sh install        # 初回のみ (node_modules が無い場合)
./cf.sh run dev        # 開発サーバー → http://localhost:5183
```

```bat
:: cmd / PowerShell
cf.cmd install
cf.cmd run dev
```

`tools/node` が無い環境では Node.js v22 以上を用意し、`npm install` → `npm run dev`。

## テスト

```bash
./cf.sh test                 # 単体・統合テスト (Vitest)
./cf.sh run build            # 型チェック + 本番ビルド (dist/)
./cf.sh run e2e              # E2E (Playwright, インストール済み Chrome を使用。先に build が必要)
```

開発用スクリプト (開発サーバー起動中に実行):

```bash
PATH="$PWD/tools/node:$PATH" node tools/dev/screens.mjs   # 主要画面のスクリーンショットを docs/screenshots/ に保存
PATH="$PWD/tools/node:$PATH" node tools/dev/flow.mjs http://127.0.0.1:5183 docs/screenshots   # 1ターン操作
```

## 遊び方 (Ver.0.1)

1. タイトル →「はじめから」→ 研究チーム (人間/CPU 1〜4人) とゲームの長さを選ぶ
2. 自分の番: 元素の能力やカードを使い、**サイコロ**を振る
3. 到着できるマスがすべて光るので、行き先を選ぶ (分岐はここでまとめて選択)
4. マスのイベント: 元素入手・研究資金・研究ポイント・カード・クイズ・施設建設・合成ラボ・ショップ・科学者・ランダムイベント・転送
5. **目的地** (金色の光の柱) に一番乗りすると大きなボーナス
6. 決算ごとに施設が収益と研究ポイントを生む
7. 最終ターン後の **総合評価** (資金・施設・研究・発見・合成・目的地・学習) で勝敗

## ドキュメント

| ファイル | 内容 |
|---|---|
| [SPEC.md](SPEC.md) | ゲーム仕様 (指示書の整理版) |
| [ARCHITECTURE.md](ARCHITECTURE.md) | システム構成・データ構造 |
| [ROADMAP.md](ROADMAP.md) | 開発計画 |
| [BALANCE.md](BALANCE.md) | 数値設計 |
| [CHEMISTRY.md](CHEMISTRY.md) | 化学的な仕様・検証状況 |
| [CHANGELOG.md](CHANGELOG.md) | 変更履歴 |
| [CLAUDE.md](CLAUDE.md) / [AGENTS.md](AGENTS.md) | AI 共同開発ルール |
| [.ai/shared/CURRENT_STATE.md](.ai/shared/CURRENT_STATE.md) | 現在の状態 |
| [.ai/shared/ASSET_SPEC.md](.ai/shared/ASSET_SPEC.md) | 3Dアセット仕様 |

## 技術

TypeScript / React 19 / Vite 8 / Three.js / React Three Fiber / Drei / Zustand / IndexedDB (idb-keyval) / Vitest / Playwright。
外部APIや有料サービスには依存しません (完全ローカルで動作)。
