import { openReviewer } from "./reviewer";
import { openArtworkViewer } from "./artworkViewer";
import { choiceKeys, correct, letters, questionById, questions, restore, start } from "./quiz";
import type { Attempt, Progress, Question, QuizKey } from "./quiz";

const root = document.querySelector<HTMLElement>("#app")!;
const artwork = document.querySelector<HTMLElement>(".art")!;
const originals: Record<string, string> = {
  home: "https://i.pinimg.com/736x/e6/46/d4/e646d4586072098e3be7c1b737e40012.jpg",
  elective: "https://i.pinimg.com/originals/a0/98/da/a098da8eae689b2ce97da6dc8d21db4a.jpg",
  web: "https://i.pinimg.com/originals/3b/59/11/3b5911b1bc56d3b09389df139a959e9c.jpg",
};

const pairedArt: Record<"elective" | "web" | "finals" | "reviewer", [string, string]> = {
  reviewer: [
    "https://i.pinimg.com/1200x/8a/04/b4/8a04b4b9dc1f58339973bb6fd76a1f23.jpg",
    "https://i.pinimg.com/1200x/93/2d/77/932d77cb3f6082d8bbbf154a9f251345.jpg",
  ],
  elective: [
    "https://i.pinimg.com/736x/d1/eb/bd/d1ebbdb8edda41f472daabe7e1445a88.jpg",
    new URL("./artwork/quiz.jpg", import.meta.url).href,
  ],
  web: [
    "https://i.pinimg.com/736x/af/db/7c/afdb7c82d0f038eb0e54903ba5054db2.jpg",
    "https://i.pinimg.com/736x/d4/d9/7b/d4d97be3a5d151fe4c07bf70af52dc8c.jpg",
  ],
  finals: [
    "https://i.pinimg.com/1200x/ba/ff/41/baff4153927dcec032bb39243e98febc.jpg",
    "https://i.pinimg.com/736x/45/24/a1/4524a1f464c774723ab92dc39282167e.jpg",
  ],
};

function quizArtworkKey(key: QuizKey) {
  return key === "finals" || key === "webidentification" ? "finals" : parentSubject(key);
}

function updateArtwork() {
  const screen = document.body.dataset.screen!;
  const artSubject = quizArtworkKey(subject);
  const pair = screen === "quiz" ? pairedArt[artSubject] : screen === "reviewer" ? pairedArt.reviewer : null;
  const key = screen === "quiz" ? "quiz-" + artSubject : screen;
  if (artwork.dataset.key === key) return;
  artwork.dataset.key = key;
  artwork.replaceChildren();
  if (pair) {
    pair.forEach((source, i) => addArtwork(source, i ? "right" : "left"));
  } else if (originals[screen]) addArtwork(originals[screen]);
}

function addArtwork(source: string, side = "") {
  const image = new Image();
  if (side) image.dataset.side = side;
  image.alt = "";
  image.referrerPolicy = "no-referrer";
  image.hidden = true;
  image.onload = () => { image.hidden = false; };
  image.onerror = () => image.remove();
  artwork.append(image);
  image.src = source;
}
const dialog = document.querySelector("dialog")!;
const subjects: Record<QuizKey, string> = {
  elective: "Elective",
  web: "WebDevelopment",
  finals: "Finals Practice Quiz",
  machine: "Finals Practice Quiz",
  webidentification: "Finals / Identification",
  electiveidentification: "Finals / Identification",
};
function parentSubject(key: QuizKey) {
  if (key === "machine" || key === "electiveidentification") return "elective";
  if (key === "finals" || key === "webidentification") return "web";
  return key;
}
function isQuiz(key: string): key is QuizKey {
  return Object.hasOwn(subjects, key);
}
let storageWarning = false;
function load(subject: QuizKey): Progress {
  try {
    return restore(subject);
  } catch {
    storageWarning = true;
    return { scores: [] };
  }
}
const progress: Record<QuizKey, Progress> = {
  elective: load("elective"), web: load("web"),
  finals: load("finals"), machine: load("machine"),
  webidentification: load("webidentification"), electiveidentification: load("electiveidentification"),
};
let subject: QuizKey = "elective";
let showMap = false;
let light = false;
try {
  light = localStorage.getItem("finals-theme") === "light";
} catch {
  storageWarning = true;
}

