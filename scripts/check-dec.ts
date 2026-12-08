/**
 * Independent checks for the dated Dec 2026 question set.
 * Recomputes answers from the prompt text (not from the generator) for the question
 * types that are simple enough to parse, and checks structure for everything.
 */
import assert from "node:assert/strict";
import { decDays } from "../src/data/dec-days.generated.ts";
import { days as oldDays } from "../src/data/days.ts";
import { partMatches } from "../src/lib/grade.ts";
import { solveNew } from "./lib/solve-new.ts";
import crypto from "node:crypto";
import fs from "node:fs";

let checked = 0;
const fail = (msg: string): never => {
  throw new Error(msg);
};

// ---- structure ----
assert.equal(decDays.length, 33, "33 days");
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const expectedDates: string[] = [];
for (let d = new Date(Date.UTC(2026, 10, 29)); d <= new Date(Date.UTC(2026, 11, 31)); d = new Date(d.getTime() + 86400000)) {
  expectedDates.push(d.toISOString().slice(0, 10));
}
assert.equal(expectedDates.length, 33);
assert.deepEqual(decDays.map((d) => d.date), expectedDates, "dates 29 Nov to 31 Dec 2026");
assert.equal(decDays[0]!.label, "Sun 29 Nov");
assert.equal(decDays[32]!.label, "Thu 31 Dec");

// ---- feedback round: 29 Nov – 8 Dec 2026 are frozen and must be byte-identical to what was live (1fe8574) ----
const FROZEN_SHA256 = "44d144d8a250c227cc998e47469448fc10a5e2b92349e77154fb1ddc1e5c4baf";
const FROZEN_N = 10;
const frozenNow = decDays.slice(0, FROZEN_N);
assert.equal(crypto.createHash("sha256").update(JSON.stringify(frozenNow)).digest("hex"), FROZEN_SHA256, "frozen days 29 Nov – 8 Dec changed");
const frozenSnapshot = JSON.parse(fs.readFileSync(new URL("./frozen/dec-days-1-10.json", import.meta.url), "utf8"));
assert.deepEqual(frozenNow, frozenSnapshot, "frozen days differ from scripts/frozen/dec-days-1-10.json");
assert.deepEqual(frozenNow.map((d) => d.date), expectedDates.slice(0, FROZEN_N));
for (const d of frozenNow) assert.equal(d.rev, undefined, `${d.date} frozen day must stay rev 1 (no rev field)`);
for (const d of decDays.slice(FROZEN_N)) assert.equal(d.rev, 2, `${d.date} regenerated day must carry rev 2`);
assert.equal(decDays[FROZEN_N]!.date, "2026-12-09", "regenerated days start on 9 Dec");

// Regenerated days (9–31 Dec): no Roman numerals, no plain table facts, no rounding to 10, only harder multiplication.
const ROMAN_RE = /roman|\b[IVXLC]{2,}\b/i;
const OLD_KINDS = new Set(["tables", "multiples", "romanNum", "romanClock", "halfway", "estimate"]);
for (const day of decDays.slice(FROZEN_N)) {
  let multCount = 0;
  for (const q of day.questions) {
    const w = `${day.date} q${q.n}`;
    assert.ok(!OLD_KINDS.has(q.kind), `${w} old easy kind ${q.kind}`);
    assert.ok(!ROMAN_RE.test(q.prompt), `${w} Roman numerals`);
    assert.ok(!(q.visual && q.visual.kind === "clock" && q.visual.roman), `${w} Roman clock`);
    assert.ok(!/nearest (10|ten)\b/i.test(q.prompt), `${w} rounds to the nearest 10`);
    assert.ok(!/times table|Quick fire/.test(q.prompt), `${w} times table wording`);
    const plain = q.prompt.match(/^(\d+) × (\d+) = \?$/);
    if (plain) {
      assert.ok(!(Number(plain[1]) <= 12 && Number(plain[2]) <= 12), `${w} plain table fact`);
      const [a, b] = [Number(plain[1]), Number(plain[2])];
      if (a < 100 && b < 10) assert.ok((a % 10) * b >= 10, `${w} 2-digit x 1-digit must regroup`);
    }
    if (q.kind === "mult" || q.kind === "mult2d") multCount += 1;
    if (q.kind === "percent") for (const part of q.parts) {
      assert.ok(part.number != null, `${w} percent answer is numeric`);
      assert.ok(Number.isInteger(part.number) || /^AED \d+\.\d{2}$/.test(part.key), `${w} percent answer must be whole or money to 2 dp: ${part.key}`);
    }
  }
  assert.ok(multCount >= 1, `${day.date} should have at least 1 multiplication question`);
}

