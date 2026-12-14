import { useGame } from '@/stores/gameStore';
import { IconClose } from '../icons';

// ゲーム中メニュー: 保存・エクスポート・図鑑・設定・タイトルへ

export function GameMenu({ onClose }: { onClose: () => void }) {
  const save = useGame((s) => s.save);
  const goto = useGame((s) => s.goto);
  const exportSave = useGame((s) => s.exportSave);
  const download = () => {
    const text = exportSave();
    if (!text) return;
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `chemistry-frontier-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal--menu" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="メニュー">
        <header className="modal__head">
          <h3>メニュー</h3>
          <button className="icon-btn" onClick={onClose} aria-label="閉じる">
            <IconClose />
          </button>
        </header>
        <div className="menu-grid">
          <div className="menu-group">
            <div className="menu-group__label">保存</div>
            {(['slot1', 'slot2', 'slot3'] as const).map((s, i) => (
              <button key={s} className="btn" onClick={() => void save(s)} data-testid={`save-${s}`}>
                スロット {i + 1} に保存
              </button>
            ))}
            <button className="btn btn--ghost" onClick={download}>
              ファイルに書き出す
            </button>
          </div>
          <div className="menu-group">
            <div className="menu-group__label">ゲーム</div>
            <button className="btn" onClick={() => goto('saves')}>
              セーブデータを開く
            </button>
            <button className="btn" onClick={() => goto('encyclopedia')}>
              図鑑
            </button>
            <button className="btn" onClick={() => goto('learning')}>
              学習記録
            </button>
            <button className="btn" onClick={() => goto('settings')}>
              設定
            </button>
            <button
              className="btn btn--ghost"
              onClick={async () => {
                await save('auto');
                goto('title');
              }}
            >
              タイトルへ (自動保存)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
