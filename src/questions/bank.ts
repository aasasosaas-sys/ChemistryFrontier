import type { Question } from './types';
import w1 from '@/data/questions/chem_basic_w1.json';

// 問題バンク。問題データ本体は src/data/questions/*.json に置き、ここで束ねる。
// 問題数が増えたら動的 import によるワールド単位の遅延読み込みに切り替える (ROADMAP.md)。

export const QUESTIONS: Question[] = w1 as Question[];

export const QUESTION_MAP: Record<string, Question> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

export function getQuestion(id: string): Question {
  const q = QUESTION_MAP[id];
  if (!q) throw new Error(`未知の問題ID: ${id}`);
  return q;
}
