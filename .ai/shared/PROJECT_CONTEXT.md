# PROJECT_CONTEXT.md — プロジェクトの前提

- **名前**: CHEMISTRY FRONTIER ― 化学の開拓者 ―
- **ジャンル**: 3D戦略すごろく × 研究経営 × 探索 × カード × 高校化学学習
- **最重要コンセプト**: 「ゲームを攻略するために化学を勉強したくなる」。化学知識が移動・探索・経営・合成・対戦に直接効く。
- **対象**: 化学基礎/化学を学ぶ高校生・受験生、科学好きの中学生、学び直したい人
- **端末**: まずブラウザ (Windows/Mac/iPhone/Android/iPad)。将来 PWA/ネイティブ
- **共同開発**: Claude Code (エンジン・統合・UI) + OpenAI Codex (3Dモデル・レビュー・検証・バランス)。ルールは CLAUDE.md / AGENTS.md
- **元の指示書**: ユーザーから受け取った統合開発指示書 (全30章)。整理版が `SPEC.md`
- **ユーザーの方針**: 費用の発生・外部公開 (GitHub push 含む)・破壊的操作は事前確認。通常の実装判断は自律的に進める
- **パス**: `C:\Users\takum\Documents\Codex\2026-12-14\new-chat-2\ChemistryFrontier`

## ドキュメントの地図 (二重管理を避けるため、各情報の正はここ)

| 情報 | 正となるファイル |
|---|---|
| ゲーム仕様 | SPEC.md |
| システム構成・データ構造 | ARCHITECTURE.md |
| 数値バランス | src/data/balance.ts (BALANCE.md は解説) |
| 化学の仕様・検証状況 | CHEMISTRY.md |
| 今の状態 | .ai/shared/CURRENT_STATE.md |
| タスク | .ai/shared/TASKS.md |
| 3Dアセット仕様 | .ai/shared/ASSET_SPEC.md + src/assets/registry/models.json |
| 設計判断 | .ai/shared/DECISIONS.md |
| 既知の不具合 | .ai/shared/ISSUES.md |
| 変更履歴 | CHANGELOG.md |
| 今後の計画 | ROADMAP.md |
