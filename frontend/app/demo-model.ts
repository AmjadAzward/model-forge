import {
  fit,
  score,
  algorithms,
  type Algorithm,
  type Model,
} from "./classifiers";
export function fitDemo(
  seed: number,
  noise: number,
  pattern = "linear",
  extra: { x: number; y: number; label: number }[] = [],
) {
  let state = seed;
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const data = Array.from({ length: 350 }, () => {
    const x = random() * 2 - 1,
      y = random() * 2 - 1;
    const signal =
      pattern === "circle"
        ? 2 * (0.63 - x * x - y * y)
        : pattern === "xor"
          ? 3 * x * y
          : pattern === "wave"
            ? y - 0.7 * Math.sin(5 * x)
            : x * 0.72 + y;
    return { x, y, label: Number(signal + (random() - 0.5) * noise > 0) };
  });
  const train = data.slice(0, 200).concat(extra),
    test = data.slice(200, 250),
    validation = data.slice(250);

  const samples = train.map((p) => ({ x: [p.x, p.y], y: p.label }));
  const models = Object.fromEntries(
    algorithms.map((k) => [k, fit(samples, k, seed)]),
  ) as Record<Algorithm, Model>;
  const scores = test.map((p) => ({
    ...p,
    ...(Object.fromEntries(
      algorithms.map((k) => [k, score(models[k], [p.x, p.y])]),
    ) as Record<Algorithm, number>),
  }));
  return { seed, train, test, validation, samples, scores, models };
}