const oldPrompts = new Set(oldDays.flatMap((d) => d.questions.map((q) => q.prompt.replace(/\s+/g, " ").trim())));
const seen = new Map<string, string>();
const BAD = /undefined|NaN|\[object|null|\\frac|\\\(|\\\[|\$\$|Infinity/;

for (const day of decDays) {
  const dt = new Date(day.date + "T00:00:00Z");
  assert.equal(day.label, `${WD[dt.getUTCDay()]} ${dt.getUTCDate()} ${MON[dt.getUTCMonth()]}`, `label ${day.date}`);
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
    assert.ok(!oldPrompts.has(q.prompt.replace(/\s+/g, " ").trim()), `${where} copies an old-set question`);
    const ids = new Set<string>();
    for (const p of q.parts) {
      assert.ok(!ids.has(p.id), `${where} duplicate part id`);
      ids.add(p.id);
      assert.ok(p.key.trim() && !BAD.test(p.key), `${where} part key`);
      assert.equal(partMatches(p, p.key), true, `${where} key not accepted by grader: ${p.key}`);
      for (const a of p.accept ?? []) assert.equal(partMatches(p, a), true, `${where} accept ${a}`);
      if (p.number != null) {
        // A clearly wrong number must not be accepted.
        assert.equal(partMatches(p, String(p.number + 7)), false, `${where} accepts wrong number`);
      }
    }
    if (q.visual) {
      assert.ok(q.visual.alt && !BAD.test(q.visual.alt), `${where} visual alt`);
    }
    checked += 1;
  });
}
assert.equal(seen.size, 495, "495 distinct questions");
// Plain text only: no LaTeX / markup.
const everything = JSON.stringify(decDays);
assert.equal(/\\\\frac|\\\\\(|\\\\\[|<\/?[a-z]+>/i.test(everything), false, "no LaTeX or HTML");

// ---- independent recomputation from the prompt text ----

type QQ = (typeof decDays)[number]["questions"][number];
/** Second pass: more prompt shapes, recomputed from the words. Returns 1 when a shape matched. */
function second(where: string, q: QQ): number {
  const p = q.prompt;
  const key = q.parts[0]!.key;
  const n0 = q.parts[0]!.number;
  let m: RegExpMatchArray | null;
  const eq = (v: number | string) => {
    if (typeof v === "number") assert.equal(n0, v, `${where} recomputed ${v}, data ${n0}`);
    else assert.equal(key, v, `${where} recomputed ${v}, data ${key}`);
    return 1;
  };
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  if ((m = p.match(/^What is the value of the digit (\d) in the number (\d+)\?$/))) {
    const s = m[2]!;
    assert.equal(s.split(m[1]!).length - 1, 1, `${where} digit appears twice`);
    return eq(Number(m[1]) * 10 ** (s.length - 1 - s.indexOf(m[1]!)));
  }
  if ((m = p.match(/^Write the number that has (\d) hundreds, (\d) tens and (\d) ones\.$/))) return eq(Number(m[1]) * 100 + Number(m[2]) * 10 + Number(m[3]));
  if ((m = p.match(/^What is (\d+) (more|less) than (\d+)\?$/))) return eq(Number(m[3]) + (m[2] === "more" ? 1 : -1) * Number(m[1]));
  if ((m = p.match(/^Fill in the blank:\n(\d+) \+ ___ \+ (\d+) = (\d+)$/))) return eq(Number(m[3]) - Number(m[1]) - Number(m[2]));
  if ((m = p.match(/^Which is the (smallest|biggest) number: ([\d, ]+)\?$/))) {
    const v = m[2]!.split(", ").map(Number);
    return eq(m[1] === "smallest" ? Math.min(...v) : Math.max(...v));
  }
  if ((m = p.match(/smallest first\. Put a comma between them\.\n(.+)$/))) {
    const items = m[1]!.split(", ");
    const val = (x: string) => (x.includes("/") ? Number(x.split("/")[0]) : Number(x));
    return eq([...items].sort((a, b) => val(a) - val(b)).join(", "));
  }
  if ((m = p.match(/^Estimate (\d+) ([+−]) (\d+) by rounding each number to the nearest (10|100)\.$/))) {
    const u = Number(m[4]);
    const r1 = Math.floor(Number(m[1]) / u + 0.5) * u;
    const r2 = Math.floor(Number(m[3]) / u + 0.5) * u;
    return eq(m[2] === "+" ? r1 + r2 : r1 - r2);
  }
  if ((m = p.match(/^I think of a number\. I multiply it by (\d+) and then (add|take away) (\d+)\. My answer is (\d+)\./))) {
    const adj = m[2] === "add" ? Number(m[4]) - Number(m[3]) : Number(m[4]) + Number(m[3]);
    assert.equal(adj % Number(m[1]), 0);
    return eq(adj / Number(m[1]));
  }
  if ((m = p.match(/^Which of these numbers is (NOT )?in the (\d+) times table\?\n([\d, ]+)$/))) {
    const k = Number(m[2]);
    const nums = m[3]!.split(", ").map(Number);
    const hit = nums.filter((x) => (m![1] ? x % k !== 0 : x % k === 0));
    assert.equal(hit.length, 1, `${where} must have exactly one answer`);
    return eq(hit[0]!);
  }
  if ((m = p.match(/^(?:Each box holds|.* buys) /)) && q.kind === "mult2d") {
    const nums = [...p.matchAll(/\d+/g)].map((x) => Number(x[0]));
    return eq(nums[0]! * nums[1]!);
  }
  if (q.kind === "divide") {
    const nums = [...p.matchAll(/\d+/g)].map((x) => Number(x[0]));
    return eq(nums[0]! / nums[1]!);
  }
  if ((m = p.match(/^(.*) has (\d+) (marbles|stickers) and gives away (\d+)\/(\d+) of them\. How many \w+ does .* (give away|keep)\?$/))) {
    const part = (Number(m[2]) / Number(m[5])) * Number(m[4]);
    return eq(m[6] === "keep" ? Number(m[2]) - part : part);
  }
  if ((m = p.match(/^What fraction of the shape is (NOT )?shaded\?$/)) && q.visual) {
    const total = q.visual.kind === "pie" ? q.visual.total : q.visual.kind === "grid" ? q.visual.cols * q.visual.rows : 0;
    const sh = q.visual.kind === "pie" || q.visual.kind === "grid" ? q.visual.shaded : 0;
    assert.equal(gcd(sh, total), 1, `${where} fraction should not need simplifying`);
    return eq(m[1] ? `${total - sh}/${total}` : `${sh}/${total}`);
  }
  if (p.startsWith("How many more parts must be shaded") && q.visual && (q.visual.kind === "pie" || q.visual.kind === "grid")) {
    const total = q.visual.kind === "pie" ? q.visual.total : q.visual.cols * q.visual.rows;
    return eq(total / 2 - q.visual.shaded);
  }
  if ((m = p.match(/^A pizza is cut into (\d+) equal slices\. \w+ eats (\d+) slices and \w+ eats (\d+) slices/))) return eq(`${Number(m[1]) - Number(m[2]) - Number(m[3])}/${m[1]}`);
  if ((m = p.match(/^1 − (\d+)\/(\d+) = \?/))) return eq(`${Number(m[2]) - Number(m[1])}/${m[2]}`);
  if ((m = p.match(/eats (\d+)\/(\d+) of a cake and \w+ eats (\d+)\/(\d+) of the same cake/))) return eq(`${Number(m[2]) - Number(m[1]) - Number(m[3])}/${m[2]}`);
  if ((m = p.match(/^Which is (bigger|smaller): (\d+)\/(\d+) or (\d+)\/(\d+)\?$/))) {
    const a = Number(m[2]) / Number(m[3]);
    const b = Number(m[4]) / Number(m[5]);
    const win = (m[1] === "bigger" ? a > b : a < b) ? `${m[2]}/${m[3]}` : `${m[4]}/${m[5]}`;
    return eq(win);
  }
  if ((m = p.match(/^(\d+)\/(\d+) = ___\/(\d+)\n/))) return eq((Number(m[1]) * Number(m[3])) / Number(m[2]));
  if ((m = p.match(/^(\d+)\/(\d+) = 1\/___\n/))) return eq(Number(m[2]) / Number(m[1]));
  if ((m = p.match(/^Write (\d+) in Roman numerals\.$/))) {
    const sym: [number, string][] = [[30, "XXX"], [20, "XX"], [10, "X"], [9, "IX"], [8, "VIII"], [7, "VII"], [6, "VI"], [5, "V"], [4, "IV"], [3, "III"], [2, "II"], [1, "I"]];
    let rest = Number(m[1]);
    let out = "";
    for (const [v, s] of sym) while (rest >= v) { out += s; rest -= v; }
    return eq(out);
  }
  if ((m = p.match(/^What is ([IVX]+) \+ ([IVX]+)\?/))) {
    const rv = (s: string) => ({ II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 }[s] as number);
    return eq(rv(m[1]!) + rv(m[2]!));
  }
  if ((m = p.match(/^What time does the clock show\?/)) && q.visual?.kind === "clock") return eq(`${q.visual.h}:${String(q.visual.m).padStart(2, "0")}`);
  if (p.startsWith("This clock uses Roman numerals") && q.visual?.kind === "clock") return eq(`${q.visual.h}:${String(q.visual.m).padStart(2, "0")}`);
  if (p.startsWith("How many minutes is it until the next hour") && q.visual?.kind === "clock") return eq(60 - q.visual.m);
  if ((m = p.match(/^What time will it be in (\d+) minutes\?/)) && q.visual?.kind === "clock") {
    const tot = q.visual.h * 60 + q.visual.m + Number(m[1]);
    return eq(`${Math.floor(tot / 60) % 12 || 12}:${String(tot % 60).padStart(2, "0")}`);
  }
  if ((m = p.match(/^Write (\d+):(\d{2}) in 12-hour time\./))) {
    const h = Number(m[1]);
    return eq(`${h % 12 || 12}:${m[2]} ${h >= 12 ? "pm" : "am"}`);
  }
  if ((m = p.match(/^What time is (\d+) minutes after (\d+):(\d{2})\?/))) {
    const tot = Number(m[2]) * 60 + Number(m[3]) + Number(m[1]);
    return eq(`${String(Math.floor(tot / 60) % 24).padStart(2, "0")}:${String(tot % 60).padStart(2, "0")}`);
  }
  if ((m = p.match(/^.+'s film starts at (\d+):(\d{2}) pm and ends at (\d+):(\d{2}) pm/))) return eq(Number(m[3]) * 60 + Number(m[4]) - Number(m[1]) * 60 - Number(m[2]));
  if ((m = p.match(/^Swimming starts at (\d+):(\d{2}) and lasts (\d+) hours? (\d+) minutes/))) {
    const tot = Number(m[1]) * 60 + Number(m[2]) + Number(m[3]) * 60 + Number(m[4]);
    return eq(`${Math.floor(tot / 60) % 12 || 12}:${String(tot % 60).padStart(2, "0")}`);
  }
  if ((m = p.match(/^A train leaves at (\d+):(\d{2})\. The journey takes (\d+) hours? (\d+) minutes/))) {
    const tot = Number(m[1]) * 60 + Number(m[2]) + Number(m[3]) * 60 + Number(m[4]);
    return eq(`${String(Math.floor(tot / 60)).padStart(2, "0")}:${String(tot % 60).padStart(2, "0")}`);
  }
  if ((m = p.match(/^How many minutes are there in (\d+) hours? (\d+) minutes\?/))) return eq(Number(m[1]) * 60 + Number(m[2]));
  if ((m = p.match(/^How many seconds are there in (\d+) minutes\?/))) return eq(Number(m[1]) * 60);
  if ((m = p.match(/^How many days are there in (\w+)/))) {
    const days: Record<string, number> = { January: 31, February: 28, March: 31, April: 30, May: 31, June: 30, July: 31, August: 31, September: 30, October: 31, November: 30, December: 31 };
    return eq(days[m[1]!]!);
  }
  if ((m = p.match(/starts on (\d+) December and ends on (\d+) December\. How many nights/))) return eq(Number(m[2]) - Number(m[1]));
  if ((m = p.match(/^Imagine today is Sunday 29 November\. What will the date be in (\d+) days/))) {
    const d = new Date(Date.UTC(2026, 10, 29 + Number(m[1])));
    return eq(`${d.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]}`);
  }
  if ((m = p.match(/^How many weeks and days are there in (\d+) days\?/))) {
    assert.equal(q.parts[0]!.number, Math.floor(Number(m[1]) / 7), where);
    assert.equal(q.parts[1]!.number, Number(m[1]) % 7, where);
    return 1;
  }
  if ((m = p.match(/^AED (\d+(?:\.\d+)?) = ___ fils$/))) return eq(Math.round(Number(m[1]) * 100));
  if ((m = p.match(/^(\d+) fils = AED ___$/))) return eq(Number(m[1]) / 100);
  if ((m = p.match(/^How many (\d+)-fils coins make AED (\d+)\?$/))) return eq((Number(m[2]) * 100) / Number(m[1]));
  if ((m = p.match(/^.+ pays with AED (\d+)\. How much change/)) && q.kind === "money" && q.parts.length === 1) {
    const prices = [...p.matchAll(/for AED (\d+(?:\.\d+)?)/g)].map((x) => Number(x[1]));
    return eq(Number(m[1]) - prices.reduce((a, b) => a + b, 0));
  }
  if ((m = p.match(/^(\w+) saves AED ([\d.]+), AED ([\d.]+) and AED ([\d.]+)\./))) return eq(Number(m[2]) + Number(m[3]) + Number(m[4]));
  if ((m = p.match(/^\d+ .+ cost AED (\d+) altogether\. How much does 1 of them cost\?$/))) return eq(Number(m[1]) / Number(p.match(/^(\d+)/)![1]));
  if ((m = p.match(/costs AED (\d+)\. How many .+ can \w+ buy with AED (\d+)\?/))) return eq(Math.floor(Number(m[2]) / Number(m[1])));
  if ((m = p.match(/^A regular \w+ has (\d+) equal sides\. Each side is (\d+) cm/))) return eq(Number(m[1]) * Number(m[2]));
  if ((m = p.match(/^A rectangle has a perimeter of (\d+) cm\. Its length is (\d+) cm/))) return eq(Number(m[1]) / 2 - Number(m[2]));
  if ((m = p.match(/^A pentagon has sides of ([\d cm,and ]+)\. What/))) return eq([...m[1]!.matchAll(/\d+/g)].reduce((s, x) => s + Number(x[0]), 0));
  if ((m = p.match(/^A rectangle is (\d+) m long and (\d+) cm wide/))) return eq(2 * (Number(m[1]) * 100 + Number(m[2])));
  if ((m = p.match(/runs (\d+) times around a rectangular playground that is (\d+) m long and (\d+) m wide/))) return eq(Number(m[1]) * 2 * (Number(m[2]) + Number(m[3])));
  if ((m = p.match(/^(\d+) mm = ___ cm$/))) return eq(Number(m[1]) / 10);
  if ((m = p.match(/^(\d+) mm = ___ cm ___ mm$/))) { assert.equal(q.parts[0]!.number! * 10 + q.parts[1]!.number!, Number(m[1])); return 1; }
  if ((m = p.match(/^(\d+) g = ___ kg ___ g$/))) { assert.equal(q.parts[0]!.number! * 1000 + q.parts[1]!.number!, Number(m[1])); return 1; }
  if ((m = p.match(/^(\d+) ml = ___ l ___ ml$/))) { assert.equal(q.parts[0]!.number! * 1000 + q.parts[1]!.number!, Number(m[1])); return 1; }
  if ((m = p.match(/^(\d+) cm = ___ m ___ cm$/))) { assert.equal(q.parts[0]!.number! * 100 + q.parts[1]!.number!, Number(m[1])); return 1; }
  if ((m = p.match(/^(\d+) kg = ___ g$/))) return eq(Number(m[1]) * 1000);
  if ((m = p.match(/^(\d)\/(\d) (l|kg|m) = ___ (ml|g|cm)$/))) return eq((Number(m[1]) / Number(m[2])) * (m[3] === "m" ? 100 : 1000));
  if ((m = p.match(/^A pencil is (\d+) cm long\. A pen is (\d+) cm long/))) return eq((Number(m[2]) - Number(m[1])) * 10);
  if ((m = p.match(/^A rope is (\d+) m (\d+) cm long\. A second rope is (\d+) m (\d+) cm long/))) return eq(Number(m[1]) * 100 + Number(m[2]) + Number(m[3]) * 100 + Number(m[4]));
  if ((m = p.match(/^A jug holds (\d+) l of water\. \w+ pours out (\d+) ml/))) return eq(Number(m[1]) * 1000 - Number(m[2]));
  if ((m = p.match(/^A parcel weighs (\d+) kg (\d+) g\. Another parcel weighs (\d+) g/))) return eq(Number(m[1]) * 1000 + Number(m[2]) + Number(m[3]));
  if ((m = p.match(/fills cups that each hold (\d+) ml from a (\d+) l bottle/))) return eq((Number(m[2]) * 1000) / Number(m[1]));
  if ((m = p.match(/^A ribbon is (\d+) m long\. \w+ cuts off (\d+) cm/))) return eq(Number(m[1]) * 100 - Number(m[2]));
  if ((m = p.match(/^(\d+) bags of flour each weigh (\d+) g/))) {
    const tot = Number(m[1]) * Number(m[2]);
    assert.equal(q.parts[0]!.number, Math.floor(tot / 1000));
    assert.equal(q.parts[1]!.number, tot % 1000);
    return 1;
  }
  if ((m = p.match(/halfway between (?:the )?(\d+) (?:g|ml)(?: mark)? and (?:the )?(\d+)/))) return eq((Number(m[1]) + Number(m[2])) / 2);
  if ((m = p.match(/^Which (?:is )?(longer|heavier|holds more|lighter|shorter): ([\d]+) (\w+) or (\d+) (\w+)\?$/))) {
    const base: Record<string, number> = { m: 100, cm: 1, kg: 1000, g: 1, l: 1000, ml: 1 };
    const mmBase = m[3] === "mm" || m[5] === "mm";
    const toBase = (v: string, u: string) => Number(v) * (mmBase ? ({ cm: 10, mm: 1 } as Record<string, number>)[u]! : base[u]!);
    const a = toBase(m[2]!, m[3]!);
    const b = toBase(m[4]!, m[5]!);
    assert.notEqual(a, b);
    const small = /lighter|shorter/.test(m[1]!);
    const win = (small ? a < b : a > b) ? `${m[2]} ${m[3]}` : `${m[4]} ${m[5]}`;
    return eq(win);
  }
  if (q.kind === "tableQ" && q.visual?.kind === "table") {
    const rows = q.visual.rows;
    const col = (i: number) => rows.map((r) => Number(r[i]));
    if ((m = p.match(/How many pages were read on (\w+) and (\w+) altogether/))) return eq(Number(rows.find((r) => r[0] === m![1])![1]) + Number(rows.find((r) => r[0] === m![2])![1]));
    if ((m = p.match(/How many more pages were read on (\w+) than on (\w+)\?/))) return eq(Number(rows.find((r) => r[0] === m![1])![1]) - Number(rows.find((r) => r[0] === m![2])![1]));
    if (p.includes("whole week")) return eq(col(1).reduce((a, b) => a + b, 0));
    if (p.includes("fewest pages")) return eq(rows[col(1).indexOf(Math.min(...col(1)))]![0]!);
    if ((m = p.match(/How many children are there in (3\w) altogether/))) { const r = rows.find((x) => x[0] === m![1])!; return eq(Number(r[1]) + Number(r[2])); }
    if (p.includes("girls are there in all")) return eq(col(2).reduce((a, b) => a + b, 0));
    if (p.includes("boys are there in all")) return eq(col(1).reduce((a, b) => a + b, 0));
    if ((m = p.match(/in (3\w) and (3\w) together/))) { const tot = (c: string) => { const r = rows.find((x) => x[0] === c)!; return Number(r[1]) + Number(r[2]); }; return eq(tot(m[1]!) + tot(m[2]!)); }
  }
  if (q.kind === "barChart" && q.visual?.kind === "bars") {
    const v = q.visual;
    const val = (name: string) => v.values[v.labels.indexOf(name)]!;
    if ((m = p.match(/^Look at the bar chart\.\n(\w+) and (\w+) together: how many more is that than (\w+)\?$/))) return eq(val(m[1]!) + val(m[2]!) - val(m[3]!));
    if ((m = p.match(/How many children (?:chose|own a) (\w+) or (\w+)\?$/))) return eq(val(m[1]!) + val(m[2]!));
  }
  if ((m = p.match(/^How many right angles does a (square|rectangle) have\?$/))) return eq(4);
  if ((m = p.match(/^A right angle is a quarter turn\. How many right angles make (a full turn|a half turn|three quarters of a turn)\?$/))) return eq(m[1] === "a full turn" ? 4 : m[1] === "a half turn" ? 2 : 3);
  if ((m = p.match(/^You are facing (\w+)\. You turn (\d) right angles? (clockwise|anticlockwise)/))) {
    const dirs = ["north", "east", "south", "west"];
    return eq(dirs[(dirs.indexOf(m[1]!) + (m[3] === "clockwise" ? 1 : -1) * Number(m[2]) + 8) % 4]!);
  }
  if ((m = p.match(/^At (\d+) o'clock, the two hands/))) {
    const h = Number(m[1]);
    const ang = Math.min(h * 30, 360 - h * 30);
    return eq(ang < 90 ? "smaller" : ang === 90 ? "equal" : "greater");
  }
  if (p.startsWith("Two lines that meet at a right angle")) return eq("perpendicular");
  if (p.startsWith("Two lines that stay the same distance apart")) return eq("parallel");
  if (/^How many pairs of parallel sides/.test(p)) return eq(2);
  if ((m = p.match(/^(.*) is ___\.\nWrite horizontal or vertical\.$/))) {
    const vertical = /up and down|floor to the ceiling/.test(m[1]!);
    const horizontal = /straight across|top of a flat table/.test(m[1]!);
    assert.ok(vertical !== horizontal, where);
    return eq(vertical ? "vertical" : "horizontal");
  }
  if ((m = p.match(/^How many (sides|corners) does a (\w+) have\?$/))) return eq({ pentagon: 5, hexagon: 6, octagon: 8, decagon: 10 }[m[2] as string]!);
  if ((m = p.match(/^How many (faces|edges|vertices \(corners\)) does a ([\w -]+) have\?$/))) {
    // Euler check on the stored numbers: V - E + F = 2 for these solids.
    const sol: Record<string, [number, number, number]> = { cube: [6, 12, 8], cuboid: [6, 12, 8], "triangular prism": [5, 9, 6], "square-based pyramid": [5, 8, 5], "triangular-based pyramid": [4, 6, 4] };
    const [f, e, v] = sol[m[2]!]!;
    assert.equal(v - e + f, 2);
    return eq(m[1] === "faces" ? f : m[1] === "edges" ? e : v);
  }
  if ((m = p.match(/^I am a 3D shape with (\d+) faces and (\d+) edges/))) {
    const sol: Record<string, [number, number]> = { "triangular prism": [5, 9], "square-based pyramid": [5, 8], "triangular-based pyramid": [4, 6], cube: [6, 12] };
    const hits = Object.entries(sol).filter(([, fe]) => fe[0] === Number(m![1]) && fe[1] === Number(m![2])).map(([k]) => k);
    assert.equal(hits.length, 1, `${where} 3D shape clue must be unique`);
    return eq(hits[0]!);
  }
  // Word problems
  if ((m = p.match(/^(\w+) buys (\d+) ([\w ]+) at AED (\d+) each and a bag for AED (\d+)\. .* pays with AED (\d+)\./))) return eq(Number(m[6]) - Number(m[2]) * Number(m[4]) - Number(m[5]));
  if ((m = p.match(/^(\w+) buys (\d+) ([\w ]+) at AED (\d+) each and pays with AED (\d+)\./))) return eq(Number(m[5]) - Number(m[2]) * Number(m[4]));
  if ((m = p.match(/^(\w+) has (\d+) stickers\. \w+ has (\d+) times as many/))) return eq(Number(m[2]) * (1 + Number(m[3])));
  if ((m = p.match(/^Each school bus carries (\d+) children\. (\d+) buses are full and (\d+) more/))) return eq(Number(m[1]) * Number(m[2]) + Number(m[3]));
  if ((m = p.match(/^A shop has (\d+) boxes with (\d+) pencils in each box\. The shop sells (\d+) pencils/))) return eq(Number(m[1]) * Number(m[2]) - Number(m[3]));
  if ((m = p.match(/^A book has (\d+) pages\. \w+ reads (\d+) pages on Monday and (\d+) pages on Tuesday/))) return eq(Number(m[1]) - Number(m[2]) - Number(m[3]));
  if ((m = p.match(/^(\d+) sweets are shared equally between (\d+) children\. Each child then eats (\d+) sweets/))) return eq(Number(m[1]) / Number(m[2]) - Number(m[3]));
  if ((m = p.match(/^A ribbon is (\d+) m long\. \w+ cuts (\d+) pieces that are each (\d+) cm long/))) return eq(Number(m[1]) * 100 - Number(m[2]) * Number(m[3]));
  if ((m = p.match(/cost AED (\d+) for an adult and AED (\d+) for a child\. A family buys (\d+) adult tickets and (\d+) child/))) return eq(Number(m[1]) * Number(m[3]) + Number(m[2]) * Number(m[4]));
  if ((m = p.match(/^A tray holds 8 muffins\. A baker fills (\d+) trays and then sells (\d+) muffins/))) return eq(Number(m[1]) * 8 - Number(m[2]));
  if ((m = p.match(/^A tray holds 8 muffins\. A baker fills (\d+) trays\. (\d+) muffins are sold and then (\d+) more trays/))) return eq(Number(m[1]) * 8 - Number(m[2]) + Number(m[3]) * 8);
  if ((m = p.match(/^\w+ saves AED (\d+) each week for (\d+) weeks and then spends AED (\d+)/))) return eq(Number(m[1]) * Number(m[2]) - Number(m[3]));
  if ((m = p.match(/^\w+ saves AED (\d+) each week for (\d+) weeks\. \w+ is also given AED (\d+)\. Then \w+ spends AED (\d+)/))) return eq(Number(m[1]) * Number(m[2]) + Number(m[3]) - Number(m[4]));
  if ((m = p.match(/^There are (\d+) children in a club\. (\d+)\/(\d+) of them play padel/))) return eq(Number(m[1]) - (Number(m[1]) / Number(m[3])) * Number(m[2]));
  if ((m = p.match(/^\w+ starts homework at (\d+):(\d{2}) pm\. Each of (\d+) questions takes 3 minutes/))) {
    const tot = Number(m[1]) * 60 + Number(m[2]) + Number(m[3]) * 3;
    return eq(`${Math.floor(tot / 60) % 12 || 12}:${String(tot % 60).padStart(2, "0")}`);
  }
  if ((m = p.match(/^\w+ buys a game for AED (\d+) and a bag for AED (\d+)\. \w+ pays with AED (\d+)\./))) {
    assert.equal(q.parts[0]!.number, Number(m[1]) + Number(m[2]));
    assert.equal(q.parts[1]!.number, Number(m[3]) - Number(m[1]) - Number(m[2]));
    return 1;
  }
  if ((m = p.match(/^\w+ buys (\d+) [\w ]+ at AED ([\d.]+) each and pays with AED (\d+)\. How much do they cost altogether/))) {
    assert.equal(q.parts[0]!.number, Number(m[1]) * Number(m[2]));
    assert.equal(q.parts[1]!.number, Number(m[3]) - Number(m[1]) * Number(m[2]));
    return 1;
  }
  if ((m = p.match(/^A rectangular garden is (\d+) m long and (\d+) m wide\. Fencing costs AED (\d+)/))) return eq(2 * (Number(m[1]) + Number(m[2])) * Number(m[3]));
  if ((m = p.match(/^Each number in this pattern is ___ (more|less) than the one before\.\n([\d, ]+)$/))) {
    const s = m[2]!.split(", ").map(Number);
    return eq(Math.abs(s[1]! - s[0]!));
  }
  if ((m = p.match(/^What is the missing number in this pattern\?\n(.+)$/))) {
    const items = m[1]!.split(", ");
    const hole = items.indexOf("___");
    const known = items.map((x) => (x === "___" ? NaN : Number(x)));
    const step = (known[hole + 1] !== undefined && !Number.isNaN(known[hole + 1]!) ? known[hole + 1]! : NaN) - (known[hole - 1] ?? NaN);
    const est = Number.isNaN(step) ? NaN : known[hole - 1]! + step / 2;
    return eq(est);
  }
  if ((m = p.match(/^What are the next two numbers in this pattern\?\n([\d, ]+), ___, ___$/))) {
    const s = m[1]!.split(", ").map(Number);
    const step = s[1]! - s[0]!;
    assert.equal(q.parts[0]!.number, s[3]! + step);
    assert.equal(q.parts[1]!.number, s[3]! + 2 * step);
    return 1;
  }
  if ((m = p.match(/^Start at (\d+) and go (up|down) by (\d+) each time\. What is the (\d)th number/))) return eq(Number(m[1]) + (m[2] === "up" ? 1 : -1) * Number(m[3]) * (Number(m[4]) - 1));
  if (/^Quick fire/.test(p)) return 0;
  return 0;
}

const only = (q: { parts: { number?: number; key: string }[] }) => q.parts[0]!;
let recomputed = 0;
let covered = 0;
let newSolved = 0;
const newKinds = new Map<string, number>();
const unverified: string[] = [];
function expectNum(where: string, q: { parts: { number?: number }[] }, v: number) {
  assert.equal(q.parts[0]!.number, v, `${where} recomputed ${v} but data has ${q.parts[0]!.number}`);
  recomputed += 1;
}
const dg = (n: number) => String(n).split("").reduce((s, c) => s + Number(c), 0);
for (const day of decDays) {
  for (const q of day.questions) {
    const where = `${day.date} q${q.n} [${q.kind}]`;
    const p = q.prompt;
    let m: RegExpMatchArray | null;
    const before = recomputed;
    if (day.rev === 2 && solveNew(where, q)) {
      recomputed += 1;
      newSolved += 1;
      newKinds.set(q.kind, (newKinds.get(q.kind) ?? 0) + 1);
    } else if ((m = p.match(/^Use column addition: (\d+) \+ (\d+)(?: \+ (\d+))? = \?$/))) {
      expectNum(where, q, Number(m[1]) + Number(m[2]) + Number(m[3] ?? 0));
    } else if ((m = p.match(/^Use column subtraction: (\d+) − (\d+) = \?$/))) {
      expectNum(where, q, Number(m[1]) - Number(m[2]));
    } else if (q.kind === "tables" && (m = p.match(/^(\d+) × (\d+) = \?$/))) {
      expectNum(where, q, Number(m[1]) * Number(m[2]));
    } else if (q.kind === "tables" && (m = p.match(/^(\d+) × ___ = (\d+)\n/))) {
      assert.equal(Number(m[1]) * only(q).number!, Number(m[2]), where);
      recomputed += 1;
    } else if (q.kind === "tables" && (m = p.match(/^(\d+) ÷ (\d+) = \?$/))) {
      expectNum(where, q, Number(m[1]) / Number(m[2]));
    } else if (q.kind === "tables" && (m = p.match(/^___ ÷ (\d+) = (\d+)\n/))) {
      expectNum(where, q, Number(m[1]) * Number(m[2]));
    } else if (q.kind === "tables" && p.startsWith("Quick fire")) {
      const facts = [...p.matchAll(/^(\d+) × (\d+)$/gm)];
      assert.equal(facts.length, 3, where);
      facts.forEach((f, i) => assert.equal(q.parts[i]!.number, Number(f[1]) * Number(f[2]), where));
      recomputed += 1;
    } else if (q.kind === "mult2d" && (m = p.match(/^(\d+) × (\d+) = \?$/))) {
      expectNum(where, q, Number(m[1]) * Number(m[2]));
    } else if (q.kind === "divide" && (m = p.match(/^(\d+) ÷ (\d+) = \?$/))) {
      expectNum(where, q, Number(m[1]) / Number(m[2]));
    } else if (q.kind === "fracAmount" && (m = p.match(/^What is (\d+)\/(\d+) of (\d+)\?$/))) {
      expectNum(where, q, (Number(m[1]) * Number(m[3])) / Number(m[2]));
    } else if (q.kind === "fracAmount" && (m = p.match(/^1\/(\d+) of a number is (\d+)\./))) {
      expectNum(where, q, Number(m[1]) * Number(m[2]));
    } else if (q.kind === "fracAddSub" && (m = p.match(/^(\d+)\/(\d+) ([+−]) (\d+)\/(\d+) = \?$/))) {
      const v = m[3] === "+" ? Number(m[1]) + Number(m[4]) : Number(m[1]) - Number(m[4]);
      assert.equal(only(q).key, `${v}/${m[2]}`, where);
      recomputed += 1;
    } else if (q.kind === "missing" && (m = p.match(/^What number goes in the blank\?\n___ \+ (\d+) = (\d+)$/))) {
      expectNum(where, q, Number(m[2]) - Number(m[1]));
    } else if (q.kind === "missing" && (m = p.match(/^What number goes in the blank\?\n(\d+) \+ ___ = (\d+)$/))) {
      expectNum(where, q, Number(m[2]) - Number(m[1]));
    } else if (q.kind === "missing" && (m = p.match(/^What number goes in the blank\?\n(\d+) − ___ = (\d+)$/))) {
      expectNum(where, q, Number(m[1]) - Number(m[2]));
    } else if (q.kind === "missing" && (m = p.match(/^What number goes in the blank\?\n___ − (\d+) = (\d+)$/))) {
      expectNum(where, q, Number(m[1]) + Number(m[2]));
    } else if (q.kind === "round" && (m = p.match(/^Round (\d+) to the nearest (10|100|1000)\.$/))) {
      const n = Number(m[1]);
      const u = Number(m[2]);
      expectNum(where, q, Math.floor(n / u + 0.5) * u);
    } else if (q.kind === "halfway" && (m = p.match(/halfway between (\d+) and (\d+)\?/))) {
      expectNum(where, q, (Number(m[1]) + Number(m[2])) / 2);
    } else if (q.kind === "puzzle") {
      // Brute-force the puzzle from its own sentences: exactly one number must fit.
      const lines = p.split("\n").slice(1, -1);
      const preds = lines.map((l) => {
        let mm: RegExpMatchArray | null;
        if ((mm = l.match(/count in (\d+)s/))) return (n: number) => n % Number(mm![1]) === 0;
        if ((mm = l.match(/between (\d+) and (\d+)/))) return (n: number) => n > Number(mm![1]) && n < Number(mm![2]);
        if (l === "I am an even number.") return (n: number) => n % 2 === 0;
        if (l === "I am an odd number.") return (n: number) => n % 2 === 1;
        if ((mm = l.match(/add up to (\d+)/))) return (n: number) => dg(n) === Number(mm![1]);
        if ((mm = l.match(/ones place is (\d+)/))) return (n: number) => n % 10 === Number(mm![1]);
        return fail(`${where} unknown puzzle line ${l}`);
      });
      const fits = Array.from({ length: 1000 }, (_, i) => i + 1).filter((n) => preds.every((f) => f(n)));
      assert.deepEqual(fits, [only(q).number], `${where} puzzle must have exactly one answer`);
      recomputed += 1;
    } else if (q.kind === "pattern" && (m = p.match(/^What is the next number in this pattern\?\n([\d, ]+), ___$/))) {
      const s = m[1]!.split(", ").map(Number);
      const step = s[1]! - s[0]!;
      s.forEach((v, i) => i > 0 && assert.equal(v - s[i - 1]!, step, `${where} not constant step`));
      expectNum(where, q, s[s.length - 1]! + step);
    } else if (q.kind === "perimeter" && (m = p.match(/^A square has a perimeter of (\d+) cm/))) {
      expectNum(where, q, Number(m[1]) / 4);
    } else if (q.kind === "perimeter" && (m = p.match(/^A triangle has sides of (\d+) cm, (\d+) cm and (\d+) cm/))) {
      expectNum(where, q, Number(m[1]) + Number(m[2]) + Number(m[3]));
    } else if (q.kind === "romanNum" && (m = p.match(/^Write the Roman numeral ([IVX]+) as an ordinary number\.$/))) {
      const vals: Record<string, number> = { I: 1, V: 5, X: 10 };
      const s = m[1]!;
      let total = 0;
      for (let i = 0; i < s.length; i += 1) {
        const v = vals[s[i]!]!;
        total += i + 1 < s.length && vals[s[i + 1]!]! > v ? -v : v;
      }
      expectNum(where, q, total);
    } else if (q.kind === "time24" && (m = p.match(/^Write (\d+):(\d{2}) (am|pm) in 24-hour time/))) {
      let h = Number(m[1]) % 12;
      if (m[3] === "pm") h += 12;
      assert.equal(only(q).key, `${String(h).padStart(2, "0")}:${m[2]}`, where);
      recomputed += 1;
    } else if (q.kind === "duration" && (m = p.match(/^A bus leaves at (\d+):(\d+) and arrives at (\d+):(\d+)\./))) {
      expectNum(where, q, Number(m[3]) * 60 + Number(m[4]) - Number(m[1]) * 60 - Number(m[2]));
    } else if (q.kind === "calendar" && (m = p.match(/^1 December 2026 is a Tuesday\. What day of the week is (\d+) December 2026\?$/))) {
      const names = ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Monday"];
      assert.equal(only(q).key, names[(Number(m[1]) - 1) % 7], where);
      recomputed += 1;
    } else if (q.kind === "unitConv" && (m = p.match(/^(\d+) cm (\d+) mm = ___ mm$/))) {
      expectNum(where, q, Number(m[1]) * 10 + Number(m[2]));
    } else if (q.kind === "unitConv" && (m = p.match(/^(\d+) kg (\d+) g = ___ g$/))) {
      expectNum(where, q, Number(m[1]) * 1000 + Number(m[2]));
    } else if (q.kind === "unitConv" && (m = p.match(/^(\d+) l (\d+) ml = ___ ml$/))) {
      expectNum(where, q, Number(m[1]) * 1000 + Number(m[2]));
    } else if (q.kind === "barChart" && q.visual?.kind === "bars") {
      const v = q.visual;
      const val = (name: string) => v.values[v.labels.indexOf(name)]!;
      if ((m = p.match(/How many children (?:chose|own a) (\w+)\?$/))) expectNum(where, q, val(m[1]!));
      else if ((m = p.match(/How many more children (?:chose|own a) (\w+) than (\w+)\?$/))) expectNum(where, q, val(m[1]!) - val(m[2]!));
      else if ((m = p.match(/How many children (?:chose|own a) (\w+) and (\w+) altogether\?$/))) expectNum(where, q, val(m[1]!) + val(m[2]!));
      else if (p.includes("took part altogether")) expectNum(where, q, v.values.reduce((a, b) => a + b, 0));
      else if (p.includes("most popular")) assert.equal(only(q).key, v.labels[v.values.indexOf(Math.max(...v.values))]);
      else if (p.includes("least popular")) assert.equal(only(q).key, v.labels[v.values.indexOf(Math.min(...v.values))]);
      recomputed += 1;
      // Every bar must sit on a value the reader can read from the axis (a gridline or halfway).
      v.values.forEach((x) => assert.ok(x % (v.step / 2) === 0 || x % v.step === 0, `${where} bar value not readable`));
      assert.ok(v.max >= Math.max(...v.values), `${where} axis max`);
    } else if (q.kind === "pictogram" && q.visual?.kind === "pictogram") {
      const v = q.visual;
      const val = (name: string) => {
        const row = v.rows.find((r) => r.label === name)!;
        return row.full * v.each + (row.half ? v.each / 2 : 0);
      };
      const nm = "([A-Za-z]+(?: team)?)";
      if ((m = p.match(new RegExp(`How many \\w+ for ${nm} and ${nm} altogether\\?$`)))) expectNum(where, q, val(m[1]!) + val(m[2]!));
      else if ((m = p.match(new RegExp(`How many more \\w+ for ${nm} than ${nm}\\?$`)))) expectNum(where, q, val(m[1]!) - val(m[2]!));
      else if ((m = p.match(new RegExp(`How many \\w+ for ${nm}\\?$`)))) expectNum(where, q, val(m[1]!));
      else if (/in total\?$/.test(p)) expectNum(where, q, v.rows.reduce((s2, r) => s2 + val(r.label), 0));
      else if (p.includes("has the most")) {
        const vals = v.rows.map((r) => val(r.label));
        assert.equal(only(q).key, v.rows[vals.indexOf(Math.max(...vals))]!.label, where);
      } else fail(`${where} unparsed pictogram prompt`);
      recomputed += 1;
    }
    if (recomputed === before) recomputed += second(where, q);
    if (recomputed === before) unverified.push(`${where}: ${q.prompt.replace(/\n/g, " | ")}`);
    else covered += 1;
  }
}
if (unverified.length) console.log("Not recomputed from text (structure and grader checks only):\n" + unverified.join("\n"));
// Every multiplication, percentage and rounding question in the regenerated days must have been re-solved by solve-new.
for (const day of decDays.slice(FROZEN_N)) for (const q of day.questions) {
  if (["mult", "mult2d", "percent", "round"].includes(q.kind)) assert.ok(!unverified.some((u) => u.startsWith(`${day.date} q${q.n} `)), `${day.date} q${q.n} not re-solved`);
}
assert.ok(newSolved >= 50, `only ${newSolved} new-shape answers re-solved`);
assert.ok(covered >= 480, `only ${recomputed} answers independently recomputed`);
console.log(`Frozen days 29 Nov–8 Dec identical (sha256 ${FROZEN_SHA256.slice(0, 12)}…). New-shape answers re-solved: ${newSolved} (${[...newKinds.entries()].sort().map(([k, v]) => `${k}:${v}`).join(" ")}).`);
console.log(`Dec set checks passed: 33 days x 15 questions = ${checked}, ${seen.size} distinct, ${covered} of 495 answers independently recomputed from the prompt text (${unverified.length} structural checks only).`);
