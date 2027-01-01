import { useState } from "react";
import { downloadCsv } from "./csv";
export type ScoredRow = { actual: number; score: number; features: number[] };
export function Review({
  rows,
  columns,
  threshold,
  inspect,
}: {
  rows: ScoredRow[];
  columns: string[];
  threshold: number;
  inspect?: (r: ScoredRow) => void;
}) {
  const [filter, choose] = useState("errors"),
    [order, sort] = useState("margin"),
    [page, show] = useState(0);
  const items = rows.map((row, i) => {
    const predicted = Number(row.score >= threshold);
    const outcome =
      predicted === row.actual
        ? "correct"
        : predicted
          ? "false positive"
          : "false negative";
    return {
      ...row,
      number: i + 1,
      predicted,
      outcome,
      distance: Math.abs(row.score - threshold),
    };
  });
  const visible = items.filter(
    (r) =>
      filter === "all" ||
      (filter === "errors" ? r.outcome !== "correct" : filter === r.outcome),
  );
  if (order !== "row")
    visible.sort((a, b) =>
      order === "margin" ? a.distance - b.distance : b.distance - a.distance,
    );
  const pages = Math.max(1, Math.ceil(visible.length / 8)),
    index = Math.min(page, pages - 1);
  return (
    <div>
      <h3>Review predictions</h3>
      <div className="line">
        <label>
          Show rows
          <select
            value={filter}
            onChange={(e) => {
              choose(e.target.value);
              show(0);
            }}
          >
            <option value="errors">All mistakes</option>
            <option value="false positive">False positives</option>
            <option value="false negative">False negatives</option>
            <option value="correct">Correct predictions</option>
            <option value="all">All predictions</option>
          </select>
        </label>
        <label>
          Sort by
          <select
            value={order}
            onChange={(e) => {
              sort(e.target.value);
              show(0);
            }}
          >
            <option value="margin">Nearest threshold</option>
            <option value="far">Farthest from threshold</option>
            <option value="row">Original row</option>
          </select>
        </label>
      </div>
      <p role="status">
        {visible.length} of {rows.length} rows · threshold{" "}
        {threshold.toFixed(2)}
      </p>
      {visible.length > 0 && (
        <>
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Actual</th>
                  <th>Predicted</th>
                  <th>Score</th>
                  <th>Features</th>
                </tr>
              </thead>
              <tbody>
                {visible.slice(index * 8, index * 8 + 8).map((r) => (
                  <tr key={r.number}>
                    <td>
                      {inspect ? (
                        <button
                          type="button"
                          aria-label={"Inspect row " + r.number}
                          onClick={() => inspect(r)}
                        >
                          {r.number} ↗
                        </button>
                      ) : (
                        r.number
                      )}
                    </td>
                    <td>{r.actual}</td>
                    <td>{r.predicted}</td>
                    <td>{r.score.toFixed(4)}</td>
                    <td>
                      <details>
                        <summary>View</summary>
                        {columns.map((c, i) => (
                          <div key={i}>
                            {c} = {r.features[i]}
                          </div>
                        ))}
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="line">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => show(index - 1)}
              >
                Previous rows
              </button>
              {index + 1} / {pages}
              <button
                type="button"
                disabled={index + 1 === pages}
                onClick={() => show(index + 1)}
              >
                Next rows
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() =>
              downloadCsv("review", [
                [
                  "row",
                  ...columns,
                  "actual",
                  "predicted",
                  "score",
                  "threshold",
                  "outcome",
                ],
                ...visible.map((r) => [
                  r.number,
                  ...r.features,
                  r.actual,
                  r.predicted,
                  r.score,
                  threshold,
                  r.outcome,
                ]),
              ])
            }
          >
            Export filtered rows
          </button>
        </>
      )}
    </div>
  );
}
