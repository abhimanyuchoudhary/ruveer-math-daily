import type { Visual } from "../../src/data/dec-types.ts";
import {
  L, NAMES, aedNum, aedPart, money, multi, num, pad, roman, t12, t24, t12ap, t12apAccept, text, timeSpec, time24Part, type Gen,
} from "./core.ts";

export const G: Record<string, Gen> = {};
const def = (id: string, title: string, fn: Gen["fn"]) => {
  G[id] = { title, fn };
};

// ---- Time ----
function clockVisual(h: number, m: number, rom: boolean): Visual {
  return { kind: "clock", h, m, roman: rom, alt: `${rom ? "Roman numeral clock" : "Clock"} showing ${t12(h, m)}` };
}
const MINS5 = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
def("clockRead", "Reading clocks", (r, t) => {
  const h = r.int(1, 12);
  const m = t < 0.4 ? r.int(1, 11) * 5 : r.int(1, 59);
  const form = r.int(0, 2);
  const visual = clockVisual(h, m, false);
  if (form === 0) return timeSpec("clockRead", "What time does the clock show?\nWrite it like 4:37.", h, m, visual);
  if (form === 1) return num("clockRead", "How many minutes is it until the next hour?", 60 - m, undefined, visual);
  const add = r.pick([10, 15, 20, 25, 30, 35, 40, 45]);
  const total = h * 60 + m + add;
  return timeSpec("clockRead", `What time will it be in ${add} minutes?\nWrite it like 4:37.`, Math.floor(total / 60) % 12 || 12, total % 60, visual);
});
def("romanClock", "Roman clocks", (r, t) => {
  const h = r.int(1, 12);
  const m = t < 0.5 ? r.int(1, 11) * 5 : r.int(1, 59);
  return timeSpec("romanClock", "This clock uses Roman numerals. What time does it show?\nWrite it like 4:37.", h, m, clockVisual(h, m, true));
});
def("romanNum", "Roman numerals", (r, t) => {
  const n = r.int(2, L(12, 39, t));
  const form = r.int(0, 2);
  if (form === 0) return num("romanNum", `Write the Roman numeral ${roman(n)} as an ordinary number.`, n);
  if (form === 1) return text("romanNum", `Write ${n} in Roman numerals.`, roman(n));
  const a = r.int(2, 9);
  const b = r.int(2, 10);
  return num("romanNum", `What is ${roman(a)} + ${roman(b)}? Write your answer as an ordinary number.`, a + b);
});
def("time24", "24-hour time", (r) => {
  const form = r.int(0, 3);
  const m = r.pick([...MINS5, 12, 18, 42, 48]);
  const h24 = r.int(0, 23);
  if (form === 0) {
    return {
      kind: "time24",
      prompt: `Write ${t12ap(h24, m)} in 24-hour time.\nWrite it like 17:25.`,
      parts: [{ id: "a", key: t24(h24, m), accept: [`${h24}:${pad(m)}`, `${pad(h24)}${pad(m)}`], exact: true }],
    };
  }
  if (form === 1 || form === 2) {
    return {
      kind: "time24",
      prompt: `Write ${t24(h24, m)} in 12-hour time.\nWrite am or pm. Write it like 5:25 pm.`,
      parts: [{ id: "a", key: t12ap(h24, m), accept: t12apAccept(h24, m), exact: true }],
    };
  }
  const add = r.pick([15, 20, 25, 30, 35, 40, 45, 50]);
  const h2 = r.int(8, 21);
  const total = h2 * 60 + m + add;
  return {
    kind: "time24",
    prompt: `What time is ${add} minutes after ${t24(h2, m)}?\nUse the 24-hour clock. Write it like 17:25.`,
    parts: [time24Part(Math.floor(total / 60) % 24, total % 60)],
  };
});
def("duration", "How long?", (r, t) => {
  const form = r.int(0, 5);
  const m1 = r.pick(MINS5);
  const who = r.pick(NAMES);
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  if (form === 0) {
    const h1 = r.int(1, 7);
    const D = r.int(7, L(24, 34, t)) * 5;
    const total = h1 * 60 + m1 + D;
    return num("duration", `${who}'s film starts at ${t12(h1, m1)} pm and ends at ${t12(Math.floor(total / 60), total % 60)} pm. How many minutes long is the film?`, D, "minutes");
  }
  if (form === 1) {
    const h1 = r.int(1, 11);
    const a = r.int(1, 2);
    const b = r.pick([10, 15, 20, 25, 35, 40, 45, 50]);
    const total = h1 * 60 + m1 + a * 60 + b;
    return timeSpec("duration", `Swimming starts at ${t12(h1, m1)} and lasts ${plural(a, "hour")} ${b} minutes. What time does it finish?\nWrite it like 4:37.`, Math.floor(total / 60) % 12 || 12, total % 60);
  }
  if (form === 2) {
    const h1 = r.int(8, 18);
    const a = r.int(1, 3);
    const b = r.pick([10, 15, 20, 25, 35, 40, 45, 50]);
    const total = h1 * 60 + m1 + a * 60 + b;
    return {
      kind: "duration",
      prompt: `A train leaves at ${t24(h1, m1)}. The journey takes ${plural(a, "hour")} ${b} minutes. What time does it arrive?\nUse the 24-hour clock. Write it like 17:25.`,
      parts: [time24Part(Math.floor(total / 60), total % 60)],
    };
  }
  if (form === 3) {
    const h1 = r.int(7, 15);
    const D = r.int(8, L(20, 30, t)) * 5;
    const total = h1 * 60 + m1 + D;
    return num("duration", `A bus leaves at ${t24(h1, m1)} and arrives at ${t24(Math.floor(total / 60), total % 60)}. How many minutes is the journey?`, D, "minutes");
  }
  if (form === 4) {
    const a = r.int(1, 4);
    const b = r.pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
    return num("duration", `How many minutes are there in ${plural(a, "hour")} ${b} minutes?`, a * 60 + b, "minutes");
  }
  const mins = r.int(2, L(5, 9, t));
  return num("duration", `How many seconds are there in ${mins} minutes?`, mins * 60, "seconds");
});
const MONTHS: [string, number][] = [
  ["January", 31], ["February", 28], ["March", 31], ["April", 30], ["May", 31], ["June", 30],
  ["July", 31], ["August", 31], ["September", 30], ["October", 31], ["November", 30], ["December", 31],
];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
def("calendar", "The calendar", (r) => {
  const form = r.int(0, 4);
  if (form === 0) {
    const d = r.int(2, 31);
    const wd = WEEKDAYS[new Date(Date.UTC(2026, 11, d)).getUTCDay()]!;
    return text("calendar", `1 December 2026 is a Tuesday. What day of the week is ${d} December 2026?`, wd, [wd.slice(0, 3)]);
  }
  if (form === 1) {
    const [name, days] = r.pick(MONTHS);
    return num("calendar", `How many days are there in ${name}${name === "February" ? " in an ordinary year" : ""}?`, days);
  }
  if (form === 2) {
    const d1 = r.int(2, 14);
    const d2 = d1 + r.int(3, 12);
    return num("calendar", `${r.pick(NAMES)}'s trip starts on ${d1} December and ends on ${d2} December. How many nights is the trip?`, d2 - d1);
  }
  if (form === 3) {
    const k = r.int(3, 40);
    const date = new Date(Date.UTC(2026, 10, 29 + k));
    const dd = date.getUTCDate();
    const mi = date.getUTCMonth();
    const mon = mi === 10 ? "Nov" : mi === 11 ? "Dec" : "Jan";
    const full = mi === 10 ? "November" : mi === 11 ? "December" : "January";
    return text(
      "calendar",
      `Imagine today is Sunday 29 November. What will the date be in ${k} days' time?\nWrite it like 5 Dec.`,
      `${dd} ${mon}`,
      [`${dd} ${full}`, `${dd}th ${mon}`, `${dd}th ${full}`, `${mon} ${dd}`, `${full} ${dd}`],
    );
  }
  let k = r.int(15, 50);
  while (k % 7 === 0) k = r.int(15, 50);
  return multi("calendar", `How many weeks and days are there in ${k} days?`, [
    { id: "a", label: "Weeks", key: String(Math.floor(k / 7)), number: Math.floor(k / 7) },
    { id: "b", label: "Days left over", key: String(k % 7), number: k % 7 },
  ]);
});

