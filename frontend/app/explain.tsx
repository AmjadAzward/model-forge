import { useMemo } from "react";
import { score, type Model, type Sample } from "./classifiers";

export function shap(model: Model, rows: Sample[], x: number, y: number) {
  const average = (fn: (a: number, b: number) => number) =>
    rows.reduce((sum, p) => sum + fn(p.x[0], p.x[1]), 0) / rows.length;
  const base = average((a, b) => score(model, [a, b]));
  const onlyX = average((_, b) => score(model, [x, b]));
  const onlyY = average((a) => score(model, [a, y]));
  const prediction = score(model, [x, y]);
  return {
    base,
    x: (onlyX - base + prediction - onlyY) / 2,
    y: (onlyY - base + prediction - onlyX) / 2,
    prediction,
  };
}
export default function Explain({
  model,
  rows,
  x,
  y,
}: {
  model: Model;
  rows: Sample[];
  x: number;
  y: number;
}) {
  const v = useMemo(() => shap(model, rows, x, y), [model, rows, x, y]);
  return (
    <section>
      <h2>Explain this point</h2>
      <p>
        Exact two-feature SHAP contributions to the class 1 score. Missing
        features are averaged over the training rows.
      </p>
      <p>
        Average score <output>{v.base.toFixed(4)}</output>
      </p>
      {(["x", "y"] as const).map((k) => (
        <div key={k}>
          Feature {k.toUpperCase()}
          <output>
            {v[k] >= 0 ? "+" : ""}
            {v[k].toFixed(4)}
          </output>
          <div
            style={{
              background: "#8592b426",
              height: 10,
              margin: "8px 0 14px",
              position: "relative",
            }}
          >
            <div
              style={{
                height: 10,
                position: "absolute",
                left: 50 + Math.min(0, v[k]) * 50 + "%",
                width: Math.abs(v[k]) * 50 + "%",
                background: v[k] > 0 ? "#01978a" : "#fa8140",
              }}
            />
          </div>
        </div>
      ))}
      <b>
        Predicted score <output>{v.prediction.toFixed(4)}</output>
      </b>
    </section>
  );
}
