import type { Visual } from "../../src/data/dec-types.ts";
import { L, NAMES, R, frac, gcd, multi, num, otherName, text, type Gen } from "./core.ts";

export const G: Record<string, Gen> = {};
const def = (id: string, title: string, fn: Gen["fn"]) => {
  G[id] = { title, fn };
};

// ---- Number ----
def("colAdd", "Column addition", (r, t) => {
  const lo = L(120, 300, t);
  const hi = L(560, 899, t);
  let a = 0;
  let b = 0;
  for (let i = 0; i < 500; i += 1) {
    a = r.int(lo, hi);
    b = r.int(lo, hi);
    if ((a % 10) + (b % 10) >= 10 && (t >= 0.5 || a + b <= 999)) break;
  }
  if (r.chance(0.25 + 0.35 * t)) {
    const c = r.int(40, 320);
    return num("colAdd", `Use column addition: ${a} + ${b} + ${c} = ?`, a + b + c);
  }
  return num("colAdd", `Use column addition: ${a} + ${b} = ?`, a + b);
});
def("colSub", "Column subtraction", (r, t) => {
  let a = 0;
  let b = 0;
  for (let i = 0; i < 500; i += 1) {
    a = r.chance(0.3 + 0.3 * t) ? r.int(1, 9) * 100 + r.int(1, 9) : r.int(L(300, 400, t), L(700, 999, t));
    b = r.int(L(110, 160, t), a - 15);
    if (a % 10 < b % 10) break;
  }
  return num("colSub", `Use column subtraction: ${a} − ${b} = ?`, a - b);
});
def("missing", "Missing numbers", (r, t) => {
  const a = r.int(L(120, 250, t), L(480, 750, t));
  const b = r.int(L(110, 200, t), L(260, 480, t));
  const sum = a + b;
  const form = r.int(0, 3);
  const pre = "What number goes in the blank?\n";
  if (form === 0) return num("missing", `${pre}___ + ${b} = ${sum}`, a);
  if (form === 1) return num("missing", `${pre}${a} + ___ = ${sum}`, b);
  if (form === 2) return num("missing", `${pre}${sum} − ___ = ${a}`, b);
  return num("missing", `${pre}___ − ${b} = ${a}`, sum);
});
def("place", "Place value", (r, t) => {
  const form = r.int(0, 3);
  if (form === 0) {
    const digits = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
    const n = digits[0]! * 100 + digits[1]! * 10 + digits[2]!;
    const pos = r.int(0, 2);
    const d = digits[2 - pos]!;
    return num("place", `What is the value of the digit ${d} in the number ${n}?`, d * 10 ** pos);
  }
  if (form === 1) {
    const h = r.int(1, 9);
    const te = r.chance(0.4) ? 0 : r.int(1, 9);
    const o = r.int(1, 9);
    return num("place", `Write the number that has ${h} hundreds, ${te} tens and ${o} ones.`, h * 100 + te * 10 + o);
  }
  if (form === 2) {
    const big = t > 0.5 && r.chance(0.5);
    const n = big ? r.int(1200, 8900) : r.int(120, 890);
    const opts: [string, number][] = big
      ? [["1000 more than", 1000], ["1000 less than", -1000], ["100 more than", 100], ["100 less than", -100]]
      : [["100 more than", 100], ["100 less than", -100], ["10 more than", 10], ["10 less than", -10]];
    const [label, delta] = r.pick(opts);
    return num("place", `What is ${label} ${n}?`, n + delta);
  }
  const h = r.int(1, 9);
  const te = r.int(1, 9);
  const o = r.int(1, 9);
  return num("place", `Fill in the blank:\n${h * 100} + ___ + ${o} = ${h * 100 + te * 10 + o}`, te * 10);
});
def("round", "Rounding", (r, t) => {
  const form = r.int(0, t > 0.55 ? 2 : 1);
  if (form === 0) {
    let n = 0;
    do n = r.int(101, 989);
    while (n % 10 === 5 || n % 10 === 0);
    return num("round", `Round ${n} to the nearest 10.`, Math.round(n / 10) * 10);
  }
  if (form === 1) {
    let n = 0;
    do n = r.int(101, 989);
    while (Math.floor(n / 10) % 10 === 5);
    return num("round", `Round ${n} to the nearest 100.`, Math.round(n / 100) * 100);
  }
  let n = 0;
  do n = r.int(1101, 8989);
  while (Math.floor(n / 100) % 10 === 5);
  return num("round", `Round ${n} to the nearest 1000.`, Math.round(n / 1000) * 1000);
});
def("order", "Ordering numbers", (r) => {
  const [x, y, z] = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3) as [number, number, number];
  const perms = [[x, y, z], [x, z, y], [y, x, z], [y, z, x], [z, x, y], [z, y, x]].map((p) => p[0]! * 100 + p[1]! * 10 + p[2]!);
  const four = r.shuffle(perms).slice(0, 4);
  const sorted = [...four].sort((a, b) => a - b);
  const form = r.int(0, 2);
  if (form === 0) return num("order", `Which is the smallest number: ${four.join(", ")}?`, sorted[0]!);
  if (form === 1) return num("order", `Which is the biggest number: ${four.join(", ")}?`, sorted[3]!);
  return text(
    "order",
    `Write these numbers in order, smallest first. Put a comma between them.\n${four.join(", ")}`,
    sorted.join(", "),
  );
});
def("halfway", "Halfway numbers", (r, t) => {
  const a = r.int(1, L(18, 60, t)) * 10 + (r.chance(0.4) ? 5 : 0);
  const b = a + 10 * r.int(2, L(6, 14, t));
  return num("halfway", `What number is exactly halfway between ${a} and ${b}?`, a + (b - a) / 2);
});
def("estimate", "Estimating", (r) => {
  const nearest = r.pick([10, 100]);
  let a = 0;
  let b = 0;
  for (let i = 0; i < 500; i += 1) {
    a = r.int(130, 890);
    b = r.int(110, 600);
    const half = nearest / 2;
    if (a % nearest !== half && b % nearest !== half && a % nearest !== 0 && b % nearest !== 0 && a > b + 50) break;
  }
  const ra = Math.round(a / nearest) * nearest;
  const rb = Math.round(b / nearest) * nearest;
  if (r.chance(0.5)) return num("estimate", `Estimate ${a} + ${b} by rounding each number to the nearest ${nearest}.`, ra + rb);
  return num("estimate", `Estimate ${a} − ${b} by rounding each number to the nearest ${nearest}.`, ra - rb);
});

