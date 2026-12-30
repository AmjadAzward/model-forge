export type Sample = { x: number[]; y: number };
type Node = {
  value: number;
  split?: { col: number; cut: number; left: Node; right: Node };
};
export type Model =
  { trees: Node[] } | { weights: number[] } | { points: Sample[] };
export const names = {
  logistic: "Logistic regression",
  neighbors: "9 nearest neighbors",
  tree: "Decision tree",
  forest: "Random forest",
  svm: "Linear SVM",
};
export type Algorithm = keyof typeof names;
export const algorithms = Object.keys(names) as Algorithm[];
export function fit(rows: Sample[], kind: Algorithm, seed = 42): Model {
  const n = rows[0].x.length;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  if (kind === "neighbors") return { points: rows };
  if (kind === "svm" || kind === "logistic") {
    const weights = Array(n + 1).fill(0) as number[];
    for (let epoch = 0; epoch < 100; epoch++) {
      const gradient = weights.map(() => 0);
      for (const { x, y } of rows) {
        const z = dot(weights, x),
          label = 2 * y - 1;
        const step =
          kind === "svm" ? (label * z < 1 ? label : 0) : y - sigmoid(z);
        for (let i = 0; i <= n; i++) gradient[i] += step * (i === n ? 1 : x[i]);
      }
      for (let i = 0; i <= n; i++)
        weights[i] +=
          ((gradient[i] / rows.length - (i < n ? 0.01 * weights[i] : 0)) *
            0.6) /
          Math.sqrt(1 + epoch * 0.05);
    }
    return { weights };
  }
  const forest = kind === "forest";
  function grow(data: Sample[], depth: number): Node {
    const total = data.reduce((a, b) => a + b.y, 0),
      size = data.length;
    const node: Node = { value: total / size };
    if (depth >= 6 || size < 6 || total === 0 || total === size) return node;
    let best = Infinity,
      col = -1,
      cut = 0;
    const cols = Array.from({ length: n }, (_, i) => i);
    for (let j = 0; j < (forest ? Math.ceil(Math.sqrt(n)) : n); j++) {
      const k = cols.splice(
        forest ? Math.floor(random() * cols.length) : 0,
        1,
      )[0];
      const sorted = data.slice().sort((a, b) => a.x[k] - b.x[k]);
      let sum = 0;
      for (let i = 1; i < size; i++) {
        sum += sorted[i - 1].y;
        if (i < 3 || size - i < 3 || sorted[i - 1].x[k] === sorted[i].x[k])
          continue;
        const loss =
          sum * (1 - sum / i) +
          (total - sum) * (1 - (total - sum) / (size - i));
        if (loss < best) {
          best = loss;
          col = k;
          cut = (sorted[i - 1].x[k] + sorted[i].x[k]) / 2;
        }
      }
    }
    if (col >= 0)
      node.split = {
        col,
        cut,
        left: grow(
          data.filter((p) => p.x[col] < cut),
          depth + 1,
        ),
        right: grow(
          data.filter((p) => p.x[col] >= cut),
          depth + 1,
        ),
      };
    return node;
  }
  return {
    trees: Array.from({ length: forest ? 21 : 1 }, () =>
      grow(
        forest
          ? rows.map(() => rows[Math.floor(random() * rows.length)])
          : rows,
        0,
      ),
    ),
  };
}
function sigmoid(z: number) {
  return 1 / (1 + Math.exp(-z));
}
function dot(w: number[], x: number[]) {
  return x.reduce((s, v, i) => s + v * w[i], w[x.length]);
}
export function score(model: Model, x: number[]): number {
  if ("weights" in model) return sigmoid(dot(model.weights, x));
  if ("points" in model) {
    const nearest = model.points
      .map((p) => ({
        y: p.y,
        d: x.reduce((s, v, i) => s + (v - p.x[i]) ** 2, 0),
      }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 9);
    return nearest.reduce((s, p) => s + p.y, 0) / nearest.length;
  }
  return (
    model.trees.reduce((s, node) => {
      while (node.split) {
        const { col, cut, left, right } = node.split;
        node = x[col] < cut ? left : right;
      }
      return s + node.value;
    }, 0) / model.trees.length
  );
}
