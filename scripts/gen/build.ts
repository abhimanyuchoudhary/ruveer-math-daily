/**
 * Generates src/data/dec-days.generated.ts: 33 dated days (29 Nov to 31 Dec 2026),
 * 15 questions each. Every answer is computed here in code. Run with:
 *   npm run gen:dec
 * The output is committed. scripts/check-dec.ts re-checks it independently.
 */
import fs from "node:fs";
import type { DecDay, DecQuestion } from "../../src/data/dec-types.ts";
import { days as oldDays } from "../../src/data/days.ts";
import { R, type Gen, type Spec } from "./core.ts";
import { G as G1 } from "./number.ts";
import { G as G2 } from "./time-money-measure.ts";
import { G as G3, WORDS } from "./data-geo-word.ts";
import { NEW_GENS, NEW_TITLES } from "./newq.ts";

const G: Record<string, Gen> = { ...G1, ...G2, ...G3 };

const D_LIST = ["clockRead", "romanClock", "romanNum", "time24", "duration", "calendar"];
const C_LIST = ["fracAmount", "fracShape", "fracAddSub", "fracCompare", "fracEquiv"];
const A_LIST = ["missing", "place", "round", "order", "halfway", "estimate", "puzzle", "pattern"];
const B_LIST = ["mult2d", "divide", "inverse", "multiples"];
const E_LIST = ["unitConv", "measureCalc", "scaleRead", "perimeter"];
const GD_LIST = ["barChart", "pictogram", "tableQ"];
const H_LIST = ["lines", "shapes", "lines"];

// Feedback round: 29 Nov – 8 Dec (d = 0..9) are frozen and copied from scripts/frozen/dec-days-1-10.json
// (the exact data that was live). 9 Dec onward (d >= 10) uses the plan below and carries rev 2.
const FROZEN_DAYS = 10;
const REV = 2;
const A_NEW = ["missing", "place", "percent", "order", "round2", "percent", "puzzle", "pattern"];
const B_NEW = ["mult2dHard", "divide", "inverse", "nwordMul"];
const D_NEW = ["clockRead", "nword", "time24", "duration", "calendar", "nword"];

type Slot = { id: string; word?: number };
function slotPlan(d: number): Slot[] {
  if (d >= FROZEN_DAYS) return slotPlanNew(d);
  const pick = (list: string[], off: number) => list[(d + off) % list.length]!;
  return [
    { id: d % 2 === 0 ? "colAdd" : "colSub" },
    { id: "tables" },
    { id: pick(A_LIST, 0) },
    { id: pick(C_LIST, 0) },
    { id: pick(D_LIST, 0) },
    { id: pick(E_LIST, 0) },
    { id: "money" },
    { id: pick(B_LIST, 0) },
    { id: pick(GD_LIST, 0) },
    { id: pick(D_LIST, 3) },
    { id: pick(C_LIST, 2) },
    { id: pick(H_LIST, 0) },
    { id: pick(E_LIST, 2) },
    { id: "word", word: (d * 2) % WORDS.length },
    { id: "word", word: (d * 2 + 1) % WORDS.length },
  ];
}

function slotPlanNew(d: number): Slot[] {
  const pick = (list: string[], off: number) => list[(d + off) % list.length]!;
  return [
    { id: d % 2 === 0 ? "colAdd" : "colSub" },
    { id: "multHard" },
    { id: pick(A_NEW, 0) },
    { id: pick(C_LIST, 0) },
    { id: pick(D_NEW, 0) },
    { id: pick(E_LIST, 0) },
    { id: "money" },
    { id: pick(B_NEW, 0) },
    { id: pick(GD_LIST, 0) },
    { id: pick(D_NEW, 3) },
    { id: pick(C_LIST, 2) },
    { id: pick(H_LIST, 0) },
    { id: pick(E_LIST, 2) },
    { id: "word", word: (d * 2) % WORDS.length },
    { id: "word", word: (d * 2 + 1) % WORDS.length },
  ];
}
const titleOf = (id: string) => NEW_TITLES[id] ?? G[id]!.title;

