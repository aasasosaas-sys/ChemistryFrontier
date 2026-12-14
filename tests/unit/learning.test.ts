import { describe, expect, it } from 'vitest';
import { dueQuestions, emptyLearning, recordAnswer, REVIEW_INTERVALS_DAYS } from '@/systems/learning';

describe('学習記録と復習', () => {
  const now = new Date('2026-12-14T09:00:00Z');
  it('自信ありの正解で復習間隔が伸びる', () => {
    let d = emptyLearning();
    d = recordAnswer(d, { questionId: 'Q', correct: true, unsure: false, timeMs: 1000, at: now.toISOString() }, now);
    expect(d.stats.Q.stage).toBe(1);
    expect(d.stats.Q.nextReview).toBe('2026-12-15');
  });
  it('自信なしの正解は間隔を据え置く', () => {
    let d = emptyLearning();
    d = recordAnswer(d, { questionId: 'Q', correct: true, unsure: true, timeMs: 1000, at: now.toISOString() }, now);
    expect(d.stats.Q.stage).toBe(0);
    expect(dueQuestions(d, now)).toContain('Q');
  });
  it('不正解で当日に戻る', () => {
    let d = emptyLearning();
    for (let i = 0; i < 3; i++) d = recordAnswer(d, { questionId: 'Q', correct: true, unsure: false, timeMs: 1, at: '' }, now);
    expect(d.stats.Q.stage).toBe(3);
    d = recordAnswer(d, { questionId: 'Q', correct: false, unsure: false, timeMs: 1, at: '', mistakeCause: 'calc' }, now);
    expect(d.stats.Q.stage).toBe(0);
    expect(d.stats.Q.streak).toBe(0);
    expect(d.stats.Q.lastCause).toBe('calc');
  });
  it('復習間隔は 当日/1/3/7/14/30 日', () => {
    expect(REVIEW_INTERVALS_DAYS).toEqual([0, 1, 3, 7, 14, 30]);
  });
});
