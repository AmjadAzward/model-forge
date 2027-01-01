import { scope } from "../../accounts";
import { get, put, del, list } from "@vercel/blob";
import { createHash, randomUUID } from "node:crypto";
import Papa from "papaparse";
import { fit, score, algorithms, type Model } from "../../classifiers";

const fail = (error: string, status = 422) =>
  Response.json({ error }, { status });

export async function GET(req: Request) {
  const prefix = await scope(req);
  if (!prefix) return fail("Enter an active workspace key", 401);
  const result = await list({ prefix, limit: 1000 });
  return Response.json(
    result.blobs.map((b) => b.pathname.slice(prefix.length, -5)).reverse(),
  );
}
export async function POST(req: Request) {
  const prefix = await scope(req);
  if (!prefix) return fail("Enter an active workspace key", 401);
  const raw = await req.text();
  if (raw.length > 250000) return fail("Maximum request size is 250 KB", 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("Invalid JSON");
  }
  if (!body || typeof body !== "object") return fail("Expected an object");
  if (body.csv !== undefined) {
    if (typeof body.csv !== "string" || !algorithms.includes(body.algorithm))
      return fail("Choose a classifier and CSV");
    const parsed = Papa.parse<string[]>(body.csv, {
      skipEmptyLines: "greedy",
      delimiter: ",",
    });
    const header = parsed.data.shift() || [];
    const columns = header.slice(0, -1);
    if (
      parsed.errors.length ||
      columns.length < 1 ||
      columns.length > 16 ||
      header.some((k) => !k.trim() || k.length > 64) ||
      new Set(header).size !== header.length ||
      parsed.data.length < 40 ||
      parsed.data.length > 1000
    )
      return fail("Expected unique headers, 1–16 features and 40–1000 rows");
    const rows: { x: number[]; y: number }[] = [];
    for (const row of parsed.data) {
      if (
        row.length !== header.length ||
        row.some(
          (v) => !v.trim() || !Number.isFinite(+v) || Math.abs(+v) > 1e10,
        ) ||
        ![0, 1].includes(+row.at(-1)!)
      )
        return fail("Expected numeric features and a final 0/1 target column");
      rows.push({ x: row.slice(0, -1).map(Number), y: Number(row.at(-1)) });
    }
    let seed = 42;
    for (let i = rows.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = Math.floor((seed / 4294967296) * (i + 1));
      [rows[i], rows[j]] = [rows[j], rows[i]];
    }
    const test = rows.splice(Math.floor(rows.length * 0.8));
    if (new Set(rows.map((r) => r.y)).size < 2)
      return fail("Both classes must occur in the training split");
    const mean = columns.map(
      (_, i) => rows.reduce((s, r) => s + r.x[i], 0) / rows.length,
    );
    const scale = mean.map(
      (m, i) =>
        Math.sqrt(
          rows.reduce((s, r) => s + (r.x[i] - m) ** 2, 0) / rows.length,
        ) || 1,
    );
    const transform = (x: number[]) =>
      x.map((v, i) => (v - mean[i]) / scale[i]);
    const model = fit(
      rows.map((r) => ({ ...r, x: transform(r.x) })),
      body.algorithm,
    );
    const correct = test.filter(
      (r) => Number(score(model, transform(r.x)) >= 0.5) === r.y,
    ).length;
    const id = Date.now() + "-" + randomUUID();
    const summary = {
      id,
      columns,
      algorithm: body.algorithm,
      correct,
      total: test.length,
    };
    await put(
      prefix + id + ".json",
      JSON.stringify({ model, mean, scale, summary }),
      {
        access: "private",
        addRandomSuffix: false,
        contentType: "application/json",
      },
    );
    return Response.json(summary);
  }
  if (typeof body.id !== "string" || !/^\d{13}-[a-f0-9-]{36}$/.test(body.id))
    return fail("Invalid model ID");
  const path = prefix + body.id + ".json";
  const token = createHash("sha256").update(path).digest("hex");
  const share = "shares/" + token + ".json";
  if (body.action === "unpublish") {
    await del(share);
    return Response.json({ removed: true });
  }
  if (body.action === "delete") {
    await del(share);
    await del(path);
    return Response.json({ deleted: true });
  }
  const file = await get(path, { access: "private", useCache: false });
  if (!file?.stream) return fail("Model missing", 404);
  const { summary, model, mean, scale } = (await new Response(
    file.stream,
  ).json()) as {
    summary: {
      columns: string[];
      algorithm: string;
      total: number;
      correct: number;
    };
    model: Model;
    mean: number[];
    scale: number[];
  };
  if (body.action === "publish") {
    const { algorithm, correct, total, columns } = summary;
    await put(
      share,
      JSON.stringify({ algorithm, correct, total, count: columns.length }),
      {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json",
      },
    );
    return Response.json({ url: "/share/" + token });
  }
  if (body.values === undefined && body.rows === undefined)
    return Response.json(summary);
  const batch = body.rows !== undefined;
  const rows: unknown[] = batch ? body.rows : [body.values];
  if (!Array.isArray(rows) || !rows.length || rows.length > 500)
    return fail("Provide 1–500 rows");
  const results = [];
  for (const [index, row] of rows.entries()) {
    if (
      !Array.isArray(row) ||
      row.length !== mean.length ||
      !row.every((v) => Number.isFinite(v) && Math.abs(v) <= 1e10)
    )
      return fail(
        "Row " + (index + 1) + " requires " + mean.length + " numeric values",
      );
    const value = score(
      model,
      mean.map((m, i) => (row[i] - m) / scale[i]),
    );
    results.push({ score: value, prediction: Number(value >= 0.5) });
  }
  return Response.json(batch ? { results } : results[0]);
}
