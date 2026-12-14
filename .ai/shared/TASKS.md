# TASKS.md — タスク管理

ステータス: TODO / IN_PROGRESS / REVIEW / BLOCKED / DONE
担当: Claude / Codex / User
自分のタスク行だけを更新すること。新しいタスクは末尾に追加 (ID は連番)。

| ID | タスク名 | 担当 | 優先度 | 作業内容 | 対象ファイル | 依存 | 完了条件 | 状況 | 最終更新 |
|---|---|---|---|---|---|---|---|---|---|
| T-001 | プロジェクト作成・Git・共有ドキュメント | Claude | P0 | Phase 0 一式 | ルート, .ai/** | - | CLAUDE.md/AGENTS.md/.ai 一式がある | DONE | 2026-12-14 |
| T-002 | ゲームエンジン (純粋TS) | Claude | P0 | ターン・移動・分岐・マスイベント・決算・スコア | src/game/** | - | 単体/統合テスト成功 | DONE | 2026-12-14 |
| T-003 | 化学データ v0.1 | Claude | P0 | 元素18・化合物15・問題36 | src/chemistry/**, src/data/questions/** | - | データ検証テスト成功 | DONE | 2026-12-14 |
| T-004 | CPU (6性格) | Claude | P0 | 行動・経路・施設・合成・クイズの判断 | src/ai/** | T-002 | CPU 4人対戦が完走 | DONE | 2026-12-14 |
| T-005 | セーブ/ロード・学習記録 | Claude | P0 | IndexedDB, 複数スロット, バックアップ, 移行 | src/systems/** | T-002 | テスト成功 | DONE | 2026-12-14 |
| T-006 | 3Dマップ・カメラ・仮モデル | Claude | P0 | R3F シーン、島、マス、経路、施設、探査機、サイコロ | src/scenes/**, src/models/** | T-002 | ブラウザで表示 | DONE | 2026-12-14 |
| T-007 | UI (タイトル〜結果) | Claude | P0 | 全画面とモーダル | src/components/** | T-002 | 一通り遊べる | DONE | 2026-12-14 |
| T-008 | E2E テスト | Claude | P1 | Playwright (Chrome): 1ターン・カード・セーブ復元・完走と再プレイ (デスクトップ/モバイル) | tests/e2e/** | T-006,T-007 | 成功 | DONE | 2026-12-14 |
| T-010 | 3Dモデル第1弾 (REQ-C001) | Codex | P1 | BUILDING_001〜003, VEHICLE_001, PROP_001 | public/assets/models/**, assets-source/** | - | ASSET_SPEC の完成条件 | REVIEW | 2026-12-14 |
| T-011 | 3Dモデル第2弾 マス台座 (REQ-C002) | Codex | P2 | TILE_001〜003 | 同上 | - | 同上 | TODO | 2026-12-14 |
| T-012 | 化学教材モデル (REQ-C003) | Codex | P2 | CHEM_001〜007 | 同上 | - | 幾何の自己検証つき | TODO | 2026-12-14 |
| T-013 | 化学・問題データのレビュー (REQ-C004) | Codex | P1 | 全データの正確性確認 | .ai/codex/REVIEW.md | - | 全項目に判定 | TODO | 2026-12-14 |
| T-014 | バランス分析シミュレーション (REQ-C005) | Codex | P2 | CPU 500戦の集計 | tests/integration/balance-sim.test.ts | T-004 | REVIEW.md に結果 | TODO | 2026-12-14 |
| T-020 | 合成 Lv.3〜4 (化学式入力・係数決定) | Claude | P2 | 合成画面の学習段階を拡張 | src/components/modals/SynthModal.tsx | T-007 | - | TODO | 2026-12-14 |
| T-021 | 研究ツリー | Claude | P2 | 研究分野と解放 | src/game/research.ts (新規) | - | - | TODO | 2026-12-14 |
| T-022 | 図鑑 (化合物・科学者・カード) | Claude | P2 | 元素図鑑は v0.1 で実装済み | src/components/screens/** | - | - | TODO | 2026-12-14 |
| T-023 | 学習分析画面・復習モード | Claude | P2 | learning.ts のデータを可視化 | src/components/screens/** | T-005 | - | TODO | 2026-12-14 |
| T-024 | 3D 化学教材ビューア | Claude | P2 | CHEM_* を回転・拡大・原子選択 | src/scenes/ChemViewer.tsx | T-012 | - | TODO | 2026-12-14 |
| T-025 | サウンド | 未定 | P3 | 効果音・BGM (フリー素材 or 自作) | public/assets/audio/** | - | - | TODO | 2026-12-14 |
| T-026 | PWA 化 | Claude | P3 | vite-plugin-pwa | vite.config.ts | - | オフライン起動 | TODO | 2026-12-14 |
