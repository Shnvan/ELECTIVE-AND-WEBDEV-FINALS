import reviewers from "./professor-reviewers.json";
import type { Question } from "./quiz";

// Reword questions whose original answers relied on seeing the choices.
// The first answer is shown in feedback. Further entries are accepted variants.
const edits: Record<string, [prompt: string, answer: string, ...aliases: string[]]> = {
  "final-2": ["Which local development package bundles Apache and PHP?", "XAMPP"],
  "final-5": ["Which PHP comparison operator requires both the value and type to match?", "===", "strict equality", "identity operator"],
  "final-6": ["What is it called when a switch case continues into the next case because break was omitted?", "Fall-through", "fall through", "switch fall-through", "switch fall through"],
  "final-10": ["Which PHP function encodes special HTML characters for display?", "htmlspecialchars()", "htmlspecialchars"],
  "final-11": ["Database Management System.", "DBMS", "Database Management System", "Database Management System (DBMS)"],
  "final-13": ["What is the process of organizing tables to reduce redundancy and improve data integrity?", "Normalization", "database normalization"],
  "final-15": ["Which SQL join returns only rows that match the join condition in both tables?", "INNER JOIN"],
  "final-17": ["Which vulnerability occurs when malicious input changes the structure of an SQL query?", "Structured Query Language injection", "SQL injection"],
  "final-18": ["What SQL technique prepares a query with placeholders before binding user-supplied values?", "Prepared statements", "prepared statement", "parameterized query", "parameterized queries"],
  "final-20": ["What color does the browser give “Hello!” in the CSS example?", "Orange"],
  "final-28": ["Which design pattern separates an application into the Model, View and Controller?", "Model-View-Controller (MVC)", "model, view, controller"],
  "final-29": ["What is the {id} placeholder in /students/{id} called?", "Route parameter", "URL parameter", "dynamic URL parameter", "path parameter"],
  "final-30": ["What is a Laravel route with a stable name for URL generation called?", "Named route", "named routes"],
  "final-34": ["What database object does an Eloquent model typically represent?", "Database table", "table", "a database table"],
  "final-35": ["What Eloquent property lists the attributes allowed during mass assignment?", "$fillable", "fillable"],
  "final-39": ["What database constraint does unique() add to a column?", "Unique constraint", "uniqueness constraint", "unique"],
  "final-41": ["How many book records can Book::paginate(10) return on a full page?", "10", "10 records", "10 book records"],
  "final-42": ["Which Laravel pagination method uses a cursor for large ordered datasets?", "cursorPaginate()", "cursorPaginate"],
  "final-45": ["Which Laravel resource controller action lists the records in a collection?", "index", "index()"],
  "final-46": ["Which Laravel resource controller action saves a new record after a POST request?", "store", "store()"],
  "final-47": ["Which Laravel resource controller action saves changes to an existing record?", "update", "update()"],
  "final-48": ["Which Laravel resource controller action handles a DELETE request?", "destroy", "destroy()"],
  "final-49": ["What HTTP status code does Laravel normally return when route model binding cannot find the record?", "404", "404 Not Found", "HTTP 404"],
  "final-50": ["Which timestamp column does Laravel's SoftDeletes trait set when soft-deleting a record?", "deleted_at"],
  "final-51": ["What kind of Laravel class moves validation and authorization rules out of the controller?", "Form Request", "Form Request class", "FormRequest"],
  "final-52": ["Write the Laravel rule string that makes a title required and limits it to 100 characters.", "required|max:100", "max:100|required"],
  "final-53": ["What is the temporary session message shown after this redirect called?", "Flash message", "flash data", "session flash message"],
  "final-54": ["Which Laravel query builder method conditionally applies a clause, such as a filter?", "when()", "when"],
  "final-55": ["What file extension do Laravel Blade templates use?", ".blade.php", "blade.php"],
  "final-58": ["Which Blade directive displays a named section in a parent layout?", "@yield", "yield", "@yield('content')"],
  "final-59": ["Which Blade directive loops over a collection and supports an @empty fallback?", "@forelse", "forelse"],
  "final-61": ["Which Blade directive loads CSS and JavaScript entry points using Vite?", "@vite", "vite"],
  "final-63": ["Which Artisan command links public/storage to storage/app/public?", "php artisan storage:link", "storage:link"],
  "final-64": ["What is the name of the hidden input inserted by Blade's @csrf directive?", "_token"],
  "final-65": ["What Laravel technique uses a hidden field to handle a POST form as a DELETE request?", "Method spoofing", "@method('DELETE')", "HTTP method spoofing"],
  "final-67": ["Rank these selectors from highest to lowest specificity: class, element, and identifier (ID).", "Identifier, class, element", "identifier > class > element", "identifier selector, class selector, element selector", "ID, class, element", "ID > class > element"],
  "final-69": ["Which box-sizing value includes padding and border in the declared width?", "border-box", "box-sizing: border-box"],
  "final-70": ["Which flex-direction value stacks items vertically in the usual horizontal writing mode?", "column", "flex-direction: column"],
  "final-71": ["Which CSS layout system arranges dashboard panels across rows and columns?", "Grid Layout", "Grid", "CSS Grid", "CSS Grid Layout", "Cascading Style Sheets Grid Layout"],
  "final-72": ["What responsive design strategy starts with small-screen styles and adds rules for larger screens?", "Mobile-first design", "mobile first design", "mobile-first", "mobile first"],
  "final-77": ["Which attack does regenerating the session ID after login help prevent?", "Session fixation", "session fixation attack"],
  "final-80": ["What kind of Laravel middleware modifies the response after the request handler runs?", "After middleware", "after"],
  "final-81": ["Which file registers middleware aliases in Laravel 11?", "bootstrap/app.php"],
  "final-83": ["Which Gate method registers a callback that runs before the normal authorization check?", "Gate::before()", "Gate::before", "before()"],
  "final-85": ["What intermediate table links user IDs to role IDs in a many-to-many relationship?", "Pivot table", "junction table", "join table", "bridge table"],
  "final-86": ["What constraint on profiles.user_id limits each user to at most one profile?", "Unique constraint", "unique", "unique()"],
  "final-87": ["Which Eloquent relationship method on Department represents its multiple Student records?", "hasMany()", "hasMany", "hasMany(Student::class)"],
  "final-88": ["In a many-to-many relationship, what table stores a row for each association?", "Pivot table", "junction table", "join table", "bridge table"],
  "final-89": ["Which method in this code removes the association while leaving both models intact?", "detach()", "detach", "detach(101)"],
  "final-93": ["What is a child record whose foreign key refers to a missing parent called?", "Orphan record", "orphaned record", "orphan"],
  "final-94": ["What value does nullOnDelete() assign to a nullable foreign key after its parent is deleted?", "NULL"],
  "ml-2": ["What form of human communication depends on context?", "Natural language"],
  "ml-3": ["What language consists of precisely defined binary instructions executed by a processor?", "Machine language", "machine code"],
  "ml-8": ["What deep learning architecture underlies BERT and GPT and models relationships in language?", "Transformer", "Transformers", "Transformer architecture"],
  "ml-11": ["In “Book a room in New York City,” what is the user trying to do?", "Book a room", "booking a room", "book a hotel room", "reserve a room", "room booking"],
  "ml-12": ["What is the named field “city” called when it is filled with the value “New York City”?", "Slot"],
  "ml-21": ["What is it called when a user asks a digital assistant a spoken question and hears its reply?", "Voice-based interaction (VBI)"],
  "ml-22": ["Which speech pipeline stage captures audio and reduces background noise before recognition?", "Audio capture and preprocessing", "audio preprocessing", "preprocessing", "noise reduction"],
  "ml-25": ["Which speech recognition process uses language context and probability to select a plausible word sequence?", "Language modeling and decoding", "language modelling and decoding", "language modeling", "language modelling", "decoding"],
  "ml-27": ["What technology should turn an assistant’s written reply into audible speech?", "Text-to-Speech (TTS)", "speech synthesis"],
  "ml-53": ["What score represents how sure a pose estimator is about a detected keypoint?", "Keypoint confidence score", "keypoint confidence", "confidence score", "confidence"],
  "ml-56": ["What type of gesture is identified by keypoint movement across successive frames?", "Dynamic gesture"],
  "ml-59": ["Which step links a recognized hand raise to advancing a slide?", "Gesture-to-command mapping", "gesture mapping", "gesture command mapping"],
  "ml-60": ["In reinforcement learning, which component returns the next state and reward after an action?", "Environment", "the environment"],
  "ml-68": ["What kind of reward represents a penalty for hitting a wall in reinforcement learning?", "Negative reward", "a negative reward", "penalty"],
  "ml-69": ["What is the sum of the rewards collected over a sequence of actions called?", "Cumulative reward", "total reward", "return"],
};

