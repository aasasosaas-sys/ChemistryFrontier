import { useEffect, useRef, useState } from 'react';
import type { GameState } from '@/types/game';
import { useGame } from '@/stores/gameStore';
import { sfx } from '@/systems/audio';

// 大きな祝福演出 (奇跡・コレクション・最終決戦など)。
// ゲーム実況の分析 (docs/design/RESEARCH.md): 「暗転 → 中央に大きな文字と光 → 説明のカード」の3段階が最も盛り上がる。
// ここは1・2段階目。説明のカードは通常の通知 (PendingModal) が受け持つ。
// CPU の手番でも表示する (CPU の奇跡もみんなで見て盛り上がれるように)。操作は妨げない (pointer-events: none)。

interface Shot {
  key: number;
  headline: string;
  who: string;
  color: string;
}

/** prev → next で新たに積まれた big 付き通知 */
export function newBigNotices(prev: GameState, next: GameState): string[] {
  const seen = new Set(prev.pending.flatMap((p) => (p.kind === 'notice' && p.big ? [`${p.title}|${p.big}`] : [])));
  return next.pending.flatMap((p) => (p.kind === 'notice' && p.big && !seen.has(`${p.title}|${p.big}`) ? [p.big] : []));
}

const SHOW_MS = 1700;

export function Celebration() {
  const [shot, setShot] = useState<Shot | null>(null);
  const queue = useRef<Shot[]>([]);
  const seq = useRef(0);

  useEffect(() => {
    const showNext = () => {
      const s = queue.current.shift() ?? null;
      setShot(s);
      if (s) {
        sfx(s.headline === '最終決戦!' ? 'settlement' : 'unlock');
        window.setTimeout(showNext, SHOW_MS);
      }
    };
    return useGame.subscribe((st, prevSt) => {
      const a = prevSt.game;
      const b = st.game;
      if (!a || !b || a === b || a.seed !== b.seed || st.screen !== 'game') return;
      const heads = newBigNotices(a, b);
      if (heads.length === 0) return;
      const p = b.players[b.current];
      const idle = queue.current.length === 0 && !document.querySelector('.celebrate');
      for (const h of heads) queue.current.push({ key: ++seq.current, headline: h, who: h === '最終決戦!' ? '' : p.name, color: p.color });
      if (idle) showNext();
    });
  }, []);

  if (!shot) return null;
  return (
    <div className="celebrate" key={shot.key} aria-live="polite" data-testid="celebrate">
      <div className="celebrate__rays" />
      <div className="celebrate__text">{shot.headline}</div>
      {shot.who && (
        <div className="celebrate__who" style={{ borderColor: shot.color }}>
          {shot.who}
        </div>
      )}
    </div>
  );
}
