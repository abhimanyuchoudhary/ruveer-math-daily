/**
 * Independent solver for the question shapes added after the "too easy" feedback:
 * harder multiplication, percentages, rounding to 100/1000, and the 2–3 step word problems.
 * It works only from the prompt text (regex), never from generator code, and asserts the stored answer.
 * Returns true when it recognised and verified the question, false when the shape is not one of these.
 */
import assert from "node:assert/strict";

type Part = { id: string; number?: number; key: string };
export type CheckQ = { kind: string; prompt: string; parts: Part[] };

const moneyText = (fils: number) => (fils % 100 === 0 ? String(fils / 100) : (fils / 100).toFixed(2));
const TIME = "(\\d{1,2}):(\\d{2}) (am|pm)";
const mins = (h: string, m: string, ap: string) => ((Number(h) % 12) + (ap === "pm" ? 12 : 0)) * 60 + Number(m);
const clock = (total: number) => {
  const t = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(t / 60);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(t % 60).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`;
};
const whole = (x: number, what: string) => {
  assert.ok(Number.isInteger(x), `${what} must be a whole number, got ${x}`);
  return x;
};

export function solveNew(where: string, q: CheckQ): boolean {
  const p = q.prompt;
  const P = q.parts;
  let m: RegExpMatchArray | null;
  const one = (v: number) => {
    assert.equal(P.length, 1, `${where} one part`);
    assert.equal(P[0]!.number, v, `${where} recomputed ${v}, data ${P[0]!.number} :: ${p}`);
    return true;
  };
  const aed = (fils: number) => {
    assert.equal(P.length, 1, `${where} one part`);
    assert.ok(Number.isInteger(fils), `${where} money must be a whole number of fils`);
    assert.equal(Math.round(P[0]!.number! * 100), fils, `${where} recomputed AED ${fils / 100}, data ${P[0]!.number} :: ${p}`);
    assert.equal(P[0]!.key, `AED ${moneyText(fils)}`, `${where} money key`);
    assert.match(P[0]!.key, /^AED \d+(\.\d{2})?$/, `${where} money to 2 dp`);
    return true;
  };
  const n = (i: number) => Number(m![i]);

  // ---------- multiplication ----------
  if ((m = p.match(/^(\d+) × (\d+) = \?$/)) && ["mult", "mult2d"].includes(q.kind)) return one(n(1) * n(2));
  if ((m = p.match(/^What is (\d+) × (\d+)\?$/)) && q.kind === "mult2d") return one(n(1) * n(2));
  if ((m = p.match(/^What number goes in the blank\?\n___ × (\d+) = (\d+)$/)) && q.kind === "mult") return one(whole(n(2) / n(1), "missing factor"));
  if ((m = p.match(/^(\d+) × ___ = (\d+)\nWhat number goes in the blank\?$/)) && q.kind === "mult") return one(whole(n(2) / n(1), "missing factor"));
  if ((m = p.match(/^Multiply (\d+) by (10|100), then add (\d+)\. What is your answer\?$/))) return one(n(1) * n(2) + n(3));
  if ((m = p.match(/^Multiply (\d+) by (10|100), then take away (\d+)\. What is your answer\?$/))) return one(n(1) * n(2) - n(3));
  if ((m = p.match(/^Use the grid method to work out (\d+) × (\d+)\.\nSplit \2 into (\d+) and (\d+)\.$/))) {
    assert.equal(n(3) + n(4), n(2), `${where} split adds up`);
    assert.equal(P.length, 3, `${where} grid parts`);
    assert.deepEqual(P.map((x) => x.number), [n(1) * n(3), n(1) * n(4), n(1) * n(2)], `${where} grid`);
    return true;
  }
  if ((m = p.match(/^A school hall has (\d+) rows of (\d+) chairs\. How many chairs are there altogether\?$/))) return one(n(1) * n(2));
  if ((m = p.match(/^Each box holds (\d+) pencils\. How many pencils are in (\d+) boxes\?$/))) return one(n(1) * n(2));

  // ---------- rounding (100 or 1000 only) ----------
  if ((m = p.match(/^Round (\d+) to the nearest (\d+)\.$/))) {
    const u = n(2);
    assert.ok(u === 100 || u === 1000, `${where} rounding to the nearest ${u} is too easy for this set`);
    const x = n(1);
    assert.notEqual(x % u, u / 2, `${where} halfway rounding is ambiguous`);
    return one(x % u < u / 2 ? x - (x % u) : x - (x % u) + u);
  }

  // ---------- percentages ----------
  if ((m = p.match(/^What is (\d+)% of (\d+)\?$/))) return one(whole((n(1) * n(2)) / 100, "percent answer"));
  if ((m = p.match(/^(\d+)% means (\d+) out of every 100\. What is \1% of (\d+)\?$/))) {
    assert.equal(n(1), n(2), `${where} percent means`);
    return one(whole((n(1) * n(3)) / 100, "percent answer"));
  }
  if ((m = p.match(/^A pack has 100 stickers\. (\d+) of them are (\w+)\. What percentage of the stickers are \2\?$/))) return one(n(1));
  if ((m = p.match(/^What is (\d+)% of AED (\d+)\?$/))) return aed(n(1) * n(2));
  if ((m = p.match(/^Write (\d+)\/(\d+) as a percentage\.$/))) return one(whole((n(1) * 100) / n(2), "fraction as percent"));
  if ((m = p.match(/^(\w+) scores (\d+) out of (\d+) in a maths test\. What percentage is that\?$/))) return one(whole((n(2) * 100) / n(3), "score percent"));
  if ((m = p.match(/^A (.+) costs AED (\d+)\. In the sale it is (\d+)% off\. What is the new price\?$/))) return aed(n(2) * (100 - n(3)));
  if ((m = p.match(/^(\w+) has AED (\d+)\. \1 spends (\d+)% of it\. How much money is left\?$/))) return aed(n(2) * (100 - n(3)));
  if ((m = p.match(/^In a class of (\d+) children, (\d+)% walk to school\. How many children walk to school\?$/))) return one(whole((n(1) * n(2)) / 100, "children"));
  if ((m = p.match(/^A restaurant bill is AED (\d+)\. The family adds a (\d+)% tip\. How much do they pay altogether\?$/))) return aed(n(1) * (100 + n(2)));

  // ---------- 2–3 step word problems ----------
  if ((m = p.match(/^Year 3 has (\d+) children on a trip to the Dubai Aquarium\. Each ticket costs AED (\d+)\. The school has already paid AED (\d+)\. How much more does the school need to pay\?$/))) return aed((n(1) * n(2) - n(3)) * 100);
  if ((m = p.match(/^A Dubai Metro ticket costs AED (\d+) for an adult and AED (\d+) for a child\. (\d+) adults and (\d+) children take the metro there and back\. How much do they spend on tickets altogether\?$/))) return aed(2 * (n(3) * n(1) + n(4) * n(2)) * 100);
  if ((m = p.match(/^At the school bake sale, (\w+) sells (\d+) cupcakes for AED (\d+) each and (\d+) cookies for AED (\d+) each\. \1 gives AED (\d+) to the charity box\. How much money does \1 have left\?$/))) return aed((n(2) * n(3) + n(4) * n(5) - n(6)) * 100);
  if ((m = p.match(/^A school bus has (\d+) rows of 4 seats\. (\d+) buses take Year 3 to sports day and (\d+) seats are empty altogether\. How many children travel\?$/))) return one(n(2) * n(1) * 4 - n(3));
  if ((m = p.match(new RegExp(`^Sports day starts at ${TIME}\\. The warm-up lasts (\\d+) minutes, then there are (\\d+) races that each take (\\d+) minutes\\. What time does the last race finish\\?\\nWrite it like 8:40 am\\.$`)))) {
    assert.equal(P[0]!.key, clock(mins(m[1]!, m[2]!, m[3]!) + n(4) + n(5) * n(6)), `${where} finish time`);
    return true;
  }
  if ((m = p.match(/^(\w+) buys (\d+) packs of 6 bottles of water for the school picnic\. Each bottle holds 500 ml\. How many litres of water is that altogether\?$/))) return one(whole((n(2) * 6 * 500) / 1000, "litres"));
  if ((m = p.match(/^The school library has (\d+) shelves with (\d+) books on each shelf\. A box of (\d+) new books arrives and (\d+) books are borrowed\. How many books are in the library now\?$/))) return one(n(1) * n(2) + n(3) - n(4));
  if ((m = p.match(/^A desert safari jeep carries (\d+) people\. It makes (\d+) trips in a day and every seat is full\. Each ticket costs AED (\d+)\. How much money is collected altogether\?$/))) return aed(n(1) * n(2) * n(3) * 100);
  if ((m = p.match(/^(\w+) saves AED (\d+) each week for (\d+) weeks\. \1 buys a book for AED (\d+) and a pencil case for AED (\d+)\. How much money does \1 have left\?$/))) return aed((n(2) * n(3) - n(4) - n(5)) * 100);
  if ((m = p.match(/^At sports day, (\w+) House wins (\d+) events worth (\d+) points each\. (\w+) House wins (\d+) events worth (\d+) points each\. How many more points does (\w+) House score than (\w+) House\?$/))) {
    const a = n(2) * n(3);
    const b = n(5) * n(6);
    assert.equal(m[7], a > b ? m[1] : m[4], `${where} the House named first must be the leader`);
    assert.equal(m[8], a > b ? m[4] : m[1], `${where} the other House`);
    return one(Math.abs(a - b));
  }
  if ((m = p.match(/^Entry to the Global Village costs AED (\d+) per person\. A family of (\d+) pays for entry and AED (\d+) for parking, and pays with AED (\d+)\. How much change does the family get\?$/))) return aed((n(4) - n(1) * n(2) - n(3)) * 100);
  if ((m = p.match(/^(\w+) lives (\d+) km from school\. \1 travels to school and back each day\. How many km does \1 travel in (\d+) school weeks of 5 days\?$/))) return one(n(2) * 2 * 5 * n(3));
  if ((m = p.match(new RegExp(`^The school film night starts at ${TIME}\\. The film lasts (\\d+) hours? (\\d+) minutes and then there is a (\\d+) minute talk\\. What time does the evening end\\?\\nWrite it like 8:40 pm\\.$`)))) {
    assert.equal(P[0]!.key, clock(mins(m[1]!, m[2]!, m[3]!) + n(4) * 60 + n(5) + n(6)), `${where} end time`);
    return true;
  }
  if ((m = p.match(/^A pack of (\d+) pencils costs AED ([\d.]+)\. How much does 1 pencil cost\? How much would (\d+) pencils cost\?$/))) {
    const packFils = Math.round(parseFloat(m[2]!) * 100);
    const unit = whole(packFils / n(1), "unit price in fils");
    assert.equal(P.length, 2, `${where} parts`);
    assert.equal(Math.round(P[0]!.number! * 100), unit, `${where} unit price`);
    assert.equal(Math.round(P[1]!.number! * 100), unit * n(3), `${where} total price`);
    assert.equal(P[0]!.key, `AED ${moneyText(unit)}`);
    assert.equal(P[1]!.key, `AED ${moneyText(unit * n(3))}`);
    return true;
  }
  if ((m = p.match(/^(\w+) shared some marbles equally between (\d+) friends and kept (\d+) marbles\. Each friend got (\d+) marbles\. How many marbles did \1 have at the start\?$/))) return one(n(2) * n(4) + n(3));
  if ((m = p.match(/^A dhow cruise costs AED (\d+) for an adult\. Children pay half price\. A family has (\d+) adults and (\d+) children\. How much does the family pay altogether\?$/))) return aed((n(2) * n(1) + (n(3) * n(1)) / 2) * 100);
  if ((m = p.match(/^A school canteen delivery has (\d+) boxes of (\d+) oranges\. (\d+) oranges are used for juice and the rest are shared equally between (\d+) classes\. How many oranges does each class get\?$/))) return one(whole((n(1) * n(2) - n(3)) / n(4), "oranges each"));
  if ((m = p.match(/^(\w+) reads (\d+) pages every day for (\d+) days\. The book has (\d+) pages\. How many pages are left to read\?$/))) return one(n(4) - n(2) * n(3));
  if ((m = p.match(/^At sports day, (\w+) runs (\d+) laps of a track that is (\d+) m long and (\w+) runs (\d+) laps of the same track\. How many metres further does \1 run than \4\?$/))) {
    assert.ok(n(2) > n(5), `${where} first runner runs further`);
    return one(n(3) * (n(2) - n(5)));
  }
  return false;
}
