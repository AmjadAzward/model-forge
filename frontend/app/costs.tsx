import { useMemo, useState } from "react";
import { score, type Model } from "./classifiers";
import { downloadCsv } from "./csv";

type Observation = { value: number; label: number };
export function measure(
  rows: Observation[],
  threshold: number,
  fpCost: number,
  fnCost: number,
) {
  let fp = 0,
    fn = 0;
  for (const { value, label } of rows) {
    if (value >= threshold && label === 0) fp++;
    if (value < threshold && label === 1) fn++;
  }
  return { threshold, fp, fn, cost: fp * fpCost + fn * fnCost };
}
export function sweep(rows: Observation[], fp: number, fn: number) {
  return Array.from({ length: 19 }, (_, i) =>
    measure(rows, (i + 1) / 20, fp, fn),
  );
}
export default function Costs({
  model,
  validation,
  threshold,
  apply,
}: {
  model: Model;
  validation: { x: number; y: number; label: number }[];
  threshold: number;
  apply: (t: number) => void;
}) {
  const [fp, setFP] = useState(1),
    [fn, setFN] = useState(5);
  const data = useMemo(
    () =>
      validation.map((p) => ({
        label: p.label,
        value: score(model, [p.x, p.y]),
      })),
    [model, validation],
  );
  const rows = sweep(data, fp, fn);
  const current = measure(data, threshold, fp, fn);
  const best = rows.reduce((a, b) =>
    b.cost < a.cost ||
    (b.cost === a.cost &&
      Math.abs(b.threshold - threshold) < Math.abs(a.threshold - threshold))
      ? b
      : a,
  );
  const max = Math.max(1, ...rows.map((r) => r.cost));
  return (
    <section>
      <h2>Cost of mistakes</h2>
      <p>
        Set the relative cost of each error. Compare 19 thresholds on 100
        separate validation points. The 50 test points stay out of this
        calculation.
      </p>
      <label>
        False positive cost <output>{fp}</output>
        <input
          aria-label="False positive cost"
          type="range"
          min={1}
          max={50}
          value={fp}
          onChange={(e) => setFP(+e.target.value)}
        />
      </label>
      <label>
        False negative cost <output>{fn}</output>
        <input
          aria-label="False negative cost"
          type="range"
          min={1}
          max={50}
          value={fn}
          onChange={(e) => setFN(+e.target.value)}
        />
      </label>
      <div style={{ display: "flex", height: 96, alignItems: "end", gap: 3 }}>
        {rows.map((r) => (
          <div
            key={r.threshold}
            title={r.threshold.toFixed(2) + " · " + r.cost + " units"}
            style={{
              flex: 1,
              height: Math.max(2, (100 * r.cost) / max) + "%",
              background:
                r === best
                  ? "#099386"
                  : r.threshold === threshold
                    ? "#7964cc"
                    : "#8397af88",
              borderRadius: 3,
            }}
          />
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span>0.05</span>Threshold<span>0.95</span>
      </div>
      <p>
        Current {threshold.toFixed(2)} · {current.cost} units ({current.fp}{" "}
        false positives, {current.fn} false negatives)
      </p>
      <p>
        Lowest cost {best.threshold.toFixed(2)} · {best.cost} units ({best.fp}{" "}
        false positives, {best.fn} false negatives)
      </p>
      <button
        disabled={best.cost >= current.cost}
        onClick={() => apply(best.threshold)}
      >
        Apply lowest-cost threshold
      </button>{" "}
      <button
        onClick={() =>
          downloadCsv("threshold-costs", [
            [
              "threshold",
              "false_positives",
              "false_negatives",
              "fp_cost",
              "fn_cost",
              "total_cost",
            ],
            ...rows.map((r) => [r.threshold, r.fp, r.fn, fp, fn, r.cost]),
          ])
        }
      >
        Export cost table
      </button>
    </section>
  );
}
