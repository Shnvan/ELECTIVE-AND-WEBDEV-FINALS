import { studyGroups, studyNote } from "./notes";
import { questions } from "./quiz";
import type { Subject } from "./quiz";
import professorReviewers from "./professor-reviewers.json";

const professorReports: Record<Subject, string> = {
  elective: "elective-final-exam-reviewer.pdf",
  web: "webdev-final-exam-reviewer.pdf",
};

// Match code as printed in the handout, including arguments to old().
const confirmedWebTerms = /\b(?:factories|database schema|composer|normalization|route model binding|gates|orphan record|padding|softdeletes?|post|419(?: Page Expired)?)\b|\$(?:slot|fillable)\b|\.blade\.php\b|\b(?:cursorPaginate\(\)|asset\(\)|old\([^()]*\))/gi;

function appendReviewerText(block: HTMLElement, text: string, subject: Subject) {
  if (subject !== "web") {
    block.append(text);
    return;
  }
  let end = 0;
  for (const match of text.matchAll(confirmedWebTerms)) {
    const start = match.index;
    const term = document.createElement("strong");
    term.textContent = match[0];
    block.append(text.slice(end, start), term);
    end = start + match[0].length;
  }
  block.append(text.slice(end));
}

function professorContent(subject: Subject) {
  const content = document.createDocumentFragment();
  for (const blocks of professorReviewers[subject]) {
    const section = document.createElement("section");
    for (const [kind, value, description] of blocks) {
      if (Array.isArray(value)) {
        const table = document.createElement("table");
        const caption = table.createCaption();
        caption.textContent = "Confusion matrix";
        value.forEach((cells, rowIndex) => {
          const row = table.insertRow();
          cells.forEach((text, columnIndex) => {
            const header = rowIndex === 0 || columnIndex === 0;
            const cell = document.createElement(header ? "th" : "td");
            if (header) cell.scope = rowIndex === 0 ? "col" : "row";
            cell.textContent = text;
            row.append(cell);
          });
        });
        section.append(table);
        continue;
      }
      const block = document.createElement(kind === "title" ? "h2" : kind === "heading" ? "h3" : "p");
      if (kind === "term") {
        const term = document.createElement("strong");
        term.textContent = value;
        block.append(term);
        appendReviewerText(block, " — " + description, subject);
      } else {
        appendReviewerText(block, value, subject);
      }
      section.append(block);
    }
    content.append(section);
  }
  return content;
}

function topicList(subject: Subject) {
  const list = document.createDocumentFragment();
  let number = 0;
  for (const [topic, entries] of studyGroups(subject)) {
    const group = document.createElement("details");
    group.open = true;
    const heading = document.createElement("summary");
    heading.textContent = topic;
    group.append(heading);
    for (const q of entries) {
      const entry = document.createElement("div");
      const index = document.createElement("span");
      index.className = "entry-number";
      index.textContent = String(++number);
      const name = document.createElement("strong");
      const body = document.createElement("p");
      const note = studyNote(subject, q);
      name.textContent = note.term;
      body.textContent = note.description;
      entry.append(index, name, body);
      group.append(entry);
    }
    list.append(group);
  }
  return list;
}

type Bookmark = { top: number; closed: string[] };
const bookmarks = new Map<Subject, Bookmark>();

function bookmark(subject: Subject): Bookmark {
  const cached = bookmarks.get(subject);
  if (cached) return cached;
  const mark: Bookmark = { top: 0, closed: [] };
  try {
    const saved = JSON.parse(localStorage.getItem("reading-" + subject) ?? "null");
    if (Number.isFinite(saved?.top) && Array.isArray(saved.closed)) {
      mark.top = saved.top;
      mark.closed = saved.closed;
    }
  } catch {
    // Reading positions are also kept in memory for this visit.
  }
  bookmarks.set(subject, mark);
  return mark;
}

