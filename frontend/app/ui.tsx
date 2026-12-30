"use client";
import {
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
export type Row = Record<string, any>;
export const url =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";
export async function api(
  path: string,
  data?: unknown,
  method = data === undefined ? "GET" : "POST",
) {
  const form = data instanceof FormData;
  const response = await fetch(url + "/" + path, {
    method,
    headers: {
      "x-api-key": sessionStorage.keyValue || "",
      ...(!form && data ? { "Content-Type": "application/json" } : {}),
    },
    body: form ? data : JSON.stringify(data),
  });
  if (!response.ok) {
    const err = await response
      .json()
      .catch(() => ({ detail: response.statusText }));
    throw Error(
      typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail),
    );
  }
  if (response.headers.get("content-disposition")) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await response.blob());
    link.download = response.headers
      .get("content-disposition")
      ?.includes("model.zip")
      ? "model.zip"
      : path.startsWith("models")
        ? "model.skops"
        : "data.parquet";
    link.click();
    return;
  }
  return response.json();
}
export function fmt(n: unknown) {
  return n == null
    ? "—"
    : typeof n === "number"
      ? String(+n.toFixed(5))
      : typeof n === "object"
        ? JSON.stringify(n)
        : String(n);
}
export function Table({ rows }: { rows: Row[] }) {
  const keys = Array.from(new Set(rows.flatMap(Object.keys)));
  return rows.length ? (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {keys.map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {keys.map((k) => (
                <td key={k} title={fmt(r[k])}>
                  {fmt(r[k])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p>No records yet.</p>
  );
}
export function Chart({ data }: { data: Row[] }) {
  return (
    <div style={{ height: 210 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid vertical={false} strokeDasharray="3 4" />
          <XAxis dataKey="x" tickFormatter={fmt} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="count" fill="#0d998d" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
export function Code({ data }: { data: unknown }) {
  return <pre>{JSON.stringify(data, null, 2)}</pre>;
}
export function Select({
  label,
  value,
  items,
  change,
}: {
  label: string;
  value: string;
  items: string[];
  change: (s: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {items.map((v) => (
          <option key={v} value={v}>
            {v || "None"}
          </option>
        ))}
      </select>
    </label>
  );
}
export type Action = (fn: () => Promise<unknown>) => void;
