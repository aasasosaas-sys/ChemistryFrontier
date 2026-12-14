import { useState } from 'react';
import type { CpuPersonality, PlayerSetup } from '@/types/game';
import { BALANCE, type GameLength } from '@/data/balance';
import { PERSONALITY_LABEL } from '@/ai/cpu';
import { useGame } from '@/stores/gameStore';
import { IconCpu, IconUser } from '../icons';

// ゲーム設定: プレイヤー (人間 / CPU / なし) と長さ。

const COLORS = ['#e8684a', '#3f8fd2', '#5cae6a', '#c98bd8'];
const DEFAULT_NAMES = ['あなた', 'CPU アルファ', 'CPU ベータ', 'CPU ガンマ'];

type SlotKind = 'human' | 'cpu' | 'none';
interface Slot {
  kind: SlotKind;
  name: string;
  personality: CpuPersonality;
}

export function SetupScreen() {
  const newGame = useGame((s) => s.newGame);
  const goto = useGame((s) => s.goto);
  const [slots, setSlots] = useState<Slot[]>([
    { kind: 'human', name: DEFAULT_NAMES[0], personality: 'balanced' },
    { kind: 'cpu', name: DEFAULT_NAMES[1], personality: 'balanced' },
    { kind: 'none', name: DEFAULT_NAMES[2], personality: 'investor' },
    { kind: 'none', name: DEFAULT_NAMES[3], personality: 'research' },
  ]);
  const [length, setLength] = useState<GameLength>('short');

  const active = slots.filter((s) => s.kind !== 'none');
  const update = (i: number, patch: Partial<Slot>) => setSlots((ss) => ss.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  const start = () => {
    const setups: PlayerSetup[] = slots
      .map((s, i) => ({ s, i }))
      .filter(({ s }) => s.kind !== 'none')
      .map(({ s, i }) => ({
        name: s.name.trim() || DEFAULT_NAMES[i],
        isCpu: s.kind === 'cpu',
        personality: s.kind === 'cpu' ? s.personality : undefined,
        color: COLORS[i],
      }));
    newGame(setups, length);
  };

  return (
    <div className="screen panel-screen">
      <div className="panel panel--wide">
        <header className="panel__head">
          <h2>研究チームの編成</h2>
          <button className="btn btn--ghost" onClick={() => goto('title')}>
            もどる
          </button>
        </header>
        <div className="setup-slots">
          {slots.map((s, i) => (
            <div key={i} className={`setup-slot is-${s.kind}`} style={{ borderColor: s.kind === 'none' ? undefined : COLORS[i] }}>
              <div className="setup-slot__swatch" style={{ background: COLORS[i] }} />
              <div className="seg">
                {(['human', 'cpu', 'none'] as SlotKind[]).map((k) => (
                  <button
                    key={k}
                    className={`seg__btn${s.kind === k ? ' is-on' : ''}`}
                    disabled={k === 'none' && active.length <= 1 && s.kind !== 'none'}
                    onClick={() => update(i, { kind: k, name: k === 'cpu' && s.kind !== 'cpu' ? DEFAULT_NAMES[Math.max(1, i)] : k === 'human' && s.kind !== 'human' ? (i === 0 ? 'あなた' : `プレイヤー${i + 1}`) : s.name })}
                  >
                    {k === 'human' ? (
                      <>
                        <IconUser size={16} /> 人間
                      </>
                    ) : k === 'cpu' ? (
                      <>
                        <IconCpu size={16} /> CPU
                      </>
                    ) : (
                      'なし'
                    )}
                  </button>
                ))}
              </div>
              {s.kind !== 'none' && (
                <input className="input" value={s.name} maxLength={12} onChange={(e) => update(i, { name: e.target.value })} aria-label={`プレイヤー${i + 1}の名前`} />
              )}
              {s.kind === 'cpu' && (
                <select className="input" value={s.personality} onChange={(e) => update(i, { personality: e.target.value as CpuPersonality })} aria-label="CPU の性格">
                  {(Object.keys(PERSONALITY_LABEL) as CpuPersonality[]).map((p) => (
                    <option key={p} value={p}>
                      {PERSONALITY_LABEL[p]}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ))}
        </div>
        <h3 className="section-title">ゲームの長さ</h3>
        <div className="length-picks">
          {(Object.keys(BALANCE.lengths) as GameLength[]).map((k) => {
            const l = BALANCE.lengths[k];
            return (
              <button key={k} className={`pick${length === k ? ' is-on' : ''}`} onClick={() => setLength(k)}>
                <strong>{l.label}</strong>
                <span>{l.maxTurns ? `${l.maxTurns}ターン ・ ${l.settlementInterval}ターンごとに決算` : `終了なし ・ ${l.settlementInterval}ターンごとに決算`}</span>
              </button>
            );
          })}
        </div>
        <div className="setup-rules">
          <p>
            研究資金 <b>{BALANCE.startFunds.toLocaleString()}</b> ・ 研究ポイント <b>{BALANCE.startRp}</b> ・ カード <b>{BALANCE.startCards}枚</b> でスタート。
            目的地に一番乗りし、元素を集めて化合物を合成し、研究施設を経営して<b>総合評価</b>で競います。
          </p>
        </div>
        <footer className="panel__foot">
          <button className="btn btn--primary btn--lg" onClick={start} data-testid="start-game">
            探査を開始する
          </button>
        </footer>
      </div>
    </div>
  );
}
