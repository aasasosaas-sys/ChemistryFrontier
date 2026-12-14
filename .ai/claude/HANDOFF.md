# Claude HANDOFF — 次の Claude への引き継ぎ

## 状態
Ver.0.1.0 完成。テスト・ビルド成功。コミット済み (`git log` 参照)。

## 次にやること (優先順)
1. Codex の REQ-C001 の GLB が届いたら統合: models.json を ready に → ゲーム内で向き・スケール・LV表示・PlayerColor を確認 → `tools/dev/screens.mjs` で撮影 → REVIEW を Codex に返す
2. REQ-C004 (化学レビュー) の指摘を反映
3. T-020 合成 Lv3〜4、T-023 復習モード (ROADMAP Ver.0.2)
4. 専用演出 (施設建設・新元素発見・エリア解放)
5. FPS の実測 (ISSUES I-002)

## 注意
- コンソールに drei `<Html>` 由来の "Attempted to synchronously unmount a root while React was already rendering" が出ることがある (ISSUES I-003)。動作への影響は確認されていない。
- dev サーバーは `./cf.sh run dev` (ポート 5183 固定)。
- E2E は `window.__cf` (ストア) を使って状態を作る箇所がある。
