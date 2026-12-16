import { questions } from "./quiz";
import descriptions from "./descriptions.json";
import type { Question, Subject } from "./quiz";

// Original compilation group IDs and the ten-item sections of each additional PDF.
const topics: Record<Subject, Record<string, string>> = {
  elective: {
    "2": "Natural language processing and translation",
    "4": "Voice user interfaces",
    "7": "AI and machine learning",
    "6": "Human movement and gestures",
    "8": "Reinforcement learning",
  },
  web: {
    "5": "PHP fundamentals",
    "1": "Relational databases and SQL",
    QUERYING: "Relational databases and SQL",
    "3": "Laravel setup and request lifecycle",
    "4": "MVC, routes and controllers",
    "7": "CRUD and forms",
    "8": "Blade and frontend integration",
    "9": "CSS and responsive design",
    "10": "Authentication and authorization",
    "11": "Migrations and Eloquent",
  },
};
const sections = {
  elective: ["4", "2", "7", "6", "8"],
  web: ["5", "3", "4", "8", "11", "7"],
};
const webSections: Record<string, string> = {
  w5: "5", w6: "1", w7: "3", w8: "4", w9: "8", w10: "11", w11: "7",
  g1: "7", g3: "1", g4: "10", g5: "11", g6: "4", g7: "8", g8: "3",
};

export function studyNote(subject: Subject, q: Question) {
  const notes: Record<string, { term: string; description: string; example?: string }> = descriptions[subject];
  const note = notes[q.id];
  return { ...note, example: note.example ?? q.context ?? q.code };
}

export function studyGroups(subject: Subject) {
  const groups = new Map<string, Question[]>();
  for (const q of questions[subject]) {
    const [group, number] = q.id.split("-");
    const key = group === "quiz"
      ? sections[subject][Math.floor((Number(number) - 1) / 10)]
      : webSections[group] ?? group;
    const title = topics[subject][key] ?? "Other topics";
    if (!groups.has(title)) groups.set(title, []);
    groups.get(title)!.push(q);
  }
  return groups;
}