// ---- Money ----
const THINGS: [string, string, number][] = [
  ["an ice lolly", "ice lollies", 4], ["a notebook", "notebooks", 7], ["a pen", "pens", 3], ["a kite", "kites", 12],
  ["a pack of football cards", "packs of football cards", 5], ["a sandwich", "sandwiches", 9], ["a juice", "juices", 6],
  ["a comic", "comics", 15], ["a bouncy ball", "bouncy balls", 8], ["a sticker book", "sticker books", 11],
];
def("money", "Money and change", (r, t) => {
  const form = r.int(0, 5);
  const who = r.pick(NAMES);
  const halves = t > 0.3;
  if (form === 0) {
    const [i1, , p1] = r.pick(THINGS);
    let [i2, , p2] = r.pick(THINGS);
    while (i2 === i1) [i2, , p2] = r.pick(THINGS);
    const f1 = p1 * 100 + (halves && r.chance(0.5) ? 50 : 0);
    const f2 = p2 * 100 + (halves && r.chance(0.5) ? 50 : 0);
    const note = [20, 50, 100].find((n) => n * 100 > f1 + f2 + 100) ?? 100;
    return aedNum("money", `${who} buys ${i1} for AED ${money(f1)} and ${i2} for AED ${money(f2)}. ${who} pays with AED ${note}. How much change does ${who} get?`, note * 100 - f1 - f2);
  }
  if (form === 1) {
    const fils = r.int(1, 9) * 100 + r.pick([25, 50, 75, 5 * r.int(1, 19)]);
    if (r.chance(0.5)) return num("money", `AED ${money(fils)} = ___ fils`, fils, "fils");
    return aedNum("money", `${fils} fils = AED ___`, fils);
  }
  if (form === 2) {
    const c = r.pick([25, 50]);
    const w = r.int(2, 12);
    return num("money", `How many ${c}-fils coins make AED ${w}?`, (w * 100) / c);
  }
  if (form === 3) {
    const [one, many, p] = r.pick(THINGS);
    if (r.chance(0.5)) {
      const k = r.int(3, 9);
      return aedNum("money", `${k} ${many} cost AED ${p * k} altogether. How much does 1 of them cost?`, p * 100);
    }
    const w = p * r.int(4, 9) + r.int(1, p - 1);
    return num("money", `${one[0]!.toUpperCase()}${one.slice(1)} costs AED ${p}. How many ${many} can ${who} buy with AED ${w}? (Whole ones only.)`, Math.floor(w / p));
  }
  if (form === 4) {
    const [, many, p1] = r.pick(THINGS);
    const f1 = p1 * 100 + (halves ? 50 : 0) + r.int(1, 6) * 100;
    const k = r.int(2, 4);
    const total = f1 * k;
    const note = [50, 100, 200, 500].find((n) => n * 100 > total) ?? 500;
    return multi(
      "money",
      `${who} buys ${k} ${many} at AED ${money(f1)} each and pays with AED ${note}. How much do they cost altogether? How much change does ${who} get?`,
      [aedPart("total", "Total cost", total), aedPart("change", "Change", note * 100 - total)],
    );
  }
  const a = r.int(2, 14) * 100 + r.pick([25, 50, 75]);
  const b = r.int(2, 14) * 100 + r.pick([25, 50, 75]);
  const c = r.int(2, 9) * 100 + r.pick([25, 50, 75]);
  return aedNum("money", `${who} saves AED ${money(a)}, AED ${money(b)} and AED ${money(c)}. How much does ${who} save altogether?`, a + b + c);
});

