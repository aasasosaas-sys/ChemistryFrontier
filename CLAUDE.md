# CLAUDE.md — Claude Code 用 作業ルール

このプロジェクト **CHEMISTRY FRONTIER** は Claude Code と OpenAI Codex の共同開発。
過去のチャットを読まなくても、このリポジトリ内のファイルだけで作業を再開できるようにする。

## 作業開始時に必ず読む (この順で)

1. `.ai/shared/CURRENT_STATE.md` — 現在のバージョン・実装状況・起動方法
2. `.ai/claude/HANDOFF.md` — 前回の自分からの引き継ぎ
3. `.ai/codex/REQUESTS_TO_CLAUDE.md` — Codex からの依頼
4. `.ai/codex/HANDOFF.md` と `.ai/codex/REVIEW.md` — Codex の作業状況・レビュー指摘
5. `.ai/shared/TASKS.md` — 自分 (担当: Claude) のタスク
6. `.ai/shared/FILE_OWNERSHIP.md` — 触ってよいファイル

その後 `git status` と `git diff` を確認する。

## 共通ルール (AGENTS.md と同一)

1. 作業開始前に最新の進捗を確認する。
2. `git status` と `git diff` を確認する。
3. 担当するタスクと対象ファイルを確認する。
4. 他のAIが作業中のファイル (TASKS.md で IN_PROGRESS) を確認する。
5. 他のAIやユーザーの変更を勝手に破棄しない (`git checkout -- .` / `reset --hard` / `clean -f` 禁止)。
6. 同一ファイルへの同時編集を避ける。所有者以外が編集する場合は依頼ファイル経由。
7. 機能単位で動作確認を行う (`./cf.sh test`、必要に応じてブラウザ確認)。
8. 作業終了時に関連する記録 (CURRENT_STATE / HANDOFF / TASKS / CHANGELOG) を更新する。
9. 相手AIへの依頼は専用ファイルに記録する (Claude→Codex: `.ai/claude/REQUESTS_TO_CODEX.md`)。
10. 未完成の機能を完成済みとして記録しない。
11. 実施していないテストを成功として報告しない。
12. APIキーや秘密情報を記録しない。
13. 外部公開やデプロイ (GitHub への push を含む) はユーザーの許可なく行わない。

## Claude の担当

ゲームエンジン、ゲームロジック、システム設計、3Dシーン構築、3Dモデルの統合、UI、データ管理、全体統合、バグ修正。
詳細は `.ai/shared/FILE_OWNERSHIP.md`。

## 環境

- Node.js はシステムに入っていない。**プロジェクト同梱のポータブル Node (`tools/node`, git 管理外)** を使う。
  - bash: `./cf.sh run dev` / `./cf.sh test` / `./cf.sh run build`
  - cmd/PowerShell: `cf.cmd run dev`
  - `tools/node` が無い場合: Node.js v22 以上を用意し、`npm install` してから `npm run dev`。
- 開発サーバー: http://localhost:5183 / プレビュー: http://localhost:4183

## コーディング規約

- ゲームロジック (`src/game`, `src/ai`, `src/chemistry`, `src/systems`) は純粋な TypeScript。React/Three.js に依存させない。
- 数値は `src/data/balance.ts` に集約 (BALANCE.md と同期)。
- カード・イベント・施設・元素能力はデータ駆動 (`src/data/*`)。
- 問題データは `src/data/questions/*.json`。エンジンに埋め込まない。
- 重要な処理には日本語コメント。`any` は使わない。
- 化学的な値を推測で埋めない。不明なら null とし CHEMISTRY.md に記録。

## Git

- コミットメッセージは日本語で具体的に。自分が変更したファイルだけを `git add <path>` でステージする (`git add -A` 禁止)。
- 他のAIの作業内容を勝手にコミットしない。履歴の書き換え・force push 禁止。
