# Ruveer’s Math Practice

A phone-first practice book for Ruveer: 30 days, 12 questions a day. He picks a day, types his answers, and saves them on that phone. Mum or Dad open Parent review to compare his answers with the key.

There is no account and no server. Answers live in the browser’s local storage.

## Open it on this computer

```bash
npm install
npm run dev
```

Then open [http://127.0.0.1:43123](http://127.0.0.1:43123).

On a phone on the same Wi-Fi, use the Network address Vite prints.

## How Ruveer uses it

1. Tap a day, or **Start Day …** on the home screen.
2. Type an answer in each box. Questions with two parts (change and what is left, perimeter and area) have two boxes.
3. Tap **Save for Mum and Dad**.
4. The page says it is saved, and marks which answers match. It does not show the correct answers.

The home screen keeps a checklist of saved days and a streak. The streak is calendar days in a row with at least one save, counting today, or yesterday if nothing is saved yet today.

## Parent review

Tap **For Mum or Dad** and enter the PIN.

The default PIN is `1234`. Change it in `src/lib/pin.ts`:

```ts
// Parent PIN. Change this string if you want a different code.
export const PARENT_PIN = "1234";
```

The PIN is only a lock on this phone. It is not a password on a server, and it is visible in the page’s code.

Parent review shows each day, the time it was saved, Ruveer’s answers, the answer key, and the score. From there you can:

- **Copy summary** — plain text you can paste into a note or message
- **Download JSON** — `ruveer-math-answers.json`, to move answers to another phone
- **Choose JSON file** or paste JSON — import those answers (a newer save wins)
- **Clear this day** or **Clear all saved answers**

Lock hides the review until the PIN is entered again. Closing the browser tab locks it too.

## Day 1

Day 1 is the approved set in [`content/day1-questions.md`](content/day1-questions.md). The app must keep those questions and the answer key word for word. `npm run check` fails if they drift.

Days 2–30 are a mixed stretch for a strong Year 3, with some early Year 4–5 ideas: the four operations, fractions, a first look at decimals, measurement, time, AED, perimeter and area, remainders, work and hours, speed, percentages, simple probability, ratios, and patterns.

## Nov–Dec 2026 set (dated days)

A second, separate set sits behind the **Nov–Dec 2026** tab at the top of the home screen: 33 days, one for every date from Sun 29 Nov to Thu 31 Dec 2026, with 15 questions each. They are a little harder than Days 1–30 and bring in Year 3 ideas the first set does not use: Roman numerals, 24-hour time, reading analogue clocks to the minute, bar charts, pictograms and tables, fractions of shapes, equivalent fractions, rounding, place value, right angles and parallel and perpendicular lines, 2D and 3D shape facts, mm, calendar questions and number puzzles.

- The first set is untouched. Its answers stay under `ruveer-math-practice-v1`.
- The new set saves under its own key, `ruveer-math-practice-dec26-v1`, keyed by ISO date (for example `2026-11-30`).
- Parent review: open **For Mum or Dad** and use the same PIN. The Days 1–30 review has a **Nov–Dec 2026 set** card, and the Nov–Dec home opens its own review. Both share one unlock and one Lock button, but have separate answer lists, summaries, JSON exports and clear buttons.
- Today’s date (from the phone) is highlighted and gets a card at the top of the Nov–Dec tab.

The questions are generated, not typed by hand:

```bash
npm run gen:dec     # rewrites src/data/dec-days.generated.ts (answers computed in code)
npm run check       # Day 1 text, plus the Nov–Dec checks below
```

`scripts/check-dec.ts` checks 33 days × 15 questions, the date labels, no duplicates (also against Days 1–30), no stray text, that the grader accepts every key, and re-computes every answer from the prompt text. Generator code is in `scripts/gen/`.

## Jan–Mar 2027 set (draft, harder)

A third tab, **Jan–Mar 2027**: 90 dated days (1 Jan to 31 Mar 2027), 15 questions a day, one tab with three month sections.

- Saves under its own key, `ruveer-math-practice-q1-27-v1`, keyed by ISO date. The other two sets are not touched.
- Parent review: **Jan–Mar 2027 set** card on the original review, with its own list, summary, JSON export (`set: "q127"`), import and clear. Same PIN and unlock.
- Harder than Nov–Dec: 4-digit numbers, 2–3 step word problems, missing-number and inverse problems, remainders, non-unit fractions of amounts, mixed-unit measures, time durations, perimeter puzzles and a true/false reasoning question every day. It ramps gently from January to March.

```bash
npm run gen:q1      # rewrites src/data/q1-days.generated.ts (answers computed in code)
npm run check       # also runs scripts/check-q1.ts
```

`scripts/check-q1.ts` re-solves all 1350 questions from the prompt text (separate code from the generator), and checks dates, labels, no duplicates (also against Days 1–30 and Nov–Dec), grader acceptance of every key, and that answers grow from January to March.

Deploying: push `main`, then push the contents of `dist/` to the `gh-pages` branch. There is no Actions workflow.

## Check and build

```bash
npm run check
npm run build
npm run preview
```

`npm run build` writes a static site to `dist/`. Asset paths are relative, so the same folder works at a domain root or in a GitHub Pages project folder.

## Put it on GitHub Pages

The phone URL, once published, is:

https://abhimanyuchoudhary.github.io/ruveer-math-daily/

That matches the geography quiz at https://abhimanyuchoudhary.github.io/geography-continent-quiz/. The geography app is plain HTML on `main`. This one is a Vite app, so Pages has to build it. `.github/workflows/pages.yml` does that. `base` in `vite.config.ts` is `./`, so the built files work in the `/ruveer-math-daily/` folder.

From a machine where `gh auth status` shows the `abhimanyuchoudhary` account:

```bash
gh repo create abhimanyuchoudhary/ruveer-math-daily --public --source=. --remote=github --push
gh api --method POST /repos/abhimanyuchoudhary/ruveer-math-daily/pages -f build_type=workflow
```

If the first Actions run finished before Pages was switched on, open the **Actions** tab and re-run **Deploy GitHub Pages**. The same switch is **Settings → Pages → Build and deployment → Source: GitHub Actions**.
