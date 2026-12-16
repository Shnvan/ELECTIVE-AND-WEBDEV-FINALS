import { studyGroups, studyNote } from "./notes";
import { questions } from "./quiz";
import type { Subject } from "./quiz";

const professorReports: Record<Subject, string> = {
  elective: "elective-final-exam-reviewer.pdf",
  web: "webdev-final-exam-reviewer.pdf",
};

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
    <section class="professor-reviewer" aria-labelledby="professor-reviewer-title">
      <h2 id="professor-reviewer-title">From our professor</h2>
      <div class="professor-reviewer-links">
        <a data-open-professor target="_blank" rel="noopener">Open PDF</a>
        <a data-download-professor download>Download</a>
      </div>
    </section>
    <input type="search" placeholder="Search terms or descriptions" aria-label="Search reviewer">
    <div class="reading" tabindex="0" role="region" aria-label="Study notes"></div>`;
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
  const pane = reader.querySelector<HTMLElement>(".reading")!;
  const buttons = Array.from(reader.querySelectorAll("button"));
  const empty = document.createElement("p");
  empty.setAttribute("role", "status");

  function save() {
    if (search.value.trim() || !pane.isConnected) return;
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
    if (search.value.trim()) return;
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

