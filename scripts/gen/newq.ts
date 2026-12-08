/**
 * Generators added after the "too easy" feedback (used for 9 Dec onward and all of Jan–Mar):
 *  - multHard / mult2dHard: regrouping multiplication, missing factors, x10/x100 plus a step, grid method
 *  - percent: 50/25/10/75 first, then 20/30/5 and short word problems
 *  - nword: 2–3 step word problems with Dubai and school-life contexts (they replace the Roman numerals)
 *  - round2: rounding to the nearest 100 or 1000 only (rounding to 10 was too easy)
 * p is progress from 9 Dec 2026 (0) to 31 Mar 2027 (1). Every prompt shape has a parser in scripts/lib/solve-new.ts.
 */
import { L, NAMES, R, aedNum, aedPart, money, multi, num, t12ap, t12apAccept, type Spec } from "./core.ts";

export type NewGen = (r: R, p: number, f: number) => Spec;

const NAMES2 = ["Fatima", "Hamdan", "Priya", "Rayan", "Noor", "Arjun", "Sofia", "Khalid", "Hana", "Tariq", "Leila", "Dev", "Amira", "Yara", "Zayed", "Ishaan", "Reem", "Lucas", "Aisha", "Mateo"];
const ALL_NAMES = [...NAMES, ...NAMES2];
export const nm2 = (r: R) => r.pick(ALL_NAMES);
export function other2(r: R, not: string): string {
  let n = r.pick(ALL_NAMES);
  while (n === not) n = r.pick(ALL_NAMES);
  return n;
}
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

// ---------------- multiplication ----------------
export function twoByOne(r: R, p: number): { n: number; k: number } {
  const k = r.pick(p < 0.2 ? [4, 5, 6, 7] : p < 0.5 ? [5, 6, 7, 8, 9] : [6, 7, 8, 9, 9]);
  for (let i = 0; i < 400; i += 1) {
    const n = r.int(L(23, 34, p), L(58, 99, p));
    if (n % 10 !== 0 && (n % 10) * k >= 10) return { n, k };
  }
  throw new Error("twoByOne");
}
export function threeByOne(r: R, p: number): { n: number; k: number } {
  const k = r.pick(p < 0.2 ? [3, 4, 5] : p < 0.5 ? [4, 5, 6, 7] : [5, 6, 7, 8, 9]);
  for (let i = 0; i < 400; i += 1) {
    const n = r.int(L(112, 150, p), L(299, 499, p));
    if (n % 10 !== 0 && (n % 10) * k >= 10) return { n, k };
  }
  throw new Error("threeByOne");
}
/** Multiplication that is clearly past times-table facts. Grid method only when `grid` is true (mid-January on). */
export function multHard(r: R, p: number, f: number, grid = false): Spec {
  switch (f % 6) {
    case 0: {
      const { n, k } = twoByOne(r, p);
      return num("mult", `${n} × ${k} = ?`, n * k);
    }
    case 1: {
      const { n, k } = p < 0.06 ? twoByOne(r, p) : threeByOne(r, p);
      return num("mult", `${n} × ${k} = ?`, n * k);
    }
    case 2: {
      const k = r.pick(p < 0.3 ? [6, 7, 8, 9] : [6, 7, 8, 9, 12]);
      const n = r.int(L(14, 25, p), L(60, 160, p));
      if (r.chance(0.5)) return num("mult", `What number goes in the blank?\n___ × ${k} = ${n * k}`, n);
      return num("mult", `${k} × ___ = ${n * k}\nWhat number goes in the blank?`, n);
    }
    case 3: {
      const n = r.int(L(23, 40, p), L(68, 99, p));
      const m = r.int(L(15, 30, p), L(60, 480, p));
      const hundred = r.chance(0.35 + 0.3 * p);
      const mult = hundred ? 100 : 10;
      if (r.chance(0.5)) return num("mult", `Multiply ${n} by ${mult}, then add ${m}. What is your answer?`, n * mult + m);
      const big = n * mult;
      return num("mult", `Multiply ${n} by ${mult}, then take away ${Math.min(m, big - 5)}. What is your answer?`, big - Math.min(m, big - 5));
    }
    case 4: {
      if (!grid) return multHard(r, p, 1, false);
      for (let i = 0; i < 400; i += 1) {
        const a = r.int(L(12, 23, p), L(38, 58, p));
        const b = r.int(12, L(16, 36, p));
        if (b % 10 === 0) continue;
        const tens = b - (b % 10);
        const ones = b % 10;
        return multi("mult", `Use the grid method to work out ${a} × ${b}.\nSplit ${b} into ${tens} and ${ones}.`, [
          { id: "a", label: `${a} × ${tens} =`, key: String(a * tens), number: a * tens },
          { id: "b", label: `${a} × ${ones} =`, key: String(a * ones), number: a * ones },
          { id: "c", label: `Total =`, key: String(a * b), number: a * b },
        ]);
      }
      throw new Error("grid");
    }
    default: {
      const n = r.int(L(23, 34, p), L(48, 89, p));
      const t10 = r.pick([20, 30, 40, 50, 60, 70]);
      return num("mult", `${n} × ${t10} = ?`, n * t10);
    }
  }
}
/** 2-digit x 1-digit, plain or in a one-line story. */
export const mult2dHard: NewGen = (r, p, f) => {
  const { n, k } = twoByOne(r, p);
  switch (f % 3) {
    case 0: return num("mult2d", `${n} × ${k} = ?`, n * k);
    case 1: return num("mult2d", `A school hall has ${k} rows of ${n} chairs. How many chairs are there altogether?`, n * k);
    default: return num("mult2d", `Each box holds ${n} pencils. How many pencils are in ${k} boxes?`, n * k);
  }
};

