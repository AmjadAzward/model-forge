import { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { fit, score, type Algorithm } from "./classifiers";
import type { fitDemo } from "./demo-model";

export default function Diagnostics({
  model,
  kind,
  threshold,
}: {
  model: ReturnType<typeof fitDemo>;
  kind: Algorithm;
  threshold: number;
}) {
  const { roc, curve, importance, auc } = useMemo(() => {
    const values = model.scores.map((p) => p[kind]);
    const positives = model.test.filter((p) => p.label === 1).length,
      negatives = model.test.length - positives;
    const roc = [{ x: 0, y: 0 }];
    if (positives && negatives)
      for (const cut of [...new Set(values)].sort((a, b) => b - a)) {
        let tp = 0,
          fp = 0;
        values.forEach((v, i) => {
          if (v >= cut) {
            if (model.test[i].label) tp++;
            else fp++;
          }
        });
        roc.push({ x: (100 * fp) / negatives, y: (100 * tp) / positives });
      }
    const auc = roc
      .slice(1)
      .reduce(
        (a, p, i) => a + ((p.x - roc[i].x) * (p.y + roc[i].y)) / 20000,
        0,
      );
    const accuracy = (scores: number[]) =>
      scores.filter((v, i) => Number(v >= threshold) === model.test[i].label)
        .length * 2;
    const curve = [40, 80, 120, 160, model.samples.length].map((x) => {
      const m = fit(model.samples.slice(0, x), kind, model.seed);
      return { x, y: accuracy(model.test.map((p) => score(m, [p.x, p.y]))) };
    });
    const importance = [0, 1].map((col) => {
      let total = 0;
      for (let repeat = 1; repeat <= 5; repeat++) {
        const shuffled = model.test.map((p) => (col ? p.y : p.x));
        let seed = repeat;
        for (let i = shuffled.length - 1; i > 0; i--) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          const j = Math.floor((seed / 4294967296) * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        total += accuracy(
          model.test.map((p, i) =>
            score(
              model.models[kind],
              col ? [p.x, shuffled[i]] : [shuffled[i], p.y],
            ),
          ),
        );
      }
      return accuracy(values) - total / 5;
    });
    return { roc, curve, importance, auc };
  }, [model, kind, threshold]);
  function chart(data: { x: number; y: number }[], name: string, max: number) {
    return (
      <ResponsiveContainer width="100%" height={190}>
        <LineChart data={data} margin={{ right: 24, top: 10 }}>
          <CartesianGrid strokeDasharray="4 4" opacity={0.4} />
          <XAxis dataKey="x" type="number" domain={[0, max]} />
          <YAxis width={42} domain={[0, 100]} />
          <Tooltip contentStyle={{ color: "#142047" }} />
          <Line
            dataKey="y"
            name={name}
            stroke="#0b998d"
            strokeWidth={3}
            dot={max === 200}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    );
  }
  return (
    <section>
      <h2>ROC curve</h2>
      {roc.length > 1 ? (
        <>
          <p>
            AUC {auc.toFixed(3)} · false positive rate (X) and true positive
            rate (Y) in percent
          </p>
          {chart(roc, "True positive %", 100)}
        </>
      ) : (
        <p>Both classes are required.</p>
      )}
      <h2>Learning curve</h2>
      <p>Test accuracy (%) by number of training examples</p>
      {chart(curve, "Accuracy %", model.samples.length)}
      <h2>Permutation importance</h2>
      <p>
        Accuracy drop in percentage points after five shuffles per feature.
        Negative values indicate an improvement.
      </p>
      {importance.map((v, i) => (
        <div key={i}>
          Feature {i ? "Y" : "X"} <output>{v.toFixed(1)} pp</output>
          <div
            style={{ height: 9, margin: "6px 0 15px", background: "#8494ae30" }}
          >
            <div
              style={{
                height: 9,
                width: Math.abs(v) + "%",
                background: v < 0 ? "#dc7a36" : "#089485",
              }}
            />
          </div>
        </div>
      ))}
    </section>
  );
}
