import { test, expect } from "@playwright/test";
test("train and serve", async ({ page }) => {
  test.setTimeout(90000);
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => console.error(e));
  page.on("dialog", (d) => d.accept("demo" + Date.now()));
  await page.goto("http://localhost:3000");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("New project");
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "tiny.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("x,y\n1,2\n3,4"),
    });
  await expect(page.getByText("Data profile")).toBeVisible();
  await click("Try synthetic data");
  await expect(page.getByText(/300 rows/)).toBeVisible();
  await click("Pipelines");
  await click("Save pipeline");
  await click("Run saved");
  await page
    .getByRole("button", { name: "View results" })
    .first()
    .click({ timeout: 45000 });
  await expect(page.getByText(/Held-out test/).first()).toBeVisible();
  await page.waitForTimeout(700);
  if (process.env.CAPTURE)
    await page.screenshot({ path: "../docs/experiment.png" });
  await click("Register model");
  await click("Deploy");
  await click("Load example");
  await expect(page.locator("textarea").first()).toHaveValue(/rows/);
  await click("Predict");
  await expect(page.locator("pre").first()).toContainText("predictions");
  await click("Monitoring");
  await expect(page.getByText(/Inference · [1-9]/)).toBeVisible();
});
