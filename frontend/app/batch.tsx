import { useState } from "react";
import { Review } from "./review";
import { batchRows, evaluationRows, downloadCsv } from "./csv";
type Result = { prediction: number; score: number };
export default function Batch({
  columns,
  predict,
}: {
  columns: string[];
  predict: (rows: number[][]) => Promise<Result[]>;
}) {
  const [evaluate, toggle] = useState(false),
    [actual, labels] = useState<number[]>([]),
    [threshold, adjust] = useState(0.5);
  const [data, set] = useState<number[][]>([]),
    [results, show] = useState<Result[]>([]),
    [status, message] = useState(""),
    [busy, wait] = useState(false);
  return (
    <section>
      <h3>Batch predictions</h3>
      <p>
        Choose a CSV with 1–500 numeric rows and these headers in any order.
        {evaluate
          ? "Add one extra column of known 0/1 labels. These stay in your browser."
          : "Omit the training target."}
      </p>
      <label>
        Batch mode
        <select
          disabled={busy}
          value={evaluate ? "evaluate" : "predict"}
          onChange={(e) => {
            toggle(e.target.value === "evaluate");
            labels([]);
            set([]);
            show([]);
            adjust(0.5);
            message("");
          }}
        >
          <option value="predict">Predict new rows</option>
          <option value="evaluate">Evaluate labeled rows</option>
        </select>
      </label>
      <code>{columns.join(", ")}</code>
      <div>
        <button
          type="button"
          onClick={() =>
            downloadCsv("input-template", [
              evaluate
                ? [
                    ...columns,
                    Array.from({ length: columns.length + 1 }, (_, i) =>
                      i ? "actual_" + i : "actual",
                    ).find((k) => !columns.includes(k))!,
                  ]
                : columns,
            ])
          }
        >
          Download input template
        </button>
      </div>
      <label>
        Prediction CSV
        <input
          key={String(evaluate)}
          type="file"
          accept=".csv"
          disabled={busy}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            set([]);
            show([]);
            message("");
            if (!f) return;
            wait(true);
            try {
              if (f.size > 200000) throw Error("Choose a CSV under 200 KB");
              const csv = await f.text();
              const { rows, labels: truth } = evaluate
                ? evaluationRows(csv, columns)
                : { rows: batchRows(csv, columns), labels: [] };
              labels(truth);
              adjust(0.5);
              set(rows);
              message(
                rows.length +
                  " rows ready. Only the numeric values are sent when you click Run batch.",
              );
            } catch (err) {
              message(String(err));
            } finally {
              wait(false);
            }
          }}
        />
      </label>
      <button
        type="button"
        disabled={!data.length || busy}
        onClick={async () => {
          wait(true);
          message("Scoring…");
          show([]);
          try {
            const r = await predict(data);
            show(r);
            message(
              evaluate
                ? "Scored " + r.length + " labeled rows"
                : r.length +
                    " predictions · " +
                    r.filter((x) => x.prediction === 1).length +
                    " in class 1",
            );
          } catch (err) {
            message(String(err));
          } finally {
            wait(false);
          }
        }}
      >
        Run batch
      </button>
      <p role="status">{status}</p>
      {results.length > 0 && (
        <>
          {evaluate ? (
            <Evaluation
              rows={results.map((r, i) => ({
                score: r.score,
                actual: actual[i],
                features: data[i],
              }))}
              columns={columns}
              threshold={threshold}
              adjust={adjust}
            />
          ) : (
            <>
              <div style={{ overflowX: "auto" }}>
                <table>
                  <thead>
                    <tr>
                      <th>Row</th>
                      <th>Class</th>
                      <th>Class 1 score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.slice(0, 10).map((r, i) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td>{r.prediction}</td>
                        <td>{r.score.toFixed(4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadCsv("predictions", [
                    [...columns, "predicted_class", "class_1_score"],
                    ...results.map((r, i) => [
                      ...data[i],
                      r.prediction,
                      r.score,
                    ]),
                  ])
                }
              >
                Download all predictions
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}

function Evaluation({
  rows,
  columns,
  threshold,
  adjust,
}: {
  rows: { score: number; actual: number; features: number[] }[];
  columns: string[];
  threshold: number;
  adjust: (t: number) => void;
}) {
  const fp = rows.filter((r) => r.actual === 0 && r.score >= threshold).length;
  const fn = rows.filter((r) => r.actual === 1 && r.score < threshold).length;
  const tp = rows.filter((r) => r.actual === 1 && r.score >= threshold).length;
  const percent = (n: number, d: number) =>
    d ? ((100 * n) / d).toFixed(1) + "%" : "—";
  return (
    <div>
      <h3>Evaluation on uploaded rows</h3>
      <label>
        Review threshold · {threshold.toFixed(2)}
        <input
          aria-label="Review threshold"
          type="range"
          min=".05"
          max=".95"
          step=".05"
          value={threshold}
          onChange={(e) => adjust(+e.target.value)}
        />
      </label>
      <p>
        This threshold only changes this review. Use unseen examples to estimate
        performance.
      </p>
      <p>
        Accuracy {percent(rows.length - fp - fn, rows.length)} · Precision{" "}
        {percent(tp, tp + fp)} · Recall {percent(tp, tp + fn)} · F1{" "}
        {percent(2 * tp, 2 * tp + fp + fn)}
      </p>
      <p>
        {fp} false positives · {fn} false negatives
      </p>
      <Review rows={rows} columns={columns} threshold={threshold} />
    </div>
  );
}
