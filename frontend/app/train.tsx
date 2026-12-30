"use client";
import { useState, useEffect } from "react";
import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  Background,
  addEdge,
  Controls,
  Position,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { api, Select, Table, Row, Action } from "./ui";
import { Play } from "lucide-react";
const stages = ["Dataset", "Preprocess", "AutoML", "Evaluate"];
export default function Train({
  dataset: d,
  graphs,
  act,
  go,
  visual,
}: {
  dataset: Row;
  graphs: Row[];
  act: Action;
  go: (s: string) => void;
  visual: boolean;
}) {
  const [registry, setRegistry] = useState<Row>({});
  const [preview, setPreview] = useState<Row[]>([]);
  const [c, set] = useState<Row>({
    dataset: d.id,
    target: d.columns.at(-1),
    task: "classification",
    scale: "standard",
    impute: "median",
    encoding: "onehot",
    selection: "none",
    trials: 4,
    seconds: 120,
    folds: 3,
    seed: 42,
    clusters: 3,
    algorithms: [],
    exclude: [],
    search: "tpe",
  });
  const [nodes, setNodes, onNodesChange] = useNodesState(
    stages.map((id, i) => ({
      id,
      position: { x: i * 210, y: 40 },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      data: { label: id },
    })),
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    stages
      .slice(1)
      .map((target, i) => ({ id: target, source: stages[i], target })),
  );
  useEffect(() => {
    act(async () => setRegistry(await api("algorithms")));
  }, []);
  const field = (k: string, items: string[]) => (
    <Select
      key={k}
      label={k}
      value={c[k] || ""}
      items={items}
      change={(v) =>
        set({
          ...c,
          [k]: v,
          ...(k === "task" ? { algorithms: [], metric: "auto" } : {}),
        })
      }
    />
  );
  const supervised = ["classification", "regression"].includes(c.task);
  const choice = (key: string, list: string[]) => (
    <div className="line">
      {list.map((n) => (
        <label className="check" key={n}>
          <input
            type="checkbox"
            checked={c[key].includes(n)}
            onChange={(e) =>
              set({
                ...c,
                [key]: e.target.checked
                  ? supervised || key === "exclude"
                    ? [...c[key], n]
                    : [n]
                  : c[key].filter((x: string) => x !== n),
              })
            }
          />
          {n}
        </label>
      ))}
    </div>
  );
  return (
    <>
      {visual && (
        <section>
          <h2>Training pipeline</h2>
          <div style={{ height: 235 }}>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={(p) =>
                setEdges((es) => addEdge({ ...p, id: p.target }, es))
              }
              fitView
            >
              <Background />
              <Controls />
            </ReactFlow>
          </div>
          <button
            onClick={() =>
              act(async () => {
                const name = prompt("Pipeline name");
                if (name)
                  await api("pipelines", {
                    name,
                    config: c,
                    positions: Object.fromEntries(
                      nodes.map((n) => [n.id, [n.position.x, n.position.y]]),
                    ),
                    edges: edges.map((e) => [e.source, e.target]),
                  });
              })
            }
          >
            Save pipeline
          </button>
          {graphs
            .filter((g) => g.config.dataset === d.id)
            .map((g) => (
              <div className="line" key={g.id}>
                {g.name}
                <button
                  onClick={() => {
                    set(g.config);
                    setNodes(
                      nodes.map((n) => ({
                        ...n,
                        position: {
                          x: g.positions[n.id][0],
                          y: g.positions[n.id][1],
                        },
                      })),
                    );
                    setEdges(
                      g.edges.map(([source, target]: string[]) => ({
                        source,
                        target,
                        id: target,
                      })),
                    );
                  }}
                >
                  Load
                </button>
                <button
                  onClick={() =>
                    act(async () => {
                      await api("pipelines/" + g.id + "/execute", {});
                      go("Jobs");
                    })
                  }
                >
                  Run saved
                </button>
                <button
                  onClick={() =>
                    act(() => api("pipelines/" + g.id, undefined, "DELETE"))
                  }
                >
                  Delete
                </button>
              </div>
            ))}
        </section>
      )}
      <section>
        <h2>Training configuration</h2>
        <div className="grid">
          {field("task", Object.keys(registry))}
          {supervised && field("target", d.columns)}
          {field("impute", ["median", "mean", "most_frequent"])}
          {field("scale", ["standard", "robust", "minmax", "none"])}
          {field("encoding", ["onehot", "ordinal"])}
          {field("selection", ["none", "variance", "pca", "quadratic"])}
          {field("text", ["", ...d.columns])}
          {supervised && field("group", ["", ...d.columns])}
          {supervised &&
            field(
              "metric",
              c.task === "classification"
                ? ["auto", "accuracy", "f1_weighted", "balanced_accuracy"]
                : ["auto", "r2", "neg_mean_absolute_error"],
            )}
          {supervised && field("search", ["tpe", "random"])}
          {[
            ...(supervised
              ? ["trials", "folds"]
              : c.task === "clustering"
                ? ["clusters"]
                : []),
            "seconds",
            "seed",
          ].map((k) => (
            <label key={k}>
              {k}
              <input
                type="number"
                value={c[k]}
                onChange={(e) => set({ ...c, [k]: +e.target.value })}
              />
            </label>
          ))}
        </div>
        {supervised &&
          ["balanced", "chronological"].map((k) => (
            <label className="check" key={k}>
              <input
                type="checkbox"
                checked={!!c[k]}
                onChange={(e) => set({ ...c, [k]: e.target.checked })}
              />
              {k}
            </label>
          ))}
        <h3>Exclude features</h3>
        {choice("exclude", d.columns)}
        <h3>
          Algorithms ·{" "}
          {supervised ? "leave empty for automatic selection" : "select one"}
        </h3>
        {choice("algorithms", registry[c.task] || [])}
        <div className="line">
          <button
            onClick={() =>
              act(async () => setPreview(await api("features/preview", c)))
            }
          >
            Preview features
          </button>
          <button
            className="primary"
            onClick={() =>
              act(async () => {
                await api("automl", c);
                go("Jobs");
              })
            }
          >
            <Play size={15} />
            Start training
          </button>
        </div>
        {preview.length > 0 && <Table rows={preview} />}
      </section>
    </>
  );
}