// ---------------- rounding (not to the nearest 10) ----------------
export const round2: NewGen = (r, p) => {
  const u = p > 0.35 && r.chance(0.5) ? 1000 : 100;
  let n = 0;
  do n = u === 100 ? r.int(1101, 8989) : r.int(1101, 9890);
  while (n % u === u / 2 || n % u === 0);
  return num("round", `Round ${n} to the nearest ${u}.`, Math.round(n / u) * u);
};

// ---------------- percentages ----------------
const ITEMS = ["toy", "school bag", "football", "scooter", "pair of trainers", "board game"];
const tierOf = (p: number) => (p < 0.25 ? 0 : p < 0.5 ? 1 : 2);
export const percent: NewGen = (r, p, f) => {
  const pools = [[0, 1, 2, 3, 4, 0], [0, 3, 4, 5, 0, 3, 1], [0, 3, 5, 6, 7, 8, 9, 6]];
  const tier = tierOf(p);
  return percentForm(r, p, pools[tier]![f % pools[tier]!.length]!);
};
/** form 6 = percent off a price, 7 = spends a percent, 8 = percent of a class, 9 = tip. */
export function percentForm(r: R, p: number, form: number): Spec {
  const tier = tierOf(p);
  const pcs = tier === 0 ? [50, 25, 10, 75] : [50, 25, 10, 75, 20, 30, 5, 20, 30];
  const wholeAmt = (pc: number) => {
    const opts = [40, 60, 80, 100, 120, 140, 160, 180, 200, 240, 300, 400].filter((a) => (a * pc) % 100 === 0);
    return r.pick(opts);
  };
  const moneyAmt = () => r.pick([20, 40, 60, 80, 90, 120, 150, 200, 250]);
  switch (form) {
    case 0: {
      const pc = r.pick(pcs);
      const a = wholeAmt(pc);
      return num("percent", `What is ${pc}% of ${a}?`, (a * pc) / 100);
    }
    case 1: {
      const pc = r.pick([50, 25, 10, 75]);
      const a = wholeAmt(pc);
      return num("percent", `${pc}% means ${pc} out of every 100. What is ${pc}% of ${a}?`, (a * pc) / 100);
    }
    case 2: {
      const x = r.pick([10, 25, 30, 40, 50, 60, 75, 90]);
      const colour = r.pick(["gold", "silver", "red", "blue", "green"]);
      return num("percent", `A pack has 100 stickers. ${x} of them are ${colour}. What percentage of the stickers are ${colour}?`, x, "%");
    }
    case 3: {
      const pc = r.pick(pcs);
      const a = moneyAmt();
      return aedNum("percent", `What is ${pc}% of AED ${a}?`, a * pc);
    }
    case 4: {
      const pairs: [number, number, number][] = tier === 0
        ? [[1, 2, 50], [1, 4, 25], [3, 4, 75], [1, 10, 10]]
        : [[1, 2, 50], [1, 4, 25], [3, 4, 75], [1, 10, 10], [1, 5, 20], [3, 10, 30], [2, 5, 40], [7, 10, 70], [4, 5, 80]];
      const [a, d, v] = r.pick(pairs);
      return num("percent", `Write ${a}/${d} as a percentage.`, v, "%");
    }
    case 5: {
      const tot = r.pick([10, 20, 25, 50]);
      const s = r.int(2, tot - 1);
      if ((s * 100) % tot !== 0) return percentForm(r, p, 5);
      return num("percent", `${nm2(r)} scores ${s} out of ${tot} in a maths test. What percentage is that?`, (s * 100) / tot, "%");
    }
    case 6: {
      const pc = r.pick(tier < 2 ? [10, 25, 50] : [10, 20, 25, 30, 50]);
      const price = r.pick([40, 60, 80, 100, 120, 150, 200, 240, 300]);
      return aedNum("percent", `A ${r.pick(ITEMS)} costs AED ${price}. In the sale it is ${pc}% off. What is the new price?`, price * (100 - pc));
    }
    case 7: {
      const pc = r.pick([10, 20, 25, 30, 50, 75]);
      const a = r.pick([40, 60, 80, 120, 150, 200, 250]);
      const who = nm2(r);
      return aedNum("percent", `${who} has AED ${a}. ${who} spends ${pc}% of it. How much money is left?`, a * (100 - pc));
    }
    case 8: {
      const pc = r.pick([10, 20, 25, 30, 50, 75]);
      const n = r.pick([20, 24, 28, 30, 32, 40, 48, 50, 60, 80, 100].filter((x) => (x * pc) % 100 === 0));
      return num("percent", `In a class of ${n} children, ${pc}% walk to school. How many children walk to school?`, (n * pc) / 100);
    }
    default: {
      const pc = r.pick([10, 20, 25]);
      const b = r.pick([80, 120, 160, 200, 240, 300, 400]);
      return aedNum("percent", `A restaurant bill is AED ${b}. The family adds a ${pc}% tip. How much do they pay altogether?`, b * (100 + pc));
    }
  }
}

