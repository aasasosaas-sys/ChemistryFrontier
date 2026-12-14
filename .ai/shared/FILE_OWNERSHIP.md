# FILE_OWNERSHIP.md — ファイルの担当者

所有者だけが編集する。所有者以外が変更したいときは依頼ファイル経由
(Claude→Codex: `.ai/claude/REQUESTS_TO_CODEX.md` / Codex→Claude: `.ai/codex/REQUESTS_TO_CLAUDE.md`)。
「共有」は双方が編集してよいが、編集前に `git status` で相手の未コミット変更がないか確認する。

| パス | 所有者 | 備考 |
|---|---|---|
| `src/game/**` | Claude | ゲームエンジン (純粋TS) |
| `src/ai/**` | Claude | CPU思考 |
| `src/systems/**` | Claude | セーブ・学習記録 |
| `src/stores/**` | Claude | Zustand ストア |
| `src/scenes/**` | Claude | R3F 3Dシーン |
| `src/components/**` | Claude | UI |
| `src/models/**` | Claude | 仮モデル (プロシージャル) とモデル表示コンポーネント |
| `src/assets/loaders/**`, `src/assets/materials/**` | Claude | GLB 読み込み・共通マテリアル |
| `src/assets/registry/models.json` | **共有** | Codex は `status` の変更とエントリ追加のみ |
| `src/chemistry/**` | Claude | 化学データ (Codex はレビューして修正案を依頼) |
| `src/data/**` (questions 含む) | Claude | Codex が問題を追加する場合は `src/data/questions/codex_*.json` を新規作成し、bank.ts への登録を依頼 |
| `src/types/**`, `src/utils/**`, `src/hooks/**` | Claude | |
| `public/assets/models/**` | **Codex** | GLB |
| `public/assets/textures/**`, `animations/**`, `images/**` | **Codex** | |
| `public/assets/audio/**` | 未定 | 先に TASKS.md で担当を決める |
| `public/assets/icons/**` | Claude | |
| `assets-source/**` | **Codex** | Blender スクリプト・プレビュー・参考資料 |
| `tests/unit/**`, `tests/integration/**` | Claude | Codex の新規テストファイル追加は可 (既存ファイルは編集しない) |
| `tests/e2e/**` | Claude | |
| `docs/reviews/**` | **Codex** | レビュー報告書 |
| `docs/screenshots/**` | 共有 | |
| `CLAUDE.md` | Claude | |
| `AGENTS.md` | **共有** | 共通ルール部分の変更は両方のファイルに反映 |
| `README.md`, `SPEC.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `BALANCE.md` | Claude | |
| `CHEMISTRY.md` | **共有** | 検証状況の欄は Codex も更新可 |
| `CHANGELOG.md` | 共有 | 追記のみ |
| `.ai/shared/**` | 共有 | TASKS.md は自分のタスク行のみ更新。ASSET_SPEC.md の変更は相手に一言依頼ファイルで通知 |
| `.ai/claude/**` | Claude | Codex は REQUESTS_TO_CODEX.md の「状況」欄のみ更新可 |
| `.ai/codex/**` | **Codex** | Claude は REQUESTS_TO_CLAUDE.md の「状況」欄のみ更新可 |
| `package.json`, `package-lock.json`, 設定ファイル類 | Claude | 依存追加が必要なら依頼 |

## 並行作業のすすめ方

- Codex は `public/assets/**` と `assets-source/**` が主戦場なので、Claude のコード作業と衝突しない。
- 大きな変更は `git worktree add ../cf-codex -b codex/<topic>` で別ワークツリーを推奨。
  統合は Claude が main にマージする (またはユーザーの指示に従う)。
- 同じファイルを触る必要が出たら、TASKS.md に IN_PROGRESS で宣言してから着手する。
