import type { DecDay } from "../data/dec-types";
import { gradeQuestion, type QuestionResult } from "./summary";
import { currentStreak, formatWhen } from "./progress";
import type { DecSubmission } from "./dec-storage";

export function scoreDecSubmission(day: DecDay, submission: DecSubmission | undefined): {
  correct: number;
  total: number;
  results: QuestionResult[];
} {
  const results = day.questions.map((question) => gradeQuestion(question, submission?.answers));
  return {
    correct: results.filter((result) => result.correct).length,
    total: day.questions.length,
    results,
  };
}

function childAnswer(result: QuestionResult): string {
  if (result.parts.length === 1) return result.parts[0]?.value.trim() || "(blank)";
  return result.parts.map((part) => `${part.label}: ${part.value.trim() || "(blank)"}`).join(" · ");
}

export function decSummaryText(days: DecDay[], submissions: DecSubmission[], now = new Date()): string {
  const byDate = new Map(submissions.map((item) => [item.date, item]));
  const lines = [
    "Ruveer’s Math Practice: Nov–Dec 2026 set",
    "For Mum and Dad",
    `Exported ${formatWhen(now.toISOString(), now)}`,
    "",
    `Days saved: ${submissions.length} of ${days.length}`,
    `Streak: ${currentStreak(submissions.map((s) => ({ day: 0, answers: s.answers, submittedAt: s.submittedAt })), now)}`,
    "",
  ];
  for (const day of days) {
    const submission = byDate.get(day.date);
    if (!submission) {
      lines.push(`${day.label} · ${day.topic}: not saved`);
      continue;
    }
    const score = scoreDecSubmission(day, submission);
    lines.push(`${day.label} · ${day.topic} · ${score.correct}/${score.total} · ${formatWhen(submission.submittedAt, now)}`);
    for (const result of score.results) {
      const q = day.questions[result.question.n - 1];
      const mark = result.correct ? "match" : "check";
      lines.push(`${result.question.n}. ${result.question.prompt.replace(/\n/g, " ")}`);
      if (q?.visual) lines.push(`   (${q.visual.alt})`);
      lines.push(`   Ruveer: ${childAnswer(result)}`);
      lines.push(`   Key: ${result.question.keyLine} (${mark})`);
    }
    lines.push("");
  }
  return lines.join("\n").trim() + "\n";
}