function save() {
  try {
    localStorage.setItem(
      "finals-v1-" + subject,
      JSON.stringify(progress[subject]),
    );
  } catch {
    storageWarning = true;
    warn();
  }
}

function warn() {
  if (storageWarning && !root.querySelector(".warning")) {
    root.insertAdjacentHTML(
      "beforeend",
      '<p role="alert" class="warning">Browser storage unavailable. Progress may be lost.</p>',
    );
  }
}

function confirmAction(message: string, label: string, action: () => void) {
  dialog.querySelector("h2")!.textContent = message;
  dialog.querySelector(".primary")!.textContent = label;
  dialog.returnValue = "";
  dialog.onclose = () => {
    if (dialog.returnValue === "confirm") action();
  };
  dialog.showModal();
}

const escapeText = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const star = '<span class="star" aria-hidden="true"></span>';
const arrow = '<span class="arrow" aria-hidden="true"></span>';
const label = (text: string) => '<span class="caption">' + text + "</span>";

const compact = matchMedia("(max-width: 1040px)");
compact.addEventListener("change", () => {
  if (document.body.dataset.screen !== "quiz") return;
  showMap = false;
  render();
});

function header(back: string | null, reading = false, attempt?: Attempt) {
  const brand =
    back === null
      ? '<span class="brand">' + star + "BSIT 3–4 <i></i> Finals</span>"
      : `<a class="back" href="#${back}">${arrow} Back</a>`;
  const controls = `${brand}
    ${reading ? '<button class="reviewer-link" id="export-pdf">Export PDF</button>' : `<a class="reviewer-link" href="#reviewer/${location.hash.slice(1).replace(/[^a-z/]/g, "")}">Reviewer</a>`}
    <button id="theme" aria-label="Switch to ${light ? "dark" : "light"} mode">
      <span class="orb"></span>${light ? "Light" : "Dark"}
    </button>`;
  if (!attempt) return `<header>${controls}</header>`;
  const started = compact.matches || answered(attempt) > 0 || Object.keys(attempt.drafts ?? {}).length > 0;
  return `<header class="quiz-header">
    <button id="quiz-menu" aria-label="Quiz navigation" aria-controls="quiz-tools"
      aria-expanded="${!started}" ${started ? "" : "hidden"}>
      <svg width="22" height="6" fill="currentColor" aria-hidden="true">
        <circle cx="3" cy="3" r="2"/><circle cx="11" cy="3" r="2"/><circle cx="19" cy="3" r="2"/>
      </svg>
    </button>
    <nav id="quiz-tools" aria-label="Quiz tools" ${started ? "inert" : ""}>${controls}
      ${compact.matches ? '<button id="reset">Reset</button>' : ""}
    </nav>
    <button type="button" id="view-artwork" aria-haspopup="dialog">View artwork</button>
  </header>`;
}

function setToolsOpen(open: boolean) {
  const toggle = root.querySelector<HTMLButtonElement>("#quiz-menu");
  const tools = root.querySelector<HTMLElement>("#quiz-tools");
  if (!toggle || !tools || tools.inert === !open) return;
  toggle.hidden = false;
  toggle.setAttribute("aria-expanded", String(open));
  if (!open && tools.contains(document.activeElement)) toggle.focus({ preventScroll: true });
  tools.inert = !open;
}

document.addEventListener("click", event => {
  const toggle = root.querySelector<HTMLButtonElement>("#quiz-menu");
  if (!toggle || toggle.hidden) return;
  const target = event.target as Element;
  if (toggle.contains(target)) setToolsOpen(toggle.getAttribute("aria-expanded") !== "true");
  else if (!target.closest("#quiz-tools")) setToolsOpen(false);
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && root.querySelector("#quiz-menu:not([hidden])")) setToolsOpen(false);
});

