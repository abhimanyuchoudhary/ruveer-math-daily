import { decDays } from "../data/dec-days.generated";

/** Separate from the original set's key ("ruveer-math-practice-v1"). Never share the two. */
export const DEC_STORAGE_KEY = "ruveer-math-practice-dec26-v1";

export type DecSubmission = {
  /** ISO date of the day, for example 2026-11-29 */
  date: string;
  answers: Record<string, string>;
  submittedAt: string;
};

export type DecStore = {
  submissions: Record<string, DecSubmission>;
};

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
    return { submissions: parsed.submissions };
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
    out.push({ date, submittedAt, answers: clean });
  }
  return out;
}

export function mergeDecSubmissions(store: DecStore, incoming: DecSubmission[]): DecStore {
  const submissions = { ...store.submissions };
  for (const item of incoming) {
    const current = submissions[item.date];
    if (!current || Date.parse(item.submittedAt) >= Date.parse(current.submittedAt)) {
      submissions[item.date] = item;
    }
  }
  return { submissions };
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
