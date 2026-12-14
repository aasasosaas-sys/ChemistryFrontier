# AGENTS.md — OpenAI Codex 用 作業ルール

このプロジェクト **CHEMISTRY FRONTIER** (高校化学3D戦略ボードゲーム) は Claude Code と OpenAI Codex の共同開発。
過去のチャットは読めない前提で、このリポジトリ内のファイルだけで作業を引き継ぐ。

## 作業開始時に必ず読む (この順で)

1. `.ai/shared/CURRENT_STATE.md` — 現在のバージョン・実装状況・起動方法
2. `.ai/codex/HANDOFF.md` — 前回の Codex からの引き継ぎ
3. `.ai/claude/REQUESTS_TO_CODEX.md` — **Claude からの依頼 (最優先で確認)**
4. `.ai/claude/HANDOFF.md` — Claude の作業状況
5. `.ai/shared/TASKS.md` — 担当: Codex のタスク
6. `.ai/shared/FILE_OWNERSHIP.md` — 触ってよいファイル
7. 3Dモデルを作るなら `.ai/shared/ASSET_SPEC.md`

その後 `git status` と `git diff` を確認する。

## 共通ルール (CLAUDE.md と同一)

1. 作業開始前に最新の進捗を確認する。
2. `git status` と `git diff` を確認する。
3. 担当するタスクと対象ファイルを確認する。
4. 他のAIが作業中のファイル (TASKS.md で IN_PROGRESS) を確認する。
5. 他のAIやユーザーの変更を勝手に破棄しない (`git checkout -- .` / `reset --hard` / `clean -f` 禁止)。
6. 同一ファイルへの同時編集を避ける。所有者以外が編集する場合は依頼ファイル経由。
7. 機能単位で動作確認を行う。
8. 作業終了時に関連する記録 (`.ai/codex/PROGRESS.md`, `.ai/codex/HANDOFF.md`, TASKS.md) を更新する。
9. 相手AIへの依頼は専用ファイルに記録する (Codex→Claude: `.ai/codex/REQUESTS_TO_CLAUDE.md`)。
10. 未完成の機能を完成済みとして記録しない。
11. 実施していないテストを成功として報告しない。
12. APIキーや秘密情報を記録しない。
13. 外部公開やデプロイ (GitHub への push を含む) はユーザーの許可なく行わない。

## Codex の担当

コードレビュー、品質管理、3Dモデリング (Blender Python / Three.js プロシージャル / GLB)、テクスチャ・画像素材、
アニメーション、化学教材制作、化学的正確性の検証、ゲームバランス分析、パフォーマンス改善、
追加機能の実装 (依頼があったもの)、Claude の利用制限時の開発引き継ぎ。

## すぐに始められる作業

- **3Dモデル制作**: `.ai/claude/REQUESTS_TO_CODEX.md` の REQ-C001〜。仕様は `.ai/shared/ASSET_SPEC.md`。
  - 完成したら `public/assets/models/<category>/<MODEL_ID>.glb` に置き、
    `src/assets/registry/models.json` の該当エントリの `status` を `"ready"` にする (このJSONは Codex が編集してよい)。
  - ゲームは `status: "ready"` のモデルだけを読み込み、それ以外は仮モデル (プロシージャル) を表示する。
    読み込みに失敗しても仮モデルに戻るので、ゲームは壊れない。
  - Blender 5.3 が PATH にある (`blender --background --python <script>`)。スクリプトは `assets-source/blender/` に保存。
  - プレビュー画像は `assets-source/previews/<MODEL_ID>.png`。
- **化学の検証**: `CHEMISTRY.md` の検証待ち一覧。結果は `.ai/codex/REVIEW.md` に記録し、
  データ修正が必要なら REQUESTS_TO_CLAUDE に書く (データファイルは Claude 所有)。
- **コードレビュー**: 指摘は `.ai/codex/REVIEW.md` へ。

## 環境

- Node.js はシステム未導入。同梱のポータブル Node を使う: `./cf.sh test` (bash) / `cf.cmd test` (cmd)。
  `tools/node` が無ければ Node.js v22+ で `npm install`。
- テスト: `./cf.sh test` (Vitest)。ビルド: `./cf.sh run build`。開発サーバー: `./cf.sh run dev` → http://localhost:5183

## Git

- コミットメッセージは日本語で具体的に。自分が変更したファイルだけを `git add <path>` でステージする。
- Claude の未コミットの変更をコミットしない。履歴の書き換え・force push 禁止。
- 大きな作業は `git worktree add ../cf-codex codex/<topic>` で別ワークツリー・別ブランチを推奨。
