"use client";
import { Review } from "./review";
import Costs from "./costs";
import { downloadCsv } from "./csv";
import Snapshots from "./snapshots";
import Explain from "./explain";
import Network from "./network";
import Advisor from "./advisor";
import Arena from "./arena";
import Surface from "./surface";
import { report } from "./report";
import Theme from "./theme";
import Diagnostics from "./diagnostics";
import { useMemo, useState } from "react";
import { Dices, Layers, Cpu } from "lucide-react";
import { fitDemo } from "./demo-model";
import { algorithms, names, score, type Algorithm } from "./classifiers";
import Cloud from "./cloud";
import styles from "./demo.module.css";

export default function Demo({
  initialCloud = false,
}: {
  initialCloud?: boolean;
}) {
  const [cloud, setCloud] = useState(initialCloud);
  const [revision, restart] = useState(0);
  return (
    <div className={styles.demo}>
      <div className={styles.row} style={{ paddingTop: 16 }}>
        <Theme />
        <a href="/">ModelForge</a>
        <button aria-pressed={!cloud} onClick={() => setCloud(false)}>
          Browser lab
        </button>
        <button aria-pressed={cloud} onClick={() => setCloud(true)}>
          Cloud workspace
        </button>
      </div>
      {cloud ? (
        <Cloud />
      ) : (
        <Experiment key={revision} reset={() => restart((n) => n + 1)} />
      )}
    </div>
  );
}

