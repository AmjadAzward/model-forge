import { useMemo, useState } from "react";
import { algorithms, names, score, type Algorithm } from "./classifiers";
import type { fitDemo } from "./demo-model";
type Run = ReturnType<typeof fitDemo>;
function Panel({ run, k, t }: { run: Run; k: Algorithm; t: number }) {
  const cells = useMemo(
    () =>
      Array.from({ length: 1600 }, (_, i) =>
        score(run.models[k], [
          ((i % 40) + 0.5) / 20 - 1,
          1 - (Math.floor(i / 40) + 0.5) / 20,
        ]),
      ),
    [run, k],
  );
  const mistakes = run.scores.filter((p) => Number(p[k] >= t) !== p.label);
  return (
    <div>
      <b>{names[k]}</b>
      <svg
        viewBox="0 0 200 200"
        style={{ width: "100%", borderRadius: 10, marginTop: 10 }}
      >
        <rect width="200" height="200" fill="#e0dcff" />
        <path
          fill="#8bdfce"
          d={cells
            .map((p, i) =>
              p < t ? "" : `M${(i % 40) * 5} ${Math.floor(i / 40) * 5}h5v5h-5Z`,
            )
            .join("")}
        />
        {mistakes.map((p, i) => (
          <circle
            key={i}
            cx={100 + p.x * 100}
            cy={100 - p.y * 100}
            r="3"
            fill="#b52d42"
          />
        ))}
      </svg>
      {100 - mistakes.length * 2}% accuracy · {mistakes.length} errors
    </div>
  );
}
export default function Arena({
  run,
  kind,
  t,
}: {
  run: Run;
  kind: Algorithm;
  t: number;
}) {
  const [other, set] = useState<Algorithm>("forest");
  const comparison =
    kind === other ? algorithms.find((k) => k !== kind)! : other;
  return (
    <section>
      <h2>Model arena</h2>
      <label>
        Compare the selected classifier with
        <select
          value={comparison}
          onChange={(e) => set(e.target.value as Algorithm)}
        >
          {algorithms
            .filter((k) => k !== kind)
            .map((k) => (
              <option key={k} value={k}>
                {names[k]}
              </option>
            ))}
        </select>
      </label>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(165px,1fr))",
          gap: 14,
        }}
      >
        {[kind, comparison].map((k) => (
          <Panel key={k} k={k} run={run} t={t} />
        ))}
      </div>
      <p>
        Red dots mark incorrect predictions. The models disagree on{" "}
        {run.scores.filter((p) => p[kind] >= t !== p[comparison] >= t).length}{" "}
        of 50 test points.
      </p>
    </section>
  );
}
