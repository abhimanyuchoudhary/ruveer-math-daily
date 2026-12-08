import { q1Days } from "../data/q1-days.generated";

/** Separate from the original set's key ("ruveer-math-practice-v1") and the Nov–Dec key. Never share them. */
export const Q1_STORAGE_KEY = "ruveer-math-practice-q1-27-v1";

export type Q1Submission = {
  /** ISO date of the day, for example 2027-01-05 */
  date: string;
  answers: Record<string, string>;
  submittedAt: string;
};

export type Q1Store = {
  submissions: Record<string, Q1Submission>;
};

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
    return { submissions: parsed.submissions };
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
    out.push({ date, submittedAt, answers: clean });
  }
  return out;
}

export function mergeQ1Submissions(store: Q1Store, incoming: Q1Submission[]): Q1Store {
  const submissions = { ...store.submissions };
  for (const item of incoming) {
    const current = submissions[item.date];
    if (!current || Date.parse(item.submittedAt) >= Date.parse(current.submittedAt)) {
      submissions[item.date] = item;
    }
  }
  return { submissions };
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
