import { useState } from "react";
import { batchRows, downloadCsv } from "./csv";
type Result = { prediction: number; score: number };
export default function Batch({
  columns,
  predict,
}: {
  columns: string[];
  predict: (rows: number[][]) => Promise<Result[]>;
}) {
  const [data, set] = useState<number[][]>([]),
    [results, show] = useState<Result[]>([]),
    [status, message] = useState(""),
    [busy, wait] = useState(false);
  return (
    <section>
      <h3>Batch predictions</h3>
      <p>
        Choose a CSV with 1–500 numeric rows and these headers in any order.
        Omit the training target.
      </p>
      <code>{columns.join(", ")}</code>
      <div>
        <button
          type="button"
          onClick={() => downloadCsv("input-template", [columns])}
        >
          Download input template
        </button>
      </div>
      <label>
        Prediction CSV
        <input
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
              const rows = batchRows(await f.text(), columns);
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
              r.length +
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
                ...results.map((r, i) => [...data[i], r.prediction, r.score]),
              ])
            }
          >
            Download all predictions
          </button>
        </>
      )}
    </section>
  );
}
