import type { Visual } from "../../src/data/dec-types.ts";
import { L, NAMES, R, multi, num, otherName, text, timeSpec, type Gen, type Spec, t12 } from "./core.ts";

export const G: Record<string, Gen> = {};
const def = (id: string, title: string, fn: Gen["fn"]) => {
  G[id] = { title, fn };
};
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

// ---- Data handling ----
const CHARTS: { title: string; labels: string[]; ask: string }[] = [
  { title: "Favourite fruits", labels: ["Apple", "Banana", "Orange", "Grapes", "Mango", "Pear"], ask: "chose" },
  { title: "Pets owned", labels: ["Dog", "Cat", "Fish", "Rabbit", "Hamster", "Bird"], ask: "own a" },
  { title: "Favourite sports", labels: ["Football", "Swimming", "Cricket", "Tennis", "Basketball", "Padel"], ask: "chose" },
  { title: "Favourite ice cream", labels: ["Vanilla", "Chocolate", "Strawberry", "Mango", "Pistachio", "Mint"], ask: "chose" },
  { title: "Favourite colours", labels: ["Red", "Blue", "Green", "Yellow", "Purple", "Orange"], ask: "chose" },
];
function chartData(r: R, t: number, wanted: number) {
  const s = r.pick(t < 0.4 ? [2, 5, 10] : [2, 5, 10, 10]);
  const unit = t < 0.5 || s === 5 ? s : s / 2;
  const maxSteps = s === 2 ? 6 : s === 5 ? 5 : 4;
  const nCats = Math.min(wanted, (maxSteps * s) / unit);
  for (let i = 0; i < 500; i += 1) {
    const values = Array.from({ length: nCats }, () => r.int(1, (maxSteps * s) / unit) * unit);
    if (new Set(values).size === nCats) return { s, values, max: Math.ceil(Math.max(...values) / s) * s, nCats };
  }
  throw new Error("chart failed");
}
def("barChart", "Bar charts", (r, t) => {
  const c = r.pick(CHARTS);
  const { s, values, max, nCats } = chartData(r, t, r.int(4, 6));
  const labels = r.shuffle(c.labels).slice(0, nCats);
  const visual: Visual = {
    kind: "bars",
    title: c.title,
    labels,
    values,
    max,
    step: s,
    alt: `Bar chart, ${c.title}: ${labels.map((l, i) => `${l} ${values[i]}`).join(", ")}`,
  };
  const idx = r.shuffle(labels.map((_, i) => i));
  const [i, j, k] = [idx[0]!, idx[1]!, idx[2]!];
  const pre = "Look at the bar chart.\n";
  const form = r.int(0, 6);
  if (form === 0) return num("barChart", `${pre}How many children ${c.ask} ${labels[i]}?`, values[i]!, undefined, visual);
  if (form === 1) {
    const [hi, lo] = values[i]! > values[j]! ? [i, j] : [j, i];
    return num("barChart", `${pre}How many more children ${c.ask} ${labels[hi]} than ${labels[lo]}?`, values[hi]! - values[lo]!, undefined, visual);
  }
  if (form === 2) return num("barChart", `${pre}How many children ${c.ask} ${labels[i]} and ${labels[j]} altogether?`, values[i]! + values[j]!, undefined, visual);
  if (form === 3) return text("barChart", `${pre}Which one is the most popular?`, labels[values.indexOf(Math.max(...values))]!, [], visual);
  if (form === 4) return text("barChart", `${pre}Which one is the least popular?`, labels[values.indexOf(Math.min(...values))]!, [], visual);
  if (form === 5) return num("barChart", `${pre}How many children took part altogether?`, sum(values), undefined, visual);
  if (values[i]! + values[j]! > values[k]!) {
    return num("barChart", `${pre}${labels[i]} and ${labels[j]} together: how many more is that than ${labels[k]}?`, values[i]! + values[j]! - values[k]!, undefined, visual);
  }
  return num("barChart", `${pre}How many children ${c.ask} ${labels[k]} or ${labels[i]}?`, values[k]! + values[i]!, undefined, visual);
});
def("pictogram", "Pictograms", (r, t) => {
  const sets = [
    { title: "Books read in a week", unit: "books", labels: ["Mon", "Tue", "Wed", "Thu", "Fri"] },
    { title: "Stickers collected", unit: "stickers", labels: ["Ruveer", "Ved", "Maya", "Omar", "Zara"] },
    { title: "Goals scored", unit: "goals", labels: ["Red team", "Blue team", "Green team", "Gold team"] },
    { title: "Glasses of water drunk", unit: "glasses", labels: ["Sat", "Sun", "Mon", "Tue"] },
  ];
  const set = r.pick(sets);
  const each = r.pick(t < 0.4 ? [2, 5, 10] : [2, 4, 5, 10]);
  const half = t >= 0.3 && each % 2 === 0;
  const rows = set.labels.map((label) => ({ label, full: r.int(1, 6), half: half && r.chance(0.5) }));
  const vals = rows.map((row) => row.full * each + (row.half ? each / 2 : 0));
  const visual: Visual = {
    kind: "pictogram",
    title: set.title,
    symbol: "★",
    each,
    unit: set.unit,
    rows,
    alt: `Pictogram, ${set.title}, each star is ${each} ${set.unit}: ${set.labels.map((l, i) => `${l} ${vals[i]}`).join(", ")}`,
  };
  const idx = r.shuffle(set.labels.map((_, i) => i));
  const [i, j] = [idx[0]!, idx[1]!];
  const pre = "Look at the pictogram.\n";
  const form = r.int(0, 4);
  if (form === 0) return num("pictogram", `${pre}How many ${set.unit} for ${set.labels[i]}?`, vals[i]!, undefined, visual);
  if (form === 1) return num("pictogram", `${pre}How many ${set.unit} for ${set.labels[i]} and ${set.labels[j]} altogether?`, vals[i]! + vals[j]!, undefined, visual);
  if (form === 2 && vals[i] !== vals[j]) {
    const [hi, lo] = vals[i]! > vals[j]! ? [i, j] : [j, i];
    return num("pictogram", `${pre}How many more ${set.unit} for ${set.labels[hi]} than ${set.labels[lo]}?`, vals[hi]! - vals[lo]!, undefined, visual);
  }
  if (form === 3 && new Set(vals).size === vals.length) {
    return text("pictogram", `${pre}Which one has the most ${set.unit}?`, set.labels[vals.indexOf(Math.max(...vals))]!, [], visual);
  }
  return num("pictogram", `${pre}How many ${set.unit} in total?`, sum(vals), undefined, visual);
});
def("tableQ", "Reading tables", (r) => {
  if (r.chance(0.5)) {
    const classes = ["3A", "3B", "3C", "3D"];
    const boys = classes.map(() => r.int(8, 15));
    const girls = classes.map(() => r.int(8, 15));
    const visual: Visual = {
      kind: "table",
      title: "Children in each class",
      head: ["Class", "Boys", "Girls"],
      rows: classes.map((c, i) => [c, String(boys[i]), String(girls[i])]),
      alt: `Table of boys and girls: ${classes.map((c, i) => `${c} ${boys[i]} boys ${girls[i]} girls`).join("; ")}`,
    };
    const i = r.int(0, 3);
    const j = (i + 1) % 4;
    const form = r.int(0, 3);
    const pre = "Look at the table.\n";
    if (form === 0) return num("tableQ", `${pre}How many children are there in ${classes[i]} altogether?`, boys[i]! + girls[i]!, undefined, visual);
    if (form === 1) return num("tableQ", `${pre}How many girls are there in all four classes?`, sum(girls), undefined, visual);
    if (form === 2) return num("tableQ", `${pre}How many boys are there in all four classes?`, sum(boys), undefined, visual);
    return num("tableQ", `${pre}How many children are there in ${classes[i]} and ${classes[j]} together?`, boys[i]! + girls[i]! + boys[j]! + girls[j]!, undefined, visual);
  }
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const vals = days.map(() => r.int(6, 40));
  const visual: Visual = {
    kind: "table",
    title: "Pages read each day",
    head: ["Day", "Pages"],
    rows: days.map((d, i) => [d, String(vals[i])]),
    alt: `Table of pages read: ${days.map((d, i) => `${d} ${vals[i]}`).join(", ")}`,
  };
  const idx = r.shuffle([0, 1, 2, 3, 4]);
  const [i, j] = [idx[0]!, idx[1]!];
  const form = r.int(0, 3);
  const pre = "Look at the table.\n";
  if (form === 0) return num("tableQ", `${pre}How many pages were read on ${days[i]} and ${days[j]} altogether?`, vals[i]! + vals[j]!, undefined, visual);
  if (form === 1 && vals[i] !== vals[j]) {
    const [hi, lo] = vals[i]! > vals[j]! ? [i, j] : [j, i];
    return num("tableQ", `${pre}How many more pages were read on ${days[hi]} than on ${days[lo]}?`, vals[hi]! - vals[lo]!, undefined, visual);
  }
  if (form === 2 && new Set(vals).size === 5) {
    return text("tableQ", `${pre}On which day were the fewest pages read?`, days[vals.indexOf(Math.min(...vals))]!, [], visual);
  }
  return num("tableQ", `${pre}How many pages were read in the whole week?`, sum(vals), undefined, visual);
});

