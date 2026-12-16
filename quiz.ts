import banks from "./questions.json";
import finals from "./finals.json";
import machine from "./elective-finals.json";
import retiredWeb from "./legacy-web.json";
import { asIdentification } from "./identification";

export type Subject = keyof typeof banks;
export type QuizKey = Subject | "finals" | "machine" | "webidentification" | "electiveidentification";
export type Question = {
  id: string;
  prompt: string;
  choices: string[];
  answer: string;
  aliases?: string[];
  context?: string;
  code?: string;
  matrix?: { tp: number; tn: number; fp: number; fn: number };
  solution?: string;
};
export type Attempt = {
  order: string[];
  choiceOrder?: Record<string, string>;
  answers: Record<string, string>;
  drafts?: Record<string, string>;
  position: number;
};
export type Progress = {
  active?: Attempt;
  last?: Attempt;
  scores: { points: number; total: number }[];
};

export const questions: Record<QuizKey, Question[]> = {
  ...banks, finals, machine,
  webidentification: finals.map(asIdentification),
  electiveidentification: machine.map(asIdentification),
};

// Historical attempts need their original choices and answer letters, even
// when an equivalent question is still available under another ID.
const lookup = {
  machine: new Map(questions.machine.map(q => [q.id, q])),
  finals: new Map(questions.finals.map(q => [q.id, q])),
  webidentification: new Map(questions.webidentification.map(q => [q.id, q])),
  electiveidentification: new Map(questions.electiveidentification.map(q => [q.id, q])),
  elective: new Map(questions.elective.map((q) => [q.id, q])),
  web: new Map([...questions.web, ...retiredWeb].map((q) => [q.id, q])),
};
// The original VUI compilation repeated 4-2 with Siri and Alexa swapped.
const original = lookup.elective.get("4-2")!;
const [siri, alexa, ...rest] = original.choices;
lookup.elective.set("4-10", {
  ...original,
  id: "4-10",
  choices: [alexa, siri, ...rest],
});

export function questionById(subject: QuizKey, id: string): Question {
  return lookup[subject].get(id)!;
}

function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
}

export const letters = "ABCDE";

// Store answers by their original PDF letter, independent of display position.
export function choiceKeys(q: Question, attempt?: Attempt) {
  const original = letters.slice(0, q.choices.length);
  const saved = attempt?.choiceOrder?.[q.id];
  return saved && [...saved].sort().join("") === original ? saved : original;
}

export function start(subject: QuizKey, previous?: Attempt): Attempt {
  const blocks: string[][] = [];
  const choiceOrder: Record<string, string> = {};
  for (const q of questions[subject]) {
    if (subject === "web" && q.id === "4-10") blocks[blocks.length - 1].push(q.id);
    else blocks.push([q.id]);

    if (!q.choices.length) continue;
    const keys = [...choiceKeys(q)];
    const last = q.choices.at(-1) === "None of the above" ? keys.pop()! : "";
    shuffle(keys);
    if (previous && keys.join("") + last === choiceKeys(q, previous)) {
      keys.push(keys.shift()!);
    }
    choiceOrder[q.id] = keys.join("") + last;
  }
  shuffle(blocks);
  if (blocks[0][0] === previous?.order[0]) blocks.push(blocks.shift()!);
  return { order: blocks.flat(), choiceOrder, position: 0, answers: {} };
}

function normalizeSQL(input: string) {
  const tokens =
    input
      .trim()
      .replace(/;$/, "")
      .match(/'[^']*'|\w+|[^\s]/g) ?? [];
  return JSON.stringify(
    tokens.map((token) =>
      token.startsWith("'") ? token : token.toLowerCase(),
    ),
  );
}

export function correct(q: Question, value = "") {
  if (q.id.startsWith("QUERYING"))
    return normalizeSQL(value) === normalizeSQL(q.answer);
  if (q.aliases) {
    return matchesIdentification(q.answer, q.aliases, value);
  }
  const normalize = (text: string) =>
    text.trim().replace(/\s+/g, " ").toLowerCase();
  return normalize(q.answer) === normalize(value);
}

function matchesIdentification(answer: string, aliases: string[], value: string) {
  if (/^\d+%$/.test(answer) && /^\d+(?:\.\d+)?\s*%?$/.test(value.trim())) {
    const expected = Number.parseFloat(answer);
    const number = Number.parseFloat(value);
    return number === expected || (!value.includes("%") && number === expected / 100);
  }

  const normalize = (text: string) => text.trim().toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[.;]$/, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([,():=+\/|])\s*/g, "$1");
  const accepted = [answer, ...aliases];
  const bareFunction = answer.match(/^([\w:@]+)\(\)$/);
  if (bareFunction) accepted.push(bareFunction[1]);
  return accepted.some(answer => normalize(answer) === normalize(value));
}

export function restore(subject: QuizKey): Progress {
  const saved = localStorage.getItem("finals-v1-" + subject);
  if (saved) {
    const progress: Progress = JSON.parse(saved);
    const legacyTotal = subject === "elective" ? 50 : 91;
    const valid = (a?: Attempt) => {
      if (!a) return true;
      // Resume earlier compilations at their original lengths until reset or retry.
      let expected = questions[subject].map(q => q.id);
      if ((subject === "elective" || subject === "web") && a.order.length === legacyTotal) {
        expected = [...lookup[subject].keys()].filter(id => !/^(quiz-|[wg]\d)/.test(id));
      } else if (subject === "web" && a.order.length === 151) {
        expected = expected.filter(id => !/^[wg]\d/.test(id));
      } else if (subject === "web" && a.order.length === 291) {
        expected = [...lookup.web.keys()];
      }
      const ids = new Set(a.order);
      return (
        a.order.length === expected.length &&
        expected.every((id) => ids.has(id)) &&
        Number.isInteger(a.position) &&
        a.order[a.position] &&
        a.answers
      );
    };
    if (
      Array.isArray(progress.scores) &&
      valid(progress.active) &&
      valid(progress.last)
    ) {
      progress.scores = progress.scores.map((score) =>
        typeof score === "number" ? { points: score, total: legacyTotal } : score,
      );
      return progress;
    }
  }
  return { scores: [] };
}
