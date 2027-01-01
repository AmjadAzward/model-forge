import Papa from "papaparse";
export function downloadCsv(name: string, rows: (number | string)[][]) {
  const csv = Papa.unparse(rows, { escapeFormulae: true });
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  anchor.download = name + ".csv";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
}

export function batchRows(csv: string, columns: string[]) {
  const parsed = Papa.parse<string[]>(csv, {
    delimiter: ",",
    skipEmptyLines: "greedy",
  });
  const headers = parsed.data.shift() ?? [];
  if (
    parsed.errors.length ||
    headers.length !== columns.length ||
    !columns.every((c) => headers.includes(c))
  )
    throw Error(
      "Include exactly these headers in any order — " + columns.join(", "),
    );
  if (!parsed.data.length || parsed.data.length > 500)
    throw Error("Provide 1–500 data rows.");
  const order = columns.map((c) => headers.indexOf(c));
  return parsed.data.map((r, i) => {
    if (r.length !== columns.length)
      throw Error("Check the number of fields in data row " + (i + 1));
    return order.map((index, j) => {
      const value = r[index].trim();
      if (!value || !Number.isFinite(+value) || Math.abs(+value) > 1e10)
        throw Error(
          "Check " +
            columns[j] +
            " in data row " +
            (i + 1) +
            ". Enter a number between -1e10 and 1e10.",
        );
      return +value;
    });
  });
}

export function evaluationRows(csv: string, columns: string[]) {
  const headers =
    Papa.parse<string[]>(csv, {
      delimiter: ",",
      skipEmptyLines: "greedy",
      preview: 1,
    }).data[0] ?? [];
  const targets = headers.filter((name) => !columns.includes(name));
  if (targets.length !== 1 || !targets[0].trim())
    throw Error(
      "Include exactly one extra column with the observed class (0 or 1).",
    );
  const rows = batchRows(csv, [...columns, targets[0]]);
  const labels = rows.map((row, i) => {
    const label = row.pop()!;
    if (label !== 0 && label !== 1)
      throw Error("Expected 0 or 1 in the label column at data row " + (i + 1));
    return label;
  });
  return { rows, labels };
}