// ---- Geometry ----
const DIRS = ["north", "east", "south", "west"];
def("lines", "Right angles and lines", (r) => {
  const form = r.int(0, 6);
  if (form === 0) return num("lines", `How many right angles does a ${r.pick(["square", "rectangle"])} have?`, 4);
  if (form === 1) {
    const [label, ans] = r.pick([["a full turn", 4], ["a half turn", 2], ["three quarters of a turn", 3]] as [string, number][]);
    return num("lines", `A right angle is a quarter turn. How many right angles make ${label}?`, ans);
  }
  if (form === 2) {
    const d = r.int(0, 3);
    const n = r.int(1, 3);
    const cw = r.chance(0.5);
    return text(
      "lines",
      `You are facing ${DIRS[d]}. You turn ${n} right angle${n === 1 ? "" : "s"} ${cw ? "clockwise" : "anticlockwise"}. Which way are you facing now?`,
      DIRS[(d + (cw ? n : -n) + 8) % 4]!,
    );
  }
  if (form === 3) {
    const h = r.pick([1, 2, 3, 4, 5, 7, 8, 9, 10, 11]);
    const angle = h <= 6 ? h * 30 : 360 - h * 30;
    const key = angle < 90 ? "smaller" : angle === 90 ? "equal" : "greater";
    const accept: Record<string, string[]> = {
      smaller: ["smaller than", "less", "less than", "smaller than a right angle"],
      equal: ["equal to", "the same", "same", "a right angle", "equal to a right angle"],
      greater: ["greater than", "bigger", "bigger than", "larger", "more", "more than", "greater than a right angle"],
    };
    return text(
      "lines",
      `At ${h} o'clock, the two hands of a clock make an angle. Is that angle smaller than, equal to or greater than a right angle?\nWrite smaller, equal or greater.`,
      key,
      accept[key]!,
    );
  }
  if (form === 4) {
    if (r.chance(0.5)) return text("lines", "Two lines that meet at a right angle are called ___ lines.\nWrite parallel or perpendicular.", "perpendicular");
    return text("lines", "Two lines that stay the same distance apart and never meet are called ___ lines.\nWrite parallel or perpendicular.", "parallel");
  }
  if (form === 5) return num("lines", `How many pairs of parallel sides does a ${r.pick(["rectangle", "square"])} have?`, 2);
  const [txt, ans] = r.pick([
    ["A line that goes straight up and down is ___.", "vertical"],
    ["A line that goes straight across, like the horizon, is ___.", "horizontal"],
    ["The edge of a door that goes from the floor to the ceiling is ___.", "vertical"],
    ["The top of a flat table is ___.", "horizontal"],
  ] as [string, string][]);
  return text("lines", `${txt}\nWrite horizontal or vertical.`, ans);
});
const SOLIDS: Record<string, { f: number; e: number; v: number }> = {
  cube: { f: 6, e: 12, v: 8 },
  cuboid: { f: 6, e: 12, v: 8 },
  "triangular prism": { f: 5, e: 9, v: 6 },
  "square-based pyramid": { f: 5, e: 8, v: 5 },
  "triangular-based pyramid": { f: 4, e: 6, v: 4 },
};
def("shapes", "2D and 3D shapes", (r) => {
  const form = r.int(0, 3);
  if (form === 0) {
    const [name, n] = r.pick([["pentagon", 5], ["hexagon", 6], ["octagon", 8], ["decagon", 10]] as [string, number][]);
    return num("shapes", `How many sides does a ${name} have?`, n);
  }
  if (form === 1) {
    const [name, n] = r.pick([["pentagon", 5], ["hexagon", 6], ["octagon", 8]] as [string, number][]);
    return num("shapes", `How many corners does a ${name} have?`, n);
  }
  if (form === 2) {
    const name = r.pick(Object.keys(SOLIDS));
    const [lab, key] = r.pick([["faces", "f"], ["edges", "e"], ["vertices (corners)", "v"]] as [string, "f" | "e" | "v"][]);
    return num("shapes", `How many ${lab} does a ${name} have?`, SOLIDS[name]![key]);
  }
  const [clue, ans, accept] = r.pick([
    ["5 faces and 9 edges", "triangular prism", ["triangle prism"]],
    ["5 faces and 8 edges", "square-based pyramid", ["square based pyramid", "square pyramid"]],
    ["4 faces and 6 edges", "triangular-based pyramid", ["triangle based pyramid", "triangular pyramid", "tetrahedron", "triangle pyramid"]],
    ["6 faces and 12 edges, and all my faces are squares", "cube", []],
  ] as [string, string, string[]][]);
  return text("shapes", `I am a 3D shape with ${clue}. What shape am I?`, ans, accept);
});