type Constraint = { text: string; ok: (n: number) => boolean };
const digitSum = (n: number) => String(n).split("").reduce((s, c) => s + Number(c), 0);
def("puzzle", "Number puzzles", (r, t) => {
  const max = L(99, 160, t);
  for (let attempt = 0; attempt < 400; attempt += 1) {
    const target = r.int(21, max);
    const pool: Constraint[] = [];
    for (const k of [3, 4, 5, 6, 8]) {
      if (target % k === 0) pool.push({ text: `You say my number when you count in ${k}s.`, ok: (n) => n % k === 0 });
    }
    const lo = target - r.int(3, 30);
    const hi = target + r.int(3, 30);
    pool.push({ text: `I am between ${lo} and ${hi}.`, ok: (n) => n > lo && n < hi });
    pool.push(
      target % 2 === 0
        ? { text: "I am an even number.", ok: (n) => n % 2 === 0 }
        : { text: "I am an odd number.", ok: (n) => n % 2 === 1 },
    );
    const ds = digitSum(target);
    pool.push({ text: `My digits add up to ${ds}.`, ok: (n) => digitSum(n) === ds });
    pool.push({ text: `The digit in my ones place is ${target % 10}.`, ok: (n) => n % 10 === target % 10 });
    const chosen: Constraint[] = [];
    let cands = Array.from({ length: 200 }, (_, i) => i + 1);
    for (const c of r.shuffle(pool)) {
      if (chosen.length >= 4) break;
      const next = cands.filter(c.ok);
      if (next.length < cands.length) {
        chosen.push(c);
        cands = next;
      }
      if (cands.length === 1) break;
    }
    if (cands.length === 1 && cands[0] === target && chosen.length >= 2) {
      return num("puzzle", `I am a number.\n${chosen.map((c) => c.text).join("\n")}\nWhat number am I?`, target);
    }
  }
  throw new Error("puzzle failed");
});
def("pattern", "Number patterns", (r, t) => {
  const steps = t < 0.4 ? [3, 4, 5, 8, 10, 50] : [3, 4, 6, 7, 8, 9, 25, 50, 100, 12];
  const s = r.pick(steps);
  const up = r.chance(0.65);
  const start = up ? r.int(1, L(30, 120, t)) : r.int(s * 7, s * 7 + L(40, 400, t));
  const seq = Array.from({ length: 8 }, (_, i) => (up ? start + i * s : start - i * s));
  const form = r.int(0, 4);
  if (form === 0) return num("pattern", `What is the next number in this pattern?\n${seq.slice(0, 5).join(", ")}, ___`, seq[5]!);
  if (form === 1) {
    const hole = r.int(1, 4);
    const shown = seq.slice(0, 6).map((v, i) => (i === hole ? "___" : String(v)));
    return num("pattern", `What is the missing number in this pattern?\n${shown.join(", ")}`, seq[hole]!);
  }
  if (form === 2) {
    return multi("pattern", `What are the next two numbers in this pattern?\n${seq.slice(0, 4).join(", ")}, ___, ___`, [
      { id: "a", label: "Next number", key: String(seq[4]), number: seq[4]! },
      { id: "b", label: "Number after that", key: String(seq[5]), number: seq[5]! },
    ]);
  }
  if (form === 3) {
    const n = r.int(5, 7);
    return num(
      "pattern",
      `Start at ${seq[0]} and go ${up ? "up" : "down"} by ${s} each time. What is the ${n}th number? (${seq[0]} is the 1st number.)`,
      seq[n - 1]!,
    );
  }
  return num("pattern", `Each number in this pattern is ___ ${up ? "more" : "less"} than the one before.\n${seq.slice(0, 5).join(", ")}`, s);
});

