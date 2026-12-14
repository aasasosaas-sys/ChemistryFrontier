import { useEffect, useState } from 'react';
import { useGame } from '@/stores/gameStore';
import type { SaveFile } from '@/systems/save';

// タイトル画面。背景では3Dワールドがゆっくり回転している (GameCanvas の attract モード)。

export function TitleScreen() {
  const goto = useGame((s) => s.goto);
  const load = useGame((s) => s.load);
  const initStorage = useGame((s) => s.initStorage);
  const [auto, setAuto] = useState<SaveFile | null>(null);

  useEffect(() => {
    void (async () => {
      await initStorage();
      const m = useGame.getState().saveManager;
      try {
        const f = await m?.load('auto');
        if (f && f.state.phase !== 'gameOver') setAuto(f);
      } catch {
        setAuto(null);
      }
    })();
  }, [initStorage]);

  return (
    <div className="screen title-screen">
      {/* キービジュアル (Codex / GPT-6.3-Astra が画像生成。文字なしで、ロゴは HTML で重ねる) */}
      <div className="title-kv" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}assets/images/key-visual.png)` }} aria-hidden />
      <div className="title-block">
        <div className="title-kicker">高校化学 3D 戦略ボードゲーム</div>
        <h1 className="title-logo">
          CHEMISTRY
          <br />
          FRONTIER
        </h1>
        <div className="title-sub">― 化学の開拓者 ―</div>
      </div>
      <nav className="title-menu">
        {auto && (
          <button className="btn btn--primary btn--lg" onClick={() => void load('auto')}>
            つづきから
            <small>{auto.summary}</small>
          </button>
        )}
        <button className={`btn btn--lg ${auto ? '' : 'btn--primary'}`} onClick={() => goto('setup')} data-testid="new-game">
          はじめから
        </button>
        <button className="btn" onClick={() => goto('saves')}>
          セーブデータ
        </button>
        <div className="title-menu__row">
          <button className="btn btn--ghost" onClick={() => goto('encyclopedia')}>
            図鑑
          </button>
          <button className="btn btn--ghost" onClick={() => goto('learning')}>
            学習記録
          </button>
          <button className="btn btn--ghost" onClick={() => goto('settings')}>
            設定
          </button>
        </div>
      </nav>
      <footer className="title-foot">Ver.0.1 ・ WORLD 1 原子の世界</footer>
    </div>
  );
}