const SHORT_WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SHORT_MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function build(): DecDay[] {
  // Never repeat a question from the original 30-day set.
  const seen = new Set<string>(oldDays.flatMap((d) => d.questions.map((q) => q.prompt + "null")));
  const out: DecDay[] = [];
  const frozen = JSON.parse(fs.readFileSync(new URL("../frozen/dec-days-1-10.json", import.meta.url), "utf8")) as DecDay[];
  for (const fd of frozen) for (const q of fd.questions) seen.add(q.prompt + JSON.stringify(q.visual ?? null));
  for (let d = 0; d < 33; d += 1) {
    if (d < FROZEN_DAYS) {
      out.push(frozen[d]!);
      continue;
    }
    const date = new Date(Date.UTC(2026, 10, 29 + d));
    const iso = date.toISOString().slice(0, 10);
    const label = `${SHORT_WD[date.getUTCDay()]} ${date.getUTCDate()} ${SHORT_MON[date.getUTCMonth()]}`;
    const t = d / 32;
    const plan = slotPlan(d);
    const questions: DecQuestion[] = [];
    plan.forEach((slot, si) => {
      let spec: Spec | undefined;
      for (let attempt = 0; attempt < 600; attempt += 1) {
        const r = new R(d * 1000 + si * 37 + attempt * 7919 + 12345);
        // Inside a day the slots run from easier to harder, so nudge the ramp a little.
        const tt = Math.min(1, Math.max(0, t + (si - 7) * 0.006));
        let cand: Spec;
        if (slot.id === "word") {
          cand = WORDS[(slot.word! + Math.floor(attempt / 40)) % WORDS.length]!(r, tt);
        } else if (NEW_GENS[slot.id]) {
          const p = Math.min(1, (d - FROZEN_DAYS) / 112 + (si - 7) * 0.002);
          cand = NEW_GENS[slot.id]!(r, Math.max(0, p), (slot.id.startsWith("nword") ? d * 3 + si : d) + Math.floor(attempt / 10));
        } else {
          const gen = G[slot.id];
          if (!gen) throw new Error(`no generator ${slot.id}`);
          cand = gen.fn(r, tt);
        }
        const key = cand.prompt + JSON.stringify(cand.visual ?? null);
        if (!seen.has(key)) {
          seen.add(key);
          spec = cand;
          break;
        }
      }
      if (!spec) throw new Error(`could not make a unique question for day ${d} slot ${si}`);
      questions.push({
        n: si + 1,
        kind: spec.kind,
        prompt: spec.prompt,
        keyLine: spec.keyLine ?? spec.parts[0]!.key,
        parts: spec.parts.map((p) => ({
          id: p.id,
          ...(p.label ? { label: p.label } : {}),
          key: p.key,
          ...(p.number != null ? { number: p.number } : {}),
          ...(p.accept && p.accept.length ? { accept: p.accept } : {}),
          ...(p.exact ? { exact: true } : {}),
        })),
        ...(spec.visual ? { visual: spec.visual } : {}),
      });
    });
    // Day topic: two of today's headline concepts.
    const headline = [plan[4]!.id, plan[3]!.id, plan[8]!.id, plan[5]!.id, plan[11]!.id];
    const a = headline[d % 5]!;
    let b = headline[(d + 2) % 5]!;
    if (b === a) b = headline[(d + 1) % 5]!;
    out.push({ index: d + 1, date: iso, label, topic: `${titleOf(a)} + ${titleOf(b)}`, rev: REV, questions });
  }
  return out;
}

const days = build();
const file = `// Generated by scripts/gen/build.ts (npm run gen:dec). Do not edit by hand.\nimport type { DecDay } from "./dec-types";\n\nexport const decDays: DecDay[] = ${JSON.stringify(days, null, 1)};\n`;
fs.writeFileSync(new URL("../../src/data/dec-days.generated.ts", import.meta.url), file);
const kinds = new Map<string, number>();
for (const day of days) for (const q of day.questions) kinds.set(q.kind, (kinds.get(q.kind) ?? 0) + 1);
console.log(`Wrote ${days.length} days, ${days.length * 15} questions.`);
console.log([...kinds.entries()].sort().map(([k, v]) => `${k}:${v}`).join(" "));
