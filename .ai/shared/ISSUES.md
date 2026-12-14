# ISSUES.md — 既知の不具合・課題

| ID | 内容 | 重要度 | 担当 | 状況 | 記録日 |
|---|---|---|---|---|---|
| I-001 | カメラが建物を貫通しないことの保証は「極角・距離の制限」による簡易対策のみ (レイキャストによる遮蔽回避は未実装) | 低 | Claude | OPEN | 2026-12-14 |
| I-002 | FPS (PC 60 / スマホ 30) の実測が未実施。headless (SwiftShader) でしか確認していない | 中 | Claude | OPEN | 2026-12-14 |
| I-003 | 開発サーバーでコンソールに "Attempted to synchronously unmount a root while React was already rendering" が出ることがある (drei Html のラベルが再マウントされる時)。ゲーム動作への影響は未確認 | 低 | Claude | OPEN | 2026-12-14 |
| I-004 | three.js の非推奨警告 (THREE.Clock, PCFSoftShadowMap) — r3f 側の対応待ち | 低 | Claude | OPEN | 2026-12-14 |
| I-005 | 本番ビルドの three/r3f チャンクが約 1.2MB (gzip 約 340kB)。初回読み込みが重い | 低 | Claude | OPEN | 2026-12-14 |
