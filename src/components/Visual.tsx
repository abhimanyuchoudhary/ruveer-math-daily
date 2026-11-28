import type { Visual as VisualData } from "../data/dec-types";

const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];

function Clock({ v }: { v: Extract<VisualData, { kind: "clock" }> }) {
  const hourAngle = ((v.h % 12) * 30 + v.m * 0.5) * (Math.PI / 180);
  const minAngle = v.m * 6 * (Math.PI / 180);
  const hand = (angle: number, len: number) => ({
    x2: Math.sin(angle) * len,
    y2: -Math.cos(angle) * len,
  });
  const h = hand(hourAngle, 50);
  const m = hand(minAngle, 76);
  return (
    <svg viewBox="-110 -110 220 220" className="mx-auto h-56 w-56" role="img" aria-label={v.alt}>
      <circle r="104" fill="#fffdf8" stroke="#1c2430" strokeWidth="4" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i * 6 * Math.PI) / 180;
        const big = i % 5 === 0;
        const r1 = big ? 90 : 95;
        return (
          <line
            key={i}
            x1={Math.sin(a) * r1}
            y1={-Math.cos(a) * r1}
            x2={Math.sin(a) * 100}
            y2={-Math.cos(a) * 100}
            stroke="#1c2430"
            strokeWidth={big ? 2.5 : 1}
          />
        );
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const rad = v.roman ? 72 : 74;
        return (
          <text
            key={i}
            x={Math.sin(a) * rad}
            y={-Math.cos(a) * rad}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={v.roman ? 15 : 20}
            fontWeight={800}
            fill="#1c2430"
            fontFamily="Nunito, system-ui, sans-serif"
          >
            {v.roman ? ROMAN[i] : i === 0 ? 12 : i}
          </text>
        );
      })}
      <line x1="0" y1="0" {...h} stroke="#0f6e6b" strokeWidth="7" strokeLinecap="round" />
      <line x1="0" y1="0" {...m} stroke="#c56a24" strokeWidth="4" strokeLinecap="round" />
      <circle r="5" fill="#1c2430" />
    </svg>
  );
}

function Pie({ v }: { v: Extract<VisualData, { kind: "pie" }> }) {
  const r = 90;
  const slices = Array.from({ length: v.total }, (_, i) => {
    const a0 = (i / v.total) * 2 * Math.PI;
    const a1 = ((i + 1) / v.total) * 2 * Math.PI;
    const p0 = [Math.sin(a0) * r, -Math.cos(a0) * r];
    const p1 = [Math.sin(a1) * r, -Math.cos(a1) * r];
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const d =
      v.total === 1
        ? `M 0 ${-r} A ${r} ${r} 0 1 1 -0.01 ${-r} Z`
        : `M 0 0 L ${p0[0]} ${p0[1]} A ${r} ${r} 0 ${large} 1 ${p1[0]} ${p1[1]} Z`;
    return <path key={i} d={d} fill={i < v.shaded ? "#0f6e6b" : "#fffdf8"} stroke="#1c2430" strokeWidth="3" />;
  });
  return (
    <svg viewBox="-100 -100 200 200" className="mx-auto h-48 w-48" role="img" aria-label={v.alt}>
      {slices}
    </svg>
  );
}

function Grid({ v }: { v: Extract<VisualData, { kind: "grid" }> }) {
  const cell = Math.min(56, Math.floor(280 / v.cols));
  return (
    <div
      className="mx-auto grid w-fit gap-0 border-2 border-ink"
      style={{ gridTemplateColumns: `repeat(${v.cols}, ${cell}px)` }}
      role="img"
      aria-label={v.alt}
    >
      {Array.from({ length: v.cols * v.rows }, (_, i) => (
        <div
          key={i}
          className={`border border-ink ${i < v.shaded ? "bg-teal" : "bg-card"}`}
          style={{ width: cell, height: Math.min(cell, 48) }}
        />
      ))}
    </div>
  );
}

function Bars({ v }: { v: Extract<VisualData, { kind: "bars" }> }) {
  const ticks: number[] = [];
  for (let x = 0; x <= v.max; x += v.step) ticks.push(x);
  return (
    <figure className="rounded-2xl bg-paper px-3 py-3" role="img" aria-label={v.alt}>
      <figcaption className="text-center text-sm font-extrabold text-ink">{v.title}</figcaption>
      <div className="mt-2 space-y-1.5">
        {v.labels.map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <span className="w-[5.2rem] shrink-0 text-right text-sm leading-tight font-bold">{label}</span>
            <div className="relative h-7 flex-1 border-l-2 border-ink">
              {ticks.slice(1).map((x) => (
                <div key={x} className="absolute inset-y-0 border-l border-line" style={{ left: `${(x / v.max) * 100}%` }} />
              ))}
              <div className="absolute inset-y-0.5 left-0 rounded-r-md bg-teal" style={{ width: `${(v.values[i]! / v.max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex items-start gap-2">
        <span className="w-[5.2rem] shrink-0" />
        <div className="relative h-5 flex-1 border-t-2 border-ink">
          {ticks.map((x) => (
            <span
              key={x}
              className="absolute top-0.5 -translate-x-1/2 text-xs font-bold text-stone"
              style={{ left: `${(x / v.max) * 100}%` }}
            >
              {x}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}

function Pictogram({ v }: { v: Extract<VisualData, { kind: "pictogram" }> }) {
  return (
    <figure className="rounded-2xl bg-paper px-3 py-3" role="img" aria-label={v.alt}>
      <figcaption className="text-center text-sm font-extrabold text-ink">{v.title}</figcaption>
      <div className="mt-2 divide-y divide-line">
        {v.rows.map((row) => (
          <div key={row.label} className="flex items-center gap-2 py-1">
            <span className="w-[5.2rem] shrink-0 text-right text-sm leading-tight font-bold">{row.label}</span>
            <span className="flex flex-wrap items-center text-2xl leading-none text-amber">
              {Array.from({ length: row.full }, (_, i) => (
                <span key={i}>★</span>
              ))}
              {row.half ? <span className="inline-block w-[0.5em] overflow-hidden whitespace-nowrap">★</span> : null}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-sm font-bold text-ink-soft">
        <span className="text-amber">★</span> = {v.each} {v.unit}
        {v.each % 2 === 0 && v.rows.some((r) => r.half) ? (
          <>
            {" "}
            · half a <span className="text-amber">★</span> = {v.each / 2}
          </>
        ) : null}
      </p>
    </figure>
  );
}

function Table({ v }: { v: Extract<VisualData, { kind: "table" }> }) {
  return (
    <figure className="rounded-2xl bg-paper px-3 py-3" role="img" aria-label={v.alt}>
      <figcaption className="text-center text-sm font-extrabold text-ink">{v.title}</figcaption>
      <table className="mt-2 w-full border-collapse text-center text-base">
        <thead>
          <tr>
            {v.head.map((h) => (
              <th key={h} className="border border-ink bg-accent px-2 py-1 font-extrabold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {v.rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, i) => (
                <td key={i} className={`border border-ink px-2 py-1 ${i === 0 ? "font-extrabold" : "font-bold"}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function Visual({ visual }: { visual: VisualData }) {
  switch (visual.kind) {
    case "clock":
      return <Clock v={visual} />;
    case "pie":
      return <Pie v={visual} />;
    case "grid":
      return <Grid v={visual} />;
    case "bars":
      return <Bars v={visual} />;
    case "pictogram":
      return <Pictogram v={visual} />;
    case "table":
      return <Table v={visual} />;
  }
}
