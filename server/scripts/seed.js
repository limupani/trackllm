// Fills the database with sample traces for Dashboard demos and performance checks (T11).
// Usage: npm run seed -- --count 200 --reset
// Reads only DATABASE_PATH and the rule settings. It never calls a provider and needs no provider key.
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { z } from "zod";
import { loadConfig } from "../src/config.js";
import { openDatabase, closeDatabase } from "../src/db/database.js";
import { createTraceRepository } from "../src/repositories/trace-repository.js";
import { createEvaluationRepository } from "../src/repositories/evaluation-repository.js";
import { createEvaluationService } from "../src/services/evaluation-service.js";

export const DEFAULT_COUNT = 200;
export const MAX_COUNT = 20_000;

// Clearly fake names and prices (USD per 1,000,000 tokens), so seeded traces never pass for real ones.
export const SEED_PRICES = {
  "seed-model-small": { input: 0.2, output: 0.8 },
  "seed-model-large": { input: 3, output: 12 },
};

const RANDOM_SEED = 20261205;
const SPREAD_MS = 30 * 24 * 60 * 60 * 1000;
// Newest trace is at least a minute old, so even a 30 s time-out was received before the anchor.
const MIN_AGE_MS = 60 * 1000;
const ERROR_SHARE = 0.08;
const BAD_ANSWER_SHARE = 0.1;
const TIMEOUT_MS = 30_000;

const SYSTEM_PROMPT = "You are a helpful study assistant for university students.";

const QUESTIONS = [
  ["Can you explain recursion with a simple example?", "recursion"],
  ["What is the difference between a process and a thread?", "processes and threads"],
  ["How does a hash table handle collisions?", "hash tables"],
  ["Explain Big-O notation in simple words.", "Big-O notation"],
  ["What does normalization mean in databases?", "database normalization"],
  ["How do I prepare for a data structures exam in one week?", "exam preparation"],
  ["What is the difference between TCP and UDP?", "TCP and UDP"],
  ["Can you summarise how photosynthesis works?", "photosynthesis"],
  ["How do I write a good thesis statement for an essay?", "thesis statements"],
  ["What is a REST API and how is it different from GraphQL?", "REST and GraphQL"],
  ["Explain the difference between supervised and unsupervised learning.", "machine learning"],
  ["How does binary search work and when can I use it?", "binary search"],
  ["What are SQL joins? Give an example of a left join.", "SQL joins"],
  ["How should I cite a website in APA style?", "APA citations"],
  ["What is the time complexity of quicksort and why?", "quicksort"],
  ["Explain object-oriented programming to a beginner.", "object-oriented programming"],
  ["What is a deadlock and how can it be prevented?", "deadlocks"],
  ["How do I calculate the derivative of x squared times sin x?", "the product rule"],
  ["What is the difference between mean, median and mode?", "averages"],
  ["Can you explain how DNS resolves a domain name?", "DNS"],
  ["How do I manage my time during final exams?", "time management"],
  ["What does a compiler do, step by step?", "compilers"],
  ["Explain Git branches and merging in simple terms.", "Git branching"],
  ["What is the difference between a stack and a queue?", "stacks and queues"],
  ["How does public key encryption work?", "public key encryption"],
  ["What is Newton's second law with an everyday example?", "Newton's second law"],
  ["How do I structure a final year project report?", "project reports"],
  ["What is a primary key and why does every table need one?", "primary keys"],
  ["Explain the event loop in JavaScript.", "the JavaScript event loop"],
  ["What is the difference between HTTP and HTTPS?", "HTTP and HTTPS"],
];

