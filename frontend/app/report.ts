export async function report(
  title: string,
  correct: number,
  total: number,
  details: string[],
  comparison: [string, number][] = [],
) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const teal = rgb(0.02, 0.46, 0.42),
    navy = rgb(0.08, 0.13, 0.26);
  const write = (
    text: string,
    y: number,
    size = 13,
    weight = false,
    x = 48,
    color = navy,
  ) =>
    page.drawText(text, { x, y, size, font: weight ? bold : regular, color });
  page.drawRectangle({ x: 0, y: 690, width: 595, height: 152, color: navy });
  write(
    "ModelForge    /    EVALUATION REPORT",
    785,
    13,
    true,
    48,
    rgb(0.44, 0.88, 0.82),
  );
  write(title, 731, 28, true, 48, rgb(1, 1, 1));
  write(((100 * correct) / total).toFixed(1) + "%", 610, 44, true, 48, teal);
  write(correct + " of " + total + " test rows classified correctly", 579);
  write("Run details", 520, 17, true);
  details.forEach((line, i) => write(line, 490 - i * 23));
  if (comparison.length) {
    write("Accuracy on the same test rows", 345, 17, true);
    comparison.forEach(([name, value], i) => {
      const y = 300 - i * 32;
      write(name, y, 12);
      page.drawRectangle({
        x: 203,
        y,
        width: value * 2.6,
        height: 11,
        color: teal,
      });
      write(value + "%", y, 12, true, 480);
    });
  }
  write(
    "These metrics describe one split. Use fresh data to validate model selection.",
    80,
    11,
  );
  write("Generated " + new Date().toISOString(), 53, 10);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([new Uint8Array(await doc.save())], { type: "application/pdf" }),
  );
  link.download = "modelforge-evaluation.pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
