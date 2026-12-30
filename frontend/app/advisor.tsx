import Papa from "papaparse";
import { useState } from "react";
import { fit, score, algorithms, names } from "./classifiers";

export function analyze(csv: string) {
  const parsed = Papa.parse<string[]>(csv, {
    skipEmptyLines: "greedy",
    delimiter: ",",
  });
  const headers = parsed.data.shift() ?? [],
    data = parsed.data;
  if (
    parsed.errors.length ||
    !headers.length ||
    !data.length ||
    headers.length > 17 ||
    data.length > 1000 ||
    data.some((r) => r.length !== headers.length)
  )
    throw Error(
      "Use a rectangular CSV with headers, up to 17 columns and 1,000 rows.",
    );
  const notes: string[] = [];
  const candidates: string[] = [];
  let invalid = false;
  headers.forEach((name, i) => {
    const values = data.map((r) => r[i].trim()),
      unique = new Set(values);
    const missing = values.filter((v) => !v).length;
    if (missing)
      notes.push(
        name +
          " has " +
          missing +
          " blanks. Impute within folds in the local workspace.",
      );
    if (unique.size === 1)
      notes.push(name + " is constant. Consider removing it.");
    if (unique.size === data.length && /id|key|code/i.test(name))
      notes.push(name + " may identify individual records.");
    if (unique.size === 2 && unique.has("0") && unique.has("1"))
      candidates.push(name);
    if (
      missing ||
      values.some((x) => !Number.isFinite(+x) || Math.abs(+x) > 1e10)
    ) {
      invalid = true;
      notes.push(name + " needs numeric values for cloud training.");
    }
  });
  notes.unshift(
    data.length + " rows · " + headers.length + " columns",
    "Possible binary targets — " + (candidates.join(", ") || "none"),
  );
  if (
    !candidates.includes(headers.at(-1)!) ||
    headers.length < 2 ||
    data.length < 40 ||
    new Set(headers).size !== headers.length ||
    headers.some((h) => !h.trim())
  )
    return [
      ...notes,
      "Use unique headers, at least 40 rows, and put your 0/1 target last.",
    ];
  if (invalid) return notes;
  const rows = data.map((r) => ({
    x: r.slice(0, -1).map(Number),
    y: +r.at(-1)!,
  }));
  const minority = Math.min(
    ...[0, 1].map((y) => rows.filter((r) => r.y === y).length),
  );
  if (minority < 0.2 * rows.length)
    notes.push(
      "Class imbalance detected. Compare recall and precision in addition to accuracy.",
    );
  if (minority < 3)
    return [
      ...notes,
      "Collect at least three examples of each class before cross-validation.",
    ];
  const folds = [0, 0];
  const ids = rows.map((r) => folds[r.y]++ % 3);
  const results = algorithms.map((k) => ({ k, correct: 0 }));
  for (let f = 0; f < 3; f++) {
    const train = rows.filter((_, i) => ids[i] !== f),
      test = rows.filter((_, i) => ids[i] === f);
    const means = train[0].x.map(
      (_, i) => train.reduce((s, r) => s + r.x[i], 0) / train.length,
    );
    const sd = means.map(
      (m, i) =>
        Math.sqrt(
          train.reduce((s, r) => s + (r.x[i] - m) ** 2, 0) / train.length,
        ) || 1,
    );
    const scale = (x: number[]) => x.map((v, i) => (v - means[i]) / sd[i]);
    const samples = train.map((r) => ({ x: scale(r.x), y: r.y }));
    for (const result of results) {
      const model = fit(samples, result.k);
      result.correct += test.filter(
        (r) => Number(score(model, scale(r.x)) >= 0.5) === r.y,
      ).length;
    }
  }
  const best = results.sort((a, b) => b.correct - a.correct)[0];
  return [
    ...notes,
    "Try " +
      names[best.k] +
      " for " +
      headers.at(-1) +
      ". It scored " +
      ((100 * best.correct) / rows.length).toFixed(1) +
      "% accuracy across three stratified folds. Use fresh data for final evaluation.",
  ];
}
export default function Advisor() {
  const [notes, set] = useState<string[]>([]);
  return (
    <section>
      <h2>Dataset assistant</h2>
      <p>
        Check a CSV locally for data quality, possible targets and model fit.
        Recommendations use rules and cross-validation. Files stay in this
        browser.
      </p>
      <input
        aria-label="Analyze CSV"
        type="file"
        accept=".csv"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            if (file.size > 230000) throw Error("Choose a CSV under 230 KB");
            set(analyze(await file.text()));
          } catch (err) {
            set([String(err)]);
          }
        }}
      />
      <ul aria-live="polite">
        {notes.map((n, i) => (
          <li key={i}>{n}</li>
        ))}
      </ul>
    </section>
  );
}
