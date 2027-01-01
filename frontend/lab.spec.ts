import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

test("draw, explain and export a lab experiment", async ({ page }) => {
  await page.goto("http://localhost:3000/lab", { waitUntil: "networkidle" });
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Draw 1");
  await page
    .getByRole("img", { name: /Two training classes/ })
    .click({ position: { x: 80, y: 80 } });
  await expect(page.getByText(/1\/100 added points/)).toBeVisible();
  await click("Undo");
  await page.getByRole("slider", { name: "Rotation" }).fill("137");
  await page.getByRole("slider", { name: "Training epochs" }).fill("5");
  await page.getByLabel("Compare the selected").selectOption("tree");
  const explanation = page
    .locator("section")
    .filter({ has: page.getByText("Explain this point", { exact: true }) });
  const [base, x, y, prediction] = (
    await explanation.locator("output").allTextContents()
  ).map(Number);
  expect(Math.abs(base + x + y - prediction)).toBeLessThan(0.0003);
  const csv =
    "a,b,label\n" +
    Array.from({ length: 60 }, (_, i) =>
      [i, i % 3, Number(i >= 30)].join(","),
    ).join("\n");
  await page.getByLabel("Analyze CSV").setInputFiles({
    name: "sample.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await expect(page.getByText(/three stratified folds/)).toBeVisible();
  const download = page.waitForEvent("download");
  await click("Download PDF report");
  const path = await (await download).path();
  expect((await PDFDocument.load(await readFile(path))).getPageCount()).toBe(1);
});

import { batchRows } from "./app/csv";

test("batch inputs respect training order and reject incomplete data", () => {
  expect(batchRows("b,a\n3,-1\n4,2", ["a", "b"])).toEqual([
    [-1, 3],
    [2, 4],
  ]);
  expect(() => batchRows("a,b\n1, ", ["a", "b"])).toThrow(/data row 1/);
  expect(() => batchRows("a,a\n1,2", ["a", "b"])).toThrow(/headers/);
  expect(() => batchRows("a\n" + "1\n".repeat(501), ["a"])).toThrow(/500/);
});

test("reopen a saved drawing and export separate training and scoring files", async ({
  page,
}) => {
  await page.goto("http://localhost:3000/lab", { waitUntil: "networkidle" });
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Draw 0");
  await page
    .getByRole("img", { name: /Two training classes/ })
    .click({ position: { x: 70, y: 85 } });
  await page.getByText(/Experiment library/).click();
  await page.getByLabel("Experiment name").fill("Reopen test");
  await click("Save experiment");
  const download = page.waitForEvent("download");
  await page.getByText("Download run").click();
  const path = await (await download).path();
  await page.reload({ waitUntil: "networkidle" });
  await page.getByText(/Experiment library/).click();
  await click("Load");
  await expect(page.getByText(/1\/100 added points/)).toBeVisible();
  await click("Undo");
  await page.getByLabel("Open run from JSON").setInputFiles(path);
  await expect(page.getByText(/1\/100 added points/)).toBeVisible();
  for (const [label, count] of [
    ["Export training CSV", 201],
    ["Export test inputs", 50],
  ] as const) {
    const pending = page.waitForEvent("download");
    await click(label);
    const csv = await readFile(await (await pending).path(), "utf8");
    expect(csv.trim().split(/\r?\n/)).toHaveLength(count + 1);
  }
});
