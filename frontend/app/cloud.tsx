import Batch from "./batch";
import { report } from "./report";
import Members from "./members";
import { useState } from "react";
import { algorithms, names, type Algorithm } from "./classifiers";
type Summary = {
  id: string;
  columns: string[];
  algorithm: Algorithm;
  correct: number;
  total: number;
};
export default function Cloud() {
  const [link, setLink] = useState("");
  const [key, setKey] = useState(""),
    [ids, setIds] = useState<string[]>([]),
    [active, setActive] = useState<Summary>(),
    [result, show] = useState(""),
    [error, message] = useState(""),
    [busy, setBusy] = useState(false);
  async function call(body?: object) {
    const r = await fetch("/api/cloud", {
      method: body ? "POST" : "GET",
      headers: { "x-api-key": key.trim(), "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await r.json();
    if (!r.ok) throw Error(data.error);
    return data;
  }
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setLink("");
    message("");
    show("");
    try {
      await fn();
    } catch (e) {
      message(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <h2>Private cloud workspace</h2>
      <p>
        Upload 40–1,000 rows of numeric CSV data with headers, up to 16 features
        and a final binary target (0 or 1). Use non-sensitive samples. The
        private model persists until deleted. Nearest neighbors stores scaled
        training examples.
      </p>
      <fieldset disabled={busy} style={{ border: 0, padding: 0, minWidth: 0 }}>
        <label>
          Workspace key · owner or member
          <input
            type="password"
            autoComplete="off"
            value={key}
            onChange={(e) => {
              setKey(e.target.value);
              setLink("");
              setActive(undefined);
              setIds([]);
              show("");
            }}
          />
        </label>
        <button onClick={() => run(async () => setIds(await call()))}>
          Load saved models
        </button>
        <Members key={key} credential={key} />
        {ids.length > 0 && (
          <label>
            Saved model
            <select
              value={active?.id || ""}
              onChange={(e) => {
                const id = e.target.value;
                if (id) run(async () => setActive(await call({ id })));
              }}
            >
              <option value="">Select a model</option>
              {ids.map((id) => (
                <option key={id}>{id}</option>
              ))}
            </select>
          </label>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            run(async () => {
              const file = data.get("file") as File;
              if (file.size > 230000) throw Error("Choose a CSV under 230 KB");
              const model = await call({
                csv: await file.text(),
                algorithm: data.get("algorithm"),
              });
              setActive(model);
              setIds(await call());
            });
          }}
        >
          <label>
            Training CSV
            <input required type="file" name="file" accept=".csv" />
          </label>
          <label>
            Algorithm
            <select name="algorithm">
              {algorithms.map((k) => (
                <option key={k} value={k}>
                  {names[k]}
                </option>
              ))}
            </select>
          </label>
          <button>Train and save</button>
        </form>
        {active && (
          <form
            key={active.id}
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              run(async () => {
                const p = await call({
                  id: active.id,
                  values: active.columns.map((_, i) =>
                    Number(data.get(String(i))),
                  ),
                });
                show(
                  "Class " +
                    p.prediction +
                    " · class 1 score " +
                    p.score.toFixed(4),
                );
              });
            }}
          >
            <h3>
              {names[active.algorithm]} · {active.correct}/{active.total}{" "}
              held-out rows correct
            </h3>
            <code>{active.id}</code>
            {active.columns.map((k, i) => (
              <label key={k}>
                {k}
                <input required name={String(i)} type="number" step="any" />
              </label>
            ))}
            <button>Predict</button>{" "}
            <button
              type="button"
              onClick={() =>
                report(names[active.algorithm], active.correct, active.total, [
                  "Model " + active.id,
                  active.columns.length + " numeric features",
                  "Seeded 80/20 split   /   Threshold 0.5",
                ])
              }
            >
              Download PDF report
            </button>
            <details>
              <summary>Share evaluation</summary>
              <p>
                Anyone with this link can view the algorithm, feature count and
                test results. Training rows and model weights remain private.
                Publishing again reuses the link.
              </p>
              <button
                type="button"
                onClick={() =>
                  run(async () =>
                    setLink(
                      (await call({ id: active.id, action: "publish" })).url,
                    ),
                  )
                }
              >
                Publish results
              </button>
              <button
                type="button"
                onClick={() =>
                  run(async () => {
                    await call({ id: active.id, action: "unpublish" });
                    show("Results unpublished");
                  })
                }
              >
                Unpublish
              </button>
              {link && (
                <p style={{ overflowWrap: "anywhere" }}>
                  <a href={link} target="_blank" rel="noreferrer">
                    {location.origin + link}
                  </a>
                </p>
              )}
            </details>{" "}
            <button
              type="button"
              onClick={() => {
                if (confirm("Delete this cloud model permanently?"))
                  run(async () => {
                    await call({ id: active.id, action: "delete" });
                    setIds(ids.filter((x) => x !== active.id));
                    setActive(undefined);
                  });
              }}
            >
              Delete model
            </button>
          </form>
        )}
        {active && (
          <Batch
            key={active.id}
            columns={active.columns}
            predict={async (rows) =>
              (await call({ id: active.id, rows })).results
            }
          />
        )}
      </fieldset>
      <p role="status">{busy ? "Working…" : error || result}</p>
    </section>
  );
}