// ---- Word problems (two or more steps) ----
const NOUNS: [string, number][] = [["pens", 3], ["notebooks", 6], ["stickers", 2], ["erasers", 4], ["rulers", 5], ["toy cars", 8]];
const MINS5 = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
export const WORDS: ((r: R, t: number) => Spec)[] = [
  (r, t) => {
    const [thing, p] = r.pick(NOUNS);
    const n = r.int(3, L(6, 15, t));
    const who = r.pick(NAMES);
    if (t > 0.5 && r.chance(0.6)) {
      const bag = r.int(8, 30);
      const total = n * p + bag;
      const note = [50, 100, 200].find((x) => x > total) ?? 200;
      return num("word", `${who} buys ${n} ${thing} at AED ${p} each and a bag for AED ${bag}. ${who} pays with AED ${note}. How much change does ${who} get?`, note - total, "AED");
    }
    const note = [20, 50, 100, 200].find((x) => x > n * p) ?? 200;
    return num("word", `${who} buys ${n} ${thing} at AED ${p} each and pays with AED ${note}. How much change does ${who} get?`, note - n * p, "AED");
  },
  (r, t) => {
    const a = r.int(L(6, 14, t), L(14, 30, t));
    const k = r.pick([3, 4, 5]);
    const who = r.pick(NAMES);
    return num("word", `${who} has ${a} stickers. ${otherName(r, who)} has ${k} times as many stickers as ${who}. How many stickers do they have altogether?`, a + a * k);
  },
  (r, t) => {
    const s = r.pick([24, 30, 36, 40, 48]);
    const b = r.int(2, 5);
    const x = r.int(5, L(15, 29, t));
    return num("word", `Each school bus carries ${s} children. ${b} buses are full and ${x} more children travel in a minibus. How many children travel altogether?`, s * b + x);
  },
  (r, t) => {
    const n = r.int(4, 8);
    const k = r.pick([8, 12, 24, 36]);
    const g = r.int(5, L(20, 60, t));
    return num("word", `A shop has ${n} boxes with ${k} pencils in each box. The shop sells ${g} pencils. How many pencils are left?`, n * k - g);
  },
  (r, t) => {
    const p = r.int(L(120, 200, t), L(180, 320, t));
    const a = r.int(25, 60);
    const b = r.int(30, 70);
    return num("word", `A book has ${p} pages. ${r.pick(NAMES)} reads ${a} pages on Monday and ${b} pages on Tuesday. How many pages are left to read?`, p - a - b);
  },
  (r, t) => {
    const k = r.pick([3, 4, 6, 8]);
    const each = r.int(L(5, 9, t), L(10, 18, t));
    const eat = r.int(2, each - 2);
    return num("word", `${k * each} sweets are shared equally between ${k} children. Each child then eats ${eat} sweets. How many sweets does each child have left?`, each - eat);
  },
  (r, t) => {
    const m = r.int(2, 5);
    const k = r.int(3, 6);
    const c = r.int(L(20, 30, t), L(40, 60, t));
    return num("word", `A ribbon is ${m} m long. ${r.pick(NAMES)} cuts ${k} pieces that are each ${c} cm long. How many cm of ribbon are left?`, m * 100 - k * c, "cm");
  },
  (r, t) => {
    const a = r.int(L(12, 20, t), L(25, 40, t));
    const c = r.int(5, a - 4);
    const x = r.int(2, 4);
    const y = r.int(2, 5);
    return num("word", `Tickets for the show cost AED ${a} for an adult and AED ${c} for a child. A family buys ${x} adult tickets and ${y} child tickets. How much do the tickets cost altogether?`, x * a + y * c, "AED");
  },
  (r, t) => {
    const x = r.int(L(3, 6, t), L(7, 12, t));
    const y = r.int(5, L(20, 55, t));
    if (t > 0.5 && r.chance(0.5)) {
      const z = r.int(2, 4);
      return num("word", `A tray holds 8 muffins. A baker fills ${x} trays. ${y} muffins are sold and then ${z} more trays of 8 muffins are baked. How many muffins does the baker have now?`, x * 8 - y + z * 8);
    }
    return num("word", `A tray holds 8 muffins. A baker fills ${x} trays and then sells ${y} muffins. How many muffins are left?`, x * 8 - y);
  },
  (r, t) => {
    const w = r.pick([15, 20, 25, 30, 35, 40, 45]);
    const k = r.int(L(3, 6, t), L(6, 12, t));
    const who = r.pick(NAMES);
    if (t > 0.5 && r.chance(0.5)) {
      const gift = r.pick([20, 25, 30, 50]);
      const s = r.int(10, w * k + gift - 15);
      return num("word", `${who} saves AED ${w} each week for ${k} weeks. ${who} is also given AED ${gift}. Then ${who} spends AED ${s}. How much money is left?`, w * k + gift - s, "AED");
    }
    const s = r.int(10, w * k - 15);
    return num("word", `${who} saves AED ${w} each week for ${k} weeks and then spends AED ${s}. How much money is left?`, w * k - s, "AED");
  },
  (r, t) => {
    const d = r.pick([4, 5, 8, 10]);
    const k = r.int(3, L(6, 9, t));
    const n = r.int(2, d - 1);
    return num("word", `There are ${d * k} children in a club. ${n}/${d} of them play padel. How many children do NOT play padel?`, d * k - n * k);
  },
  (r, t) => {
    const h = r.int(3, 6);
    const m = r.pick(MINS5);
    const q = r.int(3, L(5, 9, t));
    const total = h * 60 + m + q * 3;
    return timeSpec("word", `${r.pick(NAMES)} starts homework at ${t12(h, m)} pm. Each of ${q} questions takes 3 minutes. What time does the homework finish?\nWrite it like 4:37.`, Math.floor(total / 60), total % 60);
  },
  (r) => {
    const g = r.int(20, 60);
    const b = r.int(10, 35);
    const note = [100, 200].find((n) => n > g + b) ?? 200;
    const who = r.pick(NAMES);
    return multi(
      "word",
      `${who} buys a game for AED ${g} and a bag for AED ${b}. ${who} pays with AED ${note}. How much do the two things cost altogether? How much change does ${who} get?`,
      [
        { id: "total", label: "Total (AED)", key: String(g + b), number: g + b },
        { id: "change", label: "Change (AED)", key: String(note - g - b), number: note - g - b },
      ],
    );
  },
  (r, t) => {
    const l = r.int(8, L(14, 25, t));
    const w = r.int(4, 9);
    const p = r.pick([3, 4, 5, 6]);
    return num("word", `A rectangular garden is ${l} m long and ${w} m wide. Fencing costs AED ${p} for each metre. How much does it cost to put a fence all the way around the garden?`, 2 * (l + w) * p, "AED");
  },
];
