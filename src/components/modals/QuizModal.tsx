import { useMemo, useRef, useState } from 'react';
import type { Pending } from '@/types/game';
import { getQuestion } from '@/questions/bank';
import { checkAnswer, DIFFICULTY_LABEL, MISTAKE_CAUSES, type AnswerValue } from '@/questions/types';
import { UNIT_LABEL } from '@/questions/units';
import * as E from '@/game/engine';
import { useGame } from '@/stores/gameStore';

// クイズ: 解答 → 正誤と解説 (なぜ正しいか / 選んだ誤答の理由) → 誤答原因の記録 → 次へ

export function QuizModal({ pending }: { pending: Extract<Pending, { kind: 'quiz' }> }) {
  const q = useMemo(() => getQuestion(pending.questionId), [pending.questionId]);
  const apply = useGame((s) => s.apply);
  const recordQuiz = useGame((s) => s.recordQuiz);
  const started = useRef(performance.now());
  const [value, setValue] = useState<AnswerValue | null>(null);
  const [numText, setNumText] = useState('');
  const [unsure, setUnsure] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [result, setResult] = useState<{ correct: boolean; timeMs: number } | null>(null);
  const [cause, setCause] = useState<string | undefined>();

  const submit = (v: AnswerValue) => {
    if (result) return;
    setValue(v);
    setResult({ correct: checkAnswer(q, v), timeMs: performance.now() - started.current });
  };

  const next = () => {
    if (!result) return;
    recordQuiz({ questionId: q.id, correct: result.correct, unsure: result.correct && unsure, timeMs: Math.round(result.timeMs), at: new Date().toISOString(), mistakeCause: result.correct ? undefined : cause });
    apply((g) => E.answerQuiz(g, result.correct));
  };

  const rewardText = [pending.reward.funds ? `資金 ${pending.reward.funds > 0 ? '+' : ''}${pending.reward.funds.toLocaleString()}` : '', pending.reward.rp ? `研究 +${pending.reward.rp}` : ''].filter(Boolean).join(' / ');
  const penaltyText = pending.penalty ? [pending.penalty.funds ? `資金 ${pending.penalty.funds.toLocaleString()}` : '', pending.penalty.rp ? `研究 ${pending.penalty.rp > 0 ? '+' : ''}${pending.penalty.rp}` : ''].filter(Boolean).join(' / ') : '';

  return (
    <div className="modal modal--quiz" role="dialog" aria-label="クイズ" data-testid="quiz">
      <header className="modal__head">
        <div>
          <div className="modal__kicker">{pending.title}</div>
          <h3>
            {UNIT_LABEL[q.unit] ?? q.unit} <span className="badge">Lv.{q.difficulty} {DIFFICULTY_LABEL[q.difficulty]}</span>
          </h3>
        </div>
        <div className="quiz-stakes">
          <div>
            正解: <b className="good">{rewardText}</b>
          </div>
          {penaltyText && (
            <div>
              不正解: <b className={pending.penalty?.funds && pending.penalty.funds < 0 ? 'bad' : ''}>{penaltyText}</b>
            </div>
          )}
        </div>
      </header>
      <p className="quiz-prompt">{q.prompt}</p>

      {q.type === 'choice' && (
        <div className="quiz-choices">
          {q.choices.map((c, i) => {
            const state = result ? (i === q.answer ? 'is-correct' : i === value ? 'is-wrong' : 'is-dim') : '';
            return (
              <button key={i} className={`choice ${state}`} onClick={() => submit(i)} disabled={!!result} data-testid={`choice-${i}`}>
                <span className="choice__no">{i + 1}</span>
                {c}
              </button>
            );
          })}
        </div>
      )}
      {q.type === 'truefalse' && (
        <div className="quiz-tf">
          {[true, false].map((v) => {
            const state = result ? (v === q.answer ? 'is-correct' : v === value ? 'is-wrong' : 'is-dim') : '';
            return (
              <button key={String(v)} className={`choice choice--tf ${state}`} onClick={() => submit(v)} disabled={!!result} data-testid={`tf-${v}`}>
                {v ? '正しい' : '誤り'}
              </button>
            );
          })}
        </div>
      )}
      {q.type === 'numeric' && (
        <form
          className="quiz-num"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(numText.replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)));
            if (numText.trim() !== '' && Number.isFinite(n)) submit(n);
          }}
        >
          <input className="input input--num" inputMode="decimal" value={numText} onChange={(e) => setNumText(e.target.value)} disabled={!!result} aria-label="数値で解答" data-testid="num-input" autoFocus />
          {q.unitLabel && <span>{q.unitLabel}</span>}
          <button className="btn btn--primary" disabled={!!result || numText.trim() === ''}>
            解答
          </button>
        </form>
      )}

      {!result && (
        <div className="quiz-tools">
          <label className="check">
            <input type="checkbox" checked={unsure} onChange={(e) => setUnsure(e.target.checked)} />
            自信がない
          </label>
          {q.hint && (
            <button className="btn btn--ghost btn--sm" onClick={() => setShowHint(true)} disabled={showHint}>
              ヒント
            </button>
          )}
          {showHint && <div className="hint">{q.hint}</div>}
        </div>
      )}

      {result && (
        <div className={`quiz-result ${result.correct ? 'is-good' : 'is-bad'}`} data-testid="quiz-result">
          <div className="quiz-result__head">{result.correct ? '正解!' : '不正解'}</div>
          {!result.correct && (
            <div className="quiz-result__why">
              {q.type === 'choice' && typeof value === 'number' && q.wrongReasons[value] && (
                <p>
                  <b>選んだ答えが違う理由:</b> {q.wrongReasons[value]}
                </p>
              )}
              {q.type !== 'choice' && (
                <p>
                  <b>ポイント:</b> {q.wrongReason}
                </p>
              )}
              {q.type === 'numeric' && (
                <p>
                  正解: <b>{q.answer}</b> {q.unitLabel}
                </p>
              )}
            </div>
          )}
          <p className="quiz-result__exp">
            <b>解説:</b> {q.explanation}
          </p>
          {!result.correct && (
            <div className="cause">
              <div className="muted small">間違えた原因は? (学習記録に残ります)</div>
              <div className="chips">
                {MISTAKE_CAUSES.map((c) => (
                  <button key={c.id} className={`chip chip--btn${cause === c.id ? ' is-on' : ''}`} onClick={() => setCause(c.id)}>
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="modal__foot">
            <button className="btn btn--primary" onClick={next} data-testid="quiz-next" autoFocus>
              次へ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