// ---------------- 2–3 step word problems (Dubai and school life) ----------------
const HOUSES = ["Falcon", "Eagle", "Oryx", "Dolphin"];
export type NWord = { id: string; mul: boolean; fn: NewGen };
export const NWORDS: NWord[] = [
  { id: "trip", mul: true, fn: (r, p) => {
    const K = r.int(L(40, 52, p), L(60, 96, p));
    const P = r.pick([35, 45, 55, 65, 75]);
    const D = r.pick([200, 300, 400, 500, 600]);
    return aedNum("word", `Year 3 has ${K} children on a trip to the Dubai Aquarium. Each ticket costs AED ${P}. The school has already paid AED ${D}. How much more does the school need to pay?`, (K * P - D) * 100);
  } },
  { id: "metro", mul: true, fn: (r, p) => {
    const A = r.int(6, 12);
    const B = r.int(3, A - 2);
    const X = r.int(2, 3);
    const Y = r.int(L(2, 3, p), L(3, 5, p));
    return aedNum("word", `A Dubai Metro ticket costs AED ${A} for an adult and AED ${B} for a child. ${X} adults and ${Y} children take the metro there and back. How much do they spend on tickets altogether?`, (2 * (X * A + Y * B)) * 100);
  } },
  { id: "bake", mul: true, fn: (r, p) => {
    const who = nm2(r);
    const a = r.int(L(12, 20, p), L(24, 40, p));
    const pr = r.int(2, 5);
    const b = r.int(L(10, 16, p), L(20, 36, p));
    const q = r.int(1, 4);
    const g = r.int(10, Math.floor((a * pr + b * q) / 2));
    return aedNum("word", `At the school bake sale, ${who} sells ${a} cupcakes for AED ${pr} each and ${b} cookies for AED ${q} each. ${who} gives AED ${g} to the charity box. How much money does ${who} have left?`, (a * pr + b * q - g) * 100);
  } },
  { id: "bus", mul: true, fn: (r, p) => {
    const R_ = r.int(8, 11);
    const T = r.int(L(3, 4, p), L(5, 8, p));
    const E = r.int(3, 20);
    return num("word", `A school bus has ${R_} rows of 4 seats. ${T} buses take Year 3 to sports day and ${E} seats are empty altogether. How many children travel?`, T * R_ * 4 - E);
  } },
  { id: "sports-time", mul: true, fn: (r, p) => {
    const sh = r.int(7, 8);
    const sm = r.pick([0, 15, 30, 45]);
    const w = r.pick([20, 25, 30]);
    const k = r.int(L(4, 5, p), L(6, 9, p));
    const m = r.pick([6, 8, 9, 12]);
    const end = sh * 60 + sm + w + k * m;
    const eh = Math.floor(end / 60);
    return {
      kind: "word",
      prompt: `Sports day starts at ${t12ap(sh, sm)}. The warm-up lasts ${w} minutes, then there are ${k} races that each take ${m} minutes. What time does the last race finish?\nWrite it like 8:40 am.`,
      parts: [{ id: "a", key: t12ap(eh, end % 60), accept: t12apAccept(eh, end % 60) }],
    };
  } },
  { id: "picnic", mul: true, fn: (r, p) => {
    const K = r.int(L(3, 6, p), L(9, 16, p));
    return num("word", `${nm2(r)} buys ${K} packs of 6 bottles of water for the school picnic. Each bottle holds 500 ml. How many litres of water is that altogether?`, K * 3, "litres");
  } },
  { id: "library", mul: true, fn: (r, p) => {
    const S = r.int(L(8, 12, p), L(16, 28, p));
    const B = r.int(L(14, 20, p), L(24, 48, p));
    const n = r.int(30, 150);
    const bor = r.int(20, 120);
    return num("word", `The school library has ${S} shelves with ${B} books on each shelf. A box of ${n} new books arrives and ${bor} books are borrowed. How many books are in the library now?`, S * B + n - bor);
  } },
  { id: "safari", mul: true, fn: (r, p) => {
    const C = r.int(6, 8);
    const T = r.int(L(3, 4, p), L(5, 8, p));
    const P = r.pick([95, 120, 150, 175, 200, 250]);
    return aedNum("word", `A desert safari jeep carries ${C} people. It makes ${T} trips in a day and every seat is full. Each ticket costs AED ${P}. How much money is collected altogether?`, (C * T * P) * 100);
  } },
  { id: "save", mul: true, fn: (r, p) => {
    const A = r.int(L(12, 18, p), L(25, 45, p));
    const W = r.int(L(5, 7, p), L(9, 14, p));
    const B = r.int(20, 60);
    const C = r.int(10, 45);
    const who = nm2(r);
    return aedNum("word", `${who} saves AED ${A} each week for ${W} weeks. ${who} buys a book for AED ${B} and a pencil case for AED ${C}. How much money does ${who} have left?`, (W * A - B - C) * 100);
  } },
  { id: "houses", mul: true, fn: (r, p) => {
    const [h1, h2] = r.shuffle(HOUSES).slice(0, 2) as [string, string];
    for (let i = 0; i < 100; i += 1) {
      const n1 = r.int(L(4, 6, p), L(8, 14, p));
      const p1 = r.pick([5, 8, 10, 12]);
      const n2 = r.int(L(4, 6, p), L(8, 14, p));
      const p2 = r.pick([5, 8, 10, 15]);
      if (n1 * p1 === n2 * p2) continue;
      const lead = n1 * p1 > n2 * p2 ? h1 : h2;
      const trail = lead === h1 ? h2 : h1;
      return num("word", `At sports day, ${h1} House wins ${n1} events worth ${p1} points each. ${h2} House wins ${n2} events worth ${p2} points each. How many more points does ${lead} House score than ${trail} House?`, Math.abs(n1 * p1 - n2 * p2));
    }
    throw new Error("houses");
  } },
  { id: "village", mul: true, fn: (r, p) => {
    const E = r.pick([25, 30, 35, 40]);
    const N = r.int(3, L(4, 7, p));
    const P = r.pick([20, 30, 40]);
    const note = [200, 300, 500].find((x) => x > N * E + P)!;
    return aedNum("word", `Entry to the Global Village costs AED ${E} per person. A family of ${N} pays for entry and AED ${P} for parking, and pays with AED ${note}. How much change does the family get?`, (note - N * E - P) * 100);
  } },
  { id: "commute", mul: true, fn: (r, p) => {
    const D = r.int(L(3, 6, p), L(9, 18, p));
    const W = r.int(L(3, 4, p), L(5, 9, p));
    const who = nm2(r);
    return num("word", `${who} lives ${D} km from school. ${who} travels to school and back each day. How many km does ${who} travel in ${W} school weeks of 5 days?`, D * 2 * 5 * W, "km");
  } },
  { id: "film-night", mul: false, fn: (r) => {
    const sh = r.int(5, 6);
    const sm = r.pick([0, 15, 30, 45]);
    const h = r.int(1, 2);
    const m = r.pick([10, 20, 25, 35, 40, 50]);
    const b = r.pick([15, 20, 25, 30]);
    const end = sh * 60 + 12 * 60 + sm + h * 60 + m + b;
    const eh = Math.floor(end / 60);
    return {
      kind: "word",
      prompt: `The school film night starts at ${t12ap(sh + 12, sm)}. The film lasts ${plural(h, "hour")} ${m} minutes and then there is a ${b} minute talk. What time does the evening end?\nWrite it like 8:40 pm.`,
      parts: [{ id: "a", key: t12ap(eh, end % 60), accept: t12apAccept(eh, end % 60) }],
    };
  } },
  { id: "unit-price", mul: true, fn: (r, p) => {
    const k = r.pick([4, 5, 8, 10, 12]);
    const unit = r.pick([200, 250, 300, 350, 450, 500, 550, 600]);
    const n = r.int(L(15, 20, p), L(30, 60, p));
    const P = unit * k;
    return multi("word", `A pack of ${k} pencils costs AED ${money(P)}. How much does 1 pencil cost? How much would ${n} pencils cost?`, [
      aedPart("a", "1 pencil", unit),
      aedPart("b", `${n} pencils`, unit * n),
    ]);
  } },
  { id: "share-back", mul: true, fn: (r, p) => {
    const K = r.pick([4, 5, 6, 8]);
    const E = r.int(L(9, 14, p), L(16, 32, p));
    const A = r.int(7, 40);
    const who = nm2(r);
    return num("word", `${who} shared some marbles equally between ${K} friends and kept ${A} marbles. Each friend got ${E} marbles. How many marbles did ${who} have at the start?`, E * K + A);
  } },
  { id: "dhow", mul: true, fn: (r, p) => {
    const P = r.pick([60, 80, 100, 120, 150]);
    const X = r.int(2, 3);
    const Y = r.int(L(2, 3, p), L(4, 6, p));
    return aedNum("word", `A dhow cruise costs AED ${P} for an adult. Children pay half price. A family has ${X} adults and ${Y} children. How much does the family pay altogether?`, (X * P + (Y * P) / 2) * 100);
  } },
  { id: "oranges", mul: true, fn: (r, p) => {
    const K = r.int(6, 12);
    const M = r.pick([12, 24, 36]);
    const G = r.pick([4, 5, 6, 8]);
    const tot = K * M;
    const eachMax = Math.floor(tot / G) - 1;
    const each = r.int(Math.min(8, eachMax), Math.min(eachMax, L(20, 40, p)));
    const U = tot - each * G;
    return num("word", `A school canteen delivery has ${K} boxes of ${M} oranges. ${U} oranges are used for juice and the rest are shared equally between ${G} classes. How many oranges does each class get?`, each);
  } },
  { id: "book", mul: true, fn: (r, p) => {
    const a = r.int(L(12, 18, p), L(22, 36, p));
    const d = r.int(L(10, 14, p), L(18, 30, p));
    const T = a * d + r.int(20, 90);
    return num("word", `${nm2(r)} reads ${a} pages every day for ${d} days. The book has ${T} pages. How many pages are left to read?`, T - a * d);
  } },
  { id: "laps", mul: true, fn: (r, p) => {
    const m = r.pick([200, 250, 300, 400]);
    const a = r.int(L(4, 5, p), L(7, 9, p));
    const b = r.int(2, 3);
    const n1 = nm2(r);
    const n2 = other2(r, n1);
    return num("word", `At sports day, ${n1} runs ${a} laps of a track that is ${m} m long and ${n2} runs ${b} laps of the same track. How many metres further does ${n1} run than ${n2}?`, m * (a - b), "m");
  } },
];
export const nword: NewGen = (r, p, f) => NWORDS[f % NWORDS.length]!.fn(r, p, f);
const MUL_WORDS = NWORDS.filter((w) => w.mul);
export const nwordMul: NewGen = (r, p, f) => MUL_WORDS[f % MUL_WORDS.length]!.fn(r, p, f);

export const NEW_TITLES: Record<string, string> = {
  multHard: "Multiplying", mult2dHard: "Multiplying", percent: "Percentages", round2: "Rounding", nword: "Word problems", nwordMul: "Word problems",
};
/** Ramp from the Q1 date ramp t (0 = 1 Jan, 1 = 31 Mar) to global progress p (9 Dec = 0, 31 Mar = 1). */
export const pOfQ1 = (t: number) => Math.min(1, Math.max(0, (23 + t * 89) / 112));
export const NEW_GENS: Record<string, NewGen> = { multHard: (r, p, f) => multHard(r, p, f, false), mult2dHard, percent, round2, nword, nwordMul };
