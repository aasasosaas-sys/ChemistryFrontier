import { useMemo } from 'react';
import type { GameState } from '@/types/game';
import * as E from '@/game/engine';
import { computeScore, SCORE_LABELS, type ScoreBreakdown } from '@/game/scoring';
import { ELEMENT_MAP } from '@/chemistry/elements';
import { useGame } from '@/stores/gameStore';
import { IconArrowDown, IconArrowUp } from '../icons';

// 決算 (研究成果発表) と最終結果。

/** 総資産の推移の折れ線グラフ (SVG) */
function AssetChart({ game }: { game: GameState }) {
  const w = 420;
  const h = 150;
  const pad = 28;
  const series = game.players.map((p) => p.history);
  const maxLen = Math.max(...series.map((s) => s.length));
  const maxV = Math.max(1, ...series.flat());
  const x = (i: number) => pad + (maxLen <= 1 ? 0 : (i / (maxLen - 1)) * (w - pad * 2));
  const y = (v: number) => h - pad + 6 - (v / maxV) * (h - pad * 1.6);
  return (
    <svg className="chart" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="総資産の推移">
      <line x1={pad} y1={h - pad + 6} x2={w - pad} y2={h - pad + 6} stroke="currentColor" opacity={0.25} />
      {Array.from({ length: maxLen }, (_, i) => (
        <text key={i} x={x(i)} y={h - 6} fontSize="10" textAnchor="middle" fill="currentColor" opacity={0.6}>
          {i === 0 ? '開始' : `第${i}回`}
        </text>
      ))}
      {game.players.map((p) => (
        <g key={p.id}>
          <polyline fill="none" stroke={p.color} strokeWidth={2.5} points={p.history.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
          {p.history.map((v, i) => (
            <circle key={i} cx={x(i)} cy={y(v)} r={3.2} fill={p.color} />
          ))}
        </g>
      ))}
    </svg>
  );
}

export function SettlementModal() {
  const game = useGame((s) => s.game)!;
  const apply = useGame((s) => s.apply);
  const rep = game.lastSettlement;
  if (!rep) return null;
  const isFinal = game.config.maxTurns > 0 && game.turn >= game.config.maxTurns;
  const rows = [...rep.rows].sort((a, b) => a.rank - b.rank);
  return (
    <div className="modal-backdrop is-blocking">
      <div className="modal modal--wide modal--settle" role="dialog" aria-label="決算" data-testid="settlement">
        <header className="modal__head">
          <div>
            <div className="modal__kicker">ターン {rep.turn} 終了</div>
            <h3>第{rep.index}回 研究成果発表 (決算)</h3>
          </div>
        </header>
        <table className="settle-table">
          <thead>
            <tr>
              <th>順位</th>
              <th>研究者</th>
              <th>施設収益</th>
              <th>研究成果</th>
              <th>産出</th>
              <th>総資産</th>
              <th>総合評価</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const p = game.players[r.player];
              const diff = r.prevRank - r.rank;
              return (
                <tr key={r.player} style={{ animationDelay: `${i * 0.12}s` }}>
                  <td className="settle-rank">
                    {r.rank}
                    {diff > 0 && <IconArrowUp size={14} className="good" />}
                    {diff < 0 && <IconArrowDown size={14} className="bad" />}
                  </td>
                  <td>
                    <span className="dot" style={{ background: p.color }} /> {p.name}
                  </td>
                  <td>+{r.facilityIncome.toLocaleString()}</td>
                  <td>+{r.facilityRp}</td>
                  <td>{r.produced.length ? r.produced.map((s) => ELEMENT_MAP[s]?.symbol ?? s).join(' ') : '—'}</td>
                  <td>{r.totalAssets.toLocaleString()}</td>
                  <td>
                    <b>{r.score.toLocaleString()}</b>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.some((r) => r.prevRank - r.rank >= 2 || r.catchUpCard) && (
          <ul className="settle-notes">
            {rows.filter((r) => r.prevRank - r.rank >= 2).map((r) => (
              <li key={`up${r.player}`} className="good">
                大躍進! {game.players[r.player].name} が {r.prevRank}位 → {r.rank}位
              </li>
            ))}
            {rows.filter((r) => r.catchUpCard).map((r) => (
              <li key={`cu${r.player}`}>
                巻き返しのチャンス: {game.players[r.player].name} はカード「{r.catchUpCard}」を得た
              </li>
            ))}
          </ul>
        )}
        <AssetChart game={game} />
        <p className="muted small">施設の収益と研究ポイントは決算ごとに入ります。総合評価には研究成果・発見・合成・目的地・学習も含まれます。</p>
        <div className="modal__foot">
          <button className="btn btn--primary" onClick={() => apply(E.finishSettlement)} autoFocus data-testid="settlement-next">
            {isFinal ? '最終結果へ' : '次の年度へ'}
          </button>
        </div>
      </div>
    </div>
  );
}

const SEG_COLORS: Record<keyof Omit<ScoreBreakdown, 'total'>, string> = {
  funds: '#e2b23e',
  facilities: '#d07a4f',
  research: '#6b8fd6',
  discoveries: '#5fb3a1',
  compounds: '#7cbf5a',
  destinations: '#f0b35a',
  learning: '#4fa3d0',
  elements: '#b07cc6',
};

export function GameOverScreen() {
  const game = useGame((s) => s.game)!;
  const newGame = useGame((s) => s.newGame);
  const goto = useGame((s) => s.goto);
  const results = useMemo(
    () =>
      game.players
        .map((p) => ({ p, s: computeScore(game, p) }))
        .sort((a, b) => b.s.total - a.s.total),
    [game],
  );
  const max = results[0].s.total || 1;
  const winner = results[0].p;
  const replay = () =>
    newGame(
      game.players.map((p) => ({ name: p.name, isCpu: p.isCpu, personality: p.personality, color: p.color })),
      game.config.length,
    );
  return (
    <div className="modal-backdrop is-blocking">
      <div className="modal modal--wide modal--result" role="dialog" aria-label="結果" data-testid="gameover">
        <div className="victory" style={{ ['--pc' as string]: winner.color }}>
          <div className="victory__kicker">最優秀研究者</div>
          <div className="victory__name" data-testid="winner">
            {winner.name}
          </div>
          <div className="victory__score">{results[0].s.total.toLocaleString()} pt</div>
        </div>
        <div className="result-list">
          {results.map(({ p, s }, i) => (
            <div key={p.id} className="result-row">
              <div className="result-row__head">
                <b>{i + 1}位</b> <span className="dot" style={{ background: p.color }} /> {p.name}
                <span className="result-row__total">{s.total.toLocaleString()}</span>
              </div>
              <div className="stack">
                {(Object.keys(SCORE_LABELS) as (keyof typeof SCORE_LABELS)[]).map((k) =>
                  s[k] > 0 ? <div key={k} className="stack__seg" style={{ width: `${(s[k] / max) * 100}%`, background: SEG_COLORS[k] }} title={`${SCORE_LABELS[k]} ${s[k].toLocaleString()}`} /> : null,
                )}
              </div>
              <div className="result-row__detail">
                {(Object.keys(SCORE_LABELS) as (keyof typeof SCORE_LABELS)[]).map((k) => (
                  <span key={k}>
                    <i style={{ background: SEG_COLORS[k] }} />
                    {SCORE_LABELS[k]} {s[k].toLocaleString()}
                  </span>
                ))}
              </div>
              <div className="muted small">
                発見した元素 {p.discovered.length}種 ・ 合成 {Object.keys(p.compounds).length}種 ・ 目的地 {p.destinationsReached}回 ・ クイズ {p.quizCorrect}/{p.quizTotal}
              </div>
            </div>
          ))}
        </div>
        <div className="modal__foot">
          <button className="btn btn--ghost" onClick={() => goto('title')}>
            タイトルへ
          </button>
          <button className="btn btn--primary" onClick={replay} data-testid="replay">
            同じメンバーでもう一度
          </button>
        </div>
      </div>
    </div>
  );
}
