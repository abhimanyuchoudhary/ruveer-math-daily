/**
 * Independent checks for the dated Jan–Mar 2027 question set.
 * Every question is re-solved from its prompt text (not from the generator code).
 * It also checks structure, dates, no duplicates, and that the grader accepts every key.
 */
import assert from "node:assert/strict";
import { q1Days } from "../src/data/q1-days.generated.ts";
import { decDays } from "../src/data/dec-days.generated.ts";
import { days as oldDays } from "../src/data/days.ts";
import { partMatches } from "../src/lib/grade.ts";
import { solveNew } from "./lib/solve-new.ts";

const fail = (msg: string): never => {
  throw new Error(msg);
};

// ---------- structure and dates ----------
assert.equal(q1Days.length, 90, "90 days");
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar"];
const CUM = [0, 31, 59]; // days before each month, 2027 is not a leap year
const MONTH_LEN = [31, 28, 31];
const expectedDates: string[] = [];
for (let m = 0; m < 3; m += 1) for (let d = 1; d <= MONTH_LEN[m]!; d += 1) expectedDates.push(`2027-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
assert.equal(expectedDates.length, 90);
assert.deepEqual(q1Days.map((d) => d.date), expectedDates, "dates 1 Jan to 31 Mar 2027");
// 1 January 2027 is a Friday: weekday = (5 + days since 1 Jan) mod 7.
const weekdayOf = (m: number, d: number) => (5 + CUM[m]! + d - 1) % 7;
const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
assert.equal(new Date(Date.UTC(2027, 0, 1)).getUTCDay(), 5, "1 Jan 2027 is a Friday");
const dayNo = (m: number, d: number) => CUM[m]! + d;
const monthIndex = (name: string) => ["January", "February", "March"].indexOf(name);

const oldPrompts = new Set(oldDays.flatMap((d) => d.questions.map((q) => q.prompt.replace(/\s+/g, " ").trim())));
const decPrompts = new Set(decDays.flatMap((d) => d.questions.map((q) => q.prompt.replace(/\s+/g, " ").trim() + "|" + JSON.stringify(q.visual ?? null))));
const seen = new Map<string, string>();
const BAD = /undefined|NaN|\[object|null|\\frac|\\\(|\\\[|\$\$|Infinity|\s{2,}(?!\n)/;

type QQ = (typeof q1Days)[number]["questions"][number];

for (const day of q1Days) {
  const [, mm, dd] = day.date.split("-").map(Number) as [number, number, number];
  assert.equal(day.label, `${WD[weekdayOf(mm - 1, dd)]} ${dd} ${MON[mm - 1]}`, `label ${day.date}`);
  assert.ok(day.topic.trim() && !BAD.test(day.topic), `topic ${day.date}`);
  assert.equal(day.questions.length, 15, `${day.date} has 15 questions`);
  day.questions.forEach((q, i) => {
    const where = `${day.date} q${q.n}`;
    assert.equal(q.n, i + 1, `${where} numbering`);
    assert.ok(q.prompt.trim().length > 5, `${where} prompt`);
    assert.ok(!BAD.test(q.prompt) && !BAD.test(q.keyLine), `${where} bad text: ${q.prompt}`);
    assert.ok(q.keyLine.trim().length > 0, `${where} key`);
    assert.ok(q.parts.length >= 1, `${where} parts`);
    const key = q.prompt.replace(/\s+/g, " ").trim() + "|" + JSON.stringify(q.visual ?? null);
    if (seen.has(key)) fail(`duplicate question ${where} = ${seen.get(key)}`);
    seen.set(key, where);
    assert.ok(!oldPrompts.has(q.prompt.replace(/\s+/g, " ").trim()), `${where} copies a Days 1-30 question`);
    assert.ok(!decPrompts.has(key), `${where} copies a Nov-Dec question`);
    const ids = new Set<string>();
    for (const p of q.parts) {
      assert.ok(!ids.has(p.id), `${where} duplicate part id`);
      ids.add(p.id);
      assert.ok(p.key.trim() && !BAD.test(p.key), `${where} part key`);
      assert.equal(partMatches(p, p.key), true, `${where} key not accepted by grader: ${p.key}`);
      for (const a of p.accept ?? []) assert.equal(partMatches(p, a), true, `${where} accept ${a}`);
      if (p.number != null) assert.equal(partMatches(p, String(p.number + 7)), false, `${where} accepts a wrong number`);
    }
    if (/^Look at the (bar chart|pictogram|table)/.test(q.prompt)) assert.ok(q.visual && q.visual.alt && !BAD.test(q.visual.alt), `${where} needs its picture`);
    if (q.visual) assert.ok(q.visual.alt && !BAD.test(q.visual.alt), `${where} visual alt`);
  });
}
assert.equal(seen.size, 1350, "1350 distinct questions");
assert.equal(/\\\\frac|\\\\\(|\\\\\[|<\/?[a-z]+>/i.test(JSON.stringify(q1Days)), false, "no LaTeX or HTML");

// ---------- independent recomputation ----------
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const fil = (s: string) => Math.round(parseFloat(s) * 100);
const moneyText = (fils: number) => (fils % 100 === 0 ? String(fils / 100) : (fils / 100).toFixed(2));
const timeMins = (h: string, m: string, ap?: string) => {
  let H = Number(h);
  if (ap === "pm" && H < 12) H += 12;
  if (ap === "am" && H === 12) H = 0;
  return H * 60 + Number(m);
};
const TIME12 = "(\\d{1,2}):(\\d{2}) (am|pm)";
const fmt12 = (mins: number) => {
  const H = Math.floor(mins / 60) % 24;
  return `${H % 12 === 0 ? 12 : H % 12}:${String(mins % 60).padStart(2, "0")} ${H >= 12 ? "pm" : "am"}`;
};
const fmt24 = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
const TENS = ["", "X", "XX", "XXX", "XL", "L", "LX", "LXX", "LXXX", "XC"];
const ONES = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
const roman = (n: number) => (n === 100 ? "C" : TENS[Math.floor(n / 10)]! + ONES[n % 10]!);
const UNIT_K: Record<string, [string, number]> = { m: ["cm", 100], km: ["m", 1000], kg: ["g", 1000], l: ["ml", 1000] };
const frVal = (s: string): [number, number] => {
  const [n, d] = s.split("/").map(Number) as [number, number];
  return [n, d];
};
const sameFrac = (a: [number, number], b: [number, number]) => a[0] * b[1] === b[0] * a[1];

const STATEMENTS: Record<string, boolean> = {
  "Every number in the 8 times table is also in the 4 times table.": true,
  "Every number in the 4 times table is also in the 8 times table.": false,
  "A square is always a rectangle.": true,
  "A rectangle is always a square.": false,
  "There are 1000 millilitres in 1 litre.": true,
  "There are 100 grams in 1 kilogram.": false,
  "When you add two odd numbers, the answer is always even.": true,
  "When you add three odd numbers, the answer is always even.": false,
  "A triangle can have two right angles.": false,
  "A rectangle has four right angles.": true,
  "Half of 1/2 is 1/4.": true,
  "1/3 is bigger than 1/2.": false,
  "1/8 is smaller than 1/6.": true,
  "If you multiply any number by 10, the answer always ends in 0.": true,
  "The perimeter of a shape is the distance all the way around its edge.": true,
  "An hour has 100 minutes.": false,
  "Every even number is in the 2 times table.": true,
  "The number 4000 has 4 hundreds.": false,
  "1 metre is the same as 100 centimetres.": true,
  "You can only divide a number by 4 if the number is in the 4 times table without a remainder.": false,
};

const covered = new Map<string, number>();
const unverified: string[] = [];

function solve(where: string, q: QQ): boolean {
  if (solveNew(where, q)) return true;
  const p = q.prompt;
  const P = q.parts;
  let m: RegExpMatchArray | null;
  const num1 = (v: number) => {
    assert.equal(P.length, 1, `${where} one part`);
    assert.equal(P[0]!.number, v, `${where} recomputed ${v}, data ${P[0]!.number} :: ${p}`);
    return true;
  };
  const nums = (...vs: number[]) => {
    assert.equal(P.length, vs.length, `${where} parts`);
    vs.forEach((v, i) => assert.equal(P[i]!.number, v, `${where} part ${i} recomputed ${v}, data ${P[i]!.number} :: ${p}`));
    return true;
  };
  const key1 = (v: string) => {
    assert.equal(P[0]!.key, v, `${where} recomputed "${v}", data "${P[0]!.key}" :: ${p}`);
    return true;
  };
  const aed = (fils: number) => {
    assert.equal(P.length, 1);
    assert.equal(Math.round(P[0]!.number! * 100), fils, `${where} recomputed AED ${fils / 100}, data ${P[0]!.number} :: ${p}`);
    assert.equal(P[0]!.key, `AED ${moneyText(fils)}`, `${where} money key`);
    return true;
  };
  const fracAns = (n: number, d: number) => {
    // The key must be right, and every accepted form must be an equal fraction.
    const k = P[0]!.key;
    if (n === d) assert.equal(k, "1", `${where} whole`);
    else assert.ok(sameFrac(frVal(k), [n, d]), `${where} fraction ${n}/${d} vs ${k} :: ${p}`);
    for (const a of P[0]!.accept ?? []) if (a !== "T" && a.includes("/")) assert.ok(sameFrac(frVal(a), [n, d]), `${where} accept ${a}`);
    if (n !== d && gcd(n, d) > 1) assert.ok((P[0]!.accept ?? []).some((a) => a === `${n / gcd(n, d)}/${d / gcd(n, d)}`), `${where} simplest form accepted`);
    return true;
  };

  // ----- column methods -----
  if ((m = p.match(/^Use column addition: (\d+) \+ (\d+)(?: \+ (\d+))? = \?$/))) return num1(Number(m[1]) + Number(m[2]) + Number(m[3] ?? 0));
  if ((m = p.match(/^Use column subtraction: (\d+) − (\d+) = \?$/))) return num1(Number(m[1]) - Number(m[2]));

  // ----- tables, multiplying, dividing -----
  if ((m = p.match(/^(\d+) × (\d+) = \?$/))) return num1(Number(m[1]) * Number(m[2]));
  if ((m = p.match(/^(\d+) ÷ (\d+) = \?$/))) { assert.equal(Number(m[1]) % Number(m[2]), 0); return num1(Number(m[1]) / Number(m[2])); }
  if ((m = p.match(/^(\d+) × ___ = (\d+)\nWhat number goes in the blank\?$/))) { assert.equal(Number(m[2]) % Number(m[1]), 0); return num1(Number(m[2]) / Number(m[1])); }
  if ((m = p.match(/^___ ÷ (\d+) = (\d+)\nWhat number goes in the blank\?$/))) return num1(Number(m[1]) * Number(m[2]));
  if ((m = p.match(/^Quick fire! Write the answer to each one\.\n([\s\S]+)$/))) {
    const lines = m[1]!.split("\n");
    assert.equal(lines.length, 3);
    const vals = lines.map((l) => {
      let mm: RegExpMatchArray | null;
      if ((mm = l.match(/^(\d+) × (\d+)$/))) return Number(mm[1]) * Number(mm[2]);
      if ((mm = l.match(/^(\d+) ÷ (\d+)$/))) { assert.equal(Number(mm[1]) % Number(mm[2]), 0); return Number(mm[1]) / Number(mm[2]); }
      return fail(`${where} quick fire line ${l}`);
    });
    lines.forEach((l, i) => assert.equal(P[i]!.label, `${l} =`, `${where} label`));
    return nums(...vals);
  }
  if ((m = p.match(/^If (\d+) × (\d+) = (\d+), then (\d+) × (\d+) = \?$/))) {
    assert.equal(Number(m[1]) * Number(m[2]), Number(m[3]), `${where} premise`);
    assert.equal(Number(m[1]) * 10, Number(m[4]));
    assert.equal(m[2], m[5]);
    return num1(Number(m[4]) * Number(m[5]));
  }
  if ((m = p.match(/^(\w+) buys (\d+) packs of cards\. Each pack has (\d+) cards\. How many cards is that altogether\?$/))) return num1(Number(m[2]) * Number(m[3]));
  if ((m = p.match(/^Each box holds (\d+) eggs\. How many eggs are in (\d+) boxes\?$/))) return num1(Number(m[1]) * Number(m[2]));
  if ((m = p.match(/^Work out (\d+) ÷ (\d+)\. Give the answer as a whole number and a remainder\.$/))) return nums(Math.floor(Number(m[1]) / Number(m[2])), Number(m[1]) % Number(m[2]));
  if ((m = p.match(/^(\d+) pencils are put into pots of (\d+)\. How many full pots are there\? How many pencils are left over\?$/))) return nums(Math.floor(Number(m[1]) / Number(m[2])), Number(m[1]) % Number(m[2]));
  if ((m = p.match(/^What is (\d+) × (10|100)\?$/))) return num1(Number(m[1]) * Number(m[2]));
  if ((m = p.match(/^What is (\d+) ÷ (10|100)\?$/))) { assert.equal(Number(m[1]) % Number(m[2]), 0); return num1(Number(m[1]) / Number(m[2])); }

  // ----- number sense -----
  if ((m = p.match(/^What is the value of the digit (\d) in the number (\d+)\?$/))) {
    const s = m[2]!;
    assert.equal(s.split(m[1]!).length - 1, 1, `${where} digit repeated`);
    return num1(Number(m[1]) * 10 ** (s.length - 1 - s.indexOf(m[1]!)));
  }
  if ((m = p.match(/^What is (\d+) (more|less) than (\d+)\?$/))) return num1(Number(m[3]) + (m[2] === "more" ? 1 : -1) * Number(m[1]));
  if ((m = p.match(/^Round (\d+) to the nearest (10|100|1000)\.$/))) {
    const n = Number(m[1]), u = Number(m[2]);
    const lo = n - (n % u);
    assert.notEqual(n % u, u / 2, `${where} tie`);
    return num1(n % u > u / 2 ? lo + u : lo);
  }
  if ((m = p.match(/^Which is the (smallest|biggest) number: ([\d, ]+)\?$/))) {
    const v = m[2]!.split(", ").map(Number);
    return num1(m[1] === "smallest" ? Math.min(...v) : Math.max(...v));
  }
  if ((m = p.match(/^Write these numbers in order, smallest first\. Put a comma between them\.\n([\d, ]+)$/))) {
    return key1(m[1]!.split(", ").map(Number).sort((a, b) => a - b).join(", "));
  }
  if ((m = p.match(/^What is the next number in this pattern\?\n([\d, ]+), ___$/))) {
    const v = m[1]!.split(", ").map(Number);
    const step = v[1]! - v[0]!;
    v.forEach((x, i) => i && assert.equal(x - v[i - 1]!, step, `${where} pattern`));
    return num1(v[v.length - 1]! + step);
  }
  if ((m = p.match(/^What is the missing number in this pattern\?\n([\d, _]+)$/))) {
    const items = m[1]!.split(", ");
    const hole = items.indexOf("___");
    const known = items.map(Number);
    const a = hole === 1 ? 2 : 0;
    const step = (known[a + 1]! - known[a]!) / (hole === 1 && a === 2 ? 1 : 1);
    return num1(known[hole === 0 ? 1 : hole - 1]! + (hole === 0 ? -step : step));
  }
  if ((m = p.match(/^What number is exactly halfway between (\d+) and (\d+)\?$/))) { assert.equal((Number(m[1]) + Number(m[2])) % 2, 0); return num1((Number(m[1]) + Number(m[2])) / 2); }
  if ((m = p.match(/^Write (\d+) in Roman numerals\.$/))) return key1(roman(Number(m[1])));

  // ----- fractions -----
  if ((m = p.match(/^(\d+)\/(\d+) ([+−]) (\d+)\/(\d+) = \?$/))) {
    assert.equal(m[2], m[5]);
    const D = Number(m[2]);
    const n = m[3] === "+" ? Number(m[1]) + Number(m[4]) : Number(m[1]) - Number(m[4]);
    assert.ok(n > 0 && n <= D, `${where} within one whole`);
    return fracAns(n, D);
  }
  if ((m = p.match(/^(\d+)\/(\d+) \+ (\d+)\/(\d+) − (\d+)\/(\d+) = \?$/))) {
    assert.ok(m[2] === m[4] && m[4] === m[6]);
    const n = Number(m[1]) + Number(m[3]) - Number(m[5]);
    assert.ok(n > 0 && Number(m[1]) + Number(m[3]) <= Number(m[2]), `${where} stays within one whole`);
    return fracAns(n, Number(m[2]));
  }
  if ((m = p.match(/^(\d+)\/(\d+) \+ ___\/(\d+) = 1\nWhat number goes in the blank\?$/))) { assert.equal(m[2], m[3]); return num1(Number(m[2]) - Number(m[1])); }
  if ((m = p.match(/^(\w+) eats (\d+)\/(\d+) of a pizza and (\w+) eats (\d+)\/(\d+) of the same pizza\. What fraction of the pizza is left\?$/))) {
    assert.equal(m[3], m[6]);
    return fracAns(Number(m[3]) - Number(m[2]) - Number(m[5]), Number(m[3]));
  }
  if ((m = p.match(/^What is (\d+)\/(\d+) of (\d+)\?$/))) { assert.equal(Number(m[3]) % Number(m[2]), 0); return num1((Number(m[3]) / Number(m[2])) * Number(m[1])); }
  if ((m = p.match(/^A box has (\d+) sweets\. (\w+) eats (\d+)\/(\d+) of them\. How many sweets are left in the box\?$/))) {
    const N = Number(m[1]);
    assert.equal(N % Number(m[4]), 0);
    return num1(N - (N / Number(m[4])) * Number(m[3]));
  }
  if ((m = p.match(/^(\d+)\/(\d+) = ___\/(\d+)\nWhat number goes in the blank\?$/))) { assert.equal(Number(m[3]) % Number(m[2]), 0); return num1(Number(m[1]) * (Number(m[3]) / Number(m[2]))); }
  if ((m = p.match(/^(\d+)\/(\d+) = (\d+)\/___\nWhat number goes in the blank\?$/))) { assert.equal(Number(m[3]) % Number(m[1]), 0); return num1(Number(m[2]) * (Number(m[3]) / Number(m[1]))); }
  if ((m = p.match(/^Write these fractions in order, smallest first\. Put a comma between them\.\n(.+)$/))) {
    const fr = m[1]!.split(", ").map(frVal);
    for (let i = 0; i < fr.length; i += 1) for (let j = i + 1; j < fr.length; j += 1) assert.ok(!sameFrac(fr[i]!, fr[j]!), `${where} equal fractions`);
    const sorted = [...fr].sort((a, b) => a[0] * b[1] - b[0] * a[1]);
    return key1(sorted.map(([n, d]) => `${n}/${d}`).join(", "));
  }

  // ----- missing numbers and inverse problems -----
  const blank = "What number goes in the blank\\?\\n";
  if ((m = p.match(new RegExp(`^${blank}___ \\+ (\\d+) = (\\d+)$`)))) return num1(Number(m[2]) - Number(m[1]));
  if ((m = p.match(new RegExp(`^${blank}(\\d+) − ___ = (\\d+)$`)))) return num1(Number(m[1]) - Number(m[2]));
  if ((m = p.match(new RegExp(`^${blank}___ − (\\d+) = (\\d+)$`)))) return num1(Number(m[1]) + Number(m[2]));
  if ((m = p.match(new RegExp(`^${blank}___ × (\\d+) = (\\d+)$`)))) { assert.equal(Number(m[2]) % Number(m[1]), 0); return num1(Number(m[2]) / Number(m[1])); }
  if ((m = p.match(new RegExp(`^${blank}___ ÷ (\\d+) = (\\d+)$`)))) return num1(Number(m[1]) * Number(m[2]));
  if ((m = p.match(new RegExp(`^${blank}(\\d+) × ___ \\+ (\\d+) = (\\d+)$`)))) { const x = Number(m[3]) - Number(m[2]); assert.equal(x % Number(m[1]), 0); return num1(x / Number(m[1])); }
  if ((m = p.match(/^I think of a number\. I multiply it by (\d+) and then (add|take away) (\d+)\. My answer is (\d+)\. What is my number\?$/))) {
    const adj = m[2] === "add" ? Number(m[4]) - Number(m[3]) : Number(m[4]) + Number(m[3]);
    assert.equal(adj % Number(m[1]), 0);
    return num1(adj / Number(m[1]));
  }
  if ((m = p.match(/^I think of a number\. I divide it by (\d+) and then add (\d+)\. My answer is (\d+)\. What is my number\?$/))) return num1((Number(m[3]) - Number(m[2])) * Number(m[1]));
  if ((m = p.match(/^I think of a number\. I add (\d+) and then multiply by (\d+)\. My answer is (\d+)\. What is my number\?$/))) { assert.equal(Number(m[3]) % Number(m[2]), 0); return num1(Number(m[3]) / Number(m[2]) - Number(m[1])); }

  // ----- time -----
  if ((m = p.match(new RegExp(`^(\\w+)'s (.+?) starts at ${TIME12} and ends at ${TIME12}\\. How long does it last\\?\\nGive hours and minutes\\.$`)))) {
    const s = timeMins(m[3]!, m[4]!, m[5]!);
    const e = timeMins(m[6]!, m[7]!, m[8]!);
    assert.ok(e > s, `${where} ends after start`);
    return nums(Math.floor((e - s) / 60), (e - s) % 60);
  }
  if ((m = p.match(new RegExp(`^A (film|football match|show) starts at ${TIME12} and lasts (\\d+) hours? (\\d+) minutes\\. What time does it end\\?\\nWrite it like 6:25 pm\\.$`)))) {
    const end = timeMins(m[2]!, m[3]!, m[4]!) + Number(m[5]) * 60 + Number(m[6]);
    assert.ok(end < 24 * 60, `${where} same day`);
    return key1(fmt12(end));
  }
  if ((m = p.match(/^A train leaves at (\d\d):(\d\d)\. The journey takes (\d+) hours? (\d+) minutes\. What time does it arrive\?\nUse the 24-hour clock\. Write it like 17:25\.$/))) {
    const end = Number(m[1]) * 60 + Number(m[2]) + Number(m[3]) * 60 + Number(m[4]);
    assert.ok(end < 24 * 60);
    assert.equal(P[0]!.exact, true, `${where} exact flag`);
    return key1(fmt24(end));
  }
  if ((m = p.match(/^A lesson ends at (\d\d):(\d\d) and lasts (\d+) minutes\. What time did it start\?\nUse the 24-hour clock\. Write it like 17:25\.$/))) {
    assert.equal(P[0]!.exact, true);
    return key1(fmt24(Number(m[1]) * 60 + Number(m[2]) - Number(m[3])));
  }
  if ((m = p.match(/^How many minutes are there in (\d+) hours? (\d+) minutes\?$/))) return num1(Number(m[1]) * 60 + Number(m[2]));
  if ((m = p.match(/^(\d+) minutes = ___ hours ___ minutes$/))) return nums(Math.floor(Number(m[1]) / 60), Number(m[1]) % 60);
  if ((m = p.match(/^How many seconds are there in (\d+) minutes (\d+) seconds\?$/))) return num1(Number(m[1]) * 60 + Number(m[2]));
  if ((m = p.match(/^How many hours are there in (\d+) days\?$/))) return num1(Number(m[1]) * 24);
  if ((m = p.match(/^1 January 2027 is a Friday\. What day of the week is (\d+) (\w+) 2027\?$/))) {
    const mo = monthIndex(m[2]!);
    assert.ok(mo >= 0 && Number(m[1]) <= MONTH_LEN[mo]!);
    return key1(WEEKDAY_NAMES[weekdayOf(mo, Number(m[1]))]!);
  }
  if ((m = p.match(/^(\w+)'s holiday starts on (\d+) (\w+) 2027 and ends on (\d+) (\w+) 2027\. How many nights is the holiday\?$/))) {
    const a = dayNo(monthIndex(m[3]!), Number(m[2]));
    const b = dayNo(monthIndex(m[5]!), Number(m[4]));
    assert.ok(Number(m[4]) <= MONTH_LEN[monthIndex(m[5]!)]!);
    return num1(b - a);
  }
  if ((m = p.match(/^School starts at (\d\d):(\d\d)\. Lesson 1 lasts (\d+) minutes, then there is a (\d+) minute break, then lesson 2 lasts (\d+) minutes\. What time does lesson 2 end\?\nUse the 24-hour clock\. Write it like 17:25\.$/))) {
    assert.equal(P[0]!.exact, true);
    return key1(fmt24(Number(m[1]) * 60 + Number(m[2]) + Number(m[3]) + Number(m[4]) + Number(m[5])));
  }
  if ((m = p.match(/^A library book can be kept for (\d+) weeks and (\d+) days\. How many days is that\?$/))) return num1(Number(m[1]) * 7 + Number(m[2]));
  if ((m = p.match(/^How many weeks and days are there in (\d+) days\?$/))) { assert.notEqual(Number(m[1]) % 7, 0); return nums(Math.floor(Number(m[1]) / 7), Number(m[1]) % 7); }

  // ----- measures -----
  if ((m = p.match(/^(\d+) (m|km|kg|l) (\d+) (cm|m|g|ml) = ___ (cm|m|g|ml)$/))) {
    const [su, k] = UNIT_K[m[2]!]!;
    assert.equal(su, m[4]); assert.equal(su, m[5]);
    assert.ok(Number(m[3]) < k);
    return num1(Number(m[1]) * k + Number(m[3]));
  }
  if ((m = p.match(/^(\d+) (cm|m|g|ml) = ___ (m|km|kg|l) ___ (cm|m|g|ml)$/))) {
    const [su, k] = UNIT_K[m[3]!]!;
    assert.equal(su, m[2]); assert.equal(su, m[4]);
    return nums(Math.floor(Number(m[1]) / k), Number(m[1]) % k);
  }
  if ((m = p.match(/^What is (\d+)\/(\d+) of (\d+) (kg|l|m)\? Give your answer in (g|ml|cm)\.$/))) {
    const [su, k] = UNIT_K[m[4]!]!;
    assert.equal(su, m[5]);
    assert.equal((Number(m[1]) * Number(m[3]) * k) % Number(m[2]), 0);
    return num1((Number(m[1]) * Number(m[3]) * k) / Number(m[2]));
  }
  if ((m = p.match(/^A rope is (\d+) m (\d+) cm long\. (\d+) m (\d+) cm is cut off\. How many cm are left\?$/))) return num1(Number(m[1]) * 100 + Number(m[2]) - Number(m[3]) * 100 - Number(m[4]));
  if ((m = p.match(/^A road is (\d+) km (\d+) m long\. (\d+) km (\d+) m of it is already built\. How many m are left\?$/))) return num1(Number(m[1]) * 1000 + Number(m[2]) - Number(m[3]) * 1000 - Number(m[4]));
  if ((m = p.match(/^A bag of rice weighs (\d+) kg (\d+) g\. (\d+) kg (\d+) g of it is used\. How many g are left\?$/))) return num1(Number(m[1]) * 1000 + Number(m[2]) - Number(m[3]) * 1000 - Number(m[4]));
  if ((m = p.match(/^A jug holds (\d+) l (\d+) ml of water\. (\d+) l (\d+) ml is poured out\. How many ml are left\?$/))) return num1(Number(m[1]) * 1000 + Number(m[2]) - Number(m[3]) * 1000 - Number(m[4]));
  if ((m = p.match(/^(\d+) bottles each hold (\d+) ml of water\. How much water is that altogether\? Give your answer in litres and millilitres\.$/))) { const t = Number(m[1]) * Number(m[2]); return nums(Math.floor(t / 1000), t % 1000); }
  if ((m = p.match(/^A recipe uses (\d+) g of flour\. (\w+) makes (\d+) batches\. How much flour is used altogether\? Give your answer in kg and g\.$/))) { const t = Number(m[1]) * Number(m[3]); return nums(Math.floor(t / 1000), t % 1000); }
  if ((m = p.match(/^Which is the (heaviest|lightest|longest|shortest): (.+), (.+) or (.+)\?$/))) {
    const toBase = (s: string) => {
      let mm: RegExpMatchArray | null;
      if ((mm = s.match(/^(\d+) (kg|m) (\d+) (g|cm)$/))) return Number(mm[1]) * (mm[2] === "kg" ? 1000 : 100) + Number(mm[3]);
      if ((mm = s.match(/^(\d+) (g|cm)$/))) return Number(mm[1]);
      return fail(`${where} measure ${s}`);
    };
    const opts = [m[2]!, m[3]!, m[4]!];
    const vs = opts.map(toBase);
    assert.equal(new Set(vs).size, 3, `${where} tie`);
    const big = m[1] === "heaviest" || m[1] === "longest";
    return key1(opts[vs.indexOf(big ? Math.max(...vs) : Math.min(...vs))]!);
  }
  if ((m = p.match(/^(\w+) has (\d+) pieces of cheese\. Each weighs (\d+) kg (\d+) g\. How many g is that altogether\?$/))) return num1(Number(m[2]) * (Number(m[3]) * 1000 + Number(m[4])));
  if ((m = p.match(/^(\w+) has (\d+) pieces of ribbon\. Each is (\d+) m (\d+) cm long\. How many cm is that altogether\?$/))) return num1(Number(m[2]) * (Number(m[3]) * 100 + Number(m[4])));

  // ----- money -----
  if ((m = p.match(/^(\w+) buys (\d+) (.+?) at AED ([\d.]+) each and (an? .+?) for AED ([\d.]+)\. \1 pays with AED (\d+)\. How much change does \1 get\?$/))) {
    const total = Number(m[2]) * fil(m[4]!) + fil(m[6]!);
    assert.ok(Number(m[7]) * 100 > total);
    return aed(Number(m[7]) * 100 - total);
  }
  if ((m = p.match(/^(\w+) buys (\d+) (.+?) at AED ([\d.]+) each and pays with AED (\d+)\. How much do they cost altogether\? How much change does \1 get\?$/))) {
    const total = Number(m[2]) * fil(m[4]!);
    assert.equal(P.length, 2);
    assert.equal(Math.round(P[0]!.number! * 100), total, `${where} total`);
    assert.equal(Math.round(P[1]!.number! * 100), Number(m[5]) * 100 - total, `${where} change`);
    assert.ok(Number(m[5]) * 100 > total);
    assert.equal(P[0]!.key, `AED ${moneyText(total)}`);
    assert.equal(P[1]!.key, `AED ${moneyText(Number(m[5]) * 100 - total)}`);
    return true;
  }
  if ((m = p.match(/^AED ([\d.]+) = ___ fils$/))) return num1(fil(m[1]!));
  if ((m = p.match(/^(\d+) fils = AED ___$/))) return aed(Number(m[1]));
  if ((m = p.match(/^(\w+) has saved AED (\d+)\. A scooter costs AED (\d+)\. \1 saves AED (\d+) each week\. How many more weeks until \1 can buy the scooter\?$/))) {
    const need = Number(m[3]) - Number(m[2]);
    assert.equal(need % Number(m[4]), 0);
    return num1(need / Number(m[4]));
  }
  if ((m = p.match(/^A pack of (\d+) pens costs AED ([\d.]+)\. One pen costs AED ([\d.]+) in the shop\. How much does (\w+) save by buying the pack of \1 instead of \1 single pens\?$/))) {
    return aed(Number(m[1]) * fil(m[3]!) - fil(m[2]!));
  }
  if ((m = p.match(/^A game costs AED (\d+)\. In the sale, (\d+)\/(\d+) is taken off the price\. What is the sale price\?$/))) {
    assert.equal(Number(m[1]) % Number(m[3]), 0);
    return num1(Number(m[1]) - (Number(m[1]) / Number(m[3])) * Number(m[2]));
  }
  if ((m = p.match(/^(\d+) friends share a bill of AED ([\d.]+) equally\. How much does each friend pay\?$/))) {
    assert.equal(fil(m[2]!) % Number(m[1]), 0);
    return aed(fil(m[2]!) / Number(m[1]));
  }
  if ((m = p.match(/^(\w+) saves AED ([\d.]+), AED ([\d.]+), AED ([\d.]+) and AED ([\d.]+)\. How much does \1 save altogether\?$/))) return aed(fil(m[2]!) + fil(m[3]!) + fil(m[4]!) + fil(m[5]!));

  // ----- perimeter -----
  if ((m = p.match(/^A rectangle is (\d+) cm long and (\d+) cm wide\. What is its perimeter\?$/))) return num1(2 * (Number(m[1]) + Number(m[2])));
  if ((m = p.match(/^A rectangle is (\d+) m long and (\d+) cm wide\. What is its perimeter in cm\?$/))) return num1(2 * (Number(m[1]) * 100 + Number(m[2])));
  if ((m = p.match(/^A rectangle has a perimeter of (\d+) cm\. Its length is (\d+) cm\. What is its width\?$/))) return num1(Number(m[1]) / 2 - Number(m[2]));
  if ((m = p.match(/^A triangle has a perimeter of (\d+) cm\. Two of its sides are (\d+) cm and (\d+) cm\. How long is the third side\?$/))) return num1(Number(m[1]) - Number(m[2]) - Number(m[3]));
  if ((m = p.match(/^A regular (pentagon|hexagon|octagon|decagon) has sides of (\d+) cm\. What is its perimeter\?$/))) return num1(({ pentagon: 5, hexagon: 6, octagon: 8, decagon: 10 } as Record<string, number>)[m[1]!]! * Number(m[2]));
  if ((m = p.match(/^A regular (pentagon|hexagon|octagon|decagon) has a perimeter of (\d+) cm\. How long is each side\?$/))) {
    const n = ({ pentagon: 5, hexagon: 6, octagon: 8, decagon: 10 } as Record<string, number>)[m[1]!]!;
    assert.equal(Number(m[2]) % n, 0);
    return num1(Number(m[2]) / n);
  }
  if ((m = p.match(/^A rectangular field is (\d+) m long and (\d+) m wide\. It is fenced all the way round except for a gate that is (\d+) m wide\. How many metres of fence are needed\?$/))) return num1(2 * (Number(m[1]) + Number(m[2])) - Number(m[3]));
  if ((m = p.match(/^The length of a rectangle is twice its width\. The width is (\d+) cm\. What is the perimeter of the rectangle\?$/))) return num1(2 * (Number(m[1]) + 2 * Number(m[1])));
  if ((m = p.match(/^(\w+) walks (\d+) times around a square playground\. Each side is (\d+) m long\. How many metres does \1 walk altogether\?$/))) return num1(Number(m[2]) * 4 * Number(m[3]));

  // ----- data handling: re-read the picture -----
  if (q.visual && q.visual.kind === "bars") {
    const v = q.visual;
    const val = (name: string) => { const i = v.labels.indexOf(name); assert.ok(i >= 0, `${where} label ${name}`); return v.values[i]!; };
    assert.equal(v.labels.length, v.values.length);
    assert.ok(v.values.every((x) => x % (v.step / 2) === 0 && x <= v.max), `${where} bars on a half-step`);
    assert.equal(new Set(v.values).size, v.values.length);
    if ((m = p.match(/^Look at the bar chart\.\nHow many more children chose (.+) than (.+)\?$/))) return num1(val(m[1]!) - val(m[2]!));
    if ((m = p.match(/^Look at the bar chart\.\n(.+) and (.+) together: how many more is that than (.+)\?$/))) return num1(val(m[1]!) + val(m[2]!) - val(m[3]!));
    if (/^Look at the bar chart\.\nHow many children took part altogether\?$/.test(p)) return num1(v.values.reduce((a, b) => a + b, 0));
    if ((m = p.match(/^Look at the bar chart\.\nThe children who chose (.+) or (.+) were each given 2 stickers\. How many stickers is that altogether\?$/))) return num1(2 * (val(m[1]!) + val(m[2]!)));
  }
  if (q.visual && q.visual.kind === "pictogram") {
    const v = q.visual;
    const vals = v.rows.map((r) => r.full * v.each + (r.half ? v.each / 2 : 0));
    const val = (name: string) => vals[v.rows.findIndex((r) => r.label === name)]!;
    if ((m = p.match(/^Look at the pictogram\.\nHow many more (\w+) for (.+) than (.+)\?$/))) { assert.ok(val(m[2]!) > val(m[3]!)); return num1(val(m[2]!) - val(m[3]!)); }
    if ((m = p.match(/^Look at the pictogram\.\nHow many (\w+) for (.+) and (.+) altogether\?$/))) return num1(val(m[2]!) + val(m[3]!));
    if ((m = p.match(/^Look at the pictogram\.\nHow many (\w+) in total\?$/))) return num1(vals.reduce((a, b) => a + b, 0));
  }
  if (q.visual && q.visual.kind === "table") {
    const v = q.visual;
    const adult = v.rows.map((r) => Number(r[1]));
    const child = v.rows.map((r) => Number(r[2]));
    const names = v.rows.map((r) => r[0]!);
    const tot = (n: string) => { const i = names.indexOf(n); return adult[i]! + child[i]!; };
    if ((m = p.match(/^Look at the table\.\nHow many tickets were sold on (\w+) altogether\?$/))) return num1(tot(m[1]!));
    if ((m = p.match(/^Look at the table\.\nOver the three days, how many more (adult|child) tickets than (adult|child) tickets were sold\?$/))) {
      const A = adult.reduce((a, b) => a + b, 0), C = child.reduce((a, b) => a + b, 0);
      const [x, y] = m[1] === "adult" ? [A, C] : [C, A];
      assert.ok(x > y);
      return num1(x - y);
    }
    if (/^Look at the table\.\nOn which day were the most tickets sold altogether\?$/.test(p)) {
      const ts = names.map(tot);
      assert.equal(new Set(ts).size, ts.length);
      return key1(names[ts.indexOf(Math.max(...ts))]!);
    }
    if ((m = p.match(/^Look at the table\.\nHow many adult tickets were sold on (\w+) and (\w+) altogether\?$/))) return num1(adult[names.indexOf(m[1]!)]! + adult[names.indexOf(m[2]!)]!);
  }

  // ----- reasoning: true or false, then fix it -----
  const tf = (truth: boolean) => {
    assert.equal(P[0]!.key, truth ? "True" : "False", `${where} true/false :: ${p}`);
    assert.equal(partMatches(P[0]!, truth ? "false" : "true"), false, `${where} wrong tf accepted`);
  };
  if ((m = p.match(/^(\w+) says: (\d+) ([×+−]) (\d+) = (\d+)\nTrue or false\? Then write the correct answer to \2 \3 \4\.$/))) {
    const a = Number(m[2]), b = Number(m[4]);
    const real = m[3] === "×" ? a * b : m[3] === "+" ? a + b : a - b;
    tf(Number(m[5]) === real);
    assert.equal(P.length, 2);
    assert.equal(P[1]!.number, real, `${where} correct answer`);
    return true;
  }
  if ((m = p.match(/^(\w+) says: (\d+)\/(\d+) \+ (\d+)\/(\d+) = (\d+)\/(\d+)\nTrue or false\? Then write the correct answer to \2\/\3 \+ \4\/\5\.$/))) {
    assert.equal(m[3], m[5]);
    const D = Number(m[3]);
    const n = Number(m[2]) + Number(m[4]);
    tf(sameFrac([Number(m[6]), Number(m[7])], [n, D]));
    const k = P[1]!.key;
    if (n === D) assert.equal(k, "1"); else assert.ok(sameFrac(frVal(k), [n, D]), `${where} fraction key`);
    return true;
  }
  if ((m = p.match(/^(\w+) says: (\d+) (kg|m|l) (\d+) (g|cm|ml) = (\d+) (g|cm|ml)\nTrue or false\? Then write \2 \3 \4 \5 in \5\.$/))) {
    const [su, k] = UNIT_K[m[3]!]!;
    assert.equal(su, m[5]);
    const real = Number(m[2]) * k + Number(m[4]);
    tf(Number(m[6]) === real);
    assert.equal(P[1]!.number, real);
    return true;
  }
  if ((m = p.match(/^(\w+) says that a rectangle (\d+) cm long and (\d+) cm wide has a perimeter of (\d+) cm\.\nTrue or false\? Then write the correct perimeter in cm\.$/))) {
    const real = 2 * (Number(m[2]) + Number(m[3]));
    tf(Number(m[4]) === real);
    assert.equal(P[1]!.number, real);
    return true;
  }
  if ((m = p.match(/^(\w+) rounds (\d+) to the nearest (10|100|1000) and gets (\d+)\.\nTrue or false\? Then write \2 rounded to the nearest \3\.$/))) {
    const n = Number(m[2]), u = Number(m[3]);
    assert.notEqual(n % u, u / 2);
    const real = n % u > u / 2 ? n - (n % u) + u : n - (n % u);
    tf(Number(m[4]) === real);
    assert.equal(P[1]!.number, real);
    return true;
  }
  if ((m = p.match(/^True or false: (\d+) is in the (\d+) times table\.\nThen write the multiple of \2 that is closest to \1\.$/))) {
    const n = Number(m[1]), k = Number(m[2]);
    tf(n % k === 0);
    const lo = n - (n % k);
    assert.notEqual((n % k) * 2, k);
    const nearest = n % k === 0 ? n : n - lo < lo + k - n ? lo : lo + k;
    assert.equal(P[1]!.number, nearest);
    return true;
  }
  if ((m = p.match(/^True or false\?\n(.+)$/))) {
    assert.ok(m[1]! in STATEMENTS, `${where} unknown statement`);
    tf(STATEMENTS[m[1]!]!);
    return true;
  }

  // ----- word problems -----
  if ((m = p.match(/^A cinema has (\d+) rows with (\d+) seats in each row\. (\d+) seats are filled for the film\. How many seats are empty\?$/))) return num1(Number(m[1]) * Number(m[2]) - Number(m[3]));
  if ((m = p.match(/^(\d+) friends share the cost of a pizza for AED (\d+) and drinks for AED (\d+) equally\. How much does each friend pay\?$/))) { assert.equal((Number(m[2]) + Number(m[3])) % Number(m[1]), 0); return num1((Number(m[2]) + Number(m[3])) / Number(m[1])); }
  if ((m = p.match(/^(\w+) cycles (\d+) km on Saturday and (\d+) km on Sunday\. \1 wants to cycle (\d+) km altogether\. How many more km does \1 need to cycle\?$/))) return num1(Number(m[4]) - Number(m[2]) - Number(m[3]));
  if ((m = p.match(/^A baker makes (\d+) trays of (\d+) rolls\. The rolls are packed into bags of (\d+)\. How many bags are filled\?$/))) { assert.equal((Number(m[1]) * Number(m[2])) % Number(m[3]), 0); return num1((Number(m[1]) * Number(m[2])) / Number(m[3])); }
  if ((m = p.match(/^A film lasts (\d+) hours? (\d+) minutes\. (\w+) watches (\d+) films one after another\. How many minutes is that altogether\?$/))) return num1(Number(m[4]) * (Number(m[1]) * 60 + Number(m[2])));
  if ((m = p.match(/^A bag of flour weighs (\d+) kg\. (\w+) uses (\d+) g for bread and (\d+) g for a cake\. How many grams of flour are left\?$/))) return num1(Number(m[1]) * 1000 - Number(m[3]) - Number(m[4]));
  if ((m = p.match(/^A rectangular garden is (\d+) m long and (\d+) m wide\. Fencing costs AED (\d+) for each metre\. How much does it cost to put a fence all the way around the garden\?$/))) return num1(2 * (Number(m[1]) + Number(m[2])) * Number(m[3]));
  if ((m = p.match(/^A jug holds (\d+) l of juice\. Each glass holds (\d+) ml\. (\w+) fills (\d+) glasses from the jug\. How many ml of juice are left in the jug\?$/))) return num1(Number(m[1]) * 1000 - Number(m[2]) * Number(m[4]));
  if ((m = p.match(/^(\w+) buys (\d+) tickets for a show at AED (\d+) each\. \1 pays with AED (\d+)\. How much change does \1 get\?$/))) return num1(Number(m[4]) - Number(m[2]) * Number(m[3]));
  if ((m = p.match(/^Tickets for a show cost AED (\d+) for an adult and AED (\d+) for a child\. (\w+) buys (\d+) adult tickets and (\d+) child tickets, and pays with AED (\d+)\. How much change does \3 get\?$/))) return num1(Number(m[6]) - Number(m[1]) * Number(m[4]) - Number(m[2]) * Number(m[5]));
  if ((m = p.match(/^A box has (\d+) stickers\. (\w+) uses (\d+)\/(\d+) of them and then gives (\d+) stickers to (\w+)\. How many stickers are left in the box\?$/))) {
    const N = Number(m[1]);
    assert.equal(N % Number(m[4]), 0);
    return num1(N - (N / Number(m[4])) * Number(m[3]) - Number(m[5]));
  }
  if ((m = p.match(/^(\w+) has some stickers\. \1 gives (\d+) stickers to a cousin and then shares the rest equally between (\d+) friends\. Each friend gets (\d+) stickers\. How many stickers did \1 have at the start\?$/))) return num1(Number(m[3]) * Number(m[4]) + Number(m[2]));
  if ((m = p.match(/^(\w+) reads (\d+) pages a day for (\d+) days\. (\w+) reads (\d+) pages a day for (\d+) days\. How many more pages did (\w+) read than (\w+)\?$/))) {
    const a = Number(m[2]) * Number(m[3]), b = Number(m[5]) * Number(m[6]);
    assert.notEqual(a, b);
    assert.equal(m[7], a > b ? m[1] : m[4], `${where} who read more`);
    assert.equal(m[8], a > b ? m[4] : m[1]);
    return num1(Math.abs(a - b));
  }
  if ((m = p.match(/^(\w+) earns AED (\d+) each hour washing cars\. \1 works (\d+) hours on Friday and (\d+) hours on Saturday, then saves half of the money\. How much money does \1 save\?$/))) { const t = (Number(m[3]) + Number(m[4])) * Number(m[2]); assert.equal(t % 2, 0); return num1(t / 2); }
  if ((m = p.match(new RegExp(`^(\\w+) leaves home at ${TIME12}\\. The walk to the bus stop takes (\\d+) minutes, then \\1 waits (\\d+) minutes and the bus ride takes (\\d+) minutes\\. What time does the journey end\\?\\nWrite it like 8:40 am\\.$`)))) {
    const end = timeMins(m[2]!, m[3]!, m[4]) + Number(m[5]) + Number(m[6]) + Number(m[7]);
    return key1(fmt12(end));
  }
  if ((m = p.match(/^A rectangular playground is (\d+) m long and (\d+) m wide\. (\w+) runs (\d+) times around it and then walks (\d+) m to the gate\. How many metres does \3 travel altogether\?$/))) return num1(Number(m[4]) * 2 * (Number(m[1]) + Number(m[2])) + Number(m[5]));
  if ((m = p.match(/^A lift can carry up to (\d+) kg\. (\d+) children who each weigh (\d+) kg get in, followed by a teacher who weighs (\d+) kg\. How many more kg can the lift carry\?$/))) { const r = Number(m[1]) - Number(m[2]) * Number(m[3]) - Number(m[4]); assert.ok(r > 0); return num1(r); }
  if ((m = p.match(/^A ribbon is (\d+) m long\. (\w+) cuts (\d+) pieces that are each (\d+) cm long\. The ribbon that is left is cut into pieces of (\d+) cm\. How many of these pieces are there\?$/))) {
    const left = Number(m[1]) * 100 - Number(m[3]) * Number(m[4]);
    assert.equal(left % Number(m[5]), 0);
    return num1(left / Number(m[5]));
  }
  if ((m = p.match(/^A scooter costs AED (\d+)\. (\w+) has saved AED (\d+) and is given AED (\d+) for a birthday\. \2 then saves AED (\d+) each week\. How many weeks does \2 need to save to buy the scooter\?$/))) {
    const need = Number(m[1]) - Number(m[3]) - Number(m[4]);
    assert.equal(need % Number(m[5]), 0);
    return num1(need / Number(m[5]));
  }
  return false;
}

// Feedback round: every Jan–Mar day is regenerated (rev 2), with no Roman numerals, no plain table facts,
// no rounding to the nearest 10, harder multiplication, and percentages.
const ROMAN_RE = /roman|\b[IVXLC]{2,}\b/i;
const kindCount = new Map<string, number>();
for (const day of q1Days) {
  assert.equal(day.rev, 2, `${day.date} must carry rev 2`);
  let mult = 0;
  for (const q of day.questions) {
    const w = `${day.date} q${q.n}`;
    kindCount.set(q.kind, (kindCount.get(q.kind) ?? 0) + 1);
    assert.ok(!["tables", "romanNum", "romanClock", "halfway", "estimate"].includes(q.kind), `${w} old easy kind ${q.kind}`);
    assert.ok(!ROMAN_RE.test(q.prompt), `${w} Roman numerals`);
    assert.ok(!/nearest (10|ten)\b/i.test(q.prompt), `${w} rounds to the nearest 10`);
    assert.ok(!/Quick fire/.test(q.prompt), `${w} quick fire`);
    assert.ok(!/times table/.test(q.prompt) || q.kind === "reason", `${w} times table wording outside True or false`);
    const plain = q.prompt.match(/^(\d+) × (\d+) = \?$/);
    if (plain) {
      const [a, b] = [Number(plain[1]), Number(plain[2])];
      assert.ok(!(a <= 12 && b <= 12), `${w} plain table fact`);
      if (a < 100 && b < 10) assert.ok((a % 10) * b >= 10, `${w} 2-digit x 1-digit must regroup`);
    }
    if (q.kind === "mult" || q.kind === "mult2d") mult += 1;
    if (q.kind === "percent") for (const part of q.parts) assert.ok(Number.isInteger(part.number) || /^AED \d+\.\d{2}$/.test(part.key), `${w} percent answer ${part.key}`);
  }
  assert.ok(mult >= 1, `${day.date} should have at least 1 multiplication question`);
}
// Grid method only from mid-January (16 Jan).
for (const day of q1Days) for (const q of day.questions) if (q.prompt.startsWith("Use the grid method")) assert.ok(day.date >= "2027-01-16", `${day.date} grid method too early`);
assert.ok((kindCount.get("percent") ?? 0) >= 30, "enough percentage questions");

let recomputed = 0;
for (const day of q1Days) {
  for (const q of day.questions) {
    const where = `${day.date} q${q.n}`;
    if (solve(where, q)) {
      recomputed += 1;
      covered.set(q.kind, (covered.get(q.kind) ?? 0) + 1);
    } else unverified.push(`${where} [${q.kind}] ${q.prompt.replace(/\n/g, " / ")}`);
  }
}
if (unverified.length) console.log("NOT recomputed from text:\n" + unverified.slice(0, 40).join("\n"));
assert.equal(unverified.length, 0, `${unverified.length} questions were not independently recomputed`);

// ---------- difficulty ramp: month by month ----------
const monthOf = (d: string) => Number(d.slice(5, 7)) - 1;
const stat = [0, 1, 2].map((mo) => {
  const nums: number[] = [];
  for (const day of q1Days) if (monthOf(day.date) === mo) for (const q of day.questions) for (const part of q.parts) if (part.number != null) nums.push(part.number);
  nums.sort((a, b) => a - b);
  return nums.reduce((a, b) => a + b, 0) / nums.length;
});
assert.ok(stat[0]! < stat[1]! && stat[1]! < stat[2]!, `answers should grow Jan < Feb < Mar: ${stat.map((x) => x.toFixed(0)).join(", ")}`);
console.log(`Jan-Mar set checks passed: 90 days x 15 questions = ${seen.size} distinct, ${recomputed} of 1350 answers independently recomputed from the prompt text. Mean numeric answer Jan ${stat[0]!.toFixed(0)}, Feb ${stat[1]!.toFixed(0)}, Mar ${stat[2]!.toFixed(0)}.`);
