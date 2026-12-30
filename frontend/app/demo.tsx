"use client";
import { useMemo, useState } from "react";
import { Dices, Layers, Cpu } from "lucide-react";
import { fitDemo } from "./demo-model";
import styles from "./demo.module.css";

export default function Demo() {
  const [seed, setSeed] = useState(42),
    [noise, setNoise] = useState(1),
    [x, setX] = useState(0.35),
    [y, setY] = useState(0.1);
  const model = useMemo(() => fitDemo(seed, noise), [seed, noise]);
  const probability = model.predict(x, y);
  const px = (v: number) => 300 + v * 300,
    py = (v: number) => 180 - v * 180;
  function slider(
    label: string,
    val: number,
    set: (v: number) => void,
    min = -1,
    max = 1,
  ) {
    return (
      <label>
        {label}
        <output>{val.toFixed(2)}</output>
        <input
          type="range"
          min={min}
          max={max}
          step=".05"
          value={val}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
    );
  }
  return (
    <div className={styles.demo}>
      <div className={styles.bar}>
        <img alt="" src="/icon.svg" width="40" />
        ModelForge
        <span>
          <Cpu size={16} /> Browser demo
        </span>
      </div>
      <div className={styles.intro}>
        <small>INTERACTIVE LAB　 /　 CLASSIFICATION</small>
        <h1>Train a classifier</h1>
        <p>
          Change the noise to retrain logistic regression on 200 synthetic
          points. Move the crosshair to predict a new point.
        </p>
      </div>
      <div className={styles.layout}>
        <section>
          <div className={styles.row}>
            <h2>Decision boundary</h2>
            <span>Seed {seed}</span>
          </div>
          <svg
            viewBox="0 0 600 360"
            role="img"
            aria-label="Two training classes, fitted boundary and prediction point"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setX(+((2 * (e.clientX - r.left)) / r.width - 1).toFixed(2));
              setY(+(1 - (2 * (e.clientY - r.top)) / r.height).toFixed(2));
            }}
          >
            <rect width="600" height="360" fill="#f1efff" />
            <polygon
              points={`0,0 600,0 600,${py(model.boundary(1))} 0,${py(model.boundary(-1))}`}
              fill="#e2f7f3"
            />
            {[1, 2, 3, 4].map((i) => (
              <path
                key={i}
                d={`M${120 * i} 0v360 M0 ${72 * i}h600`}
                stroke="#fff"
                strokeWidth="2"
              />
            ))}
            {model.train.map(({ x, y, label }, i) => (
              <circle
                key={i}
                cx={px(x)}
                cy={py(y)}
                r="4.2"
                fill={label ? "#00897e" : "#6554c0"}
                opacity=".8"
              />
            ))}
            <line
              x1="0"
              x2="600"
              y1={py(model.boundary(-1))}
              y2={py(model.boundary(1))}
              stroke="#172042"
              strokeWidth="2.5"
            />
            <g
              transform={`translate(${px(x)} ${py(y)})`}
              stroke="#142047"
              strokeWidth="3"
            >
              <circle r="11" fill="white" />
              <path d="M-7 0h14M0 -7v14" />
            </g>
          </svg>
          <div className={styles.row}>
            <b style={{ color: "#6554c0" }}>● Class 0</b>
            <b style={{ color: "#00776e" }}>● Class 1</b>
            <span>Click to predict</span>
          </div>
          {slider("Label noise", noise, setNoise, 0, 3)}
          <button onClick={() => setSeed((s) => s + 1)}>
            <Dices size={17} /> Train on new data
          </button>
        </section>
        <div>
          <section>
            <h2>Test accuracy</h2>
            <strong>{model.correct * 2}%</strong>
            {model.correct} of 50 held-out points classified correctly.
          </section>
          <section>
            <h2>Predict a point</h2>
            {slider("Feature X", x, setX)}
            {slider("Feature Y", y, setY)}
            <div className={styles.row}>
              <b>Class {Number(probability >= 0.5)}</b>
              <span>
                {(100 * Math.max(probability, 1 - probability)).toFixed(1)}%
                probability
              </span>
            </div>
          </section>
          <p>
            <Layers size={16} /> This demo runs entirely in your browser.
            Dataset uploads, AutoML and deployment require the full ModelForge
            workspace.
          </p>
        </div>
      </div>
    </div>
  );
}
