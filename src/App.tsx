import { COMPOUNDS } from '@/chemistry/compounds';
import { Component, useEffect, type ReactNode } from 'react';
import { GameCanvas } from '@/scenes/GameCanvas';
import { LabelLayer } from '@/scenes/labels';
import { useGameAudio } from '@/hooks/useGameAudio';
import { Celebration } from '@/components/fx/Celebration';
import { cpuDelay, useGame } from '@/stores/gameStore';
import { useSettings } from '@/stores/settingsStore';
import { TitleScreen } from '@/components/screens/TitleScreen';
import { SetupScreen } from '@/components/screens/SetupScreen';
import { EncyclopediaScreen, LearningScreen, SavesScreen, SettingsScreen } from '@/components/screens/OtherScreens';
import { Hud } from '@/components/hud/Hud';
import { PendingModal } from '@/components/modals/PendingModal';
import { GameOverScreen, SettlementModal } from '@/components/modals/Settlement';
import { Tutorial } from '@/components/Tutorial';

// アプリのルート: 背景に常に3Dキャンバス、その上に画面ごとのUIを重ねる。

/** CPU の手番を一定間隔で1手ずつ進める */
function useCpuDriver() {
  const game = useGame((s) => s.game);
  const screen = useGame((s) => s.screen);
  const diceAnimating = useGame((s) => s.diceAnimating);
  useEffect(() => {
    if (screen !== 'game' || !game || diceAnimating) return;
    if (!game.players[game.current]?.isCpu) return;
    // 決算画面は全員 CPU でも人間が閉じるまで待つ (tickCpu は settlement では何もしない)
    const t = window.setTimeout(() => useGame.getState().tickCpu(), cpuDelay());
    return () => window.clearTimeout(t);
  }, [game, screen, diceAnimating]);
}

class CanvasBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: Error) {
    return { error: e.message };
  }
  render() {
    if (this.state.error)
      return (
        <div className="webgl-error">
          3D表示を開始できませんでした ({this.state.error})。ブラウザの WebGL が有効か確認してください。
        </div>
      );
    return this.props.children;
  }
}

export function App() {
  const screen = useGame((s) => s.screen);
  const game = useGame((s) => s.game);
  const toast = useGame((s) => s.toast);
  const textScale = useSettings((s) => s.textScale);
  const reduceMotion = useSettings((s) => s.reduceMotion);
  useCpuDriver();
  useGameAudio();

  useEffect(() => {
    document.documentElement.style.setProperty('--text-scale', String(textScale));
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
  }, [textScale, reduceMotion]);

  // 開発・E2E 用: window.__cf からストアを参照できる (本番でも無害な読み取り用途)
  useEffect(() => {
    (window as unknown as { __cf: unknown }).__cf = { game: useGame, settings: useSettings };
    // 開発用の通しプレイスクリプト (tools/dev/playthrough.mjs) が合成の組成を引くため
    if (import.meta.env.DEV) {
      (window as unknown as { __cfCompounds: unknown }).__cfCompounds = COMPOUNDS;
      // 予告編の録画スクリプト (tools/dev/record-trailer.mjs) が実際のエンジンで場面を作るため
      void import('@/game/engine').then((E) => ((window as unknown as { __cfEngine: unknown }).__cfEngine = E));
    }
  }, []);

  return (
    <div className="app">
      <CanvasBoundary>
        <GameCanvas />
        <LabelLayer />
      </CanvasBoundary>
      <Celebration />
      {screen === 'title' && <TitleScreen />}
      {screen === 'setup' && <SetupScreen />}
      {screen === 'saves' && <SavesScreen />}
      {screen === 'encyclopedia' && <EncyclopediaScreen />}
      {screen === 'learning' && <LearningScreen />}
      {screen === 'settings' && <SettingsScreen />}
      {screen === 'game' && game && (
        <>
          <Hud />
          {game.phase === 'settlement' && <SettlementModal />}
          {game.phase === 'gameOver' && <GameOverScreen />}
          {game.phase !== 'settlement' && game.phase !== 'gameOver' && <PendingModal />}
          <Tutorial />
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
