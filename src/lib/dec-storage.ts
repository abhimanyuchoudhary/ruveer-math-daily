import { decDays } from "../data/dec-days.generated";

/** Separate from the original set's key ("ruveer-math-practice-v1"). Never share the two. */
export const DEC_STORAGE_KEY = "ruveer-math-practice-dec26-v1";

export type DecSubmission = {
  /** ISO date of the day, for example 2026-11-29 */
  date: string;
  answers: Record<string, string>;
  submittedAt: string;
  /** Question revision these answers were given against. Missing means 1. */
  rev?: number;
};

export type DecStore = {
  /** Answers that match the questions now on screen. */
  submissions: Record<string, DecSubmission>;
  /**
   * Answers saved against an older revision of that date's questions. They are kept (never deleted)
   * but are not shown, scored or exported as current, so an old answer can never sit under a new question.
   */
  superseded?: Record<string, DecSubmission[]>;
};

/** Revision of the questions now generated for a date (1 unless the day was regenerated). */
export const dayRev = (date: string): number => decDays.find((day) => day.date === date)?.rev ?? 1;
const subRev = (sub: DecSubmission): number => (Number.isInteger(sub.rev) && (sub.rev as number) >= 1 ? (sub.rev as number) : 1);

const stash = (sup: Record<string, DecSubmission[]>, sub: DecSubmission) => {
  const list = sup[sub.date] ?? [];
  if (!list.some((x) => x.submittedAt === sub.submittedAt && subRev(x) === subRev(sub))) sup[sub.date] = [...list, sub];
};

/** Moves any submission whose rev differs from the date's current rev into `superseded`. */
export function reconcileDecStore(store: DecStore): DecStore {
  const submissions: Record<string, DecSubmission> = {};
  const superseded: Record<string, DecSubmission[]> = { ...(store.superseded ?? {}) };
  for (const [date, sub] of Object.entries(store.submissions)) {
    if (subRev(sub) === dayRev(date)) submissions[date] = sub;
    else stash(superseded, sub);
  }
  return { submissions, superseded };
}

export const hiddenDecCount = (store: DecStore): number => Object.values(store.superseded ?? {}).reduce((n, list) => n + list.length, 0);

const VALID_DATES = new Set(decDays.map((day) => day.date));

export const emptyDecStore = (): DecStore => ({ submissions: {} });

export function loadDecStore(): DecStore {
  try {
    const raw = localStorage.getItem(DEC_STORAGE_KEY);
    if (!raw) return emptyDecStore();
    const parsed = JSON.parse(raw) as Partial<DecStore>;
    if (!parsed || typeof parsed.submissions !== "object" || parsed.submissions == null) {
      return emptyDecStore();
    }
    const sup = parsed.superseded && typeof parsed.superseded === "object" ? parsed.superseded : {};
    return reconcileDecStore({ submissions: parsed.submissions, superseded: sup });
  } catch {
    return emptyDecStore();
  }
}

export function saveDecStore(store: DecStore): boolean {
  try {
    localStorage.setItem(DEC_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function listDecSubmissions(store: DecStore): DecSubmission[] {
  return Object.values(store.submissions).sort((a, b) => a.date.localeCompare(b.date));
}

export type DecImportPayload = {
  app: string;
  set: "dec26";
  student: string;
  version: number;
  exportedAt: string;
  submissions: DecSubmission[];
};

export function parseDecImport(raw: string): DecSubmission[] | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  if ((data as { set?: unknown }).set !== "dec26") return null;
  const submissions = (data as { submissions?: unknown }).submissions;
  if (!Array.isArray(submissions)) return null;
  const out: DecSubmission[] = [];
  for (const item of submissions) {
    if (!item || typeof item !== "object") return null;
    const { date, submittedAt, answers } = item as DecSubmission;
    if (typeof date !== "string" || !VALID_DATES.has(date)) return null;
    if (typeof submittedAt !== "string" || Number.isNaN(Date.parse(submittedAt))) return null;
    if (!answers || typeof answers !== "object" || Array.isArray(answers)) return null;
    const clean: Record<string, string> = {};
    for (const [key, value] of Object.entries(answers)) {
      if (typeof value !== "string" || value.length > 500 || key.length > 20) return null;
      clean[key] = value;
    }
    const rawRev = (item as DecSubmission).rev;
    if (rawRev != null && !(Number.isInteger(rawRev) && rawRev >= 1 && rawRev < 1000)) return null;
    out.push({ date, submittedAt, answers: clean, ...(rawRev != null ? { rev: rawRev } : {}) });
  }
  return out;
}

export function mergeDecSubmissions(store: DecStore, incoming: DecSubmission[]): DecStore {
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

export function decExportPayload(store: DecStore): DecImportPayload {
  return {
    app: "Ruveer's Math Practice, Nov-Dec 2026 set",
    set: "dec26",
    student: "Ruveer",
    version: 1,
    exportedAt: new Date().toISOString(),
    submissions: listDecSubmissions(store),
  };
}

/** Today's date in the phone's own time zone, as 2026-11-29. */
export function todayIso(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDecDay(date: string) {
  return decDays.find((day) => day.date === date);
}