export function openReviewer(reader: HTMLElement, subject: Subject) {
  reader.innerHTML = `
    <nav aria-label="Reviewer subjects">
      <button data-subject="elective">Elective <small>${questions.elective.length}</small></button>
      <button data-subject="web">WebDevelopment <small>${questions.web.length}</small></button>
    </nav>
    <nav class="reviewer-views" aria-label="Reviewer sources">
      <button type="button" data-review-view="compilation" aria-pressed="true">Compilation Terms</button>
      <button type="button" data-review-view="professor" aria-pressed="false">Professor’s Reviewer</button>
    </nav>
    <div class="professor-reviewer" hidden>
      <p>From our professor</p>
      <div class="professor-reviewer-links">
        <a data-open-professor target="_blank" rel="noopener">Open original PDF</a>
        <a data-download-professor download>Download PDF</a>
      </div>
    </div>
    <input type="search" placeholder="Search terms or descriptions" aria-label="Search reviewer">
    <div class="reading" data-compilation-content tabindex="0" role="region" aria-label="Compilation terms"></div>
    <div class="reading professor-content" hidden tabindex="0" role="region" aria-label="Professor’s reviewer"></div>`;
  const search = reader.querySelector("input")!;
  const openProfessor = reader.querySelector<HTMLAnchorElement>("[data-open-professor]")!;
  const downloadProfessor = reader.querySelector<HTMLAnchorElement>("[data-download-professor]")!;
  const download = document.querySelector<HTMLButtonElement>("#export-pdf")!;
  download.onclick = async () => {
    const selected = subject;
    download.disabled = true;
    download.textContent = "Preparing…";
    try {
      const { exportReviewer } = await import("./exportReviewer");
      exportReviewer(selected);
    } catch (error) {
      console.error(error);
      alert("Could not create the PDF. Please try again.");
    } finally {
      download.disabled = false;
      download.textContent = "Export PDF";
    }
  };
  const pane = reader.querySelector<HTMLElement>("[data-compilation-content]")!;
  const professorPane = reader.querySelector<HTMLElement>(".professor-content")!;
  const professorLinks = reader.querySelector<HTMLElement>(".professor-reviewer")!;
  const buttons = Array.from(reader.querySelectorAll<HTMLButtonElement>("[data-subject]"));
  const viewButtons = reader.querySelectorAll<HTMLButtonElement>("[data-review-view]");
  let viewingProfessor = false;
  const empty = document.createElement("p");
  empty.setAttribute("role", "status");

  function save() {
    if (search.value.trim() || pane.hidden || !pane.isConnected) return;
    const mark = bookmark(subject);
    mark.top = pane.scrollTop;
    try {
      localStorage.setItem("reading-" + subject, JSON.stringify(mark));
    } catch {
      // The in-memory bookmark still works when storage is unavailable.
    }
  }

  function show(next: Subject) {
    subject = next;
    const name = subject === "web" ? "WebDevelopment" : "Elective";
    download.title = "Export " + name + " study notes";
    const pdf = "reviewers/" + professorReports[subject];
    openProfessor.href = downloadProfessor.href = pdf;
    openProfessor.setAttribute("aria-label", "Open professor’s " + name + " reviewer PDF");
    downloadProfessor.setAttribute("aria-label", "Download professor’s " + name + " reviewer PDF");
    search.value = "";
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.subject === subject)));
    empty.textContent = "";
    pane.replaceChildren(topicList(subject), empty);
    const mark = bookmark(subject);
    pane.querySelectorAll("details").forEach(group => {
      group.open = !mark.closed.includes(group.querySelector("summary")!.textContent!);
    });
    pane.scrollTop = mark.top;
    if (viewingProfessor) showProfessor();
  }

  function showProfessor() {
    professorPane.replaceChildren(professorContent(subject));
    professorPane.scrollTop = 0;
  }

  for (const button of viewButtons) {
    button.onclick = () => {
      const next = button.dataset.reviewView === "professor";
      if (next === viewingProfessor) return;
      save();
      viewingProfessor = next;
      viewButtons.forEach(option => option.setAttribute("aria-pressed", String(option === button)));
      search.hidden = pane.hidden = download.hidden = next;
      professorPane.hidden = professorLinks.hidden = !next;
      if (next) showProfessor();
      else if (!search.value.trim()) pane.scrollTop = bookmark(subject).top;
    };
  }

  search.oninput = () => {
    const query = search.value.trim().toLowerCase();
    if (!query) return show(subject);
    let found = false;
    pane.querySelectorAll("details").forEach(group => {
      const matchTopic = group.querySelector("summary")!.textContent!.toLowerCase().includes(query);
      let matches = 0;
      group.querySelectorAll("div").forEach(entry => {
        entry.hidden = !matchTopic && !entry.textContent!.toLowerCase().includes(query);
        if (!entry.hidden) matches++;
      });
      group.hidden = !matches;
      group.open = true;
      if (matches) found = true;
    });
    empty.textContent = found ? "" : "No matches.";
    pane.scrollTop = 0;
  };
  pane.onscroll = save;
  pane.addEventListener("toggle", () => {
    if (pane.hidden || search.value.trim()) return;
    bookmark(subject).closed = Array.from(
      pane.querySelectorAll("details:not([open]) summary"),
      heading => heading.textContent!
    );
    save();
  }, true);
  for (const button of buttons) {
    button.onclick = () => {
      if (button.dataset.subject !== subject) show(button.dataset.subject as Subject);
    };
  }
  show(subject);
}

