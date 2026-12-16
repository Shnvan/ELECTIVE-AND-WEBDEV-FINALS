import { jsPDF } from "jspdf";
import { studyGroups, studyNote } from "./notes";
import { questions } from "./quiz";
import type { Subject } from "./quiz";

export function exportReviewer(subject: Subject) {
  const name = subject === "web" ? "WebDevelopment" : "Elective";
  const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true, putOnlyUsedFonts: true });
  pdf.setProperties({ title: name + " Reviewer", subject: "BSIT 3-4 Finals" });
  const { width, height } = pdf.internal.pageSize;
  const left = 42, right = width - left, indent = left + 34;
  const ink = "#19191b", muted = "#59595e", red = "#ac1427";
  const font = (size: number, color: string, bold = false, face = "helvetica") =>
    pdf.setFont(face, bold ? "bold" : "normal").setFontSize(size).setTextColor(color);
  const rule = (y: number) => pdf.setDrawColor("#d5d5d8").line(left, y, right, y);
  let y = 0, number = 0;

  function beginPage() {
    if (number) pdf.addPage();
    font(10, red, true).text("BSIT 3-4   /   FINALS", left, 38);
    font(10, muted).text(questions[subject].length + " entries", right, 38, { align: "right" });
    rule(49);
    y = 72;
    if (!number) {
      font(26, ink, true).text(name + " Reviewer", left, 88);
      y = 119;
    }
  }

  beginPage();
  for (const [topic, entries] of studyGroups(subject)) {
    let first = true;
    for (const q of entries) {
      const { term, description, example } = studyNote(subject, q);
      const body: string[] = font(11, ink).splitTextToSize(description, right - indent - 5);
      // The built-in Courier font has no Unicode arrow glyph.
      const lines: string[] = example
        ? font(9.5, ink, false, "courier").splitTextToSize(example.replaceAll("→", "->"), right - indent - 22)
        : [];
      const block = 31 + body.length * 14 + (lines.length ? 21 + lines.length * 12 : 0);
      const continued = !first && y + block > height - 49;
      // Keep the topic heading, term, description and example together.
      if (y + block + (first ? 28 : 0) > height - 49) beginPage();
      if (first || continued) {
        font(14, red, true).text(topic + (continued ? " (continued)" : ""), left, y);
        y += 28;
      }
      first = false;
      font(10, muted).text(String(++number), indent - 12, y, { align: "right" });
      font(12, ink, true).text(term, indent, y);
      y += 17;
      font(11, "#323239").text(body, indent, y, { lineHeightFactor: 14 / 11 });
      y += body.length * 14;
      if (lines.length) {
        pdf.setFillColor("#f3f3f5").rect(indent, y - 4, right - indent, lines.length * 12 + 12, "F");
        font(9.5, ink, false, "courier").text(lines, indent + 10, y + 10, { lineHeightFactor: 12 / 9.5 });
        y += lines.length * 12 + 21;
      }
      y += 14;
    }
  }
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    rule(height - 46);
    font(10, muted).text(name + " Reviewer", left, height - 27);
    font(10, ink, true).text(i + " / " + pages, right, height - 27, { align: "right" });
  }
  pdf.save(name + "-Reviewer.pdf");
}