// ---- Measures ----
def("perimeter", "Perimeter", (r, t) => {
  const form = r.int(0, 6);
  if (form === 0) {
    const [a, b, c] = [r.int(5, L(12, 25, t)), r.int(5, L(12, 25, t)), r.int(5, L(12, 25, t))];
    return num("perimeter", `A triangle has sides of ${a} cm, ${b} cm and ${c} cm. What is its perimeter?`, a + b + c, "cm");
  }
  if (form === 1) {
    const [name, n] = r.pick([["pentagon", 5], ["hexagon", 6], ["octagon", 8]] as [string, number][]);
    const s = r.int(3, L(9, 15, t));
    return num("perimeter", `A regular ${name} has ${n} equal sides. Each side is ${s} cm. What is its perimeter?`, n * s, "cm");
  }
  if (form === 2) {
    const s = r.int(4, L(12, 25, t));
    return num("perimeter", `A square has a perimeter of ${4 * s} cm. How long is one side?`, s, "cm");
  }
  if (form === 3) {
    const l = r.int(8, L(15, 30, t));
    const w = r.int(4, l - 2);
    return num("perimeter", `A rectangle has a perimeter of ${2 * (l + w)} cm. Its length is ${l} cm. What is its width?`, w, "cm");
  }
  if (form === 4) {
    const sides = Array.from({ length: 5 }, () => r.int(3, L(9, 16, t)));
    return num("perimeter", `A pentagon has sides of ${sides.slice(0, 4).join(" cm, ")} cm and ${sides[4]} cm. What is its perimeter?`, sides.reduce((a, b) => a + b, 0), "cm");
  }
  if (form === 5) {
    const m = r.int(1, 3);
    const c = r.int(2, 9) * 10;
    return num("perimeter", `A rectangle is ${m} m long and ${c} cm wide. What is its perimeter in cm?`, 2 * (m * 100 + c), "cm");
  }
  const l = r.int(10, L(20, 40, t));
  const w = r.int(5, 9);
  const laps = r.int(2, 5);
  return num("perimeter", `${r.pick(NAMES)} runs ${laps} times around a rectangular playground that is ${l} m long and ${w} m wide. How many metres is that altogether?`, laps * 2 * (l + w), "m");
});
def("unitConv", "mm, cm, m, g and ml", (r, t) => {
  const form = r.int(0, 10);
  const big = t > 0.5;
  const two = (id1: string, l1: string, v1: number, l2: string, v2: number, prompt: string) =>
    multi("unitConv", prompt, [
      { id: id1, label: l1, key: String(v1), number: v1 },
      { id: "b", label: l2, key: String(v2), number: v2 },
    ]);
  if (form === 0) {
    const c = r.int(2, 19);
    const mm = r.int(1, 9);
    return num("unitConv", `${c} cm ${mm} mm = ___ mm`, c * 10 + mm, "mm");
  }
  if (form === 1) {
    const cm = r.int(3, 40);
    return num("unitConv", `${cm * 10} mm = ___ cm`, cm, "cm");
  }
  if (form === 2) {
    const cm = r.int(1, 12) * 10 + r.int(1, 9);
    const mm = r.int(1, 9);
    return two("a", "cm", cm, "mm", mm, `${cm * 10 + mm} mm = ___ cm ___ mm`);
  }
  if (form === 3) {
    const kg = r.int(1, big ? 9 : 5);
    const g = r.int(1, 19) * 50;
    return num("unitConv", `${kg} kg ${g} g = ___ g`, kg * 1000 + g, "g");
  }
  if (form === 4) {
    const kg = r.int(1, 9);
    const g = r.int(1, 19) * 50;
    return two("a", "kg", kg, "g", g, `${kg * 1000 + g} g = ___ kg ___ g`);
  }
  if (form === 5) {
    const l = r.int(1, big ? 9 : 5);
    const ml = r.int(1, 19) * 50;
    return num("unitConv", `${l} l ${ml} ml = ___ ml`, l * 1000 + ml, "ml");
  }
  if (form === 6) {
    const l = r.int(1, 9);
    const ml = r.int(1, 19) * 50;
    return two("a", "l", l, "ml", ml, `${l * 1000 + ml} ml = ___ l ___ ml`);
  }
  if (form === 7) {
    const m = r.int(1, 9);
    const cm = r.int(5, 95);
    return two("a", "m", m, "cm", cm, `${m * 100 + cm} cm = ___ m ___ cm`);
  }
  if (form === 8) {
    const [txt, unit, val] = r.pick([
      ["1/2 l", "ml", 500], ["1/4 l", "ml", 250], ["3/4 l", "ml", 750],
      ["1/2 kg", "g", 500], ["1/4 kg", "g", 250], ["3/4 kg", "g", 750],
      ["1/2 m", "cm", 50], ["1/4 m", "cm", 25], ["3/4 m", "cm", 75],
    ] as [string, string, number][]);
    return num("unitConv", `${txt} = ___ ${unit}`, val, unit);
  }
  if (form === 9) {
    const a = r.int(8, 30);
    const b = a + r.int(2, 9);
    return num("unitConv", `A pencil is ${a} cm long. A pen is ${b} cm long. How many mm longer is the pen?`, (b - a) * 10, "mm");
  }
  const k2 = r.int(2, 9);
  return num("unitConv", `${k2} kg = ___ g`, k2 * 1000, "g");
});
def("measureCalc", "Measure sums", (r, t) => {
  const form = r.int(0, 5);
  const who = r.pick(NAMES);
  if (form === 0) {
    const a = r.int(1, 4) * 100 + r.int(10, 95);
    const b = r.int(1, 3) * 100 + r.int(10, 95);
    return num("measureCalc", `A rope is ${Math.floor(a / 100)} m ${a % 100} cm long. A second rope is ${Math.floor(b / 100)} m ${b % 100} cm long. How many cm long are they altogether?`, a + b, "cm");
  }
  if (form === 1) {
    const l = r.int(2, 5);
    const ml = r.int(1, 8) * 100 + (r.chance(0.5) ? 50 : 0);
    return num("measureCalc", `A jug holds ${l} l of water. ${who} pours out ${ml} ml. How many ml of water are left in the jug?`, l * 1000 - ml, "ml");
  }
  if (form === 2) {
    const a = r.int(1, 3) * 1000 + r.int(1, 18) * 50;
    const b = r.int(2, 18) * 50;
    return num("measureCalc", `A parcel weighs ${Math.floor(a / 1000)} kg ${a % 1000} g. Another parcel weighs ${b} g. What is the total weight in g?`, a + b, "g");
  }
  if (form === 3) {
    const [cup, lit] = r.pick([[250, 2], [250, 3], [200, 2], [500, 4], [125, 1], [125, 2], [100, 3], [250, 5]] as [number, number][]);
    return num("measureCalc", `${who} fills cups that each hold ${cup} ml from a ${lit} l bottle. How many full cups can ${who} fill?`, (lit * 1000) / cup);
  }
  if (form === 4) {
    const m = r.int(2, 4);
    const x = r.int(2, L(5, 9, t)) * 10 + r.int(0, 1) * 5;
    return num("measureCalc", `A ribbon is ${m} m long. ${who} cuts off ${x} cm. How many cm of ribbon are left?`, m * 100 - x, "cm");
  }
  const g = r.pick([150, 250, 350, 400, 450, 600, 750]);
  const k = r.int(3, 8);
  return multi("measureCalc", `${k} bags of flour each weigh ${g} g. What is their total weight in kg and g?`, [
    { id: "a", label: "kg", key: String(Math.floor((g * k) / 1000)), number: Math.floor((g * k) / 1000) },
    { id: "b", label: "g", key: String((g * k) % 1000), number: (g * k) % 1000 },
  ]);
});
def("scaleRead", "Comparing measures", (r) => {
  const form = r.int(0, 3);
  if (form === 0) {
    const a = r.int(1, 8) * 100;
    return num("scaleRead", `The pointer on a scale is exactly halfway between ${a} g and ${a + 100} g. How many grams does it show?`, a + 50, "g");
  }
  if (form === 1) {
    const a = r.int(1, 8) * 100;
    return num("scaleRead", `A jug is filled exactly halfway between the ${a} ml mark and the ${a + 100} ml mark. How many ml of water are in the jug?`, a + 50, "ml");
  }
  // Compare two measures in different units. Each option is [text, value in the smaller unit].
  const [x, y, ask] = r.pick([
    [["1 m", 100], ["95 cm", 95], "Which is longer"],
    [["1 m", 100], ["105 cm", 105], "Which is longer"],
    [["2 kg", 2000], ["1900 g", 1900], "Which is heavier"],
    [["2 kg", 2000], ["2100 g", 2100], "Which is heavier"],
    [["1 l", 1000], ["900 ml", 900], "Which holds more"],
    [["1 l", 1000], ["1100 ml", 1100], "Which holds more"],
    [["3 cm", 30], ["28 mm", 28], "Which is longer"],
    [["3 cm", 30], ["32 mm", 32], "Which is longer"],
    [["4 kg", 4000], ["3500 g", 3500], "Which is lighter"],
    [["1 m", 100], ["120 cm", 120], "Which is shorter"],
  ] as [[string, number], [string, number], string][]);
  const order = r.chance(0.5) ? [x, y] : [y, x];
  const lighter = /lighter|shorter/.test(ask);
  const win = (lighter ? x[1] < y[1] : x[1] > y[1]) ? x : y;
  const spec = text("scaleRead", `${ask}: ${order[0]![0]} or ${order[1]![0]}?`, win[0]);
  spec.parts[0] = { id: "a", key: win[0], number: Number(win[0].split(" ")[0]), accept: [win[0].replace(" ", "")] };
  return spec;
});
