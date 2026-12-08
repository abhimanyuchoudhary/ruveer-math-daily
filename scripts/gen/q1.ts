/**
 * Question generators for the Jan–Mar 2027 set. Harder than the Nov–Dec set:
 * bigger numbers, more steps, inverse and missing-number work, reasoning checks.
 * Every function gets a ramp t (0 = 1 Jan, 1 = 31 Mar) and a form number f that cycles day by day.
 * Every prompt shape here has a matching independent parser in scripts/check-q1.ts.
 */
import type { Visual } from "../../src/data/dec-types.ts";
import {
  L, NAMES, R, aedNum, aedPart, frac, gcd, money, multi, num, otherName, pad, t12ap, t12apAccept, t24, text, time24Part,
  type Spec,
} from "./core.ts";

export type Q1Gen = (r: R, t: number, f: number) => Spec;
const nm = (r: R) => r.pick(NAMES);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

// ---------- Roman numerals up to 100 ----------
const ROM: [number, string][] = [[100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
export function romanTo100(n: number): string {
  let out = "";
  let rest = n;
  for (const [v, s] of ROM) while (rest >= v) { out += s; rest -= v; }
  return out;
}

// ---------- 1. Column methods ----------
export const colAdd: Q1Gen = (r, t) => {
  for (let i = 0; i < 500; i += 1) {
    const a = r.int(L(500, 2400, t), L(1800, 7200, t));
    const b = r.int(L(400, 1200, t), L(900, 4800, t));
    const three = r.chance(0.15 + 0.4 * t);
    const c = r.int(120, 990);
    const total = a + b + (three ? c : 0);
    if (total >= 10000 || (a % 10) + (b % 10) < 10 || Math.floor(a / 10) % 10 + Math.floor(b / 10) % 10 < 9) continue;
    return num("colAdd", three ? `Use column addition: ${a} + ${b} + ${c} = ?` : `Use column addition: ${a} + ${b} = ?`, total);
  }
  throw new Error("colAdd");
};
export const colSub: Q1Gen = (r, t) => {
  for (let i = 0; i < 500; i += 1) {
    const a = r.int(L(1500, 4200, t), L(4800, 9990, t));
    const b = r.int(L(450, 1300, t), Math.min(a - 150, L(2900, 8300, t)));
    const exchange = (a % 10 < b % 10 ? 1 : 0) + (Math.floor(a / 10) % 10 < Math.floor(b / 10) % 10 ? 1 : 0);
    if (exchange < (t > 0.5 ? 2 : 1)) continue;
    return num("colSub", `Use column subtraction: ${a} − ${b} = ?`, a - b);
  }
  throw new Error("colSub");
};

// ---------- 2. Times tables ----------
export const tables: Q1Gen = (r, t, f) => {
  const pool = t < 0.34 ? [3, 4, 8, 6, 7] : t < 0.67 ? [3, 4, 8, 6, 7, 9, 11] : [3, 4, 6, 7, 8, 9, 11, 12];
  const x = r.pick(pool);
  const y = r.int(4, 12);
  const P = x * y;
  switch (f % 7) {
    case 0: return num("tables", `${x} × ${y} = ?`, P);
    case 1: return num("tables", `${P} ÷ ${x} = ?`, y);
    case 2: return num("tables", `${x} × ___ = ${P}\nWhat number goes in the blank?`, y);
    case 3: return num("tables", `___ ÷ ${x} = ${y}\nWhat number goes in the blank?`, P);
    case 4: {
      const xs = [r.pick(pool), r.pick(pool), r.pick(pool)];
      const ys = [r.int(4, 12), r.int(4, 12), r.int(4, 12)];
      const lines = xs.map((v, i) => (i === 1 ? { txt: `${v * ys[i]!} ÷ ${v}`, val: ys[i]! } : { txt: `${v} × ${ys[i]}`, val: v * ys[i]! }));
      return multi(
        "tables",
        `Quick fire! Write the answer to each one.\n${lines.map((l) => l.txt).join("\n")}`,
        lines.map((l, i) => ({ id: "abc"[i]!, label: `${l.txt} =`, key: String(l.val), number: l.val })),
      );
    }
    case 5: return num("tables", `${x * 10} × ${y} = ?`, x * y * 10);
    default: return num("tables", `If ${x} × ${y} = ${P}, then ${x * 10} × ${y} = ?`, P * 10);
  }
};

// ---------- 3. Number sense ----------
export const numberSense: Q1Gen = (r, t, f) => {
  switch (f % 8) {
    case 0: {
      const five = t > 0.55 && r.chance(0.5);
      const digits = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, five ? 5 : 4);
      const n = Number(digits.join(""));
      const pos = r.int(0, digits.length - 1);
      const d = digits[pos]!;
      return num("place", `What is the value of the digit ${d} in the number ${n}?`, d * 10 ** (digits.length - 1 - pos));
    }
    case 1: {
      const x = r.pick(t < 0.4 ? [10, 100, 1000] : [100, 1000, 10, 1000]);
      const more = r.chance(0.5);
      const n = more ? r.int(1100, 9890) : r.int(2100, 9890);
      return num("place", `What is ${x} ${more ? "more" : "less"} than ${n}?`, more ? n + x : n - x);
    }
    case 2: {
      const u = r.pick(t < 0.4 ? [10, 100] : [10, 100, 1000]);
      let n = 0;
      do n = r.int(1100, 9890);
      while (n % u === u / 2 || n % u === 0);
      return num("round", `Round ${n} to the nearest ${u}.`, Math.round(n / u) * u);
    }
    case 3: {
      const digs = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
      const perms = new Set<number>();
      while (perms.size < 4) perms.add(Number(r.shuffle(digs).join("")));
      const four = [...perms];
      const sorted = [...four].sort((a, b) => a - b);
      const form = r.int(0, 2);
      if (form === 0) return num("order", `Which is the smallest number: ${four.join(", ")}?`, sorted[0]!);
      if (form === 1) return num("order", `Which is the biggest number: ${four.join(", ")}?`, sorted[3]!);
      return text("order", `Write these numbers in order, smallest first. Put a comma between them.\n${four.join(", ")}`, sorted.join(", "));
    }
    case 4: {
      const step = r.pick(t < 0.4 ? [25, 50, 100, 250, 6, 7] : [25, 50, 250, 1000, 6, 7, 9, 12, 11]);
      const up = r.chance(0.6);
      const start = up ? (step >= 25 ? r.int(1, 3) * 100 + r.int(0, 9) * 25 : r.int(20, 400)) : r.int(step * 8, step * 8 + 900);
      const seq = Array.from({ length: 8 }, (_, i) => (up ? start + i * step : start - i * step));
      if (seq.some((v) => v < 0)) return numberSense(r, t, 4);
      if (r.chance(0.5)) return num("pattern", `What is the next number in this pattern?\n${seq.slice(0, 5).join(", ")}, ___`, seq[5]!);
      const hole = r.int(1, 4);
      return num("pattern", `What is the missing number in this pattern?\n${seq.slice(0, 6).map((v, i) => (i === hole ? "___" : String(v))).join(", ")}`, seq[hole]!);
    }
    case 5: {
      const g = r.pick([50, 100, 250, 10]);
      const a = r.int(2, L(30, 70, t)) * g;
      const b = a + g * 2 * r.int(1, 6);
      return num("halfway", `What number is exactly halfway between ${a} and ${b}?`, (a + b) / 2);
    }
    case 6: {
      const n = r.int(11, 99);
      return text("romanNum", `Write ${n} in Roman numerals.`, romanTo100(n));
    }
    default:
      return numberSense(r, t, 2);
  }
};

// ---------- 4. Fractions ----------
function fracKey(n: number, d: number): { key: string; accept: string[] } {
  if (n === d) return { key: "1", accept: [`${d}/${d}`] };
  const g = gcd(n, d);
  if (g === 1) return { key: `${n}/${d}`, accept: [] };
  return { key: `${n}/${d}`, accept: [`${n / g}/${d / g}`] };
}
function fracSpec(prompt: string, n: number, d: number): Spec {
  const k = fracKey(n, d);
  return { kind: "fracAddSub", prompt, parts: [{ id: "a", key: k.key, accept: k.accept }] };
}
export const fractions: Q1Gen = (r, t, f) => {
  const dens = t < 0.34 ? [5, 6, 8, 10] : t < 0.67 ? [5, 6, 8, 9, 10, 12] : [6, 8, 9, 10, 12, 7, 11];
  const D = r.pick(dens);
  if (t < 0.2 && f % 7 === 1) return fractions(r, t, 0);
  switch (f % 7) {
    case 0: {
      const a = r.int(1, D - 2);
      const b = r.int(1, D - a - 1 + (r.chance(0.3) ? 1 : 0));
      if (a + b > D) return fractions(r, t, 0);
      if (r.chance(0.5)) return fracSpec(`${a}/${D} + ${b}/${D} = ?`, a + b, D);
      const hi = Math.max(a, b), lo = Math.min(a, b);
      if (hi === lo) return fractions(r, t, 0);
      return fracSpec(`${hi}/${D} − ${lo}/${D} = ?`, hi - lo, D);
    }
    case 1: {
      const a = r.int(2, D - 3);
      const b = r.int(1, D - a - 1);
      const c = r.int(1, a + b - 1);
      return fracSpec(`${a}/${D} + ${b}/${D} − ${c}/${D} = ?`, a + b - c, D);
    }
    case 2: {
      const a = r.int(1, D - 2);
      return num("fracAddSub", `${a}/${D} + ___/${D} = 1\nWhat number goes in the blank?`, D - a);
    }
    case 3: {
      const a = r.int(2, D - 3);
      const b = r.int(1, D - a - 1);
      const n1 = nm(r);
      const n2 = otherName(r, n1);
      const k = fracKey(D - a - b, D);
      return { kind: "fracAddSub", prompt: `${n1} eats ${a}/${D} of a pizza and ${n2} eats ${b}/${D} of the same pizza. What fraction of the pizza is left?`, parts: [{ id: "a", key: k.key, accept: k.accept }] };
    }
    case 4: {
      const d = r.pick(t < 0.5 ? [3, 4, 5, 6, 8, 10] : [3, 4, 5, 6, 8, 10, 12, 9, 7]);
      const a = r.int(2, d - 1);
      const k = r.int(3, L(10, 24, t));
      if (r.chance(0.5)) return num("fracAmount", `What is ${a}/${d} of ${d * k}?`, a * k);
      const who = nm(r);
      return num("fracAmount", `A box has ${d * k} sweets. ${who} eats ${a}/${d} of them. How many sweets are left in the box?`, d * k - a * k);
    }
    case 5: {
      const b = r.pick([2, 3, 4, 5, 6, 8, 10]);
      const a = r.int(1, b - 1);
      const k = r.int(2, 6);
      if (r.chance(0.5)) return num("fracEquiv", `${a}/${b} = ___/${b * k}\nWhat number goes in the blank?`, a * k);
      return num("fracEquiv", `${a}/${b} = ${a * k}/___\nWhat number goes in the blank?`, b * k);
    }
    default: {
      const fam = r.pick([[2, 4, 8], [3, 6, 12], [2, 4, 8], [5, 10, 10], [2, 3, 6]]);
      const picks: [number, number][] = [];
      let guard = 0;
      while (picks.length < 4 && guard++ < 200) {
        const d = r.pick(fam);
        const n = r.int(1, d - 1);
        if (picks.every(([pn, pd]) => pn * d !== n * pd)) picks.push([n, d]);
      }
      if (picks.length < 4) return fractions(r, t, 6);
      const sorted = [...picks].sort((x, y) => x[0] * y[1] - y[0] * x[1]);
      const show = (a: [number, number][]) => a.map(([n, d]) => `${n}/${d}`).join(", ");
      return text("fracCompare", `Write these fractions in order, smallest first. Put a comma between them.\n${show(picks)}`, show(sorted));
    }
  }
};

// ---------- 5. Multiplying and dividing ----------
export const multDiv: Q1Gen = (r, t, f) => {
  const ks = t < 0.4 ? [3, 4, 5, 6, 8] : [3, 4, 5, 6, 7, 8, 9];
  switch (f % 7) {
    case 0: {
      const k = r.pick(ks);
      const n = r.int(L(23, 47, t), L(69, 99, t));
      return num("mult2d", `${n} × ${k} = ?`, n * k);
    }
    case 1: {
      const k = r.pick(ks);
      const n = r.int(L(23, 47, t), L(69, 99, t));
      if (r.chance(0.5)) return num("mult2d", `${nm(r)} buys ${k} packs of cards. Each pack has ${n} cards. How many cards is that altogether?`, n * k);
      return num("mult2d", `Each box holds ${n} eggs. How many eggs are in ${k} boxes?`, n * k);
    }
    case 2: {
      const k = r.pick([3, 4, 5, 6, 8]);
      const q = r.int(L(14, 25, t), L(40, 99, t));
      return num("divide", `${k * q} ÷ ${k} = ?`, q);
    }
    case 3: {
      const k = r.pick(t < 0.34 ? [3, 4, 5] : [3, 4, 5, 6, 8]);
      const q = r.int(12, L(20, 40, t));
      const rem = r.int(1, k - 1);
      return multi("divide", `Work out ${k * q + rem} ÷ ${k}. Give the answer as a whole number and a remainder.`, [
        { id: "a", label: "Whole number", key: String(q), number: q },
        { id: "b", label: "Remainder", key: String(rem), number: rem },
      ]);
    }
    case 4: {
      const k = r.pick(t < 0.34 ? [4, 5] : [4, 5, 6, 8]);
      const q = r.int(10, L(18, 35, t));
      const rem = r.int(1, k - 1);
      return multi("divide", `${k * q + rem} pencils are put into pots of ${k}. How many full pots are there? How many pencils are left over?`, [
        { id: "a", label: "Full pots", key: String(q), number: q },
        { id: "b", label: "Left over", key: String(rem), number: rem },
      ]);
    }
    case 5: {
      const x = r.int(11, L(60, 99, t));
      const m = r.pick([10, 100]);
      if (r.chance(0.5)) return num("mult2d", `What is ${x} × ${m}?`, x * m);
      return num("divide", `What is ${x * m} ÷ ${m}?`, x);
    }
    default: {
      const k = r.pick([2, 3, 4, 5]);
      const n = r.int(L(101, 150, t), L(200, 290, t));
      return num("mult2d", `${n} × ${k} = ?`, n * k);
    }
  }
};

// ---------- 6. Missing numbers and inverse problems ----------
export const missingInverse: Q1Gen = (r, t, f) => {
  const pre = "What number goes in the blank?\n";
  if ((t < 0.25 && f % 8 === 6) || (t < 0.5 && f % 8 === 7)) return missingInverse(r, t, 5);
  switch (f % 8) {
    case 0: {
      const a = r.int(L(1200, 2500, t), L(3500, 6500, t));
      const b = r.int(L(450, 900, t), L(1800, 3200, t));
      return num("missing", `${pre}___ + ${b} = ${a + b}`, a);
    }
    case 1: {
      const a = r.int(L(1200, 2500, t), L(3500, 6500, t));
      const b = r.int(L(450, 900, t), L(1800, 3200, t));
      return num("missing", `${pre}${a + b} − ___ = ${a}`, b);
    }
    case 2: {
      const a = r.int(L(1200, 2500, t), L(3500, 6500, t));
      const b = r.int(L(450, 900, t), L(1800, 3200, t));
      return num("missing", `${pre}___ − ${b} = ${a}`, a + b);
    }
    case 3: {
      const k = r.pick([3, 4, 6, 7, 8, 9]);
      const n = r.int(L(12, 25, t), L(40, 99, t));
      return num("missing", `${pre}___ × ${k} = ${n * k}`, n);
    }
    case 4: {
      const k = r.pick([3, 4, 5, 6, 8]);
      const n = r.int(L(14, 30, t), L(40, 95, t));
      return num("missing", `${pre}___ ÷ ${k} = ${n}`, n * k);
    }
    case 5: {
      const k = r.pick(t < 0.5 ? [3, 4, 5, 6, 8] : [3, 4, 6, 7, 8, 9]);
      const n = r.int(L(12, 25, t), L(35, 70, t));
      const m = r.int(L(14, 25, t), L(40, 95, t));
      if (r.chance(0.5)) return num("inverse", `I think of a number. I multiply it by ${k} and then add ${m}. My answer is ${n * k + m}. What is my number?`, n);
      return num("inverse", `I think of a number. I multiply it by ${k} and then take away ${m}. My answer is ${n * k - m}. What is my number?`, n);
    }
    case 6: {
      const k = r.pick([3, 4, 5, 6, 8]);
      const n = r.int(L(15, 30, t), L(40, 90, t));
      const m = r.int(L(12, 30, t), L(40, 90, t));
      if (r.chance(0.5)) return num("inverse", `I think of a number. I divide it by ${k} and then add ${m}. My answer is ${n + m}. What is my number?`, n * k);
      return num("inverse", `I think of a number. I add ${m} and then multiply by ${k}. My answer is ${(n + m) * k}. What is my number?`, n);
    }
    default: {
      const k = r.pick([3, 4, 6, 7, 8, 9]);
      const n = r.int(L(8, 15, t), L(20, 50, t));
      const m = r.int(L(10, 25, t), L(30, 90, t));
      return num("inverse", `${pre}${k} × ___ + ${m} = ${k * n + m}`, n);
    }
  }
};

// ---------- 7. Time ----------
const EVENTS = ["film", "football match", "swimming lesson", "birthday party", "school concert", "drama club"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON_NAMES = ["January", "February", "March"];
const mins12 = (r: R) => r.pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
export const timeQ: Q1Gen = (r, t, f) => {
  switch (f % 9) {
    case 0: {
      const h1 = r.int(1, 11);
      const m1 = mins12(r);
      const dur = r.int(3, L(9, 22, t)) * 10 + (r.chance(0.5) ? 5 : 0);
      const startMin = h1 * 60 + m1;
      const endMin = startMin + dur;
      if (endMin >= 12 * 60) return timeQ(r, t, 0);
      const h24 = h1 < 7 ? h1 + 12 : h1; // afternoon events
      const ev = r.pick(EVENTS);
      const eH = Math.floor(endMin / 60) + (h1 < 7 ? 12 : 0);
      return multi(
        "duration",
        `${nm(r)}'s ${ev} starts at ${t12ap(h24, m1)} and ends at ${t12ap(eH, endMin % 60)}. How long does it last?\nGive hours and minutes.`,
        [
          { id: "a", label: "Hours", key: String(Math.floor(dur / 60)), number: Math.floor(dur / 60) },
          { id: "b", label: "Minutes", key: String(dur % 60), number: dur % 60 },
        ],
      );
    }
    case 1: {
      const h24 = r.int(9, 17);
      const m = mins12(r);
      const hh = r.int(1, 3);
      const mm = r.pick([10, 15, 20, 25, 35, 40, 45, 50]);
      const total = h24 * 60 + m + hh * 60 + mm;
      const eh = Math.floor(total / 60);
      return {
        kind: "duration",
        prompt: `A ${r.pick(["film", "football match", "show"])} starts at ${t12ap(h24, m)} and lasts ${plural(hh, "hour")} ${mm} minutes. What time does it end?\nWrite it like 6:25 pm.`,
        parts: [{ id: "a", key: t12ap(eh, total % 60), accept: t12apAccept(eh, total % 60) }],
      };
    }
    case 2: {
      const h = r.int(6, 15);
      const m = mins12(r);
      const hh = r.int(1, 4);
      const mm = r.pick([10, 15, 20, 25, 35, 40, 45, 50]);
      const total = h * 60 + m + hh * 60 + mm;
      return {
        kind: "duration",
        prompt: `A train leaves at ${t24(h, m)}. The journey takes ${plural(hh, "hour")} ${mm} minutes. What time does it arrive?\nUse the 24-hour clock. Write it like 17:25.`,
        parts: [time24Part(Math.floor(total / 60), total % 60)],
      };
    }
    case 3: {
      const h = r.int(10, 18);
      const m = mins12(r);
      const dur = r.int(4, L(12, 24, t)) * 5 + 5;
      const total = h * 60 + m;
      const start = total - dur;
      return {
        kind: "duration",
        prompt: `A lesson ends at ${t24(h, m)} and lasts ${dur} minutes. What time did it start?\nUse the 24-hour clock. Write it like 17:25.`,
        parts: [time24Part(Math.floor(start / 60), start % 60)],
      };
    }
    case 4: {
      const k = r.int(0, 3);
      if (k === 0) { const h = r.int(2, 9); const m = r.int(1, 11) * 5; return num("duration", `How many minutes are there in ${plural(h, "hour")} ${m} minutes?`, h * 60 + m, "minutes"); }
      if (k === 1) { const tot = r.int(7, 25) * 15 + 5 * r.int(0, 2); const h = Math.floor(tot / 60); return multi("duration", `${tot} minutes = ___ hours ___ minutes`, [{ id: "a", label: "Hours", key: String(h), number: h }, { id: "b", label: "Minutes", key: String(tot % 60), number: tot % 60 }]); }
      if (k === 2) { const m = r.int(3, 9); const s = r.int(1, 11) * 5; return num("duration", `How many seconds are there in ${m} minutes ${s} seconds?`, m * 60 + s, "seconds"); }
      const d = r.int(3, L(8, 20, t)); return num("duration", `How many hours are there in ${d} days?`, d * 24, "hours");
    }
    case 5: {
      const mi = r.int(0, 2);
      const days = [31, 28, 31][mi]!;
      const d = r.int(2, days);
      const wd = WEEKDAYS[new Date(Date.UTC(2027, mi, d)).getUTCDay()]!;
      return text("calendar", `1 January 2027 is a Friday. What day of the week is ${d} ${MON_NAMES[mi]} 2027?`, wd, [wd.slice(0, 3)]);
    }
    case 6: {
      const m1 = r.int(0, 1);
      const d1 = r.int(2, 28);
      const gap = r.int(5, L(20, 45, t));
      const date2 = new Date(Date.UTC(2027, m1, d1 + gap));
      if (date2.getUTCMonth() > 2) return timeQ(r, t, 6);
      return num("calendar", `${nm(r)}'s holiday starts on ${d1} ${MON_NAMES[m1]} 2027 and ends on ${date2.getUTCDate()} ${MON_NAMES[date2.getUTCMonth()]} 2027. How many nights is the holiday?`, gap);
    }
    case 7: {
      const sh = r.int(7, 8);
      const sm = r.pick([30, 35, 40, 45, 50]);
      const l1 = r.pick([35, 40, 45, 50]);
      const br = r.pick([15, 20, 25]);
      const l2 = r.pick([30, 35, 40, 45]);
      const total = sh * 60 + sm + l1 + br + l2;
      return {
        kind: "duration",
        prompt: `School starts at ${t24(sh, sm)}. Lesson 1 lasts ${l1} minutes, then there is a ${br} minute break, then lesson 2 lasts ${l2} minutes. What time does lesson 2 end?\nUse the 24-hour clock. Write it like 17:25.`,
        parts: [time24Part(Math.floor(total / 60), total % 60)],
      };
    }
    default: {
      const w = r.int(2, 9);
      const d = r.int(1, 6);
      if (r.chance(0.5)) return num("calendar", `A library book can be kept for ${w} weeks and ${d} days. How many days is that?`, w * 7 + d, "days");
      let k = r.int(15, L(40, 90, t));
      if (k % 7 === 0) k += 1;
      return multi("calendar", `How many weeks and days are there in ${k} days?`, [
        { id: "a", label: "Weeks", key: String(Math.floor(k / 7)), number: Math.floor(k / 7) },
        { id: "b", label: "Days left over", key: String(k % 7), number: k % 7 },
      ]);
    }
  }
};

// ---------- 8. Measures ----------
const UN: [string, string, number][] = [["m", "cm", 100], ["km", "m", 1000], ["kg", "g", 1000], ["l", "ml", 1000]];
export const measures: Q1Gen = (r, t, f) => {
  const [big, small, k] = r.pick(UN);
  const bmax = t < 0.5 ? 6 : 9;
  const two = (id: string, l1: string, v1: number, l2: string, v2: number, prompt: string) =>
    multi("unitConv", prompt, [{ id, label: l1, key: String(v1), number: v1 }, { id: "b", label: l2, key: String(v2), number: v2 }]);
  const smallPart = () => r.int(1, k === 100 ? 19 : 199) * 5;
  switch (f % 8) {
    case 0: {
      const b = r.int(1, bmax);
      const s = smallPart();
      return num("unitConv", `${b} ${big} ${s} ${small} = ___ ${small}`, b * k + s, small);
    }
    case 1: {
      const b = r.int(1, bmax);
      const s = smallPart();
      return two("a", big, b, small, s, `${b * k + s} ${small} = ___ ${big} ___ ${small}`);
    }
    case 2: {
      const [bg, sm, kk] = r.pick([["kg", "g", 1000], ["l", "ml", 1000], ["m", "cm", 100]] as [string, string, number][]);
      const d = r.pick(kk === 1000 ? [2, 4, 5, 8, 10] : [2, 4, 5, 10]);
      const a = r.int(1, d - 1);
      const n = r.int(1, 4);
      return num("unitConv", `What is ${a}/${d} of ${n} ${bg}? Give your answer in ${sm}.`, (a * n * kk) / d, sm);
    }
    case 3: {
      const b1 = r.int(3, 9);
      const s1 = r.int(2, 19) * 5;
      const b2 = r.int(1, b1 - 1);
      const s2 = r.int(2, 19) * 5;
      if (b1 * k + s1 <= b2 * k + s2 + 100) return measures(r, t, 3);
      const sentence =
        small === "cm" ? `A rope is ${b1} m ${s1} cm long. ${b2} m ${s2} cm is cut off.`
        : small === "m" ? `A road is ${b1} km ${s1} m long. ${b2} km ${s2} m of it is already built.`
        : small === "g" ? `A bag of rice weighs ${b1} kg ${s1} g. ${b2} kg ${s2} g of it is used.`
        : `A jug holds ${b1} l ${s1} ml of water. ${b2} l ${s2} ml is poured out.`;
      return num("measureCalc", `${sentence} How many ${small} are left?`, b1 * k + s1 - (b2 * k + s2), small);
    }
    case 4: {
      const cup = r.pick([150, 250, 350, 450, 750]);
      const n = r.int(3, L(8, 14, t));
      const tot = cup * n;
      return multi("measureCalc", `${n} bottles each hold ${cup} ml of water. How much water is that altogether? Give your answer in litres and millilitres.`, [
        { id: "a", label: "Litres", key: String(Math.floor(tot / 1000)), number: Math.floor(tot / 1000) },
        { id: "b", label: "Millilitres", key: String(tot % 1000), number: tot % 1000 },
      ]);
    }
    case 5: {
      const g = r.pick([150, 250, 350, 450, 125, 175]);
      const n = r.int(3, L(8, 14, t));
      const tot = g * n;
      return multi("measureCalc", `A recipe uses ${g} g of flour. ${nm(r)} makes ${n} batches. How much flour is used altogether? Give your answer in kg and g.`, [
        { id: "a", label: "kg", key: String(Math.floor(tot / 1000)), number: Math.floor(tot / 1000) },
        { id: "b", label: "g", key: String(tot % 1000), number: tot % 1000 },
      ]);
    }
    case 6: {
      const mass = r.chance(0.5);
      const base = mass ? 1000 : 100;
      const unitB = mass ? "kg" : "m";
      const unitS = mass ? "g" : "cm";
      const wb = r.int(1, 4);
      const vals = new Set<number>();
      while (vals.size < 3) vals.add(wb * base + r.int(1, 19) * (mass ? 50 : 5));
      const arr = [...vals];
      const labels = arr.map((v, i) => (i % 2 === 0 ? `${Math.floor(v / base)} ${unitB} ${v % base} ${unitS}` : `${v} ${unitS}`));
      const wantMax = r.chance(0.5);
      const win = wantMax ? Math.max(...arr) : Math.min(...arr);
      const adj = mass ? (wantMax ? "heaviest" : "lightest") : wantMax ? "longest" : "shortest";
      return text("scaleRead", `Which is the ${adj}: ${labels[0]}, ${labels[1]} or ${labels[2]}?`, labels[arr.indexOf(win)]!);
    }
    default: {
      const b = r.int(2, 9);
      const s = r.int(2, 19) * 5;
      const n = r.int(2, 5);
      const mass = r.chance(0.5);
      if (mass) return num("measureCalc", `${nm(r)} has ${n} pieces of cheese. Each weighs ${b} kg ${s} g. How many g is that altogether?`, n * (b * 1000 + s), "g");
      return num("measureCalc", `${nm(r)} has ${n} pieces of ribbon. Each is ${b} m ${s} cm long. How many cm is that altogether?`, n * (b * 100 + s), "cm");
    }
  }
};

// ---------- 9. Money (AED) ----------
const THINGS: [string, string, number][] = [
  ["a notebook", "notebooks", 7], ["a pen", "pens", 3], ["a kite", "kites", 12], ["a pack of football cards", "packs of football cards", 5],
  ["a sandwich", "sandwiches", 9], ["a juice", "juices", 6], ["a comic", "comics", 15], ["a bouncy ball", "bouncy balls", 8],
  ["a sticker book", "sticker books", 11], ["a ruler", "rulers", 4], ["a toy car", "toy cars", 14], ["a puzzle", "puzzles", 18],
];
const noteFor = (fils: number) => [20, 50, 100, 200, 500].find((n) => n * 100 >= fils + 100) ?? 500;
export const moneyQ: Q1Gen = (r, t, f) => {
  const who = nm(r);
  const extra = () => r.pick([0, 0, 25, 50, 50, 75]);
  switch (f % 8) {
    case 0: {
      const [, plur, p1] = r.pick(THINGS);
      const [one, , p2] = r.pick(THINGS.filter((x) => x[1] !== plur));
      const k = r.int(2, L(5, 9, t));
      const f1 = p1 * 100 + extra();
      const f2 = p2 * 100 + extra();
      const total = k * f1 + f2;
      const note = noteFor(total);
      return aedNum("money", `${who} buys ${k} ${plur} at AED ${money(f1)} each and ${one} for AED ${money(f2)}. ${who} pays with AED ${note}. How much change does ${who} get?`, note * 100 - total);
    }
    case 1: {
      const [, plur, p1] = r.pick(THINGS);
      const k = r.int(3, L(6, 9, t));
      const f1 = (p1 + r.int(1, 6)) * 100 + extra();
      const total = k * f1;
      const note = noteFor(total);
      return multi("money", `${who} buys ${k} ${plur} at AED ${money(f1)} each and pays with AED ${note}. How much do they cost altogether? How much change does ${who} get?`, [
        aedPart("total", "Total cost", total),
        aedPart("change", "Change", note * 100 - total),
      ]);
    }
    case 2: {
      const fils = r.int(2, 29) * 100 + r.pick([5, 25, 50, 75, 95, 10, 35]);
      if (r.chance(0.5)) return num("money", `AED ${money(fils)} = ___ fils`, fils, "fils");
      return aedNum("money", `${fils} fils = AED ___`, fils);
    }
    case 3: {
      const k = r.pick([5, 6, 8, 10, 12, 15, 20, 25]);
      const have = r.int(2, 9) * 10 + r.pick([0, 5]);
      const weeks = r.int(3, L(8, 15, t));
      const price = have + k * weeks;
      return num("money", `${who} has saved AED ${have}. A scooter costs AED ${price}. ${who} saves AED ${k} each week. How many more weeks until ${who} can buy the scooter?`, weeks, "weeks");
    }
    case 4: {
      const n = r.pick([3, 4, 5, 6]);
      const single = r.int(4, 9) * 100 + extra();
      const pack = n * single - r.int(1, 6) * 100 - r.pick([0, 50]);
      return aedNum("money", `A pack of ${n} pens costs AED ${money(pack)}. One pen costs AED ${money(single)} in the shop. How much does ${who} save by buying the pack of ${n} instead of ${n} single pens?`, n * single - pack);
    }
    case 5: {
      const d = r.pick([2, 4, 5, 10]);
      const a = r.int(1, d - 1);
      const price = d * r.int(L(8, 12, t), L(20, 40, t));
      return num("money", `A game costs AED ${price}. In the sale, ${a}/${d} is taken off the price. What is the sale price?`, price - (price / d) * a, "AED");
    }
    case 6: {
      const n = r.pick([3, 4, 5, 6]);
      const each = r.int(8, L(20, 40, t)) * 100 + r.pick(n % 2 === 0 ? [0, 50, 25, 75] : [0, 50]);
      const total = each * n;
      return aedNum("money", `${n} friends share a bill of AED ${money(total)} equally. How much does each friend pay?`, each);
    }
    default: {
      const a = r.int(2, 24) * 100 + r.pick([25, 50, 75]);
      const b = r.int(2, 24) * 100 + r.pick([25, 50, 75]);
      const c = r.int(2, 19) * 100 + r.pick([25, 50, 75]);
      const d = r.int(2, 19) * 100 + r.pick([25, 50, 75]);
      return aedNum("money", `${who} saves AED ${money(a)}, AED ${money(b)}, AED ${money(c)} and AED ${money(d)}. How much does ${who} save altogether?`, a + b + c + d);
    }
  }
};

// ---------- 10. Perimeter ----------
export const perimeter: Q1Gen = (r, t, f) => {
  if (t < 0.3 && (f % 8 === 5 || f % 8 === 6)) return perimeter(r, t, f % 8 === 5 ? 0 : 2);
  switch (f % 8) {
    case 0: {
      const l = r.int(L(14, 28, t), L(40, 85, t));
      const w = r.int(8, l - 3);
      return num("perimeter", `A rectangle is ${l} cm long and ${w} cm wide. What is its perimeter?`, 2 * (l + w), "cm");
    }
    case 1: {
      const m = r.int(1, 4);
      const c = r.int(2, 9) * 10 + r.pick([0, 5]);
      return num("perimeter", `A rectangle is ${m} m long and ${c} cm wide. What is its perimeter in cm?`, 2 * (m * 100 + c), "cm");
    }
    case 2: {
      const l = r.int(L(15, 28, t), L(40, 80, t));
      const w = r.int(8, l - 4);
      return num("perimeter", `A rectangle has a perimeter of ${2 * (l + w)} cm. Its length is ${l} cm. What is its width?`, w, "cm");
    }
    case 3: {
      const a = r.int(L(12, 20, t), L(30, 60, t));
      const b = r.int(L(12, 20, t), L(30, 60, t));
      const c = r.int(L(12, 20, t), L(30, 60, t));
      if (a + b + c < 60) return perimeter(r, t, 3);
      return num("perimeter", `A triangle has a perimeter of ${a + b + c} cm. Two of its sides are ${a} cm and ${b} cm. How long is the third side?`, c, "cm");
    }
    case 4: {
      const [name, n] = r.pick([["pentagon", 5], ["hexagon", 6], ["octagon", 8], ["decagon", 10]] as [string, number][]);
      const s = r.int(L(6, 11, t), L(14, 28, t));
      if (r.chance(0.5)) return num("perimeter", `A regular ${name} has sides of ${s} cm. What is its perimeter?`, n * s, "cm");
      return num("perimeter", `A regular ${name} has a perimeter of ${n * s} cm. How long is each side?`, s, "cm");
    }
    case 5: {
      const l = r.int(L(24, 36, t), L(46, 90, t));
      const w = r.int(12, 22);
      const g = r.int(2, 4);
      return num("perimeter", `A rectangular field is ${l} m long and ${w} m wide. It is fenced all the way round except for a gate that is ${g} m wide. How many metres of fence are needed?`, 2 * (l + w) - g, "m");
    }
    case 6: {
      const w = r.int(L(8, 15, t), L(20, 45, t));
      return num("perimeter", `The length of a rectangle is twice its width. The width is ${w} cm. What is the perimeter of the rectangle?`, 2 * (w + 2 * w), "cm");
    }
    default: {
      const s = r.int(L(12, 20, t), L(25, 60, t));
      const laps = r.int(3, 8);
      const who = nm(r);
      return num("perimeter", `${who} walks ${laps} times around a square playground. Each side is ${s} m long. How many metres does ${who} walk altogether?`, laps * 4 * s, "m");
    }
  }
};

// ---------- 11. Data handling ----------
const BAR_TOPICS: { title: string; labels: string[]; verb: string }[] = [
  { title: "Favourite fruits", labels: ["Apple", "Banana", "Orange", "Grapes", "Mango", "Pear"], verb: "chose" },
  { title: "Favourite sports", labels: ["Football", "Swimming", "Cricket", "Tennis", "Basketball", "Padel"], verb: "chose" },
  { title: "Favourite ice cream", labels: ["Vanilla", "Chocolate", "Strawberry", "Mango", "Pistachio", "Mint"], verb: "chose" },
  { title: "Favourite lessons", labels: ["Maths", "Art", "PE", "Music", "Science", "Reading"], verb: "chose" },
];
export const dataQ: Q1Gen = (r, t, f) => {
  const form = f % 3;
  if (form === 0) {
    const topic = r.pick(BAR_TOPICS);
    const step = r.pick(t < 0.4 ? [10, 20] : [10, 20, 50]);
    const unit = step / 2;
    const maxMul = (5 * step) / unit;
    const n = 5;
    let values: number[] = [];
    for (let i = 0; i < 500; i += 1) {
      values = Array.from({ length: n }, () => r.int(2, maxMul) * unit);
      if (new Set(values).size === n) break;
    }
    const labels = r.shuffle(topic.labels).slice(0, n);
    const visual: Visual = {
      kind: "bars", title: topic.title, labels, values, max: Math.ceil(Math.max(...values) / step) * step, step,
      alt: `Bar chart, ${topic.title}: ${labels.map((l, i) => `${l} ${values[i]}`).join(", ")}`,
    };
    const idx = r.shuffle([0, 1, 2, 3, 4]);
    const [i, j, k] = [idx[0]!, idx[1]!, idx[2]!];
    const pre = "Look at the bar chart.\n";
    const sub = r.int(0, 3);
    if (sub === 0) {
      const [hi, lo] = values[i]! > values[j]! ? [i, j] : [j, i];
      return num("barChart", `${pre}How many more children ${topic.verb} ${labels[hi]} than ${labels[lo]}?`, values[hi]! - values[lo]!, undefined, visual);
    }
    if (sub === 1 && values[i]! + values[j]! > values[k]!) {
      return num("barChart", `${pre}${labels[i]} and ${labels[j]} together: how many more is that than ${labels[k]}?`, values[i]! + values[j]! - values[k]!, undefined, visual);
    }
    if (sub === 2) return num("barChart", `${pre}How many children took part altogether?`, values.reduce((a, b) => a + b, 0), undefined, visual);
    return num("barChart", `${pre}The children who ${topic.verb} ${labels[i]} or ${labels[j]} were each given 2 stickers. How many stickers is that altogether?`, 2 * (values[i]! + values[j]!), undefined, visual);
  }
  if (form === 1) {
    const sets = [
      { title: "Books read in a term", unit: "books", labels: ["Class 3A", "Class 3B", "Class 3C", "Class 3D"] },
      { title: "Goals scored in the season", unit: "goals", labels: ["Red team", "Blue team", "Green team", "Gold team", "Silver team"] },
      { title: "Stickers collected", unit: "stickers", labels: ["Ruveer", "Ved", "Maya", "Omar", "Zara"] },
    ];
    const set = r.pick(sets);
    const each = r.pick([10, 20, 50]);
    const rows = set.labels.map((label) => ({ label, full: r.int(1, 6), half: r.chance(0.5) }));
    const vals = rows.map((row) => row.full * each + (row.half ? each / 2 : 0));
    const visual: Visual = {
      kind: "pictogram", title: set.title, symbol: "★", each, unit: set.unit, rows,
      alt: `Pictogram, ${set.title}, each star is ${each} ${set.unit}: ${set.labels.map((l, i) => `${l} ${vals[i]}`).join(", ")}`,
    };
    const idx = r.shuffle(set.labels.map((_, i) => i));
    const [i, j] = [idx[0]!, idx[1]!];
    const pre = "Look at the pictogram.\n";
    const sub = r.int(0, 2);
    if (sub === 0 && vals[i] !== vals[j]) {
      const [hi, lo] = vals[i]! > vals[j]! ? [i, j] : [j, i];
      return num("pictogram", `${pre}How many more ${set.unit} for ${set.labels[hi]} than ${set.labels[lo]}?`, vals[hi]! - vals[lo]!, undefined, visual);
    }
    if (sub === 1) return num("pictogram", `${pre}How many ${set.unit} for ${set.labels[i]} and ${set.labels[j]} altogether?`, vals[i]! + vals[j]!, undefined, visual);
    return num("pictogram", `${pre}How many ${set.unit} in total?`, vals.reduce((a, b) => a + b, 0), undefined, visual);
  }
  const days = ["Fri", "Sat", "Sun"];
  const adult = days.map(() => r.int(12, L(40, 90, t)) * 5);
  const child = days.map(() => r.int(10, L(40, 80, t)) * 5);
  const visual: Visual = {
    kind: "table", title: "Tickets sold for the school play", head: ["Day", "Adult", "Child"],
    rows: days.map((d, i) => [d, String(adult[i]), String(child[i])]),
    alt: `Table of tickets sold: ${days.map((d, i) => `${d} ${adult[i]} adult ${child[i]} child`).join("; ")}`,
  };
  const i = r.int(0, 2);
  const j = (i + 1) % 3;
  const pre = "Look at the table.\n";
  const sub = r.int(0, 3);
  const tot = days.map((_, x) => adult[x]! + child[x]!);
  if (sub === 0) return num("tableQ", `${pre}How many tickets were sold on ${days[i]} altogether?`, tot[i]!, undefined, visual);
  if (sub === 1 && adult.reduce((a, b) => a + b, 0) !== child.reduce((a, b) => a + b, 0)) {
    const A = adult.reduce((a, b) => a + b, 0);
    const C = child.reduce((a, b) => a + b, 0);
    return num("tableQ", `${pre}Over the three days, how many more ${A > C ? "adult" : "child"} tickets than ${A > C ? "child" : "adult"} tickets were sold?`, Math.abs(A - C), undefined, visual);
  }
  if (sub === 2 && new Set(tot).size === 3) return text("tableQ", `${pre}On which day were the most tickets sold altogether?`, days[tot.indexOf(Math.max(...tot))]!, [], visual);
  return num("tableQ", `${pre}How many adult tickets were sold on ${days[i]} and ${days[j]} altogether?`, adult[i]! + adult[j]!, undefined, visual);
};

// ---------- 12. Reasoning: true or false, then fix it ----------
const TF = (v: boolean) => ({ key: v ? "True" : "False", accept: [v ? "T" : "F"] });
function slip(r: R, correct: number): number {
  const opts = [10, -10, 100, -100, 1, -1, 2, -2, 20, -20, 1000, -1000].filter((d) => correct + d > 0);
  return correct + r.pick(opts);
}
function claimParts(isTrue: boolean, correctKey: string, correctNum?: number, acceptAnswer: string[] = []) {
  const tf = TF(isTrue);
  return [
    { id: "a", label: "True or false?", key: tf.key, accept: tf.accept },
    { id: "b", label: "Correct answer", key: correctKey, ...(correctNum != null ? { number: correctNum } : {}), ...(acceptAnswer.length ? { accept: acceptAnswer } : {}) },
  ];
}
const STATEMENTS: [string, boolean][] = [
  ["Every number in the 8 times table is also in the 4 times table.", true],
  ["Every number in the 4 times table is also in the 8 times table.", false],
  ["A square is always a rectangle.", true],
  ["A rectangle is always a square.", false],
  ["There are 1000 millilitres in 1 litre.", true],
  ["There are 100 grams in 1 kilogram.", false],
  ["When you add two odd numbers, the answer is always even.", true],
  ["When you add three odd numbers, the answer is always even.", false],
  ["A triangle can have two right angles.", false],
  ["A rectangle has four right angles.", true],
  ["Half of 1/2 is 1/4.", true],
  ["1/3 is bigger than 1/2.", false],
  ["1/8 is smaller than 1/6.", true],
  ["If you multiply any number by 10, the answer always ends in 0.", true],
  ["The perimeter of a shape is the distance all the way around its edge.", true],
  ["An hour has 100 minutes.", false],
  ["Every even number is in the 2 times table.", true],
  ["The number 4000 has 4 hundreds.", false],
  ["1 metre is the same as 100 centimetres.", true],
  ["You can only divide a number by 4 if the number is in the 4 times table without a remainder.", false],
];
export const reasoning: Q1Gen = (r, t, f) => {
  switch (f % 9) {
    case 0: {
      const x = r.pick(t < 0.5 ? [3, 4, 8, 6, 7] : [3, 4, 6, 7, 8, 9]);
      const y = r.int(6, 12);
      const isT = r.chance(0.5);
      const claim = isT ? x * y : slip(r, x * y);
      return multi("reason", `${nm(r)} says: ${x} × ${y} = ${claim}\nTrue or false? Then write the correct answer to ${x} × ${y}.`, claimParts(isT, String(x * y), x * y));
    }
    case 1: {
      const a = r.int(L(1500, 3000, t), L(4000, 7000, t));
      const b = r.int(L(700, 1200, t), L(1500, 2900, t));
      const add = r.chance(0.5);
      const real = add ? a + b : a - b;
      const isT = r.chance(0.5);
      const claim = isT ? real : slip(r, real);
      return multi("reason", `${nm(r)} says: ${a} ${add ? "+" : "−"} ${b} = ${claim}\nTrue or false? Then write the correct answer to ${a} ${add ? "+" : "−"} ${b}.`, claimParts(isT, String(real), real));
    }
    case 2: {
      const k = r.pick([3, 4, 6, 7, 8, 9]);
      const n = r.int(L(13, 20, t), L(40, 95, t));
      const real = n * k;
      const isT = r.chance(0.5);
      const claim = isT ? real : slip(r, real);
      return multi("reason", `${nm(r)} says: ${n} × ${k} = ${claim}\nTrue or false? Then write the correct answer to ${n} × ${k}.`, claimParts(isT, String(real), real));
    }
    case 3: {
      const D = r.pick([5, 6, 8, 10, 12]);
      const a = r.int(1, D - 3);
      const b = r.int(1, D - a - 1);
      const isT = r.chance(0.4);
      const claim = isT ? `${a + b}/${D}` : `${a + b}/${D * 2}`;
      const k = fracKey(a + b, D);
      return multi("reason", `${nm(r)} says: ${a}/${D} + ${b}/${D} = ${claim}\nTrue or false? Then write the correct answer to ${a}/${D} + ${b}/${D}.`, claimParts(isT, k.key, undefined, k.accept));
    }
    case 4: {
      const [big, small, k] = r.pick([["kg", "g", 1000], ["m", "cm", 100], ["l", "ml", 1000]] as [string, string, number][]);
      const b = r.int(2, 7);
      const s = r.int(1, 9) * (k === 100 ? 5 : 10);
      const real = b * k + s;
      const isT = r.chance(0.4);
      const wrong = r.pick([b * 100 + s, b * k + s * 10, b * k * 10 + s].filter((v) => v !== real));
      const shown = isT ? real : wrong;
      return multi("reason", `${nm(r)} says: ${b} ${big} ${s} ${small} = ${shown} ${small}\nTrue or false? Then write ${b} ${big} ${s} ${small} in ${small}.`, claimParts(shown === real, String(real), real));
    }
    case 5: {
      const l = r.int(L(12, 20, t), L(25, 60, t));
      const w = r.int(5, l - 2);
      const isT = r.chance(0.4);
      const real = 2 * (l + w);
      const claim = isT ? real : r.pick([l + w, l * w, real - 2 * w, l + l + w]);
      const truth = claim === real;
      return multi("reason", `${nm(r)} says that a rectangle ${l} cm long and ${w} cm wide has a perimeter of ${claim} cm.\nTrue or false? Then write the correct perimeter in cm.`, claimParts(truth, String(real), real));
    }
    case 6: {
      const u = r.pick([10, 100, 1000]);
      let n = 0;
      do n = r.int(1100, 9890);
      while (n % u === u / 2 || n % u === 0);
      const real = Math.round(n / u) * u;
      const other = Math.floor(n / u) * u === real ? Math.ceil(n / u) * u : Math.floor(n / u) * u;
      const isT = r.chance(0.5);
      const claim = isT ? real : other;
      return multi("reason", `${nm(r)} rounds ${n} to the nearest ${u} and gets ${claim}.\nTrue or false? Then write ${n} rounded to the nearest ${u}.`, claimParts(isT, String(real), real));
    }
    case 7: {
      const k = r.pick([4, 6, 7, 8, 9]);
      const m = r.int(5, 12);
      const off = r.pick([-3, -2, -1, 1, 2, 3, 0, 0]);
      const n = k * m + off;
      if (n % k === 0 && off !== 0) return reasoning(r, t, 7);
      // nearest multiple must be unambiguous
      const rem = n % k;
      if (rem * 2 === k) return reasoning(r, t, 7);
      const nearest = rem * 2 < k ? n - rem : n + (k - rem);
      return multi("reason", `True or false: ${n} is in the ${k} times table.\nThen write the multiple of ${k} that is closest to ${n}.`, claimParts(rem === 0, String(nearest), nearest));
    }
    default: {
      const [s, v] = r.pick(STATEMENTS);
      const tf = TF(v);
      return { kind: "reason", prompt: `True or false?\n${s}`, parts: [{ id: "a", key: tf.key, accept: tf.accept }] };
    }
  }
};

// ---------- 13-15. Word problems ----------
export type WordGen = (r: R, t: number) => Spec;
const ceil5 = (x: number) => Math.ceil(x / 5) * 5;
export const WORDS2: WordGen[] = [
  (r, t) => {
    const R_ = r.int(L(12, 18, t), L(20, 34, t));
    const K = r.pick([12, 14, 15, 16, 18, 20]);
    const S = r.int(60, R_ * K - 40);
    return num("word", `A cinema has ${R_} rows with ${K} seats in each row. ${S} seats are filled for the film. How many seats are empty?`, R_ * K - S);
  },
  (r, t) => {
    const X = r.pick([3, 4, 5, 6]);
    const share = r.int(L(8, 12, t), L(18, 32, t));
    const A = r.int(20, X * share - 8);
    const B = X * share - A;
    return num("word", `${X} friends share the cost of a pizza for AED ${A} and drinks for AED ${B} equally. How much does each friend pay?`, share, "AED");
  },
  (r, t) => {
    const A = r.int(L(14, 25, t), L(30, 55, t));
    const B = r.int(L(14, 25, t), L(30, 55, t));
    const C = A + B + r.int(11, 40);
    const who = nm(r);
    return num("word", `${who} cycles ${A} km on Saturday and ${B} km on Sunday. ${who} wants to cycle ${C} km altogether. How many more km does ${who} need to cycle?`, C - A - B, "km");
  },
  (r, t) => {
    const B = r.pick([6, 8, 12]);
    const T = r.int(L(5, 8, t), L(9, 15, t));
    const Rr = B * r.pick([2, 3, 4]);
    return num("word", `A baker makes ${T} trays of ${Rr} rolls. The rolls are packed into bags of ${B}. How many bags are filled?`, (T * Rr) / B);
  },
  (r, t) => {
    const h = r.int(1, 2);
    const m = r.pick([10, 15, 20, 25, 30, 35, 40, 45]);
    const n = r.int(2, L(3, 5, t));
    return num("word", `A film lasts ${plural(h, "hour")} ${m} minutes. ${nm(r)} watches ${n} films one after another. How many minutes is that altogether?`, n * (h * 60 + m), "minutes");
  },
  (r, t) => {
    const A = r.int(L(5, 8, t), L(9, 16, t)) * 50;
    const B = r.int(L(5, 8, t), L(9, 16, t)) * 50;
    const kg = r.pick([2, 3]);
    return num("word", `A bag of flour weighs ${kg} kg. ${nm(r)} uses ${A} g for bread and ${B} g for a cake. How many grams of flour are left?`, kg * 1000 - A - B, "g");
  },
  (r, t) => {
    const l = r.int(L(14, 24, t), L(28, 52, t));
    const w = r.int(8, 13);
    const p = r.pick([4, 5, 6, 7, 8]);
    return num("word", `A rectangular garden is ${l} m long and ${w} m wide. Fencing costs AED ${p} for each metre. How much does it cost to put a fence all the way around the garden?`, 2 * (l + w) * p, "AED");
  },
  (r, t) => {
    const L_ = r.int(2, 5);
    const G = r.pick([150, 200, 250, 300]);
    const n = r.int(3, Math.floor((L_ * 1000) / G) - 2);
    return num("word", `A jug holds ${L_} l of juice. Each glass holds ${G} ml. ${nm(r)} fills ${n} glasses from the jug. How many ml of juice are left in the jug?`, L_ * 1000 - n * G, "ml");
  },
  (r, t) => {
    const price = r.int(L(12, 20, t), L(25, 45, t));
    const n = r.int(4, 9);
    const note = [200, 500].find((x) => x > price * n)!;
    const who = nm(r);
    return num("word", `${who} buys ${n} tickets for a show at AED ${price} each. ${who} pays with AED ${note}. How much change does ${who} get?`, note - n * price, "AED");
  },
];
export const WORDS3: WordGen[] = [
  (r, t) => {
    const a = r.int(L(24, 30, t), L(36, 55, t));
    const c = r.int(12, a - 6);
    const x = r.int(2, 4);
    const y = r.int(2, 5);
    const cost = x * a + y * c;
    const note = [100, 200, 500].find((v) => v > cost)!;
    const who = nm(r);
    return num("word", `Tickets for a show cost AED ${a} for an adult and AED ${c} for a child. ${who} buys ${x} adult tickets and ${y} child tickets, and pays with AED ${note}. How much change does ${who} get?`, note - cost, "AED");
  },
  (r, t) => {
    const d = r.pick([4, 5, 8, 10]);
    const k = r.int(L(6, 10, t), L(12, 22, t));
    const a = r.int(2, d - 1);
    const g = r.int(1, Math.min(30, d * k - a * k - 1));
    const who = nm(r);
    return num("word", `A box has ${d * k} stickers. ${who} uses ${a}/${d} of them and then gives ${g} stickers to ${otherName(r, who)}. How many stickers are left in the box?`, d * k - a * k - g);
  },
  (r, t) => {
    const K = r.pick([3, 4, 5, 6]);
    const E = r.int(L(8, 14, t), L(16, 30, t));
    const A = r.int(10, 40);
    const who = nm(r);
    return num("word", `${who} has some stickers. ${who} gives ${A} stickers to a cousin and then shares the rest equally between ${K} friends. Each friend gets ${E} stickers. How many stickers did ${who} have at the start?`, E * K + A);
  },
  (r, t) => {
    const P = r.int(L(12, 18, t), L(20, 34, t));
    const D = r.int(5, 9);
    const Q = r.int(L(8, 14, t), L(15, 26, t));
    const E = r.int(5, 9);
    if (P * D === Q * E) return WORDS3[3]!(r, t);
    const a = nm(r);
    const b = otherName(r, a);
    const hi = P * D > Q * E;
    return num("word", `${a} reads ${P} pages a day for ${D} days. ${b} reads ${Q} pages a day for ${E} days. How many more pages did ${hi ? a : b} read than ${hi ? b : a}?`, Math.abs(P * D - Q * E));
  },
  (r, t) => {
    const rate = r.pick([8, 9, 12, 15]);
    const h1 = r.int(2, 5);
    const h2 = r.int(2, 6);
    const odd = ((h1 + h2) * rate) % 2 === 1;
    const who = nm(r);
    return num("word", `${who} earns AED ${odd ? rate + 1 : rate} each hour washing cars. ${who} works ${h1} hours on Friday and ${h2} hours on Saturday, then saves half of the money. How much money does ${who} save?`, ((h1 + h2) * (odd ? rate + 1 : rate)) / 2, "AED");
  },
  (r, t) => {
    const sh = r.int(6, 7);
    const sm = r.pick([15, 20, 25, 30, 35, 40, 45]);
    const w = r.pick([10, 15, 20]);
    const b = r.pick([25, 30, 35, 40, 45]);
    const wait = r.pick([5, 10, 15]);
    const total = sh * 60 + sm + w + b + wait;
    const eh = Math.floor(total / 60);
    const who = nm(r);
    return {
      kind: "word",
      prompt: `${who} leaves home at ${t12ap(sh, sm)}. The walk to the bus stop takes ${w} minutes, then ${who} waits ${wait} minutes and the bus ride takes ${b} minutes. What time does the journey end?\nWrite it like 8:40 am.`,
      parts: [{ id: "a", key: t12ap(eh, total % 60), accept: t12apAccept(eh, total % 60) }],
    };
  },
  (r, t) => {
    const l = r.int(L(14, 20, t), L(24, 44, t));
    const w = r.int(8, 14);
    const laps = r.int(3, 6);
    const extra = r.int(1, 4) * 10;
    const who = nm(r);
    return num("word", `A rectangular playground is ${l} m long and ${w} m wide. ${who} runs ${laps} times around it and then walks ${extra} m to the gate. How many metres does ${who} travel altogether?`, laps * 2 * (l + w) + extra, "m");
  },
  (r, t) => {
    const cap = r.pick([400, 500, 600]);
    const n = r.int(4, 8);
    const each = r.int(L(24, 28, t), L(36, 44, t));
    const teacher = r.int(60, 90);
    if (n * each + teacher >= cap - 10) return WORDS3[7]!(r, t);
    return num("word", `A lift can carry up to ${cap} kg. ${n} children who each weigh ${each} kg get in, followed by a teacher who weighs ${teacher} kg. How many more kg can the lift carry?`, cap - n * each - teacher, "kg");
  },
  (r, t) => {
    const M = r.int(3, 6);
    const C = r.pick([40, 45, 50, 60]);
    const K = r.int(2, 4);
    const left = M * 100 - K * C;
    const D = [10, 15, 20, 25, 30, 50].filter((d) => left % d === 0 && left / d >= 2 && left / d <= 12);
    if (!D.length) return WORDS3[8]!(r, t);
    const d = r.pick(D);
    return num("word", `A ribbon is ${M} m long. ${nm(r)} cuts ${K} pieces that are each ${C} cm long. The ribbon that is left is cut into pieces of ${d} cm. How many of these pieces are there?`, left / d);
  },
  (r, t) => {
    const S = r.int(2, 9) * 10;
    const G = r.pick([20, 25, 30, 50]);
    const k = r.pick([8, 10, 12, 15, 20]);
    const weeks = r.int(L(4, 6, t), L(8, 14, t));
    const P = S + G + k * weeks;
    const who = nm(r);
    return num("word", `A scooter costs AED ${P}. ${who} has saved AED ${S} and is given AED ${G} for a birthday. ${who} then saves AED ${k} each week. How many weeks does ${who} need to save to buy the scooter?`, weeks, "weeks");
  },
];

export const CATEGORY_TITLE: Record<string, string> = {
  numberSense: "Place value and rounding",
  fractions: "Fractions",
  timeQ: "Time",
  measures: "Measures",
  moneyQ: "Money",
  perimeter: "Perimeter",
  dataQ: "Data",
  reasoning: "True or false",
  missingInverse: "Missing numbers",
  multDiv: "Multiplying and dividing",
  tables: "Times tables",
};
