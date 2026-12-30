"use client";
import Theme from "./theme";
import { useEffect, useState, useRef } from "react";
import {
  LayoutDashboard,
  Folder,
  Database,
  Workflow,
  FlaskConical,
  Boxes,
  Activity,
  Cloud,
  Settings,
  Play,
  Plus,
  Cpu,
  Layers,
} from "lucide-react";
import { api, url, Code, Table, Row, fmt } from "./ui";
import Data from "./data";
import { Studio } from "./studios";
import Train from "./train";
import { Results, Release, Endpoint } from "./results";
const tabs = {
  Dashboard: LayoutDashboard,
  Projects: Folder,
  Datasets: Database,
  AutoML: Play,
  Pipelines: Workflow,
  Forecasting: Activity,
  Neural: Cpu,
  Jobs: Layers,
  Experiments: FlaskConical,
  Models: Boxes,
  Deployments: Cloud,
  Monitoring: Activity,
  Settings: Settings,
};
const collections = [
  "datasets",
  "jobs",
  "experiments",
  "models",
  "deployments",
  "monitoring",
  "pipelines",
];
export default function Workbench() {
  const [tab, select] = useState("Dashboard"),
    [projects, setProjects] = useState<Row[]>([]),
    [pid, project] = useState(""),
    [did, choose] = useState(""),
    [store, set] = useState<Record<string, Row[]>>({}),
    [err, error] = useState(""),
    [system, sys] = useState<Row>(),
    [search, filter] = useState(""),
    [busy, pending] = useState(false);
  const {
    datasets = [],
    jobs = [],
    experiments = [],
    models = [],
    deployments = [],
    monitoring = [],
    pipelines = [],
  } = store;
  const p = projects.find((x) => x.id === pid) || projects[0],
    d = datasets.find((x) => x.id === did) || datasets[0];
  const active = jobs.filter((j) => ["queued", "running"].includes(j.status));
  function route() {
    select(
      Object.keys(tabs).find(
        (t) => location.pathname === "/" + t.toLowerCase(),
      ) || "Dashboard",
    );
  }
  function go(name: string) {
    history.pushState(null, "", "/" + name.toLowerCase());
    select(name);
    error("");
  }
  const selected = useRef(pid);
  selected.current = pid;
  async function refresh() {
    const ps: Row[] = await api("projects");
    setProjects(ps);
    const id = ps.find((x) => x.id === selected.current)?.id || ps[0]?.id;
    const entries = await Promise.all(
      collections.map(async (k) => [
        k,
        id ? await api(k + "?project=" + id) : [],
      ]),
    );
    if (
      selected.current &&
      ps.some((x) => x.id === selected.current) &&
      selected.current !== id
    )
      return;
    set(Object.fromEntries(entries));
    sys(await api("system"));
  }
  async function act(fn: () => Promise<unknown>) {
    pending(true);
    error("");
    try {
      await fn();
      await refresh();
    } catch (e) {
      error(String(e));
    } finally {
      pending(false);
    }
  }
  useEffect(() => {
    route();
    addEventListener("popstate", route);
    return () => removeEventListener("popstate", route);
  }, []);
  useEffect(() => {
    refresh().catch((e) => error(String(e)));
  }, [pid]);
  useEffect(() => {
    if (active.length) {
      const timer = setTimeout(
        () => refresh().catch((e) => error(String(e))),
        2000,
      );
      return () => clearTimeout(timer);
    }
  }, [store]);
  function create() {
    const name = prompt("Project name");
    if (name)
      act(async () => {
        const row = await api("projects", { name });
        project(row.id);
        go("Datasets");
      });
  }
  const sample = () =>
    act(async () => {
      const id =
        p?.id ||
        (await api("projects", { name: "Synthetic classification" })).id;
      const ds = await api("projects/" + id + "/sample", {});
      project(id);
      choose(ds.id);
      go("Datasets");
    });
  const upload = (files: FileList | null) =>
    act(async () => {
      for (const file of Array.from(files || [])) {
        const data = new FormData();
        data.append("file", file);
        data.append("project", p.id);
        choose(
          (
            await api(
              file.name.toLowerCase().endsWith(".zip")
                ? "datasets/images"
                : "datasets/upload",
              data,
            )
          ).id,
        );
      }
    });
  const calls = monitoring.filter((m) => m.deployment);
  const metrics = {
    Datasets: datasets.length,
    Experiments: experiments.length,
    Models: models.length,
    Deployments: deployments.length,
    Jobs: jobs.length,
    Monitoring: calls.length,
  };
  return (
    <>
      <aside>
        <div className="brand">
          <img src="/icon.svg" width={33} alt="" />
          ModelForge
        </div>
        <small>WORKSPACE</small>
        <select
          aria-label="Project"
          value={p?.id || ""}
          onChange={(e) => {
            project(e.target.value);
            set({});
            choose("");
          }}
        >
          {projects.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <nav>
          {Object.entries(tabs).map(([name, Icon]) => (
            <button
              key={name}
              className={tab === name ? "current" : ""}
              onClick={() => go(name)}
            >
              <Icon size={17} />
              {name}
            </button>
          ))}
        </nav>
        <a href={url.replace("/api/v1", "/docs")} target="_blank">
          API playground ↗
        </a>
      </aside>
      <main>
        <header>
          <Theme />
          <span>
            {p?.name || "Local workspace"}　 /　 {tab}
          </span>
          <span>
            <Cpu size={15} />{" "}
            {busy
              ? "Syncing…"
              : system
                ? "CPU · " + system.available_mb + " MB free"
                : "Connecting"}
          </span>
        </header>
        <div className="content">
          <div className="line">
            <h1>{tab}</h1>
            <button onClick={create}>
              <Plus size={16} />
              New project
            </button>
          </div>
          {err && <section role="alert">{err}</section>}
          {tab === "Dashboard" && (
            <>
              <section className="hero">
                <small>MODELFORGE　/　LOCAL WORKSPACE</small>
                <h2>From raw data to intelligent models.</h2>
                <div className="line">
                  <button onClick={sample}>Try synthetic data</button>
                  {p && (
                    <button onClick={() => go("Datasets")}>
                      Explore datasets →
                    </button>
                  )}
                </div>
              </section>
              <div className="grid">
                {Object.entries(metrics).map(([k, v]) => (
                  <article
                    key={k}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (["Enter", " "].includes(e.key)) {
                        e.preventDefault();
                        go(k);
                      }
                    }}
                    onClick={() => go(k)}
                  >
                    {k === "Monitoring" ? "API requests" : k}
                    <strong>{v}</strong>
                    {k === "Jobs" && (
                      <small>
                        {active.length} active ·{" "}
                        {jobs.filter((j) => j.status === "failed").length}{" "}
                        failed
                      </small>
                    )}
                    {k === "Monitoring" && calls.length > 0 && (
                      <small>
                        {Math.round(
                          calls.reduce((sum, c) => sum + c.latency_ms, 0) /
                            calls.length,
                        )}{" "}
                        ms mean
                      </small>
                    )}
                  </article>
                ))}
              </div>
              <section>
                <h2>Recent experiments</h2>
                <Table
                  rows={experiments.slice(0, 5).map((e) => ({
                    algorithm: e.name,
                    task: e.config.task,
                    evaluation:
                      e.metrics.accuracy != null
                        ? "Accuracy " + fmt(e.metrics.accuracy)
                        : e.metrics.mae != null
                          ? "MAE " + fmt(e.metrics.mae)
                          : e.metrics.silhouette != null
                            ? "Silhouette " + fmt(e.metrics.silhouette)
                            : "—",
                    seconds: e.duration,
                    created: new Date(e.created).toLocaleString(),
                  }))}
                />
              </section>
            </>
          )}
          {tab === "Projects" && (
            <>
              <input
                placeholder="Search projects"
                onChange={(e) => filter(e.target.value)}
              />
              {projects
                .filter((x) =>
                  x.name.toLowerCase().includes(search.toLowerCase()),
                )
                .map((x) => (
                  <section key={x.id}>
                    <h2>{x.name}</h2>
                    <div className="line">
                      <button
                        onClick={() => {
                          project(x.id);
                          go("Dashboard");
                        }}
                      >
                        Open
                      </button>
                      <button
                        onClick={() =>
                          act(async () => {
                            const name = prompt("Rename", x.name);
                            if (name)
                              await api("projects/" + x.id, { name }, "PATCH");
                          })
                        }
                      >
                        Rename
                      </button>
                      <button
                        onClick={() =>
                          act(() =>
                            api("projects", {
                              name: x.name + " copy",
                              description: x.description,
                              task: x.task,
                            }),
                          )
                        }
                      >
                        Duplicate settings
                      </button>
                      <button
                        onClick={() =>
                          act(() =>
                            api(
                              "projects/" + x.id,
                              { name: x.name, archived: !x.archived },
                              "PATCH",
                            ),
                          )
                        }
                      >
                        {x.archived ? "Restore" : "Archive"}
                      </button>
                      <button
                        onClick={() =>
                          act(async () => {
                            if (
                              confirm("Delete project and all its artifacts?")
                            )
                              await api(
                                "projects/" + x.id,
                                undefined,
                                "DELETE",
                              );
                          })
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </section>
                ))}
            </>
          )}
          {tab === "Datasets" && p && (
            <section className="line">
              <label
                className="drop"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  upload(e.dataTransfer.files);
                }}
              >
                Drop or choose tables or class-folder ZIPs · 8 MiB each
                <input
                  type="file"
                  multiple
                  onChange={(e) => upload(e.target.files)}
                />
              </label>
              <button onClick={sample}>Try synthetic data</button>
            </section>
          )}
          {[
            "Datasets",
            "AutoML",
            "Pipelines",
            "Forecasting",
            "Neural",
          ].includes(tab) &&
            (d ? (
              <>
                <label>
                  Dataset
                  <select value={d.id} onChange={(e) => choose(e.target.value)}>
                    {datasets.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name} · v{x.version}
                      </option>
                    ))}
                  </select>
                </label>
                {["Neural", "Forecasting"].includes(tab) ? (
                  <Studio
                    key={d.id + tab}
                    deep={tab === "Neural"}
                    enabled={!!system?.deep}
                    {...{ d, act, go }}
                  />
                ) : tab === "Datasets" ? (
                  <Data key={d.id} d={d} act={act} go={go} />
                ) : (
                  <Train
                    key={d.id}
                    dataset={d}
                    act={act}
                    go={go}
                    graphs={pipelines}
                    visual={tab === "Pipelines"}
                  />
                )}
              </>
            ) : (
              <button onClick={sample}>Start with synthetic data</button>
            ))}
          {["Dashboard", "Jobs"].includes(tab) && (
            <section>
              <h2>Training jobs · {active.length} active</h2>
              {!jobs.length && <p>Start a run from AutoML.</p>}
              {jobs.slice(0, tab === "Jobs" ? 100 : 3).map((j) => (
                <div key={j.id}>
                  <div className="line">
                    <b>{j.config.task}</b>
                    {j.status} ·{" "}
                    {j.epochs
                      ? j.epochs.length + " epochs"
                      : j.trials.length + " trials"}{" "}
                    {j.experiment ? (
                      <button onClick={() => go("Experiments")}>
                        View results
                      </button>
                    ) : (
                      <button
                        onClick={() =>
                          act(() =>
                            api(
                              "jobs/" +
                                j.id +
                                (active.includes(j) ? "/cancel" : "/retry"),
                              {},
                            ),
                          )
                        }
                      >
                        {active.includes(j) ? "Cancel" : "Retry"}
                      </button>
                    )}
                  </div>
                  {j.error && <p>{j.error}</p>}
                  {tab === "Jobs" && <Table rows={j.epochs || j.trials} />}
                </div>
              ))}
            </section>
          )}
          {tab === "Experiments" &&
            experiments.map((e) => <Results key={e.id} {...{ e, act, go }} />)}
          {tab === "Models" &&
            models.map((m) => (
              <Release key={m.id} {...{ m, act, go, deployments }} />
            ))}
          {tab === "Deployments" &&
            deployments.map((d) => (
              <Endpoint key={d.id + d.model} {...{ d, act }} />
            ))}
          {["Experiments", "Models", "Deployments"].includes(tab) &&
            !store[tab.toLowerCase()]?.length && (
              <section>
                No {tab.toLowerCase()} yet. Train a model, register it from
                Experiments and deploy from Models.
              </section>
            )}
          {tab === "Monitoring" && (
            <>
              <section>
                <h2>Inference · {calls.length} requests</h2>
                <p>
                  {calls.filter((x) => !x.success).length} failed ·{" "}
                  {fmt(
                    calls.reduce((a, b) => a + b.latency_ms, 0) /
                      (calls.length || 1),
                  )}{" "}
                  ms mean
                </p>
                <Table rows={calls} />
              </section>
              {d && (
                <section>
                  <h2>Drift against {d.name}</h2>
                  {datasets.map((x) => (
                    <button
                      key={x.id}
                      onClick={() =>
                        act(() =>
                          api("monitoring/drift", {
                            reference: d.id,
                            current: x.id,
                          }),
                        )
                      }
                    >
                      Compare v{x.version} {x.name}
                    </button>
                  ))}
                  {monitoring
                    .filter((x) => x.report)
                    .map((x) => (
                      <Table key={x.id} rows={x.report} />
                    ))}
                </section>
              )}
            </>
          )}
          {tab === "Settings" && (
            <section>
              <label>
                Workspace API key
                <input
                  type="password"
                  onChange={(e) => (sessionStorage.keyValue = e.target.value)}
                />
              </label>
              <button onClick={() => act(async () => {})}>Reconnect</button>
              <Code data={system} />
            </section>
          )}
        </div>
      </main>
    </>
  );
}
