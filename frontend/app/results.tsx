import { useState } from "react";
import { api, Table, Chart, Code, fmt, Row, Action } from "./ui";
export function Results({
  e,
  act,
  go,
}: {
  e: Row;
  act: Action;
  go: (s: string) => void;
}) {
  const [groups, set] = useState<Row[]>([]);
  return (
    <section>
      <div className="line">
        <h2>{e.name}</h2>
        {e.predictable && (
          <button
            className="primary"
            onClick={() =>
              act(async () => {
                const name = prompt("Register model as", e.name);
                if (name) {
                  await api("models/register", { experiment: e.id, name });
                  go("Models");
                }
              })
            }
          >
            Register model
          </button>
        )}
      </div>
      <p>
        {e.config.task} · {new Date(e.created).toLocaleString()} ·{" "}
        {fmt(e.duration)} s
      </p>
      {e.epochs && (
        <>
          <h3>Loss history · best epoch {e.best_epoch}</h3>
          <Table rows={e.epochs} />
        </>
      )}
      {e.trials.length > 0 && (
        <>
          <h3>Validation leaderboard · {e.metric}</h3>
          <Table rows={e.trials} />
        </>
      )}
      <h3>
        {e.test.length
          ? "Held-out test · " + e.test.length + " rows"
          : "In-sample diagnostics"}
      </h3>
      <div className="grid">
        {Object.entries(e.metrics).map(
          ([k, v]) =>
            typeof v === "number" && (
              <article key={k}>
                {k}
                <strong>{fmt(v)}</strong>
              </article>
            ),
        )}
      </div>
      {e.metrics.importance && (
        <>
          <h3>Permutation importance · change in default score</h3>
          <Chart
            data={Object.entries(e.metrics.importance).map(([x, count]) => ({
              x,
              count,
            }))}
          />
          <button
            onClick={() =>
              act(async () => {
                const column = prompt("Group by column");
                if (column)
                  set(await api("fairness", { experiment: e.id, column }));
              })
            }
          >
            Compare groups
          </button>
          {groups.length > 0 && <Table rows={groups} />}
        </>
      )}
      <details>
        <summary>Model card and evaluation</summary>
        <Code data={e} />
      </details>
    </section>
  );
}
export function Release({
  m,
  act,
  go,
  deployments,
}: {
  m: Row;
  act: Action;
  go: (s: string) => void;
  deployments: Row[];
}) {
  const deploy = (replace = "") =>
    act(async () => {
      await api("deployments", { model: m.id, replace });
      go("Deployments");
    });
  return (
    <section>
      <h2>
        {m.name} · v{m.version}
      </h2>
      <div className="line">
        {m.stage}
        {m.stage === "draft" && (
          <button
            onClick={() => act(() => api("models/" + m.id + "/promote", {}))}
          >
            Approve
          </button>
        )}
        <button
          onClick={() => act(() => api("models/" + m.id + "/export", {}))}
        >
          Export .skops
        </button>
        <button className="primary" onClick={() => deploy()}>
          Deploy
        </button>
        {deployments
          .filter((d) => d.name === m.name && d.model !== m.id)
          .map((d) => (
            <button key={d.id} onClick={() => deploy(d.id)}>
              Replace {d.id.slice(0, 7)}
            </button>
          ))}
      </div>
    </section>
  );
}
export function Endpoint({ d, act }: { d: Row; act: Action }) {
  const [body, set] = useState(""),
    [result, show] = useState<Row>();
  const path = "deployments/" + d.id;
  return (
    <section>
      <h2>{d.name}</h2>
      <code>POST /api/v1/{path}/predict</code>
      <div className="line">
        <button
          onClick={() =>
            act(async () =>
              set(
                JSON.stringify(
                  { rows: (await api(path + "/schema")).example },
                  null,
                  2,
                ),
              ),
            )
          }
        >
          Load example
        </button>
        {d.previous && (
          <button onClick={() => act(() => api(path + "/rollback", {}))}>
            Rollback
          </button>
        )}
        <button
          onClick={() =>
            act(async () => {
              if (confirm("Disable endpoint?"))
                await api(path, undefined, "DELETE");
            })
          }
        >
          Disable
        </button>
      </div>
      <textarea
        value={body}
        placeholder='{"rows":[{}]}'
        onChange={(e) => set(e.target.value)}
      />
      <button
        className="primary"
        onClick={() =>
          act(async () => show(await api(path + "/predict", JSON.parse(body))))
        }
      >
        Predict
      </button>
      {result && <Code data={result} />}
    </section>
  );
}