// ---- Multiplication and division ----
def("tables", "Times tables", (r, t) => {
  const x = r.pick(t < 0.4 ? [3, 4, 8] : [3, 4, 8, 8, 4, 6, 7]);
  const y = r.int(3, 12);
  const form = r.int(0, 5);
  if (form === 0) return num("tables", `${x} × ${y} = ?`, x * y);
  if (form === 1) return num("tables", `${y} × ${x} = ?`, x * y);
  if (form === 2) return num("tables", `${x} × ___ = ${x * y}\nWhat number goes in the blank?`, y);
  if (form === 3) return num("tables", `${x * y} ÷ ${x} = ?`, y);
  if (form === 4) return num("tables", `___ ÷ ${x} = ${y}\nWhat number goes in the blank?`, x * y);
  const ys = r.shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, 3);
  const xs = [r.pick([3, 4, 8]), r.pick([3, 4, 8]), r.pick([3, 4, 8])];
  return multi(
    "tables",
    `Quick fire! Write the answer to each one.\n${ys.map((yy, i) => `${xs[i]} × ${yy}`).join("\n")}`,
    ys.map((yy, i) => ({ id: "abc"[i]!, label: `${xs[i]} × ${yy} =`, key: String(xs[i]! * yy), number: xs[i]! * yy })),
  );
});
def("mult2d", "Bigger multiplying", (r, t) => {
  const k = r.pick(t < 0.5 ? [3, 4, 5] : [3, 4, 6, 7, 8]);
  const n = r.int(13, L(40, 99, t));
  const form = r.int(0, 2);
  if (form === 0) return num("mult2d", `${n} × ${k} = ?`, n * k);
  if (form === 1) {
    return num("mult2d", `${r.pick(NAMES)} buys ${k} packs of stickers. Each pack has ${n} stickers. How many stickers is that altogether?`, n * k);
  }
  return num("mult2d", `Each box holds ${n} eggs. How many eggs are in ${k} boxes?`, n * k);
});
def("divide", "Dividing", (r, t) => {
  const k = r.pick([3, 4, 5, 6, 8]);
  const y = r.int(6, L(15, 30, t));
  const P = k * y;
  const form = r.int(0, 2);
  if (form === 0) return num("divide", `${P} ÷ ${k} = ?`, y);
  if (form === 1) return num("divide", `${P} sweets are shared equally between ${k} children. How many sweets does each child get?`, y);
  return num("divide", `${P} children sit in rows of ${k}. How many rows are there?`, y);
});
def("inverse", "Think of a number", (r, t) => {
  const k = r.pick([3, 4, 5, 8]);
  const n = r.int(3, L(10, 20, t));
  const m = r.int(3, L(9, 30, t));
  if (r.chance(0.5)) {
    return num("inverse", `I think of a number. I multiply it by ${k} and then add ${m}. My answer is ${n * k + m}. What is my number?`, n);
  }
  return num("inverse", `I think of a number. I multiply it by ${k} and then take away ${m}. My answer is ${n * k - m}. What is my number?`, n);
});
def("multiples", "Spot the multiple", (r) => {
  const k = r.pick([3, 4, 8]);
  const ms = r.shuffle(Array.from({ length: 12 }, (_, i) => (i + 1) * k));
  const nonMs: number[] = [];
  while (nonMs.length < 3) {
    const v = r.int(k + 1, 12 * k);
    if (v % k !== 0 && !nonMs.includes(v)) nonMs.push(v);
  }
  if (r.chance(0.5)) {
    const ans = ms[0]!;
    return num("multiples", `Which of these numbers is in the ${k} times table?\n${r.shuffle([ans, ...nonMs]).join(", ")}`, ans);
  }
  const odd = nonMs[0]!;
  return num("multiples", `Which of these numbers is NOT in the ${k} times table?\n${r.shuffle([odd, ms[0]!, ms[1]!, ms[2]!]).join(", ")}`, odd);
});

