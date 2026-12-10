import type { DayScore } from "../lib/day-score";

/** Background and border for a saved tile, by score. Unsaved tiles keep their own look. */
export const SCORE_TILE_CLASS: Record<NonNullable<DayScore["tone"]>, string> = {
  perfect: "border-score-perfect-line bg-score-perfect text-ink",
  good: "border-score-good-line bg-score-good text-ink",
  low: "border-score-low-line bg-score-low text-ink",
};

/** Text for screen readers, so the result is not carried by colour alone. */
export function scoreLabel(score: DayScore): string {
  if (!score.saved) return "not saved yet";
  const base = `saved, ${score.correct} of ${score.total} correct`;
  return score.tone === "perfect" ? `${base}, all correct` : base;
}

/** The bottom line of a saved tile: the score, with a gold star when everything is correct. */
export function ScoreBadge({ score }: { score: DayScore }) {
  return (
    <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-full bg-white/70 px-1.5 text-xs leading-5 font-extrabold text-ink tabular-nums">
      {score.tone === "perfect" ? (
        <span aria-hidden="true" className="text-[0.85rem] leading-none">
          ⭐
        </span>
      ) : null}
      {score.correct}/{score.total}
    </span>
  );
}

/** Key explaining the tile colours, shown above the day list. */
export function ScoreLegend({ total }: { total: number }) {
  const goodFrom = Math.ceil((total * 2) / 3);
  const items: { tone: NonNullable<DayScore["tone"]>; text: string }[] = [
    { tone: "perfect", text: `All ${total} correct` },
    { tone: "good", text: `${goodFrom}–${total - 1} correct` },
    { tone: "low", text: `Saved, under ${goodFrom} correct` },
  ];
  return (
    <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-sm font-bold text-ink-soft" aria-label="What the colours mean">
      {items.map((item) => (
        <li key={item.tone} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`inline-flex h-5 min-w-5 items-center justify-center rounded-md border px-0.5 text-[0.75rem] leading-none ${SCORE_TILE_CLASS[item.tone]}`}
          >
            {item.tone === "perfect" ? <span>⭐</span> : null}
          </span>
          {item.text}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="inline-block h-5 min-w-5 rounded-md border border-line bg-card" />
        Not saved yet
      </li>
    </ul>
  );
}
