import { useState } from "react";
import { Row, Action, api, Select, Table, Chart } from "./ui";
export function Studio({
  deep,
  d,
  act,
  go,
  enabled,
}: {
  deep: boolean;
  d: Row;
  act: Action;
  go: (s: string) => void;
  enabled: boolean;
}) {
  const [c, set] = useState<Row>(
    deep
      ? {
          network: d.classes ? "cnn" : "mlp",
          task: "classification",
          target: d.columns.at(-1),
          epochs: 10,
          hidden: 32,
          lr: 0.001,
          batch: 32,
          patience: 4,
          activation: "ReLU",
          optimizer: "Adam",
          dropout: 0.1,
        }
      : {
          timestamp: d.columns[0],
          target: d.columns.at(-1),
          horizon: 7,
          period: 7,
        },
  );
  const [result, show] = useState<Row>();
  const fields: Row = {
    task: ["classification", "regression"],
    target: d.columns,
    timestamp: d.columns,
    activation: ["ReLU", "GELU", "Tanh", "LeakyReLU", "Sigmoid"],
    optimizer: ["Adam", "AdamW", "SGD", "RMSprop"],
  };
  if (deep && !enabled)
    return (
      <section>
        Install optional CPU training with <code>uv sync --extra deep</code> and
        restart the API.
      </section>
    );
  return (
    <section>
      <h2>
        {deep
          ? d.classes
            ? "Convolutional network · 16 × 16 grayscale"
            : "Multilayer perceptron · CPU"
          : "Regular time series"}
      </h2>
      <p>
        {deep
          ? "Training retains the checkpoint with the lowest validation loss. Use independent rows."
          : "The final horizon is held out for backtesting. Future estimates use all observed rows."}
      </p>
      <div className="grid">
        {Object.keys(c)
          .filter(
            (k) =>
              k !== "network" && !(d.classes && ["target", "task"].includes(k)),
          )
          .map((k) =>
            fields[k] ? (
              <Select
                key={k}
                label={k}
                items={fields[k]}
                value={c[k]}
                change={(v) => set({ ...c, [k]: v })}
              />
            ) : (
              <label key={k}>
                {k}
                <input
                  type="number"
                  step="any"
                  value={c[k]}
                  onChange={(e) => set({ ...c, [k]: +e.target.value })}
                />
              </label>
            ),
          )}
      </div>
      <button
        className="primary"
        onClick={() =>
          act(async () => {
            const r = await api(deep ? "training" : "forecast", {
              ...c,
              dataset: d.id,
            });
            if (deep) go("Jobs");
            else show(r);
          })
        }
      >
        {deep ? "Train network" : "Forecast"}
      </button>
      {result && (
        <>
          <h3>Backtest · {result.frequency}</h3>
          <Table rows={result.backtest} />
          <h3>Ridge forecast</h3>
          <Chart
            data={result.future.map((r: Row) => ({
              x: r.timestamp,
              count: r.ridge,
            }))}
          />
          <Table rows={result.future} />
        </>
      )}
    </section>
  );
}
