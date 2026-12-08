import type { Question } from "./types";

export type Visual =
  | {
      kind: "bars";
      title: string;
      labels: string[];
      values: number[];
      max: number;
      step: number;
      alt: string;
    }
  | {
      kind: "pictogram";
      title: string;
      symbol: string;
      each: number;
      unit: string;
      rows: { label: string; full: number; half: boolean }[];
      alt: string;
    }
  | { kind: "table"; title: string; head: string[]; rows: string[][]; alt: string }
  | { kind: "clock"; h: number; m: number; roman: boolean; alt: string }
  | { kind: "pie"; total: number; shaded: number; alt: string }
  | { kind: "grid"; cols: number; rows: number; shaded: number; alt: string };

export type DecQuestion = Question & {
  /** Concept id, used for the concept audit. */
  kind: string;
  visual?: Visual;
};

export type DecDay = {
  /** 1 to 33 */
  index: number;
  /** ISO date, for example 2026-11-29. This is also the storage key. */
  date: string;
  /** For example "Sun 29 Nov" */
  label: string;
  topic: string;
  /**
   * Question revision for this date. Missing means 1 (the questions that first went live).
   * A day whose questions were regenerated carries a higher rev, so answers saved against an older
   * rev are never shown against the new questions.
   */
  rev?: number;
  questions: DecQuestion[];
};