function menu(home: boolean) {
  function quizLink(key: QuizKey) {
    const { active, last } = progress[key];
    const status = active
      ? "Resume · " + answered(active) + " / " + active.order.length
      : last
        ? "Results · " + score(last, key) + " / " + last.order.length
        : `<span><b class="count">${questions[key].length}</b> questions</span>`;
    return { status, href: "#" + key + (active || !last ? "/quiz" : "/results") };
  }
  function quizOption(key: QuizKey, name: string) {
    const { status, href } = quizLink(key);
    return option(name, status, href);
  }
  function finalsOptions() {
    const multipleChoice = quizLink(subject === "web" ? "finals" : "machine");
    const identification = quizLink(subject === "web" ? "webidentification" : "electiveidentification");
    return `<section class="finals-options" aria-labelledby="finals-title">
      <h2 id="finals-title" class="title">Finals Practice Quiz</h2>
      <p class="quiz-source">Based on our professor’s final exam reviewer.</p>
      <div class="quiz-formats">
        <a href="${multipleChoice.href}"><span>Multiple Choice</span><span class="format-status">${multipleChoice.status}</span>${arrow}</a>
        <a href="${identification.href}"><span>Identification</span><span class="format-status">${identification.status}</span>${arrow}</a>
      </div>
    </section>`;
  }
  function option(name: string, note: string, href?: string) {
    const content = `<span class="title">${name}</span>
      <span class="detail">${note} ${href ? arrow : ""}</span>`;
    return href
      ? `<a class="option" href="${href}">${content}</a>`
      : `<button class="option" disabled>${content}</button>`;
  }
  return `<main class="menu ${home ? "" : "modes"}">
    ${home ? option("Elective", "", "#elective")
      : subject === "web" ? quizOption("web", "All Sections Quiz")
      : quizOption("elective", "Quiz Compilation")}
    ${
      home
        ? option("WebDevelopment", "", "#web")
        : finalsOptions()
    }
    </main>
    <footer>${home ? "Select a subject" : subjects[subject]}</footer>`;
}

const students = `<div class="table"><table><caption>Table Name: students</caption>
  <thead><tr><th>student_id</th><th>first_name</th><th>last_name</th><th>age</th><th>email</th></tr></thead>
  <tbody><tr><td>1</td><td>Nyra</td><td>Santos</td><td>21</td><td>nyra@example.com</td></tr>
  <tr><td>2</td><td>Akira</td><td>Reyes</td><td>20</td><td>akira@example.com</td></tr>
  <tr><td>3</td><td>Lily</td><td>Cruz</td><td>21</td><td>lily@example.com</td></tr></tbody>
  </table></div>`;

function prompt(q: Question) {
  const m = q.matrix;
  return (
    (q.context ? "<pre>" + escapeText(q.context) + "</pre>" : "") +
    (q.id.startsWith("QUERYING") ? students : "") +
    '<h2 id="prompt">' +
    escapeText(q.prompt) +
    "</h2>" +
    (m ? `<table class="matrix">
      <caption>Positive class: fail</caption>
      <thead><tr><th scope="col">Actual</th><th scope="col">Predicted fail</th><th scope="col">Predicted pass</th></tr></thead>
      <tbody><tr><th scope="row">Fail</th><td>TP = ${m.tp}</td><td>FN = ${m.fn}</td></tr>
      <tr><th scope="row">Pass</th><td>FP = ${m.fp}</td><td>TN = ${m.tn}</td></tr></tbody>
    </table>` : "") +
    (q.code ? "<pre>" + escapeText(q.code) + "</pre>" : "")
  );
}

function choices(q: Question, attempt: Attempt) {
  const value = attempt.answers[q.id] ?? attempt.drafts?.[q.id] ?? "";
  if (!q.choices.length) {
    return `<textarea aria-labelledby="prompt" spellcheck="false" placeholder="Your answer" rows="2">${escapeText(value)}</textarea>
      <button id="check" class="primary" ${value.trim() ? "" : "disabled"}>Check answer</button>`;
  }
  return [...choiceKeys(q, attempt)]
    .map((key, i) => {
      const text = q.choices[letters.indexOf(key)];
      return `
    <label class="choice"><input type="radio" name="answer" value="${key}" ${value === key ? "checked" : ""}>
      <span>${letters[i]}</span><span class="${text.includes("\n") ? "code" : ""}">${escapeText(text)}</span>
    </label>`;
    })
    .join("");
}

function answered(a: Attempt) {
  return a.order.filter((id) => a.answers[id]?.trim()).length;
}

function displayAnswer(q: Question, a: Attempt, value: string) {
  if (!q.choices.length) return escapeText(value);
  const position = choiceKeys(q, a).indexOf(value);
  return escapeText(letters[position] + ". " + q.choices[letters.indexOf(value)]);
}

