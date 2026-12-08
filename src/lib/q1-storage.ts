import { q1Days } from "../data/q1-days.generated";

/** Separate from the original set's key ("ruveer-math-practice-v1") and the Nov–Dec key. Never share them. */
export const Q1_STORAGE_KEY = "ruveer-math-practice-q1-27-v1";

export type Q1Submission = {
  /** ISO date of the day, for example 2027-01-05 */
  date: string;
  answers: Record<string, string>;
  submittedAt: string;
  /** Question revision these answers were given against. Missing means 1. */
  rev?: number;
};

export type Q1Store = {
  /** Answers that match the questions now on screen. */
  submissions: Record<string, Q1Submission>;
  /**
   * Answers saved against an older revision of that date's questions. They are kept (never deleted)
   * but are not shown, scored or exported as current, so an old answer can never sit under a new question.
   */
  superseded?: Record<string, Q1Submission[]>;
};

/** Revision of the questions now generated for a date (1 unless the day was regenerated). */
export const dayRev = (date: string): number => q1Days.find((day) => day.date === date)?.rev ?? 1;
const subRev = (sub: Q1Submission): number => (Number.isInteger(sub.rev) && (sub.rev as number) >= 1 ? (sub.rev as number) : 1);

const stash = (sup: Record<string, Q1Submission[]>, sub: Q1Submission) => {
  const list = sup[sub.date] ?? [];
  if (!list.some((x) => x.submittedAt === sub.submittedAt && subRev(x) === subRev(sub))) sup[sub.date] = [...list, sub];
};

/** Moves any submission whose rev differs from the date's current rev into `superseded`. */
export function reconcileQ1Store(store: Q1Store): Q1Store {
  const submissions: Record<string, Q1Submission> = {};
  const superseded: Record<string, Q1Submission[]> = { ...(store.superseded ?? {}) };
  for (const [date, sub] of Object.entries(store.submissions)) {
    if (subRev(sub) === dayRev(date)) submissions[date] = sub;
    else stash(superseded, sub);
  }
  return { submissions, superseded };
}

export const hiddenQ1Count = (store: Q1Store): number => Object.values(store.superseded ?? {}).reduce((n, list) => n + list.length, 0);

const VALID_DATES = new Set(q1Days.map((day) => day.date));

export const emptyQ1Store = (): Q1Store => ({ submissions: {} });

export function loadQ1Store(): Q1Store {
  try {
    const raw = localStorage.getItem(Q1_STORAGE_KEY);
    if (!raw) return emptyQ1Store();
    const parsed = JSON.parse(raw) as Partial<Q1Store>;
    if (!parsed || typeof parsed.submissions !== "object" || parsed.submissions == null) {
      return emptyQ1Store();
    }
    const sup = parsed.superseded && typeof parsed.superseded === "object" ? parsed.superseded : {};
    return reconcileQ1Store({ submissions: parsed.submissions, superseded: sup });
  } catch {
    return emptyQ1Store();
  }
}

export function saveQ1Store(store: Q1Store): boolean {
  try {
    localStorage.setItem(Q1_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function listQ1Submissions(store: Q1Store): Q1Submission[] {
  return Object.values(store.submissions).sort((a, b) => a.date.localeCompare(b.date));
}

export type Q1ImportPayload = {
  app: string;
  set: "q127";
  student: string;
  version: number;
  exportedAt: string;
  submissions: Q1Submission[];
};

export function parseQ1Import(raw: string): Q1Submission[] | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  if ((data as { set?: unknown }).set !== "q127") return null;
  const submissions = (data as { submissions?: unknown }).submissions;
  if (!Array.isArray(submissions)) return null;
  const out: Q1Submission[] = [];
  for (const item of submissions) {
    if (!item || typeof item !== "object") return null;
    const { date, submittedAt, answers } = item as Q1Submission;
    if (typeof date !== "string" || !VALID_DATES.has(date)) return null;
    if (typeof submittedAt !== "string" || Number.isNaN(Date.parse(submittedAt))) return null;
    if (!answers || typeof answers !== "object" || Array.isArray(answers)) return null;
    const clean: Record<string, string> = {};
    for (const [key, value] of Object.entries(answers)) {
      if (typeof value !== "string" || value.length > 500 || key.length > 20) return null;
      clean[key] = value;
    }
    const rawRev = (item as Q1Submission).rev;
    if (rawRev != null && !(Number.isInteger(rawRev) && rawRev >= 1 && rawRev < 1000)) return null;
    out.push({ date, submittedAt, answers: clean, ...(rawRev != null ? { rev: rawRev } : {}) });
  }
  return out;
}

export function mergeQ1Submissions(store: Q1Store, incoming: Q1Submission[]): Q1Store {
  const submissions = { ...store.submissions };
  const superseded = { ...(store.superseded ?? {}) };
  for (const item of incoming) {
    if (subRev(item) !== dayRev(item.date)) {
      stash(superseded, item);
      continue;
    }
    const current = submissions[item.date];
    if (!current || Date.parse(item.submittedAt) >= Date.parse(current.submittedAt)) {
      submissions[item.date] = item;
    }
  }
  return { submissions, superseded };
}

export function q1ExportPayload(store: Q1Store): Q1ImportPayload {
  return {
    app: "Ruveer's Math Practice, Jan-Mar 2027 set",
    set: "q127",
    student: "Ruveer",
    version: 1,
    exportedAt: new Date().toISOString(),
    submissions: listQ1Submissions(store),
  };
}

/** Today's date in the phone's own time zone, as 2027-01-05. */
export function todayIso(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getQ1Day(date: string) {
  return q1Days.find((day) => day.date === date);
}
