export function fitDemo(seed: number, noise: number) {
  let state = seed;
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const data = Array.from({ length: 250 }, () => {
    const x = random() * 2 - 1,
      y = random() * 2 - 1;
    return { x, y, label: Number(x * 0.72 + y + (random() - 0.5) * noise > 0) };
  });
  const train = data.slice(0, 200),
    test = data.slice(200);
  let a = 0,
    b = 0,
    c = 0;
  const predict = (x: number, y: number) =>
    1 / (1 + Math.exp(-(a * x + b * y + c)));
  for (let epoch = 0; epoch < 160; epoch++) {
    let dx = 0,
      dy = 0,
      dc = 0;
    for (const { x, y, label } of train) {
      const error = label - predict(x, y);
      dx += error * x;
      dy += error * y;
      dc += error;
    }
    a += dx / train.length;
    b += dy / train.length;
    c += dc / train.length;
  }
  const neighbors = (x: number, y: number) => {
    const nearest = train
      .map((p) => ({
        distance: (x - p.x) ** 2 + (y - p.y) ** 2,
        label: p.label,
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 9);
    return nearest.reduce((sum, p) => sum + p.label, 0) / nearest.length;
  };
  const scores = test.map((p) => ({
    ...p,
    logistic: predict(p.x, p.y),
    neighbors: neighbors(p.x, p.y),
  }));
  return {
    train,
    scores,
    predict,
    neighbors,
    boundary: (x: number, threshold: number) =>
      (Math.log(threshold / (1 - threshold)) - a * x - c) / b,
  };
}