function showFeedback(a: Attempt, reveal = false) {
  const q = questionById(subject, a.order[a.position]);
  const value = a.answers[q.id];
  if (!value?.trim()) return;
  const right = correct(q, value);
  const feedback = root.querySelector<HTMLElement>('[role="status"]')!;
  feedback.classList.add(right ? "right" : "wrong");
  feedback.innerHTML = `<strong>${right ? "Correct" : "Incorrect"}</strong>
    <span>${right ? "" : "Correct answer · "}${displayAnswer(q, a, q.answer)}</span>`;
  root.querySelectorAll<HTMLInputElement>(".choice input").forEach(input => {
    input.disabled = true;
    const row = input.closest("label")!;
    if (input.value === q.answer) row.classList.add("right");
    else if (input.checked) row.classList.add("wrong");
  });
  const field = root.querySelector("textarea");
  if (field) {
    field.readOnly = true;
    root.querySelector("#check")?.remove();
  }
  if (q.solution) {
    const solution = root.querySelector<HTMLElement>(".solution")!;
    solution.textContent = q.solution;
    if (reveal) solution.scrollIntoView({ block: "nearest" });
  } else if (reveal) {
    if (q.choices.length) {
      root.querySelector(".choice.right")?.scrollIntoView({ block: "nearest" });
      return;
    }
    feedback.focus({ preventScroll: true });
    feedback.scrollIntoView({ block: "nearest" });
  }
}

function questionGrid(a: Attempt) {
  return a.order
    .map(
      (id, i) =>
        `<button data-jump="${i}" aria-label="Question ${i + 1}, ${a.answers[id]?.trim() ? "answered" : "unanswered"}" class="${a.answers[id]?.trim() ? "filled" : ""}" aria-current="${a.position === i}">${i + 1}</button>`,
    )
    .join("");
}

function openNavigator(a: Attempt, trigger: HTMLButtonElement) {
  const panel = document.createElement("dialog");
  panel.className = "navigator";
  panel.setAttribute("aria-labelledby", "navigator-title");
  panel.innerHTML = `<div class="handle"></div>
    <div class="bar"><strong id="navigator-title">Questions</strong>
      <button autofocus aria-label="Close questions">✕</button></div>
    <div class="filters"><button aria-pressed="true">All</button>
      <button aria-pressed="false">Unanswered (${a.order.length - answered(a)})</button></div>
    <div class="map">${questionGrid(a)}</div>
    <p hidden role="status">All questions answered.</p>`;
  root.append(panel);
  const grid = panel.querySelector<HTMLElement>(".map")!;
  const current = grid.querySelector<HTMLElement>('[aria-current="true"]')!;
  const filters = panel.querySelectorAll<HTMLButtonElement>(".filters button");
  function center() {
    grid.scrollTop = current.hidden ? 0 : current.offsetTop - (grid.clientHeight - current.offsetHeight) / 2;
  }
  panel.onclose = () => {
    panel.remove();
    if (trigger.isConnected) trigger.focus({ preventScroll: true });
  };
  panel.onclick = event => {
    const target = event.target as HTMLElement;
    if (!target.closest("[data-jump]")) event.stopPropagation();
    const rect = panel.getBoundingClientRect();
    if ((target === panel && (event.clientY < rect.top || event.clientX < rect.left || event.clientX > rect.right)) ||
        target.closest("[autofocus]") || target.closest("[data-jump]")) {
      panel.close();
    } else if (target.closest(".filters button")) {
      const pending = target === filters[1];
      filters.forEach(btn => btn.setAttribute("aria-pressed", String(btn === target)));
      grid.querySelectorAll<HTMLButtonElement>(".filled").forEach(btn => btn.hidden = pending);
      panel.querySelector("p")!.hidden = !pending || answered(a) < a.order.length;
      center();
    }
  };
  const handle = panel.querySelector<HTMLElement>(".handle")!;
  handle.onpointerdown = event => {
    handle.setPointerCapture(event.pointerId);
    handle.onpointerup = end => {
      if (end.clientY - event.clientY > 48) panel.close();
    };
  };
  panel.showModal();
  center();
}

