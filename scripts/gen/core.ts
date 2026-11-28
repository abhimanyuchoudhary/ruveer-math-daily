import type { Visual } from "../../src/data/dec-types.ts";

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export class R {
  private next: () => number;
  constructor(seed: number) {
    this.next = mulberry32(seed);
  }
  int(a: number, b: number): number {
    return a + Math.floor(this.next() * (b - a + 1));
  }
  pick<T>(arr: readonly T[]): T {
    return arr[this.int(0, arr.length - 1)] as T;
  }
  chance(p: number): boolean {
    return this.next() < p;
  }
  shuffle<T>(arr: readonly T[]): T[] {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = this.int(0, i);
      [out[i], out[j]] = [out[j] as T, out[i] as T];
    }
    return out;
  }
}
/** Linear interpolation, rounded. */
export const L = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);
export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

export type PartSpec = {
  id: string;
  label?: string;
  key: string;
  number?: number;
  accept?: string[];
  exact?: boolean;
};
export type Spec = {
  kind: string;
  prompt: string;
  parts: PartSpec[];
  keyLine?: string;
  visual?: Visual;
};
export type Gen = { title: string; fn: (r: R, t: number) => Spec };

export const NAMES = ["Ruveer", "Ved", "Aarav", "Maya", "Zara", "Omar", "Layla", "Kabir", "Anaya", "Yusuf", "Mia", "Sam"];
export function otherName(r: R, not: string): string {
  let n = r.pick(NAMES);
  while (n === not) n = r.pick(NAMES);
  return n;
}

export function num(kind: string, prompt: string, value: number, unit?: string, visual?: Visual): Spec {
  return {
    kind,
    prompt,
    visual,
    parts: [
      {
        id: "a",
        key: unit ? `${value} ${unit}` : String(value),
        number: value,
        accept: unit ? [`${value}${unit}`] : undefined,
      },
    ],
  };
}
export function text(kind: string, prompt: string, key: string, accept: string[] = [], visual?: Visual): Spec {
  return { kind, prompt, visual, parts: [{ id: "a", key, accept }] };
}
export function frac(kind: string, prompt: string, key: string, visual?: Visual): Spec {
  return { kind, prompt, visual, parts: [{ id: "a", key }] };
}
export function multi(kind: string, prompt: string, parts: PartSpec[], visual?: Visual): Spec {
  return {
    kind,
    prompt,
    visual,
    parts,
    keyLine: parts.map((p) => `${p.label ? p.label + " " : ""}${p.key}`).join("; "),
  };
}
export function money(fils: number): string {
  return fils % 100 === 0 ? String(fils / 100) : (fils / 100).toFixed(2);
}
export function aedPart(id: string, label: string, fils: number): PartSpec {
  return { id, label, key: `AED ${money(fils)}`, number: fils / 100 };
}
export function aedNum(kind: string, prompt: string, fils: number): Spec {
  const m = money(fils);
  return {
    kind,
    prompt,
    parts: [{ id: "a", key: `AED ${m}`, number: fils / 100, accept: [`${m} AED`, `AED${m}`] }],
  };
}

export const pad = (n: number) => String(n).padStart(2, "0");
/** 12-hour style time such as 4:05 from an hour 1..12 and minutes. */
export const t12 = (h: number, m: number) => `${h}:${pad(m)}`;
export const h12 = (h24: number) => (h24 % 12 === 0 ? 12 : h24 % 12);
export const ampm = (h24: number) => (h24 >= 12 ? "pm" : "am");
export const t24 = (h24: number, m: number) => `${pad(h24)}:${pad(m)}`;
export const t12ap = (h24: number, m: number) => `${h12(h24)}:${pad(m)} ${ampm(h24)}`;
export function t12apAccept(h24: number, m: number): string[] {
  const h = h12(h24);
  const a = ampm(h24);
  return [`${h}:${pad(m)}${a}`, `${h}.${pad(m)}${a}`, `${h}.${pad(m)} ${a}`, `${h}:${pad(m)} ${a[0]}.m.`];
}
export function timeSpec(kind: string, prompt: string, h24: number, m: number, visual?: Visual): Spec {
  return text(kind, prompt, t12(h12(h24), m), [`${h12(h24)}.${pad(m)}`], visual);
}
export function time24Part(h24: number, m: number): PartSpec {
  return { id: "a", key: t24(h24, m), accept: [`${h24}:${pad(m)}`], exact: true };
}

const ROMAN_PAIRS: [number, string][] = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
export function roman(n: number): string {
  let out = "";
  let rest = n;
  for (const [v, s] of ROMAN_PAIRS) {
    while (rest >= v) {
      out += s;
      rest -= v;
    }
  }
  return out;
}
