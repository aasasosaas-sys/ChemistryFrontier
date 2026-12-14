// 学習問題の型。問題データは src/data/questions/*.json に分離して置く。

export type QuestionType = 'choice' | 'truefalse' | 'numeric';

export interface QuestionBase {
  id: string;
  subject: 'chem-basic' | 'chem';
  /** 単元ID (CHEMISTRY.md の単元表) */
  unit: string;
  /** 難易度 1:中学復習 … 6:大学入試発展 */
  difficulty: 1 | 2 | 3 | 4 | 5 | 6;
  prompt: string;
  explanation: string;
  hint?: string;
  related?: string[];
  prerequisites?: string[];
  timeSec: number;
  /** 出題されるゲーム内イベント ('quiz-tile' 'event-trouble' など) */
  gameEvents?: string[];
  references?: string[];
  verification: 'unverified' | 'claude-checked' | 'codex-checked' | 'human-checked';
}

export interface ChoiceQuestion extends QuestionBase {
  type: 'choice';
  choices: string[];
  answer: number;
  /** 各選択肢が誤りである理由 (正解の位置は空文字) */
  wrongReasons: string[];
}

export interface TrueFalseQuestion extends QuestionBase {
  type: 'truefalse';
  answer: boolean;
  /** 誤った側を選んだときの説明 */
  wrongReason: string;
}

export interface NumericQuestion extends QuestionBase {
  type: 'numeric';
  answer: number;
  /** 許容誤差 (絶対値) */
  tolerance: number;
  unitLabel?: string;
  wrongReason: string;
}

export type Question = ChoiceQuestion | TrueFalseQuestion | NumericQuestion;

export type AnswerValue = number | boolean;

export function checkAnswer(q: Question, value: AnswerValue): boolean {
  switch (q.type) {
    case 'choice':
      return value === q.answer;
    case 'truefalse':
      return value === q.answer;
    case 'numeric':
      return typeof value === 'number' && Number.isFinite(value) && Math.abs(value - q.answer) <= q.tolerance + 1e-9;
  }
}

export const DIFFICULTY_LABEL: Record<number, string> = {
  1: '中学復習',
  2: '高校基礎',
  3: '教科書標準',
  4: '共通テスト基礎',
  5: '共通テスト応用',
  6: '大学入試発展',
};

/** 誤答原因 (学習記録用) */
export const MISTAKE_CAUSES = [
  { id: 'knowledge', label: '知識不足' },
  { id: 'calc', label: '計算ミス' },
  { id: 'unit', label: '単位換算ミス' },
  { id: 'misread', label: '問題文の読み違い' },
  { id: 'condition', label: '条件の見落とし' },
  { id: 'confusion', label: '概念の混同' },
  { id: 'graph', label: 'グラフの誤読' },
  { id: 'guess', label: '根拠のない推測' },
] as const;
