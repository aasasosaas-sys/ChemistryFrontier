// 学習記録と復習スケジュール。ゲームのセーブとは別に、プレイヤー個人の記録として保存する。

export const REVIEW_INTERVALS_DAYS = [0, 1, 3, 7, 14, 30];

export interface AnswerRecord {
  questionId: string;
  correct: boolean;
  /** 正解したが自信がなかった */
  unsure: boolean;
  timeMs: number;
  at: string; // ISO
  mistakeCause?: string;
}

export interface QuestionStat {
  questionId: string;
  attempts: number;
  correct: number;
  streak: number;
  /** 復習間隔の段階 (REVIEW_INTERVALS_DAYS の添字) */
  stage: number;
  nextReview: string; // ISO date
  lastCause?: string;
}

export interface LearningData {
  version: 1;
  history: AnswerRecord[];
  stats: Record<string, QuestionStat>;
}

export function emptyLearning(): LearningData {
  return { version: 1, history: [], stats: {} };
}

function addDays(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * 回答を記録して次回の復習日を決める。
 * - 正解かつ自信あり: 段階を1つ進める
 * - 正解だが自信なし: 段階を据え置き (同じ間隔でもう一度)
 * - 不正解: 段階を0 (当日) に戻す
 */
export function recordAnswer(data: LearningData, rec: AnswerRecord, now = new Date()): LearningData {
  const prev = data.stats[rec.questionId] ?? { questionId: rec.questionId, attempts: 0, correct: 0, streak: 0, stage: 0, nextReview: addDays(now, 0) };
  let stage = prev.stage;
  if (!rec.correct) stage = 0;
  else if (!rec.unsure) stage = Math.min(REVIEW_INTERVALS_DAYS.length - 1, stage + 1);
  const stat: QuestionStat = {
    questionId: rec.questionId,
    attempts: prev.attempts + 1,
    correct: prev.correct + (rec.correct ? 1 : 0),
    streak: rec.correct ? prev.streak + 1 : 0,
    stage,
    nextReview: addDays(now, REVIEW_INTERVALS_DAYS[stage]),
    lastCause: rec.correct ? prev.lastCause : rec.mistakeCause ?? prev.lastCause,
  };
  const history = [...data.history, rec].slice(-2000);
  return { ...data, history, stats: { ...data.stats, [rec.questionId]: stat } };
}

export function dueQuestions(data: LearningData, now = new Date()): string[] {
  const today = now.toISOString().slice(0, 10);
  return Object.values(data.stats)
    .filter((s) => s.nextReview <= today && (s.streak < 3 || s.stage < 3))
    .map((s) => s.questionId);
}

/** 単元別の理解度 (正答率) */
export function unitMastery(data: LearningData, unitOf: (qid: string) => string | undefined): Record<string, { attempts: number; rate: number }> {
  const acc: Record<string, { attempts: number; correct: number }> = {};
  for (const r of data.history) {
    const u = unitOf(r.questionId);
    if (!u) continue;
    acc[u] ??= { attempts: 0, correct: 0 };
    acc[u].attempts += 1;
    if (r.correct) acc[u].correct += 1;
  }
  return Object.fromEntries(Object.entries(acc).map(([u, v]) => [u, { attempts: v.attempts, rate: v.correct / v.attempts }]));
}

const LS_KEY = 'cf-learning';

export function loadLearning(): LearningData {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return emptyLearning();
    const d = JSON.parse(raw) as LearningData;
    if (d.version !== 1 || !Array.isArray(d.history)) return emptyLearning();
    return d;
  } catch {
    return emptyLearning();
  }
}

export function saveLearning(d: LearningData) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(d));
  } catch {
    // 容量超過などは無視 (ゲーム進行を止めない)
  }
}
