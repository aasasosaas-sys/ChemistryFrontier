import { useEffect } from 'react';
import { useGame } from '@/stores/gameStore';
import { useSettings } from '@/stores/settingsStore';
import { playBgm, setVolumes, sfx, unlockAudio, type BgmId, type SfxId } from '@/systems/audio';
import type { GameState, Player } from '@/types/game';

// ゲーム状態の変化から鳴らす音を決める。エンジンには音の呼び出しを入れない (ロジックと演出の分離)。

const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
const shields = (p: Player) => p.buffs.filter((b) => b.kind === 'shield').length;

/** 優先度の高い順 (同時に起きたら上のものだけ鳴らす) */
const RANK: SfxId[] = [
  'victory', 'settlement', 'unlock', 'destination', 'build', 'upgrade', 'synth_success', 'element_new',
  'quiz_correct', 'quiz_wrong', 'sabotage', 'shield', 'element_get', 'card_get', 'card_use', 'coin', 'research',
];

/** 前後の状態を比べ、起きた出来事の効果音を1つ選ぶ */
export function pickSfx(prev: GameState, next: GameState): SfxId | null {
  const found = new Set<SfxId>();
  if (prev.phase !== 'gameOver' && next.phase === 'gameOver') found.add('victory');
  if (prev.phase !== 'settlement' && next.phase === 'settlement') found.add('settlement');
  if (next.unlockedAreas.length > prev.unlockedAreas.length) found.add('unlock');
  if (Object.keys(next.facilities).length > Object.keys(prev.facilities).length) found.add('build');
  if (Object.entries(next.facilities).some(([k, f]) => prev.facilities[k] && f.level > prev.facilities[k].level)) found.add('upgrade');
  // 手番のプレイヤー (直前の手番も含む) に起きたこと
  const actors = new Set([prev.current, next.current]);
  for (const i of actors) {
    const a = prev.players[i];
    const b = next.players[i];
    if (!a || !b) continue;
    if (b.destinationsReached > a.destinationsReached) found.add('destination');
    if (sum(b.compounds) > sum(a.compounds)) found.add('synth_success');
    if (b.discovered.length > a.discovered.length) found.add('element_new');
    if (b.quizCorrect > a.quizCorrect) found.add('quiz_correct');
    else if (b.quizTotal > a.quizTotal) found.add('quiz_wrong');
    if (sum(b.elements) > sum(a.elements)) found.add('element_get');
    if (b.hand.length > a.hand.length) found.add('card_get');
    if (b.hand.length < a.hand.length && prev.phase === 'action') found.add('card_use');
    if (b.funds > a.funds) found.add('coin');
    if (b.rp > a.rp) found.add('research');
    if (shields(b) < shields(a)) found.add('shield');
  }
  // 手番以外のプレイヤーの資金や元素が減った = 妨害を受けた
  for (const b of next.players) {
    const a = prev.players[b.id];
    if (!a || actors.has(b.id)) continue;
    if (shields(b) < shields(a)) found.add('shield');
    else if (b.funds < a.funds || sum(b.elements) < sum(a.elements)) found.add('sabotage');
  }
  return RANK.find((id) => found.has(id)) ?? null;
}

function bgmFor(screen: string, g: GameState | null): BgmId {
  if (screen !== 'game' || !g) return 'title';
  if (g.phase === 'gameOver') return 'result';
  if (g.phase === 'settlement') return 'settlement';
  return 'board';
}

export function useGameAudio() {
  // 最初のユーザー操作で音を有効にし、ボタンのクリック音を鳴らす
  useEffect(() => {
    const onDown = (e: Event) => {
      unlockAudio();
      const btn = (e.target as HTMLElement | null)?.closest?.('button');
      if (btn && !btn.disabled) sfx('select', { minGapMs: 40 });
    };
    const onKey = () => unlockAudio();
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, []);

  // 音量設定 (0 で無音)
  useEffect(() => {
    const apply = () => {
      const s = useSettings.getState();
      setVolumes(s.sfxVolume, s.bgmVolume);
    };
    apply();
    return useSettings.subscribe(apply);
  }, []);

  // 状態の変化 → 効果音・BGM
  useEffect(() => {
    const st0 = useGame.getState();
    playBgm(bgmFor(st0.screen, st0.game));
    return useGame.subscribe((st, prevSt) => {
      playBgm(bgmFor(st.screen, st.game));
      if (st.diceAnimating && !prevSt.diceAnimating) sfx('dice_roll');
      if (!st.diceAnimating && prevSt.diceAnimating) sfx('dice_land');
      const a = prevSt.game;
      const b = st.game;
      if (!a || !b || a === b || st.screen !== 'game') return;
      // 新しいゲームの開始やロード直後は鳴らさない
      if (a.seed !== b.seed) return;
      const id = pickSfx(a, b);
      if (id) sfx(id);
    });
  }, []);
}
