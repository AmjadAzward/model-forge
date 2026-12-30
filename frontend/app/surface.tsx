import { useMemo, useState } from "react";
import { score, type Model } from "./classifiers";

export default function Surface({
  model,
  threshold,
}: {
  model: Model;
  threshold: number;
}) {
  const [angle, rotate] = useState(32);
  const mesh = useMemo(
    () =>
      Array.from({ length: 25 }, (_, i) =>
        Array.from({ length: 25 }, (_, j) =>
          score(model, [i / 12 - 1, j / 12 - 1]),
        ),
      ),
    [model],
  );
  const c = Math.cos((angle * Math.PI) / 180),
    s = Math.sin((angle * Math.PI) / 180);
  function point(i: number, j: number, z = mesh[i][j]) {
    const x = i - 12,
      y = j - 12;
    return [
      260 + 13 * (c * x - s * y),
      174 + 5 * (s * x + c * y) - 130 * (z - 0.5),
      s * x + c * y,
      z,
    ];
  }
  const faces = [];
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 24; j++) {
      const pts = [
        point(i, j),
        point(i + 1, j),
        point(i + 1, j + 1),
        point(i, j + 1),
      ];
      const high = pts.reduce((a, p) => a + p[3], 0) / 4 >= threshold;
      faces.push({
        depth: pts[0][2],
        shape: (
          <polygon
            key={i * 24 + j}
            points={pts.map((p) => p.slice(0, 2).join(",")).join(" ")}
            stroke="#ffffff75"
            strokeWidth=".7"
            fill={high ? "#008e83" : "#6554c0"}
          />
        ),
      });
    }
  return (
    <section>
      <h2>3D decision surface</h2>
      <p>
        Height shows the class 1 score over X and Y. Teal cells meet the
        threshold. Drag to rotate.
      </p>
      <svg
        viewBox="0 0 520 350"
        style={{ background: "#111c38", touchAction: "pan-y", cursor: "grab" }}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            rotate((a) => (a + 360 + e.movementX) % 360);
        }}
        role="img"
        aria-label="Rotating classifier score surface"
      >
        {faces.sort((a, b) => a.depth - b.depth).map((p) => p.shape)}
        {["X", "Y"].map((v, i) => {
          const [x, y] = point(i ? 12 : 26, i ? 26 : 12, 0);
          return (
            <text key={v} fill="white" x={x} y={y}>
              {v}
            </text>
          );
        })}
      </svg>
      <label>
        Rotation <output>{Math.round(angle)}°</output>
        <input
          aria-label="Rotation"
          type="range"
          min="0"
          max="360"
          value={angle}
          onChange={(e) => rotate(+e.target.value)}
        />
      </label>
    </section>
  );
}
