import { gradeQuestion } from "./summary";
import type { Question } from "../data/types";

/** A saved day, as stored. Only current (non-superseded) saves are ever passed in. */
type SavedAnswers = { answers: Record<string, string> } | undefined;

export type ScoreTone = "perfect" | "good" | "low";

export type DayScore = {
  /** True when this day has a current saved set of answers. */
  saved: boolean;
  correct: number;
  total: number;
  /** null when the day is not saved. */
  tone: ScoreTone | null;
};

/**
 * Tone for a saved day:
 * - perfect: every question correct (gold star + green)
 * - good: at least two-thirds correct (10 of 15, 8 of 12) (light green)
 * - low: saved, but fewer than two-thirds correct (yellow)
 */
export function scoreTone(correct: number, total: number): ScoreTone {
  if (total > 0 && correct >= total) return "perfect";
  if (total > 0 && correct * 3 >= total * 2) return "good";
  return "low";
}

/** Scores a day with the app's existing grader, one mark per question (all parts must be right). */
export function dayScore(questions: readonly Question[], submission: SavedAnswers): DayScore {
  const total = questions.length;
  if (!submission) return { saved: false, correct: 0, total, tone: null };
  const correct = questions.filter((question) => gradeQuestion(question, submission.answers).correct).length;
  return { saved: true, correct, total, tone: scoreTone(correct, total) };
}
