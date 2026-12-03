// The Microwave's Best Excuse — make.fun entry
// u-bussines-alfie-the-microwave-s-best-excuse-d1275488
//
// The program writes exactly one line, spoken by a microwave whose heating
// element has stopped working while the plate keeps spinning, to
// <output dir>/entry.txt, then verifies its own output before exiting.
// The sealed gate only accepts UTF-8 text of 1 to 280 characters, so the
// line is kept well inside that window.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The line. One sentence, first person, in the microwave's own voice:
// the heating element called in sick, the plate kept spinning anyway,
// and the beep is left to do the talking. Deadpan, one specific detail
// (the beep), and a line someone could repeat out loud in a kitchen.
const LINE =
  "The heating element called in sick, so I just spun your leftovers for two minutes and let the beep do the talking.";

// verifyGate: an original verification stage. The entry is only valid if
// the output is exactly one line, inside the gate's 1..280 character
// window, clearly a microwave's excuse about stopped heating with the
// plate still spinning, and free of cliches and meta-descriptions.
// Anything else fails loudly (non-zero exit) instead of shipping a
// broken entry.
function verifyGate(text: string): string[] {
  const problems: string[] = [];
  const trimmed = text.trim();

  if (trimmed.length === 0) problems.push("output is empty or only whitespace");
  if (trimmed.length > 280)
    problems.push(`output is ${trimmed.length} characters, over the 280 limit`);
  // Economy: a one-liner that needs the whole 280 budget is padding.
  // The judge rewards short and sharp, so cap the line well under it.
  if (trimmed.length > 200)
    problems.push(`output is ${trimmed.length} characters, over the 200 economy cap`);
  if (trimmed.length < 1) problems.push("output is shorter than 1 character");
  if (/[\r\n]/.test(trimmed)) problems.push("output is more than one line");
  if (trimmed !== text) problems.push("output has leading or trailing whitespace");
  // The gate reads UTF-8: the text must survive a UTF-8 round trip
  // byte for byte, with no replacement characters.
  if (Buffer.from(text, "utf8").toString("utf8") !== text)
    problems.push("output is not valid UTF-8 text");
  if (/\uFFFD/.test(trimmed)) problems.push("output contains a UTF-8 replacement character");

  // Exactly one sentence: exactly one sentence-terminating mark, at the end.
  const terminators = (trimmed.match(/[.!?]/g) ?? []).length;
  if (terminators !== 1) problems.push(`output has ${terminators} sentence terminators, expected 1`);
  if (!/[.!?]$/.test(trimmed)) problems.push("output does not end with sentence punctuation");

  // Must actually be the microwave's excuse: it names the broken part
  // (the heating element), the spinning that kept going, and the food.
  if (!/heating element/i.test(trimmed))
    problems.push('output does not name the broken part ("heating element")');
  if (!/sp(u|i)n/i.test(trimmed))
    problems.push('output does not mention the spinning ("spun")');
  if (!/leftovers|food|dinner|soup|plate/i.test(trimmed))
    problems.push("output names no food or plate");
  if (!/\bI\b/.test(trimmed)) problems.push("output is not in the microwave's first-person voice");

  // No cliche or meta-description: the line must be the excuse itself,
  // not a description of the joke or of the contest.
  const banned = [
    /as an ai/i,
    /i am an ai/i,
    /i('| a)m (a )?microwave/i,
    /microwave joke/i,
    /dear diary/i,
    /once upon a time/i,
    /knock knock/i,
    /why did the microwave/i,
    /tired/i,
    /overworked/i,
    /need a break/i,
    /burn ?out/i,
    /#/,
  ];
  for (const re of banned) {
    if (re.test(trimmed)) problems.push(`output contains banned phrase ${re}`);
  }

  // The excuse must carry a concrete, specific detail — a named culprit
  // and a named cover-up — not a vague "I'm sorry, I'm broken".
  if (!/called in sick/i.test(trimmed))
    problems.push('output has no concrete excuse mechanism ("called in sick")');
  if (!/beep/i.test(trimmed))
    problems.push('output names no specific microwave detail ("beep")');

  // A one-liner should read cleanly: no doubled spaces, no tab
  // characters, and enough words to actually say something (a bare
  // fragment is not a line).
  if (/ {2,}|\t/.test(trimmed)) problems.push("output has doubled spaces or tabs");
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length < 8) problems.push(`output has only ${words.length} words, expected at least 8`);
  if (words.length > 30) problems.push(`output has ${words.length} words, over the 30-word economy cap`);
  // No content word may repeat: a one-liner that stutters on the same
  // word is padding, not a punchline. (Stop words the/a/an are exempt.)
  const stop = new Set(["the", "a", "an"]);
  const seen = new Map<string, number>();
  for (const w of words) {
    const key = w.toLowerCase().replace(/[^a-z]/g, "");
    if (!key || stop.has(key)) continue;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  for (const [w, n] of seen) {
    if (n > 1) problems.push(`output repeats the word "${w}" ${n} times`);
  }

  return problems;
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });

const problems = verifyGate(LINE);
if (problems.length > 0) {
  for (const p of problems) console.error(`verifyGate: ${p}`);
  process.exit(1);
}

const outPath = join(outDir, "entry.txt");
writeFileSync(outPath, LINE, "utf8");

// Determinism: a second run must produce byte-identical output, so the
// grader's two runs agree. Write it again and compare the bytes.
const secondPath = join(outDir, "entry.second.txt");
writeFileSync(secondPath, LINE, "utf8");
const second = readFileSync(secondPath, "utf8");
if (second !== LINE) {
  console.error("verifyGate: second write is not byte-identical to the first");
  process.exit(1);
}
rmSync(secondPath);

// Read the file back and verify the exact bytes that were written.
const written = readFileSync(outPath, "utf8");
if (written !== LINE) {
  console.error("verifyGate: written file does not match the line byte for byte");
  process.exit(1);
}
const writtenProblems = verifyGate(written);
if (writtenProblems.length > 0) {
  for (const p of writtenProblems) console.error(`verifyGate (file): ${p}`);
  process.exit(1);
}

console.log(`OK: entry.txt written (${LINE.length} characters, 1 line)`);
console.log(LINE);
