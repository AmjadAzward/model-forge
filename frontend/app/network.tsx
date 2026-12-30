import { useState, useMemo } from "react";
import type { Sample } from "./classifiers";
function train(rows: Sample[], epochs: number) {
  const w = Array.from({ length: 6 }, (_, i) => [
    Math.cos(i),
    Math.sin(i),
    0.3,
    Math.cos(i * 3),
  ]);
  let bias = 0;
  function forward(x: number, y: number) {
    const h = w.map(([a, b, c]) => Math.tanh(a * x + b * y + c));
    const value =
      1 / (1 + Math.exp(-h.reduce((sum, v, i) => sum + v * w[i][3], bias)));
    return { h, value };
  }
  for (let e = 0; e < epochs; e++)
    for (const {
      x: [x, y],
      y: label,
    } of rows) {
      const { h, value } = forward(x, y);
      const d = 0.04 * (label - value);
      bias += d;
      w.forEach((weights, i) => {
        const delta = d * weights[3] * (1 - h[i] ** 2);
        weights[0] += delta * x;
        weights[1] += delta * y;
        weights[2] += delta;
        weights[3] += d * h[i];
      });
    }
  return { w, forward };
}
export default function Network({
  rows,
  x,
  y,
}: {
  rows: Sample[];
  x: number;
  y: number;
}) {
  const [epochs, set] = useState(20);
  const net = useMemo(() => train(rows, epochs), [rows, epochs]);
  const { h, value } = net.forward(x, y);
  const edge = (weight: number) => ({
    stroke: weight > 0 ? "#119e90" : "#9778eb",
    strokeWidth: Math.min(6, Math.abs(weight) * 2 + 0.3),
  });
  function node(a: number, b: number, v: number) {
    return (
      <g key={a + "-" + b}>
        <circle cx={a} cy={b} r="19" fill={v >= 0 ? "#08796c" : "#6047ad"} />
        <text x={a} y={b + 4} textAnchor="middle" fontSize="11" fill="white">
          {v.toFixed(2)}
        </text>
      </g>
    );
  }
  return (
    <section id="network">
      <h2>Neural network</h2>
      <p>
        A separate 2 → 6 → 1 network learns from the same training points. Move
        the crosshair to see its activations.
      </p>
      <svg
        viewBox="0 0 320 292"
        role="img"
        aria-label="Neural network with learned weights and live activations"
      >
        {net.w.map(([a, b, , out], i) => (
          <g key={i}>
            <line x1={30} y1={100} x2={160} y2={26 + i * 48} {...edge(a)} />
            <line x1={30} y1={192} x2={160} y2={26 + i * 48} {...edge(b)} />
            <line x1={160} y1={26 + i * 48} x2={290} y2={146} {...edge(out)} />
          </g>
        ))}
        {node(30, 100, x)}
        {node(30, 192, y)}
        {h.map((v, i) => node(160, 26 + 48 * i, v))}
        {node(290, 146, value)}
      </svg>
      <label>
        Training epochs <output>{epochs}</output>
        <input
          aria-label="Training epochs"
          type="range"
          min="0"
          max="60"
          step="5"
          value={epochs}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <p>
        Teal weights are positive, purple weights negative. Thicker edges have
        larger magnitudes. Biases are omitted.
      </p>
    </section>
  );
}
