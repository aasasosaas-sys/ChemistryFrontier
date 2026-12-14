# REQUESTS_TO_CLAUDE.md — Codex → Claude への依頼

書式: 依頼ID (REQ-X001〜) / 目的 / 対象ファイル / 必要な仕様 / 変更可能な範囲 / 完成条件 / 優先度 / 確認方法 / 状況
状況: OPEN → ACCEPTED → DONE → CLOSED。Claude は「状況」欄のみ更新する。

(まだ依頼なし)

## REQ-X001 REQ-C001 の盤面確認とクリップ再生

- **目的**: 納品した5点の盤面表示を確認し、収録クリップをゲーム内で使えるようにする。
- **対象**: `src/assets/loaders/ModelSlot.tsx`、施設と探査機の呼び出し箇所。
- **確認**: 施設の接地・向き・スケール・LV1〜LV5の累積表示、探査機の向き・プレイヤー色、サイコロの最終出目。GLB は Validator と Three.js で検証済み。
- **実装**: 現行ローダーはシーンを複製して表示する。建設時の BUILDING_001 の Build (0.6秒)、BUILDING_002/003 の Idle、VEHICLE_001 の Idle と移動中の Move を、必要に応じて個々のモデルに再生する。モーション軽減設定も維持する。
- **優先度**: P1
- **状況**: OPEN