// Good answers avoid every phrase in rules.json, so only the bad answers below get flagged.
const ANSWER_SENTENCES = [
  "Start with the core idea and then look at one small example.",
  "A common mistake is to memorise the definition without trying it yourself.",
  "Draw a quick diagram, because it makes the steps much easier to follow.",
  "Try writing the steps in your own words after reading them once.",
  "Your course textbook usually has a worked example in the same chapter.",
  "Compare it with the related idea from last week to see what is different.",
  "Practise with two or three past paper questions to check your understanding.",
  "In short, the key point is to understand why each step is needed.",
  "If one part is still unclear, ask about that part on its own.",
  "Most exam questions test this with a short scenario rather than a definition.",
  "Keep a one-page summary so you can revise it quickly before the exam.",
  "Explaining it to a classmate is a good way to find gaps in your understanding.",
  "Look at the edge cases as well, because they often appear in viva questions.",
  "Once this is clear, the next topic in the syllabus builds directly on it.",
];

// Each fails at least one rule (docs/EVALUATION_RULES.md): empty, too short, or an error phrase.
const BAD_ANSWERS = [
  "",
  "   ",
  "OK.",
  "Not sure.",
  "Yes, it does.",
  "I'm sorry, but I can't help with that request.",
  "Something went wrong while preparing this answer. Please try again.",
  "As an AI language model, I do not have access to your course notes.",
];

const ERRORS = [
  { message: `Request timed out after ${TIMEOUT_MS} ms`, latency: () => TIMEOUT_MS },
  { message: "Rate limit reached for requests (429). Please try again later.", latency: (between) => between(80, 400) },
];

/** mulberry32: a tiny seeded generator, so the same command always gives the same data. */
function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const countSchema = z.coerce
  .number({ error: `--count must be a whole number from 1 to ${MAX_COUNT}` })
  .int(`--count must be a whole number from 1 to ${MAX_COUNT}`)
  .min(1, `--count must be a whole number from 1 to ${MAX_COUNT}`)
  .max(MAX_COUNT, `--count must be a whole number from 1 to ${MAX_COUNT}`);

/**
 * Read the command-line options. Throws with a readable message on bad input.
 * @param {string[]} argv Arguments after the script name.
 * @returns {{ count: number, reset: boolean }}
 */
export function parseSeedArgs(argv) {
  const { values } = parseArgs({
    args: argv,
    options: { count: { type: "string" }, reset: { type: "boolean", default: false } },
    strict: true,
    allowPositionals: false,
  });
  const result = countSchema.safeParse(values.count ?? DEFAULT_COUNT);
  if (!result.success) throw new Error(result.error.issues[0].message);
  return { count: result.data, reset: values.reset };
}

/**
 * Refuse an in-memory database: the seeded data would vanish when the script ends.
 * @param {string} path
 */
export function assertFileDatabase(path) {
  if (path.trim() === ":memory:") {
    throw new Error("DATABASE_PATH is :memory:, so the seeded traces would be lost. Use a file path.");
  }
}

/**
 * The time traces are counted back from: the start of the current UTC hour,
 * so two runs in the same hour give identical data.
 * @param {Date} now
 * @returns {Date}
 */
export function anchorTime(now) {
  const anchor = new Date(now);
  anchor.setUTCMinutes(0, 0, 0);
  return anchor;
}