const abbreviations: Record<string, string> = {
  "ml-33": "RL",
};

// Look up the original wording by page as well as title. "Feature extraction"
// and "Pagination" each occur in different sections with different definitions.
type FinalsItem = Question & { term: string; pages: number[] };

function definition(q: FinalsItem) {
  const pages = q.id.startsWith("ml-") ? reviewers.elective : reviewers.web;
  const page = q.id === "final-42" ? 5 : q.pages[0];
  const text = pages[page - 1].find(([kind, title]) => kind === "term" && title === q.term)?.[2];
  if (typeof text !== "string") throw new Error("Missing reviewer definition for " + q.id);
  return text;
}

// Keep the applied question when it asks for a calculation, output, command,
// or a different concept from the entry heading.
const appliedElective = new Set([11, 12, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 60, 68]);
const appliedWeb = new Set([
  3, 6, 7, 8, 14, 20, 23, 24, 27, 32, 38, 41, 43, 44,
  52, 57, 63, 67, 68, 84, 86, 89, 90, 91, 92,
]);

// Where a definition names the requested value, omit only that value.
const blanks: Record<number, string> = {
  1: "print", 9: "global $x;", 12: "primary key", 25: ".env", 26: "public/index.php",
  29: "route parameter", 31: "Illuminate\\Http\\Request", 34: "database table",
  37: "php artisan db:seed", 39: "uniqueness constraint", 42: "cursorPaginate()",
  49: "404", 50: "deleted_at", 54: "when()", 55: ".blade.php", 58: "@yield", 60: "$slot",
  64: "_token", 66: "cascade", 70: "column", 71: "Grid", 72: "Mobile-first",
  77: "session fixation", 80: "after middleware", 81: "bootstrap/app.php",
  85: "pivot table", 87: "hasMany(Student::class)", 88: "Pivot table", 94: "NULL",
};

