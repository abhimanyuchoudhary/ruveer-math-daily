import { q1Days } from "../data/q1-days";
import { Button } from "./ui/button";
import { dayScore } from "../lib/day-score";
import { SCORE_TILE_CLASS, ScoreBadge, ScoreLegend, scoreLabel } from "./ScoreTile";
import { SetTabs } from "./SetTabs";
import { currentStreak, formatWhen } from "../lib/progress";
import { todayIso, type Q1Submission } from "../lib/q1-storage";

type Q1HomeProps = {
  submissions: Q1Submission[];
  saveBlocked: boolean;
  onOpenDay: (date: string) => void;
  onOpenParent: () => void;
};

const MONTH_NAMES: Record<string, string> = { "01": "January", "02": "February", "03": "March" };

export function Q1Home({ submissions, saveBlocked, onOpenDay, onOpenParent }: Q1HomeProps) {
  const done = new Set(submissions.map((item) => item.date));
  const byDate = new Map(submissions.map((item) => [item.date, item]));
  const today = todayIso();
  const todayDay = q1Days.find((day) => day.date === today);
  const first = q1Days[0]!;
  const last = q1Days[q1Days.length - 1]!;
  const streak = currentStreak(submissions.map((s) => ({ day: 0, answers: s.answers, submittedAt: s.submittedAt })));
  const latest = [...submissions].sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt))[0];
  const latestDay = latest ? q1Days.find((day) => day.date === latest.date) : undefined;
  const months = ["01", "02", "03"].map((month) => ({
    month,
    days: q1Days.filter((day) => day.date.slice(5, 7) === month),
  }));

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <SetTabs active="q1" />
      <header>
        <p className="text-sm font-extrabold tracking-[0.16em] text-teal uppercase">Harder daily maths</p>
        <h1 className="mt-1 font-display text-[2.35rem] leading-none font-semibold text-ink">1 Jan to 31 Mar</h1>
        <p className="mt-3 max-w-sm text-lg text-ink-soft">
          One page for every date. 15 questions a day with bigger numbers and longer problems. It gets a little harder each month. Your answers stay on this phone for Mum and Dad.
        </p>
      </header>

      {saveBlocked ? (
        <p className="mt-4 rounded-2xl bg-miss-soft px-4 py-3 text-base text-miss" role="status">
          This browser is blocking saved answers. You can still practise, but Mum and Dad will not see them after you close the page.
        </p>
      ) : null}

      <section className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-3xl bg-amber-soft px-4 py-4">
          <p className="text-sm font-bold text-amber">Streak</p>
          <p className="mt-1 text-3xl font-extrabold text-ink">{streak}</p>
          <p className="text-sm text-ink-soft">{streak === 1 ? "day in a row" : "days in a row"}</p>
        </div>
        <div className="rounded-3xl bg-accent px-4 py-4">
          <p className="text-sm font-bold text-teal-dark">Days saved</p>
          <p className="mt-1 text-3xl font-extrabold text-ink">
            {done.size}/{q1Days.length}
          </p>
          <p className="text-sm text-ink-soft">on this phone</p>
        </div>
      </section>

      {latest && latestDay ? (
        <p className="mt-3 text-base text-stone">
          Last save: {latestDay.label}, {formatWhen(latest.submittedAt)}
        </p>
      ) : (
        <p className="mt-3 text-base text-stone">Nothing saved yet in this set.</p>
      )}

      {todayDay ? (
        <section className="mt-5 rounded-3xl bg-card p-4 shadow-[0_10px_30px_rgba(28,36,48,0.05)] ring-2 ring-amber">
          <p className="text-sm font-extrabold tracking-wide text-amber uppercase">Today</p>
          <h2 className="mt-1 text-2xl font-extrabold">{todayDay.label}</h2>
          <p className="text-base font-bold text-stone">{todayDay.topic}</p>
          <Button className="mt-4 w-full" size="touch" onClick={() => onOpenDay(todayDay.date)}>
            {done.has(todayDay.date) ? `Open ${todayDay.label}` : `Start ${todayDay.label}`}
          </Button>
        </section>
      ) : today < first.date ? (
        <section className="mt-5 rounded-3xl bg-card p-4 ring-1 ring-line">
          <p className="text-sm font-extrabold tracking-wide text-amber uppercase">Coming up</p>
          <h2 className="mt-1 text-2xl font-extrabold">Starts {first.label}</h2>
          <Button className="mt-4 w-full" size="touch" onClick={() => onOpenDay(first.date)}>
            Take a look at {first.label}
          </Button>
        </section>
      ) : (
        <section className="mt-5 rounded-3xl bg-good-soft px-4 py-5">
          <h2 className="text-2xl font-extrabold text-good">That was the last day, {last.label}.</h2>
          <p className="mt-1 text-base text-ink-soft">You can still open any date below.</p>
        </section>
      )}

      {months.map(({ month, days }) => (
        <section key={month} className="mt-6">
          <h2 className="text-lg font-extrabold">{MONTH_NAMES[month]}</h2>
          {month === "01" ? <ScoreLegend total={days[0]?.questions.length ?? 15} /> : null}
          <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {days.map((day) => {
              const score = dayScore(day.questions, byDate.get(day.date));
              const isToday = day.date === today;
              const [weekday, dom] = day.label.split(" ");
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => onOpenDay(day.date)}
                  aria-label={`${day.label}, ${scoreLabel(score)}${isToday ? ", today" : ""}`}
                  className={`flex min-h-[4.5rem] flex-col items-center justify-center rounded-2xl border text-ink transition active:scale-[0.98] ${
                    score.tone
                      ? `${SCORE_TILE_CLASS[score.tone]}${isToday ? " ring-2 ring-amber" : ""}`
                      : isToday
                        ? "border-amber bg-card ring-2 ring-amber"
                        : "border-line bg-card"
                  }`}
                >
                  <span className="text-xs font-extrabold tracking-wide uppercase text-stone">
                    {weekday}
                  </span>
                  <span className="text-2xl leading-none font-extrabold">{dom}</span>
                  {score.saved ? (
                    <ScoreBadge score={score} />
                  ) : (
                    <span className={`mt-0.5 text-xs font-bold ${isToday ? "text-amber" : "text-stone"}`}>
                      {isToday ? "Today" : "Open"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <footer className="mt-8 flex flex-col items-start gap-3 border-t border-line pt-5">
        <p className="text-sm text-stone">Streak counts calendar days with at least one save, including today or yesterday.</p>
        <Button variant="outline" size="touch" className="w-full bg-card" onClick={onOpenParent}>
          For Mum or Dad
        </Button>
      </footer>
    </div>
  );
}