function quiz(a: Attempt) {
  const pos = a.position;
  const total = a.order.length;
  const q = questionById(subject, a.order[pos]);
  const meter = `<progress value="${answered(a)}" max="${total}" aria-label="Answered"></progress>`;
  return `<main class="sheet">
    ${compact.matches ? `<div class="bar">${label(subjects[subject])}
      <button id="map" aria-haspopup="dialog" aria-label="Question ${pos+1} of ${total}, open questions">${pos+1} / ${total} ▾</button></div>
      ${meter}` : `<div class="bar">${label(subjects[subject])}<button id="reset">Reset</button></div>
    ${meter}
    <div class="bar"><button id="map" aria-expanded="${showMap}">Questions ${showMap ? "−" : "+"}</button>
      <span>Question ${pos + 1} of ${total}</span></div>
    ${showMap ? '<div class="map">' + questionGrid(a) + "</div>" : ""}`}
    <section>${prompt(q)}<div class="choices" role="group" aria-labelledby="prompt">${choices(q, a)}</div>
      <div class="${q.choices.length ? "sr-only" : "feedback"}" role="status" tabindex="-1"></div>
      ${q.solution ? '<div class="feedback solution" aria-live="polite"></div>' : ""}</section>
    <div class="actions"><button id="prev" ${pos === 0 ? "disabled" : ""}>Previous</button>
    <button id="submit" class="${pos === total - 1 ? "primary" : ""}">Finish quiz</button>
    ${pos < total - 1 ? '<button class="primary" id="next">Next ' + arrow + "</button>" : ""}</div>
  </main>`;
}

function score(a: Attempt, key: QuizKey = subject) {
  return a.order.filter((id) => correct(questionById(key, id), a.answers[id])).length;
}

function results(a: Attempt) {
  const total = a.order.length;
  const points = score(a);
  const best = progress[subject].scores.reduce(
    (high, entry) => entry.total === total ? Math.max(high, entry.points) : high,
    points,
  );
  return `<main class="sheet results">${label(subjects[subject])}
    <h1>${points} / ${total}</h1>
    <p>${Math.round((points / total) * 100)}% &nbsp; · &nbsp; Best ${best} / ${total}</p>
    <div class="stats"><span>${points} correct</span><span>${answered(a) - points} incorrect</span><span>${total - answered(a)} unanswered</span></div>
    <div class="actions"><a href="#">Home</a><a href="#${subject}/review">Review answers</a>
    <button class="primary" id="retry">Try again ${arrow}</button></div></main>`;
}

function review(a: Attempt) {
  return `<main class="sheet">${label(subjects[subject] + " / Review")}${a.order
    .map((id, i) => {
      const q = questionById(subject, id);
      const value = a.answers[id] ?? "";
      const right = correct(q, value);
      return `<article>${label(i + 1 + " · " + (right ? "Correct" : value.trim() ? "Incorrect" : "Unanswered"))}
      ${prompt(q).replace(' id="prompt"', "")}
      ${right || !value.trim() ? "" : "<p>Your answer<br>" + displayAnswer(q, a, value) + "</p>"}
      <p>Correct answer<br><b>${displayAnswer(q, a, q.answer)}</b></p>
      ${q.solution ? `<p class="solution">${escapeText(q.solution)}</p>` : ""}</article>`;
    })
    .join("")}<a href="#${subject}/results">Back to results</a></main>`;
}

function render() {
  const [key, page, source] = location.hash.slice(1).split("/");
  document.documentElement.classList.toggle("light", light);
  if (key === "reviewer") {
    const origin = isQuiz(page) ? page : "";
    const back = origin && ["quiz", "results", "review"].includes(source)
      ? origin + "/" + source : origin;
    document.body.dataset.screen = "reviewer";
    root.innerHTML = header(back, true) + '<main class="reader"></main>';
    openReviewer(root.querySelector(".reader")!, parentSubject(origin || "elective"));
  } else if (!isQuiz(key)) {
    document.body.dataset.screen = "home";
    root.innerHTML = header(null) + menu(true);
  } else {
    subject = key;
    const parent = parentSubject(subject);
    const state = progress[subject];
    if (page === "quiz") {
      if (!state.active && state.last) {
        location.replace("#" + subject + "/results");
        return;
      }
      if (!state.active) {
        state.active = start(subject);
        save();
      }
      document.body.dataset.screen = "quiz";
      root.innerHTML = header(parent, false, state.active) + quiz(state.active);
      showFeedback(state.active);
    } else if (state.last && page === "review") {
      document.body.dataset.screen = "review";
      root.innerHTML = header(subject + "/results") + review(state.last);
    } else if (state.last && page === "results") {
      document.body.dataset.screen = "results";
      root.innerHTML = header(parent) + results(state.last);
    } else {
      subject = parent;
      document.body.dataset.screen = subject;
      root.innerHTML = header("") + menu(false);
    }
  }
  updateArtwork();
  warn();
  window.scrollTo(0, 0);
}