// Show scenarios separately so the main prompt stays verbatim.
const electiveScenarios = new Set([4, 6, 10, 13, 15, 16, 21, 29, 31, 55, 56, 59, 61, 62, 64, 66, 67]);
const webHints: Record<number, string> = {
  4: "PHP · $x", 5: "== versus _____", 19: "PDO", 26: "Public entry point", 31: "Laravel · Fully qualified class",
  39: "unique()", 40: "Eloquent · Book", 45: "_____ / show", 46: "create / _____", 47: "edit / _____", 48: "Resource controller",
  49: "Route model binding", 50: "SoftDeletes", 56: "Blade · $name",
  59: "_____ / @empty", 69: "box-sizing", 81: "Laravel 11 middleware aliases", 83: "Gate method", 94: "nullOnDelete()",
};

// Applied questions retain their own prompts. Show the source example or
// notation in feedback while still accepting the original short answers.
const appliedAnswers: Record<string, string> = {
  "ml-11": "booking a room",
  "final-6": "fall through",
  "final-67": "ID > class > element",
  "final-68": "Content → Padding → Border → Margin",
  "final-89": "detach(101)",
  "final-91": "two queries",
};

function identificationClue(q: FinalsItem, original: string) {
  const n = Number(q.id.split("-")[1]);
  const elective = q.id.startsWith("ml-");
  if ((elective ? appliedElective : appliedWeb).has(n)) {
    const expected = elective && n >= 37 && n <= 40 ? q.term : appliedAnswers[q.id];
    return { prompt: original, expected };
  }

  const text = definition(q);
  // Use the source heading for feedback, excluding pipeline step numbers.
  if (elective) return {
    prompt: text, context: electiveScenarios.has(n) ? original : q.context,
    expected: q.term.replace(/^\d+\.\s*/, ""),
  };
  const hidden = blanks[n];
  if (hidden && !text.includes(hidden)) throw new Error("Missing identification blank for " + q.id);
  // Some WebDev prompts ask for just one part of a compound heading.
  const partial: Record<number, string> = {
    5: "===", 45: "index", 46: "store", 47: "update", 59: "@forelse", 69: "border-box",
  };
  return {
    prompt: hidden ? text.replace(hidden, "_____") : text, context: webHints[n] ?? q.context,
    expected: hidden ?? partial[n] ?? q.term,
  };
}

const reviewerAliases: Record<string, string[]> = {
  "ml-5": ["STT", "ASR / STT", "Automatic Speech Recognition (ASR / STT)", "Speech-to-Text", "Speech to Text"],
  "ml-26": ["Natural Language Understanding and response generation", "NLU", "Natural Language Understanding", "Natural Language Understanding (NLU)"],
  "ml-29": ["With Me Work (Prosci framework)"],
  "final-19": ["PDO::query()", "PDO::query"],
  "final-30": ["Named routes"],
  "final-31": ["Request"],
  "final-59": ["@forelse / @empty"],
  "final-53": ["Flash messages"],
  "final-66": ["cascade"],
  "final-68": ["Content > Padding > Border > Margin", "Content -> Padding -> Border -> Margin"],
  "final-91": ["two", "2 queries"],
};

export function asIdentification(q: FinalsItem): Question {
  const [original, keyedAnswer, ...aliases] = edits[q.id] ??
    [q.prompt, q.choices["ABCDE".indexOf(q.answer)]];
  const { expected, ...clue } = identificationClue(q, original);
  aliases.push(...(reviewerAliases[q.id] ?? []));
  if (q.solution && !q.matrix) aliases.push(q.solution);
  const expanded = keyedAnswer.match(/^(.+) \(([A-Z]{2,})\)$/);
  const answer = expanded?.[1] ?? keyedAnswer;
  const abbreviation = expanded?.[2] ?? abbreviations[q.id];
  if (abbreviation) {
    aliases.push(abbreviation, `${answer} (${abbreviation})`);
  }
  if (answer.includes("-") && /^[a-z -]+$/i.test(answer)) {
    aliases.push(answer.replaceAll("-", " "));
  }
  if (expected && expected !== answer) {
    aliases.push(answer);
    const bareFunction = answer.match(/^([\w:@]+)\(\)$/);
    if (bareFunction) aliases.push(bareFunction[1]);
  }
  return { ...q, ...clue, answer: expected ?? answer, aliases, choices: [] };
}
