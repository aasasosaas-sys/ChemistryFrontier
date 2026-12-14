import { useMemo, useState } from 'react';
import type { GameState } from '@/types/game';
import { COMPOUNDS, COMPOUND_MAP } from '@/chemistry/compounds';
import { ELEMENT_MAP } from '@/chemistry/elements';
import { buildFormula, chargeSum, countSide, formatEquation, prettyChem, subscript, superscriptIon } from '@/chemistry/formula';
import * as E from '@/game/engine';
import { useGame } from '@/stores/gameStore';

// 合成ラボ (学習段階 Lv.1〜2): 目標の物質名だけを見て、元素の種類と原子数の比を自分で組み立てる。
// 成功後は「化学式 (組成)」と「実際の反応式 (粒子の組み換え)」を区別して示し、原子数保存を確認する。

type Stage = { kind: 'pick' } | { kind: 'build'; id: string; message?: string; tries: number } | { kind: 'done'; id: string; next: GameState };

export function SynthModal({ game }: { game: GameState }) {
  const apply = useGame((s) => s.apply);
  const p = game.players[game.current];
  const [stage, setStage] = useState<Stage>({ kind: 'pick' });
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [showCharge, setShowCharge] = useState(false);

  // 手持ちの元素だけで作れるか (目安表示)
  const feasible = (id: string) => Object.entries(COMPOUND_MAP[id].composition).every(([k, n]) => (p.elements[k] ?? 0) >= n);
  const palette = useMemo(() => {
    // 組み立てに使える元素: 発見済み + 所持 (+ よく使う H, C, N, O)
    const set = new Set([...p.discovered, ...Object.keys(p.elements)]);
    return [...set].filter((s) => ELEMENT_MAP[s]).sort((a, b) => ELEMENT_MAP[a].z - ELEMENT_MAP[b].z);
  }, [p]);

  if (stage.kind === 'pick') {
    const sorted = [...COMPOUNDS].sort((a, b) => Number(feasible(b.id)) - Number(feasible(a.id)) || a.difficulty - b.difficulty);
    return (
      <div className="modal modal--wide" role="dialog" aria-label="合成ラボ" data-testid="synth">
        <header className="modal__head">
          <div>
            <div className="modal__kicker">合成ラボ</div>
            <h3>どの物質を合成する?</h3>
          </div>
        </header>
        <p className="muted">物質名から、構成する元素と原子の数の比を自分で組み立てます。手持ちの元素が足りるものには印がついています。</p>
        <div className="synth-targets">
          {sorted.map((c) => (
            <button
              key={c.id}
              className={`synth-target${feasible(c.id) ? ' is-ok' : ''}`}
              onClick={() => {
                setCounts({});
                setShowCharge(false);
                setStage({ kind: 'build', id: c.id, tries: 0 });
              }}
            >
              <b>{c.nameJa}</b>
              <span className="muted small">{'★'.repeat(c.difficulty)}{p.compounds[c.id] ? ` ・ 合成済み ×${p.compounds[c.id]}` : ''}</span>
              {feasible(c.id) && <span className="tag-ok">材料あり</span>}
            </button>
          ))}
        </div>
        <div className="modal__foot">
          <button className="btn btn--ghost" onClick={() => apply(E.skipPending)}>
            合成しない
          </button>
        </div>
      </div>
    );
  }

  const c = COMPOUND_MAP[stage.id];

  if (stage.kind === 'done') {
    const eq = c.formationEquation;
    const left = countSide(eq.reactants);
    const right = countSide(eq.products);
    return (
      <div className="modal modal--wide" role="dialog" aria-label="合成成功">
        <header className="modal__head">
          <div>
            <div className="modal__kicker">合成成功</div>
            <h3>
              {c.nameJa} <span className="formula">{subscript(c.formula)}</span>
            </h3>
          </div>
        </header>
        <div className="two-col">
          <div className="explain-box">
            <div className="explain-box__label">化学式 (組成)</div>
            <div className="big-formula">{subscript(c.formula)}</div>
            <p>この物質を構成する元素と、その原子 (イオン) の数の比を表す。</p>
            {c.ions && (
              <p>
                電荷: {c.ions.map((i) => `${superscriptIon(i.symbol + (Math.abs(i.charge) === 1 ? '' : Math.abs(i.charge)) + (i.charge > 0 ? '+' : '-'))} ×${c.composition[i.symbol]}`).join(' と ')} → 合計 {chargeSum(c.ions, c.composition)}
              </p>
            )}
          </div>
          <div className="explain-box">
            <div className="explain-box__label">実際の反応 (単体からの生成)</div>
            <div className="big-formula small">{subscript(formatEquation(eq))}</div>
            <p>反応式では粒子が組み換わる。係数は物質量 (粒子の数) の比。</p>
            <table className="atom-table">
              <thead>
                <tr>
                  <th>原子</th>
                  <th>左辺</th>
                  <th>右辺</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(left).map((k) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>{left[k]}</td>
                    <td className={left[k] === right[k] ? 'good' : 'bad'}>{right[k] ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="small muted">原子の数は両辺で等しい (原子数の保存 → 質量保存の法則)。</p>
            {c.equationNote && <p className="small muted">{c.equationNote}</p>}
          </div>
        </div>
        <p className="muted">{prettyChem(c.description)}</p>
        <div className="modal__foot">
          <button className="btn btn--primary" onClick={() => apply(() => stage.next)} data-testid="synth-done" autoFocus>
            次へ
          </button>
        </div>
      </div>
    );
  }

  // build
  const formula = buildFormula(palette, counts);
  /** 価数のヒント。この化合物に含まれるイオンならその価数、そうでなければ代表的なイオンをすべて */
  const ionHint = (sym: string): string => {
    const inCompound = c.ions?.find((i) => i.symbol === sym);
    if (inCompound) return superscriptIon(sym + (Math.abs(inCompound.charge) === 1 ? '' : Math.abs(inCompound.charge)) + (inCompound.charge > 0 ? '+' : '-'));
    const ions = ELEMENT_MAP[sym].ions;
    return ions.length ? ions.map(superscriptIon).join(' / ') : 'イオンになりにくい';
  };
  // 選んだ個数での電荷の合計 (イオン結晶のときだけ)
  const liveCharge = c.ions
    ? c.ions.reduce((a, i) => a + i.charge * (counts[i.symbol] ?? 0), 0)
    : null;
  const used = Object.keys(counts).filter((k) => counts[k] > 0);
  // 化合物に含まれない元素を選んでいると、電荷の合計は意味を持たない (0 でも成功色にしない)
  const foreign = c.ions ? used.filter((k) => !c.ions!.some((i) => i.symbol === k)) : [];
  const tryIt = () => {
    const { state, result } = E.synthesize(game, c.id, counts);
    if (result.ok) {
      // 解説を読んでから進めるので、合成後の state は「次へ」で反映する
      setStage({ kind: 'done', id: c.id, next: state });
      return;
    }
    let msg = result.message;
    if (result.reason === 'wrong-ratio' && c.ions) msg += ' ヒント: 正と負の電荷の合計が 0 になる比を考えよう (「イオンの価数を見る」で確認できる)。';
    if (result.reason === 'wrong-ratio' && !c.ions) msg += ' ヒント: 組み立てているのは分子1個です。化合物の分子式と照らし合わせ、元素記号の右下の数字を原子数として数えよう。数字が省略されていれば1個です。';
    if (result.reason === 'wrong-elements') msg += ' ヒント: 物質名に含まれる元素名に注目しよう (例: 「酸化〜」なら酸素、「塩化〜」なら塩素)。';
    setStage({ ...stage, message: msg, tries: stage.tries + 1 });
  };
  return (
    <div className="modal modal--wide" role="dialog" aria-label="化学式の組み立て">
      <header className="modal__head">
        <div>
          <div className="modal__kicker">合成ラボ ・ 化学式を組み立てる</div>
          <h3>{c.nameJa}</h3>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={() => setStage({ kind: 'pick' })}>
          物質を選びなおす
        </button>
      </header>
      <div className="builder">
        <div className="builder__formula" aria-live="polite">
          {formula ? subscript(formula) : <span className="muted">元素を選んで原子の数を決めよう</span>}
        </div>
        <div className="builder__grid">
          {palette.map((s) => {
            const el = ELEMENT_MAP[s];
            const n = counts[s] ?? 0;
            return (
              <div key={s} className={`builder__el cat-${el.category}${n > 0 ? ' is-on' : ''}`}>
                <div className="builder__sym">
                  <b>{s}</b>
                  <small>{el.nameJa}</small>
                  <small className="muted">所持 {p.elements[s] ?? 0}</small>
                </div>
                <div className="stepper">
                  <button onClick={() => setCounts({ ...counts, [s]: Math.max(0, n - 1) })} aria-label={`${s} を減らす`}>
                    −
                  </button>
                  <span>{n}</span>
                  <button onClick={() => setCounts({ ...counts, [s]: Math.min(6, n + 1) })} aria-label={`${s} を増やす`}>
                    +
                  </button>
                </div>
                {showCharge && <div className="small">{ionHint(s)}</div>}
              </div>
            );
          })}
        </div>
        {showCharge && liveCharge !== null && used.length > 0 && foreign.length > 0 && (
          <div className="builder__charge">この化合物に含まれない元素が選ばれています。対象の構成イオンだけを選ぶと、電荷の合計を確認できます。</div>
        )}
        {showCharge && liveCharge !== null && used.length > 0 && foreign.length === 0 && (
          <div className={`builder__charge${liveCharge === 0 ? ' is-ok' : ''}`}>
            電荷の合計: {c.ions!.map((i) => `${counts[i.symbol] ?? 0}×(${i.charge > 0 ? '+' : '−'}${Math.abs(i.charge)})`).join(' + ')} = {liveCharge > 0 ? '+' : ''}
            {liveCharge}
          </div>
        )}
        {stage.message && <div className="builder__msg">{stage.message}</div>}
      </div>
      <div className="modal__foot">
        <button className="btn btn--ghost" onClick={() => setShowCharge(!showCharge)}>
          {showCharge ? 'イオンの価数を隠す' : 'イオンの価数を見る'}
        </button>
        <button className="btn btn--ghost" onClick={() => apply(E.skipPending)}>
          やめる
        </button>
        <button className="btn btn--primary" disabled={used.length === 0} onClick={tryIt}>
          合成する
        </button>
      </div>
    </div>
  );
}