function Experiment({ reset }: { reset: () => void }) {
  const [seed, setSeed] = useState(42),
    [noise, setNoise] = useState(1),
    [x, setX] = useState(0.35),
    [y, setY] = useState(0.1);
  const [pattern, setPattern] = useState("linear");
  const [extra, draw] = useState<{ x: number; y: number; label: number }[]>([]);
  const [brush, paint] = useState(-1);
  const model = useMemo(
    () => fitDemo(seed, noise, pattern, extra),
    [seed, noise, pattern, extra],
  );
  const [threshold, setThreshold] = useState(0.5);
  const [kind, select] = useState<Algorithm>("logistic");
  const classifier = model.models[kind];
  const probability = score(classifier, [x, y]);
  const results = model.scores.map((p) => ({
    ...p,
    predicted: Number(p[kind] >= threshold),
  }));
  const correct = results.filter((p) => p.predicted === p.label).length;
  const tp = results.filter((p) => p.label === 1 && p.predicted === 1).length;
  const positives = results.filter((p) => p.label === 1).length;
  const called = results.filter((p) => p.predicted === 1).length;
  const metric = (n: number, d: number) =>
    d ? ((100 * n) / d).toFixed(1) + "%" : "—";
  const grid = useMemo(
    () =>
      Array.from({ length: 60 * 36 }, (_, i) =>
        score(classifier, [
          ((i % 60) + 0.5) / 30 - 1,
          1 - (Math.floor(i / 60) + 0.5) / 18,
        ]),
      ),
    [classifier],
  );
  function download() {
    const csv = [
      "seed,noise,x,y,actual,logistic_score,knn_score,model,threshold,predicted,pattern,tree_score,forest_score,svm_score",
      ...results.map((p) =>
        [
          seed,
          noise,
          p.x,
          p.y,
          p.label,
          p.logistic,
          p.neighbors,
          kind,
          threshold,
          p.predicted,
          pattern,
          p.tree,
          p.forest,
          p.svm,
        ].join(","),
      ),
    ].join("\r\n");
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    anchor.download = `modelforge-test-${seed}.csv`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
  }
  const px = (v: number) => 300 + v * 300,
    py = (v: number) => 180 - v * 180;
  function slider(
    label: string,
    val: number,
    set: (v: number) => void,
    min = -1,
    max = 1,
  ) {
    return (
      <label>
        {label}
        <output>{val.toFixed(2)}</output>
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step=".05"
          value={val}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
    );
  }
  return (
    <div>
      <div className={styles.bar}>
        <img alt="" src="/icon.svg" width="40" />
        ModelForge
        <span>
          <Cpu size={16} /> Browser demo
        </span>
      </div>
      <div className={styles.intro}>
        <small>INTERACTIVE LAB　 /　 CLASSIFICATION</small>
        <h1>Train a classifier</h1>
        <p>
          Compare five classifiers trained on the same {model.train.length}{" "}
          training points. Click the plot to predict a new point.
        </p>
      </div>
      <Snapshots
        config={{ seed, noise, kind, pattern, threshold, x, y, extra }}
        restore={(c) => {
          setSeed(c.seed);
          setNoise(c.noise);
          select(c.kind);
          setPattern(c.pattern);
          setThreshold(c.threshold);
          setX(c.x);
          setY(c.y);
          draw(c.extra);
          paint(-1);
        }}
      />
      <div className={styles.layout}>
        <div>
          <section>
            <div className={styles.row}>
              <h2>Decision boundary</h2>
              <span>Seed {seed}</span>
            </div>
            <label>
              Dataset pattern
              <select
                value={pattern}
                onChange={(e) => setPattern(e.target.value)}
              >
                <option value="linear">Straight line</option>
                <option value="circle">Circle</option>
                <option value="xor">Opposite quadrants (XOR)</option>
                <option value="wave">Sine wave</option>
              </select>
            </label>
            <label>
              Classifier
              <select
                value={kind}
                onChange={(e) => select(e.target.value as Algorithm)}
              >
                {algorithms.map((k) => (
                  <option key={k} value={k}>
                    {names[k]}
                  </option>
                ))}
              </select>
            </label>
            <div className={styles.row}>
              {[-1, 0, 1].map((v) => (
                <button
                  key={v}
                  aria-pressed={brush === v}
                  onClick={() => paint(v)}
                >
                  {v < 0 ? "Predict" : "Draw " + v}
                </button>
              ))}
              <button
                disabled={!extra.length}
                onClick={() => draw(extra.slice(0, -1))}
              >
                Undo
              </button>
              <button disabled={!extra.length} onClick={() => draw([])}>
                Clear
              </button>
            </div>
            <p>
              {extra.length}/100 added points · Click to add a labeled point and
              refit. The 50 test points stay separate.
            </p>
            <svg
              viewBox="0 0 600 360"
              role="img"
              aria-label="Two training classes, fitted boundary and prediction point"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                if (brush >= 0 && extra.length < 100)
                  draw([
                    ...extra,
                    {
                      x: (2 * (e.clientX - r.left)) / r.width - 1,
                      y: 1 - (2 * (e.clientY - r.top)) / r.height,
                      label: brush,
                    },
                  ]);
                setX(+((2 * (e.clientX - r.left)) / r.width - 1).toFixed(2));
                setY(+(1 - (2 * (e.clientY - r.top)) / r.height).toFixed(2));
              }}
            >
              <rect width="600" height="360" fill="#f1efff" />
              <path
                fill="#e2f7f3"
                d={grid
                  .map((score, i) =>
                    score >= threshold
                      ? `M${10 * (i % 60)} ${10 * Math.floor(i / 60)}h10v10h-10Z`
                      : "",
                  )
                  .join("")}
              />
              {[1, 2, 3, 4].map((i) => (
                <path
                  key={i}
                  d={`M${120 * i} 0v360 M0 ${72 * i}h600`}
                  stroke="#fff"
                  strokeWidth="2"
                />
              ))}
              {model.train.map(({ x, y, label }, i) => (
                <circle
                  key={i}
                  cx={px(x)}
                  cy={py(y)}
                  r={i >= 200 ? 6 : 4.2}
                  stroke={i >= 200 ? "#182042" : "none"}
                  fill={label ? "#00897e" : "#6554c0"}
                  opacity=".8"
                />
              ))}
              <g
                transform={`translate(${px(x)} ${py(y)})`}
                stroke="#142047"
                strokeWidth="3"
              >
                <circle r="11" fill="white" />
                <path d="M-7 0h14M0 -7v14" />
              </g>
            </svg>
            <div className={styles.row}>
              <b style={{ color: "#6554c0" }}>● Class 0</b>
              <b style={{ color: "#00776e" }}>● Class 1</b>
              <span>Click to predict</span>
            </div>
            {slider("Label noise", noise, setNoise, 0, 3)}
            {slider("Class 1 threshold", threshold, setThreshold, 0.05, 0.95)}
            <button onClick={() => setSeed((s) => s + 1)}>
              <Dices size={17} /> Train on new data
            </button>{" "}
            <button onClick={reset}>Reset experiment</button>
          </section>
          <section>
            <h2>Confusion matrix</h2>
            <p>
              Choose a count to inspect the first matching test point on the
              plot.
            </p>
            <table className={styles.matrix}>
              <thead>
                <tr>
                  <th>Actual</th>
                  <th>Predicted 0</th>
                  <th>Predicted 1</th>
                </tr>
              </thead>
              <tbody>
                {[0, 1].map((actual) => (
                  <tr key={actual}>
                    <th scope="row">Class {actual}</th>
                    {[0, 1].map((predicted) => {
                      const matches = results.filter(
                        (r) => r.label === actual && r.predicted === predicted,
                      );
                      return (
                        <td key={predicted}>
                          <button
                            disabled={!matches.length}
                            aria-label={`Actual ${actual}, predicted ${predicted}, ${matches.length} points`}
                            data-correct={actual === predicted}
                            onClick={() => {
                              const point = matches[0];
                              setX(point.x);
                              setY(point.y);
                              document
                                .querySelector('svg[role="img"]')
                                ?.scrollIntoView({ block: "center" });
                            }}
                          >
                            {matches.length}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              onClick={() =>
                report(
                  names[kind],
                  correct,
                  50,
                  [
                    "Pattern " +
                      pattern +
                      "   /   Seed " +
                      seed +
                      "   /   Noise " +
                      noise +
                      "   /   Threshold " +
                      threshold,
                    model.train.length +
                      " training rows including " +
                      extra.length +
                      " hand-drawn points",
                    "True positives " +
                      tp +
                      "   /   True negatives " +
                      (correct - tp),
                    "False positives " +
                      (called - tp) +
                      "   /   False negatives " +
                      (positives - tp),
                    "Precision " +
                      metric(tp, called) +
                      "   /   Recall " +
                      metric(tp, positives) +
                      "   /   F1 " +
                      metric(2 * tp, positives + called),
                  ],
                  algorithms.map((k) => [
                    names[k],
                    model.scores.filter(
                      (p) => Number(p[k] >= threshold) === p.label,
                    ).length * 2,
                  ]),
                )
              }
            >
              Download PDF report
            </button>{" "}
            <button
              onClick={() =>
                downloadCsv("training-" + seed, [
                  ["x", "y", "label"],
                  ...model.train.map((p) => [p.x, p.y, p.label]),
                ])
              }
            >
              Export training CSV
            </button>{" "}
            <button
              onClick={() =>
                downloadCsv("inputs-" + seed, [
                  ["x", "y"],
                  ...model.test.map((p) => [p.x, p.y]),
                ])
              }
            >
              Export test inputs
            </button>{" "}
            <button
              onClick={() =>
                downloadCsv("evaluation-" + seed, [
                  ["x", "y", "label"],
                  ...model.test.map((p) => [p.x, p.y, p.label]),
                ])
              }
            >
              Export labeled test set
            </button>
            <button onClick={download}>Export test predictions (.csv)</button>
          </section>
          <section>
            <Review
              rows={results.map((p) => ({
                actual: p.label,
                score: p[kind],
                features: [p.x, p.y],
              }))}
              columns={["x", "y"]}
              threshold={threshold}
              inspect={(r) => {
                paint(-1);
                setX(r.features[0]);
                setY(r.features[1]);
                document
                  .querySelector('svg[aria-label^="Two training"]')
                  ?.scrollIntoView({ block: "center" });
              }}
            />
          </section>
          <Arena run={model} kind={kind} t={threshold} />
          <Surface model={classifier} threshold={threshold} />
          <Diagnostics model={model} kind={kind} threshold={threshold} />
          <Explain model={classifier} rows={model.samples} x={x} y={y} />
          <Network rows={model.samples} x={x} y={y} />
          <Advisor />
        </div>
        <div>
          <section>
            <h2>Test accuracy</h2>
            <strong>{correct * 2}%</strong>
            {correct} of 50 held-out points classified correctly.
            <p>
              Class 1 precision <output>{metric(tp, called)}</output>
            </p>
            <p>
              Class 1 recall <output>{metric(tp, positives)}</output>
            </p>
            <p>
              Class 1 F1 <output>{metric(2 * tp, positives + called)}</output>
            </p>
            <details>
              <summary>How to read these scores</summary>
              <p>
                Precision measures how often a class 1 prediction is right.
                Recall measures how many actual class 1 points were found. F1 is
                their harmonic mean. A dash means the score is undefined.
              </p>
            </details>
          </section>
          <Costs
            model={classifier}
            validation={model.validation}
            threshold={threshold}
            apply={setThreshold}
          />
          <section>
            <h2>Model comparison</h2>
            {algorithms.map((k) => (
              <p key={k}>
                {names[k]}
                <output>
                  {model.scores.filter(
                    (p) => Number(p[k] >= threshold) === p.label,
                  ).length * 2}
                  %
                </output>
              </p>
            ))}
            <p>All scores use the same 50 test points and threshold.</p>
          </section>
          <section>
            <h2>Predict a point</h2>
            {slider("Feature X", x, setX)}
            {slider("Feature Y", y, setY)}
            <div className={styles.row}>
              <b>Class {Number(probability >= threshold)}</b>
              <span>{(100 * probability).toFixed(1)}% class 1 score</span>
            </div>
          </section>
          <p>
            <Layers size={16} /> This demo runs entirely in your browser. Use
            the Cloud workspace for CSV uploads or run AutoML in the local
            ModelForge workspace.
          </p>
        </div>
      </div>
    </div>
  );
}