function fresh() {
  const state = progress[subject];
  state.active = start(subject, state.active ?? state.last);
  save();
  showMap = false;
  if (location.hash.endsWith("/quiz")) render();
  else location.hash = subject + "/quiz";
}

function submit(a: Attempt) {
  const state = progress[subject];
  state.last = a;
  state.scores.push({ points: score(a), total: a.order.length });
  delete state.active;
  save();
  location.replace("#" + subject + "/results");
}

root.addEventListener("input", (e) => {
  if (document.body.dataset.screen !== "quiz") return;
  const target = e.target;
  const a = progress[subject].active;
  if (
    !a ||
    !(
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement
    )
  )
    return;
  setToolsOpen(false);
  if (target instanceof HTMLTextAreaElement) {
    (a.drafts ??= {})[a.order[a.position]] = target.value;
    root.querySelector<HTMLButtonElement>("#check")!.disabled = !target.value.trim();
    save();
    return;
  }
  recordAnswer(a, target.value);
});

function recordAnswer(a: Attempt, value: string) {
  const id = a.order[a.position];
  if (!value.trim() || a.answers[id]?.trim()) return;
  a.answers[id] = value;
  if (a.drafts) delete a.drafts[id];
  save();
  root.querySelector("progress")!.value = answered(a);
  const jump = root.querySelector<HTMLButtonElement>('[aria-current="true"]');
  if (jump) {
    jump.classList.add("filled");
    jump.ariaLabel = "Question " + (a.position + 1) + ", answered";
  }
  showFeedback(a, true);
}

root.addEventListener("click", (event) => {
  const button = (event.target as Element).closest("button");
  if (!button || button.closest(".reader") || button.id === "export-pdf" || button.id === "quiz-menu") return;
  if (button.id === "view-artwork") {
    setToolsOpen(false);
    openArtworkViewer(pairedArt[quizArtworkKey(subject)], () => {
      root.querySelector<HTMLButtonElement>("#view-artwork")?.focus({ preventScroll: true });
    });
    return;
  }
  if (button.id === "theme") {
    light = !light;
    document.documentElement.classList.toggle("light", light);
    button.innerHTML = '<span class="orb"></span>' + (light ? "Light" : "Dark");
    button.ariaLabel = "Switch to " + (light ? "dark" : "light") + " mode";
    try {
      localStorage.setItem("finals-theme", light ? "light" : "dark");
    } catch {
      storageWarning = true;
      warn();
    }
    return;
  }
  const a = progress[subject].active;
  if (button.id === "retry") {
    if (a)
      confirmAction("Replace your unfinished attempt?", "Try again", fresh);
    else fresh();
    return;
  }
  if (!a) return;
  const draft = a.drafts?.[a.order[a.position]];
  if (draft?.trim() && ["check", "next", "submit"].includes(button.id)) {
    recordAnswer(a, draft);
    return;
  }
  if (button.id === "reset") {
    if (compact.matches) setToolsOpen(false);
    confirmAction("Reset this attempt?", "Reset", fresh);
    return;
  }
  if (button.id === "submit") {
    const skipped = a.order.length - answered(a);
    if (skipped)
      confirmAction(skipped + " unanswered. Finish anyway?", "Finish quiz", () =>
        submit(a),
      );
    else submit(a);
    return;
  }
  if (button.id === "map") {
    if (compact.matches) return openNavigator(a, button);
    showMap = !showMap;
  } else {
    showMap = false;
    if (button.dataset.jump) a.position = Number(button.dataset.jump);
    if (button.id === "prev") a.position--;
    if (button.id === "next") a.position++;
    save();
  }
  render();
  root
    .querySelector<HTMLElement>(
      showMap
        ? "[aria-current=true]"
        : compact.matches ? "#map" : ".choices input:checked, textarea, .choices input",
    )
    ?.focus({ preventScroll: true });
});
window.addEventListener("hashchange", () => {
  document.querySelector<HTMLDialogElement>(".artwork-viewer[open]")?.close();
  showMap = false;
  render();
});
render();
