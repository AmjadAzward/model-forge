import { useState, useEffect } from "react";
import { algorithms, names, type Algorithm } from "./classifiers";
export type Snapshot = {
  pattern: string;
  seed: number;
  noise: number;
  threshold: number;
  kind: Algorithm;
  x: number;
  y: number;
  extra: { x: number; y: number; label: number }[];
};
type Entry = { title: string; config: Snapshot };
const storage = "modelforge.lab.v1";
const between = (x: number, a: number, b: number) =>
  Number.isFinite(x) && x >= a && x <= b;
function valid(c: Snapshot) {
  return (
    c &&
    ["linear", "circle", "xor", "wave"].includes(c.pattern) &&
    algorithms.includes(c.kind) &&
    Number.isSafeInteger(c.seed) &&
    between(c.seed, 0, 4294967295) &&
    between(c.noise, 0, 3) &&
    between(c.threshold, 0.05, 0.95) &&
    between(c.x, -1, 1) &&
    between(c.y, -1, 1) &&
    Array.isArray(c.extra) &&
    c.extra.length <= 100 &&
    c.extra.every(
      (p) =>
        p &&
        between(p.x, -1, 1) &&
        between(p.y, -1, 1) &&
        [0, 1].includes(p.label),
    )
  );
}
function read(): Entry[] {
  const list = JSON.parse(localStorage.getItem(storage) || "[]");
  if (
    !Array.isArray(list) ||
    !list.every((e) => e && typeof e.title === "string" && valid(e.config))
  )
    throw Error("Unreadable saved experiments");
  return list;
}
export default function Snapshots({
  config,
  restore,
}: {
  config: Snapshot;
  restore: (c: Snapshot) => void;
}) {
  const [entries, set] = useState<Entry[]>([]),
    [title, name] = useState(""),
    [status, message] = useState("");
  useEffect(() => {
    try {
      set(read());
    } catch {
      message("Browser storage is unavailable. You can still download a run.");
    }
  }, []);
  function change(remove?: string) {
    try {
      const current = read();
      const trimmed = title.trim();
      if (remove === undefined) {
        if (!trimmed) throw Error("Enter an experiment name");
        if (current.some((e) => e.title === trimmed))
          throw Error("That name is already saved. Choose another name.");
        if (current.length >= 25)
          throw Error("Remove a saved run before adding another.");
      }
      const next =
        remove === undefined
          ? [{ title: trimmed, config }, ...current]
          : current.filter((e) => e.title !== remove);
      localStorage.setItem(storage, JSON.stringify(next));
      set(next);
      name("");
      message(
        remove === undefined
          ? "Saved on this device."
          : "Removed from this device.",
      );
    } catch (e) {
      message(String(e));
    }
  }
  return (
    <details>
      <summary>Experiment library · {entries.length} saved</summary>
      <p>
        Keep up to 25 runs in this browser or download a JSON file to reopen
        elsewhere. Includes drawn points, classifier, threshold and selected
        point.
      </p>
      <form
        className="line"
        onSubmit={(e) => {
          e.preventDefault();
          change();
        }}
      >
        <input
          aria-label="Experiment name"
          maxLength={60}
          required
          value={title}
          onChange={(e) => name(e.target.value)}
          placeholder="Experiment name"
          style={{ maxWidth: 270 }}
        />
        <button>Save experiment</button>
        <a
          href={
            "data:application/json;charset=utf-8," +
            encodeURIComponent(JSON.stringify({ version: 1, config }))
          }
          download={"modelforge-" + config.seed + ".json"}
        >
          Download run
        </a>
      </form>
      <label>
        Open run from JSON
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try {
              if (f.size > 30000) throw Error();
              const run = JSON.parse(await f.text());
              if (run.version !== 1 || !valid(run.config)) throw Error();
              restore(run.config);
              message("Opened " + f.name);
            } catch {
              message("Select a valid ModelForge run JSON file (up to 30 KB).");
            }
          }}
        />
      </label>
      <p role="status">{status}</p>
      {entries.map((e) => (
        <div key={e.title} className="line">
          <b style={{ overflowWrap: "anywhere" }}>{e.title}</b>{" "}
          {names[e.config.kind]} · {e.config.pattern} · seed {e.config.seed}
          <button
            onClick={() => {
              restore(e.config);
              message("Loaded " + e.title);
            }}
          >
            Load
          </button>
          <button
            onClick={() => {
              if (confirm("Remove " + e.title + " from this browser?"))
                change(e.title);
            }}
          >
            Remove
          </button>
        </div>
      ))}
    </details>
  );
}
