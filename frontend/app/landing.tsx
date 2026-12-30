"use client";
import { useMemo, useState } from "react";
import { ArrowUpRight, Box, Network, ChartNoAxesCombined } from "lucide-react";
import { fitDemo } from "./demo-model";
import { score, type Algorithm } from "./classifiers";
import css from "./landing.module.css";
export default function Landing() {
  const [kind, set] = useState<Algorithm>("forest");
  const run = useMemo(() => fitDemo(42, 0.6, "circle"), []);
  const correct = run.scores.filter(
    (p) => Number(p[kind] >= 0.5) === p.label,
  ).length;
  const region = Array.from({ length: 2400 }, (_, i) =>
    score(run.models[kind], [
      ((i % 60) + 0.5) / 30 - 1,
      1 - (Math.floor(i / 60) + 0.5) / 20,
    ]) >= 0.5
      ? `M${(i % 60) * 8} ${Math.floor(i / 60) * 8}h8v8h-8Z`
      : "",
  ).join("");
  return (
    <div className={css.home}>
      <div className={css.nav}>
        <img src="/icon.svg" alt="" width={38} />
        ModelForge<a href="/lab">Browser lab</a>
        <a href="/cloud">Cloud workspace ↗</a>
      </div>
      <div className={css.hero}>
        <div>
          <small>MODEL​FORGE　 /　 INTERACTIVE ML</small>
          <h1>
            See how a model <em>learns.</em>
          </h1>
          <p>
            Draw training points, compare five classifiers and see which
            features tip a prediction. Start with a synthetic dataset right in
            your browser.
          </p>
          <a href="/lab" className={css.cta}>
            Open the lab <ArrowUpRight size={19} />
          </a>
        </div>
        <div className={css.plot}>
          <div>
            <b>Circle dataset</b>
            <span>{correct * 2}% test accuracy</span>
          </div>
          <svg
            viewBox="0 0 480 320"
            role="img"
            aria-label="Synthetic data and fitted class regions"
          >
            <rect width="480" height="320" fill="#262957" />
            <path d={region} fill="#115658" />
            {run.train.map((p, i) => (
              <circle
                key={i}
                cx={240 + 240 * p.x}
                cy={160 - 160 * p.y}
                r="3.7"
                fill={p.label ? "#7aecce" : "#bab2ff"}
              />
            ))}
          </svg>
          <div>
            {(["logistic", "tree", "forest"] as const).map((k, i) => (
              <button key={k} aria-pressed={kind === k} onClick={() => set(k)}>
                {["Logistic", "Tree", "Forest"][i]}
              </button>
            ))}
          </div>
          <p>Switch models to compare the same 50 test points.</p>
        </div>
      </div>
      <div className={css.cards}>
        <a href="/lab">
          <Box />
          <h2>Explore in 3D</h2>Rotate a score surface and inspect mistakes.
        </a>
        <a href="/lab#network">
          <Network />
          <h2>Look inside</h2>Watch network activations change with each point.
        </a>
        <a href="/cloud">
          <ChartNoAxesCombined />
          <h2>Train on CSV</h2>Sign in with a workspace key to save models and
          share results.
        </a>
      </div>
    </div>
  );
}