// ---- Fractions ----
def("fracAmount", "Fractions of amounts", (r, t) => {
  const d = r.pick(t < 0.35 ? [2, 3, 4, 5, 10] : [3, 4, 5, 6, 8, 10]);
  const k = r.int(3, L(9, 14, t));
  const A = d * k;
  const n = t < 0.2 ? 1 : r.int(1, Math.min(d - 1, 1 + Math.ceil(t * 4)));
  const form = r.int(0, 3);
  const who = r.pick(NAMES);
  if (form === 0) return num("fracAmount", `What is ${n}/${d} of ${A}?`, n * k);
  if (form === 1) return num("fracAmount", `${who} has ${A} marbles and gives away ${n}/${d} of them. How many marbles does ${who} give away?`, n * k);
  if (form === 2) return num("fracAmount", `${who} has ${A} stickers and gives away ${n}/${d} of them. How many stickers does ${who} keep?`, A - n * k);
  return num("fracAmount", `1/${d} of a number is ${k}. What is the number?`, A);
});
function pieGridVisual(r: R, total: number, shaded: number): Visual {
  if (total <= 12 && r.chance(0.6)) {
    return { kind: "pie", total, shaded, alt: `Circle cut into ${total} equal parts with ${shaded} shaded` };
  }
  const cols = total % 4 === 0 ? 4 : total % 3 === 0 ? 3 : total % 5 === 0 ? 5 : total;
  return { kind: "grid", cols, rows: total / cols, shaded, alt: `Shape made of ${total} equal squares with ${shaded} shaded` };
}
def("fracShape", "Fractions of shapes", (r) => {
  const form = r.int(0, 3);
  if (form === 3) {
    const T = r.pick([8, 10, 12]);
    for (let i = 0; i < 200; i += 1) {
      const x = r.int(1, T - 4);
      const y = r.int(1, T - x - 1);
      const left = T - x - y;
      if (gcd(left, T) === 1) {
        const a = r.pick(NAMES);
        const b = otherName(r, a);
        return frac("fracShape", `A pizza is cut into ${T} equal slices. ${a} eats ${x} slices and ${b} eats ${y} slices. What fraction of the pizza is left?`, `${left}/${T}`);
      }
    }
  }
  for (let i = 0; i < 500; i += 1) {
    const total = r.pick([3, 4, 5, 6, 8, 10, 12]);
    const shaded = r.int(1, total - 1);
    if (gcd(shaded, total) !== 1) continue;
    const visual = pieGridVisual(r, total, shaded);
    if (form === 0) return frac("fracShape", "What fraction of the shape is shaded?", `${shaded}/${total}`, visual);
    if (form === 1) return frac("fracShape", "What fraction of the shape is NOT shaded?", `${total - shaded}/${total}`, visual);
    if (total % 2 === 0 && shaded < total / 2) {
      return num("fracShape", "How many more parts must be shaded so that exactly half of the shape is shaded?", total / 2 - shaded, undefined, visual);
    }
  }
  throw new Error("fracShape failed");
});
def("fracAddSub", "Fraction sums", (r, t) => {
  const D = r.pick(t < 0.4 ? [5, 7, 8, 9, 10] : [6, 7, 8, 9, 10, 12]);
  for (let i = 0; i < 500; i += 1) {
    const a = r.int(1, D - 2);
    const b = r.int(1, D - 1 - a);
    const form = r.int(0, 3);
    if (form === 0 && gcd(a + b, D) === 1) return frac("fracAddSub", `${a}/${D} + ${b}/${D} = ?`, `${a + b}/${D}`);
    if (form === 1 && a > b && gcd(a - b, D) === 1) return frac("fracAddSub", `${a}/${D} − ${b}/${D} = ?`, `${a - b}/${D}`);
    if (form === 2 && gcd(D - a, D) === 1) return frac("fracAddSub", `1 − ${a}/${D} = ?\nGive your answer as a fraction.`, `${D - a}/${D}`);
    if (form === 3 && gcd(D - a - b, D) === 1) {
      const n1 = r.pick(NAMES);
      const n2 = otherName(r, n1);
      return frac("fracAddSub", `${n1} eats ${a}/${D} of a cake and ${n2} eats ${b}/${D} of the same cake. What fraction of the cake is left?`, `${D - a - b}/${D}`);
    }
  }
  throw new Error("fracAddSub failed");
});
def("fracCompare", "Comparing fractions", (r) => {
  const form = r.int(0, 2);
  if (form === 0) {
    const D = r.pick([5, 6, 8, 9, 10, 12]);
    const a = r.int(1, D - 1);
    let b = r.int(1, D - 1);
    while (b === a) b = r.int(1, D - 1);
    return frac("fracCompare", `Which is bigger: ${a}/${D} or ${b}/${D}?`, `${Math.max(a, b)}/${D}`);
  }
  if (form === 1) {
    const [x, y] = r.shuffle([2, 3, 4, 5, 6, 8, 10]).slice(0, 2) as [number, number];
    const small = r.chance(0.5);
    return frac("fracCompare", `Which is ${small ? "smaller" : "bigger"}: 1/${x} or 1/${y}?`, `1/${small ? Math.max(x, y) : Math.min(x, y)}`);
  }
  const D = r.pick([8, 10, 12]);
  const nums = r.shuffle(Array.from({ length: D - 1 }, (_, i) => i + 1)).slice(0, 4);
  const sorted = [...nums].sort((a, b) => a - b);
  return text(
    "fracCompare",
    `Write these fractions in order, smallest first. Put a comma between them.\n${nums.map((n) => `${n}/${D}`).join(", ")}`,
    sorted.map((n) => `${n}/${D}`).join(", "),
  );
});
def("fracEquiv", "Equivalent fractions", (r) => {
  const b = r.pick([2, 3, 4, 5]);
  const a = r.int(1, b - 1);
  const k = r.int(2, b === 2 ? 6 : 4);
  if (r.chance(0.7)) return num("fracEquiv", `${a}/${b} = ___/${b * k}\nWhat number goes in the blank?`, a * k);
  return num("fracEquiv", `${k}/${b * k} = 1/___\nWhat number goes in the blank?`, b);
});
