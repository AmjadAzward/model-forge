import { useState, useEffect } from "react";
import { api, Table, Chart, Select, Code, Row, Action } from "./ui";
export default function Data({
  d,
  act,
  go,
}: {
  d: Row;
  act: Action;
  go: (s: string) => void;
}) {
  const [offset, page] = useState(0),
    [rows, show] = useState<Row[]>([]),
    [report, load] = useState<Row>(),
    [column, choose] = useState(d.columns[0]);
  const base = "datasets/" + d.id;
  useEffect(() => void act(async () => load(await api(base + "/profile"))), []);
  useEffect(
    () => void act(async () => show(await api(base + "/preview?offset=" + offset))),
    [offset],
  );
  const stat = report?.columns.find((x: Row) => x.column === column);
  return (
    <>
      <section>
        <div className="line">
          <h2>
            {d.name} · v{d.version}
          </h2>
          <button onClick={() => act(() => api(base + "/export"))}>
            Export Parquet
          </button>
          <button
            onClick={() =>
              act(async () => {
                if (confirm("Delete this dataset?"))
                  await api(base, undefined, "DELETE");
              })
            }
          >
            Delete
          </button>
          <button className="primary" onClick={() => go("AutoML")}>
            Configure AutoML →
          </button>
        </div>
        <p>
          {d.rows} rows · {d.columns.length} columns · {report?.duplicates}{" "}
          duplicate rows · {d.size} bytes{" "}
          {d.duplicate_of && " · Duplicate dataset"}
        </p>
        <Table rows={rows} />
        <div className="line">
          <button disabled={!offset} onClick={() => page(offset - 20)}>
            Previous
          </button>
          {offset + 1} – {offset + rows.length}
          <button
            disabled={offset + 20 >= d.rows}
            onClick={() => page(offset + 20)}
          >
            Next
          </button>
        </div>
      </section>
      {report && stat && (
        <section>
          <div className="line">
            <h2>Data profile</h2>
            <a
              download="profile.json"
              href={
                "data:application/json," +
                encodeURIComponent(JSON.stringify(report))
              }
            >
              Download report
            </a>
          </div>
          {report.warnings.map((s: string) => (
            <p key={s}>{s}</p>
          ))}
          <Select
            label="Distribution"
            value={column}
            items={d.columns}
            change={choose}
          />
          <Chart
            data={
              stat.histogram ||
              Object.entries(stat.top).map(([x, count]) => ({ x, count }))
            }
          />
          <Table
            rows={report.columns.map(({ histogram, top, ...r }: Row) => r)}
          />
          <details>
            <summary>Correlation matrix</summary>
            <Code data={report.correlations} />
          </details>
        </section>
      )}
    </>
  );
}