function costUsd(model, inputTokens, outputTokens) {
  const price = SEED_PRICES[model];
  const cost = (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
  return Math.round(cost * 1e8) / 1e8;
}

/**
 * Build `count` fake traces with camelCase fields (no id), spread over the 30 days before `anchor`.
 * About 8% are errors and about 10% are bad answers that the rule checks flag.
 * @param {number} count
 * @param {Date} anchor See anchorTime().
 * @returns {object[]}
 */
export function generateTraces(count, anchor) {
  const random = createRandom(RANDOM_SEED);
  const between = (min, max) => min + Math.floor(random() * (max - min + 1));
  const pick = (list) => list[Math.floor(random() * list.length)];
  const models = Object.keys(SEED_PRICES);
  const anchorMs = anchor.getTime();
  const traces = [];

  for (let i = 0; i < count; i += 1) {
    const model = random() < 0.65 ? models[0] : models[1];
    const [question, topic] = pick(QUESTIONS);
    const startMs = anchorMs - MIN_AGE_MS - Math.floor(random() * (SPREAD_MS - MIN_AGE_MS));
    const prompt = `system: ${SYSTEM_PROMPT}\nuser: ${question}`;
    const inputTokens = Math.ceil(prompt.length / 4);
    const kind = random();

    let trace;
    if (kind < ERROR_SHARE) {
      const error = pick(ERRORS);
      trace = {
        model, prompt, response: null, inputTokens: null, outputTokens: null, totalTokens: null,
        costUsd: null, latencyMs: error.latency(between), status: "error", errorMessage: error.message,
      };
    } else {
      const isBad = kind < ERROR_SHARE + BAD_ANSWER_SHARE;
      const response = isBad
        ? pick(BAD_ANSWERS)
        : [`Here is a short explanation of ${topic}.`, ...Array.from({ length: between(1, 8) }, () => pick(ANSWER_SENTENCES))].join(" ");
      const outputTokens = Math.ceil(response.length / 4);
      const slow = model === models[1];
      trace = {
        model, prompt, response, inputTokens, outputTokens, totalTokens: inputTokens + outputTokens,
        costUsd: costUsd(model, inputTokens, outputTokens),
        latencyMs: isBad ? between(200, 1500) : slow ? between(800, 6000) : between(300, 2500),
        status: "success", errorMessage: null,
      };
    }

    traces.push({
      timestamp: new Date(startMs).toISOString(),
      receivedAt: new Date(startMs + trace.latencyMs + between(5, 60)).toISOString(),
      provider: "openai",
      ...trace,
    });
  }
  return traces;
}

/**
 * Store the traces through the repositories in one transaction, then run the rule checks.
 * With `reset`, every existing trace (and its evaluation and manual flag) is deleted in the same transaction.
 * @param {import("better-sqlite3").Database} db
 * @param {{ traces: object[], reset?: boolean, settings: { minResponseLength: number, errorKeywords: string[] } }} options
 * @returns {{ count: number, flagged: number, deleted: number }}
 */
export function seedDatabase(db, { traces, reset = false, settings }) {
  const traceRepository = createTraceRepository(db);
  const evaluationRepository = createEvaluationRepository(db);
  const evaluationService = createEvaluationService({ traceRepository, evaluationRepository, settings });
  // Random ids, like real ingest, so seeding again without --reset adds traces instead of failing.
  const ids = traces.map(() => randomUUID());

  let deleted = 0;
  db.transaction(() => {
    if (reset) deleted = traceRepository.deleteAll();
    traces.forEach((trace, index) => traceRepository.insert({ ...trace, id: ids[index] }));
  })();
  // One transaction for all evaluations: one disk sync instead of one per trace.
  db.transaction(() => ids.forEach((id) => evaluationService.evaluate(id)))();

  const flagged = ids.filter((id) => evaluationRepository.findByTraceId(id)?.rulesFlagged).length;
  return { count: ids.length, flagged, deleted };
}

function main(argv) {
  const { count, reset } = parseSeedArgs(argv);
  const { databasePath, rules } = loadConfig();
  assertFileDatabase(databasePath);

  const started = performance.now();
  const db = openDatabase(databasePath);
  try {
    if (reset) console.warn(`Warning: --reset deletes every trace, evaluation result and manual flag in ${databasePath}`);
    const traces = generateTraces(count, anchorTime(new Date()));
    const result = seedDatabase(db, { traces, reset, settings: rules });
    const seconds = ((performance.now() - started) / 1000).toFixed(2);
    if (reset) console.log(`Deleted ${result.deleted} existing traces.`);
    console.log(`Seeded ${result.count} traces, ${result.flagged} flagged, in ${seconds} s. Database: ${databasePath}`);
  } finally {
    closeDatabase(db);
  }
}

if (import.meta.main) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error(`Seed failed: ${err.message}`);
    process.exitCode = 1;
  }
}
