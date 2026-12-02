// SPOILER — Pitch a Game in One Line entry.
//
// The pitch: a murder mystery where you already know the ending. The
// inversion is the hook — mysteries are normally about discovering what
// happened, but here the player enforces what will happen while the
// suspects fight the script. That tug-of-war is the whole game in one
// line: a named game, a clear mechanic, and a moment of play you can
// picture on first read.
//
// The entry is a single fixed line. Nothing is fetched, nothing is
// timed, nothing is random, so repeated runs always write the same file.
// Validation happens before any I/O, so a bad entry fails loudly instead
// of leaving a half-written output behind.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Contest gate: entry.txt must be UTF-8 text of 1 to 140 characters.
const ENTRY_LIMIT = 140;

// The entry itself. Kept verbatim: one line, no trailing newline.
const ENTRY =
  "SPOILER: a murder mystery where you already know the ending — your job is to make it happen, while the suspects keep trying to escape it.";

// How the output directory is chosen: the harness sets
// MAKEFUN_OUTPUT_DIR; outside the harness we fall back to /output.
const DEFAULT_OUTPUT_DIR = "/output";
// The entry is written as-is, with no trailing newline added.
const OUTPUT_FILENAME = "entry.txt";

// Length in code points, so characters outside the BMP count once each
// instead of twice the way a plain `.length` would count them.
function countChars(line: string): number {
  let total = 0;
  for (const _ch of line) total += 1;
  return total;
}

// One rule of the contest gate: a name, and a test that throws when the
// entry breaks it. Keeping the rules as data means adding a rule is one
// entry in this list, not a new branch in the pipeline.
type GateRule = { name: string; test: (line: string) => void };

const GATE_RULES: GateRule[] = [
  {
    name: "not empty or only whitespace",
    test: (line) => {
      if (line.length === 0 || line.trim().length === 0) {
        throw new Error("entry is empty or only whitespace");
      }
    },
  },
  {
    name: `within 1 to ${ENTRY_LIMIT} characters`,
    test: (line) => {
      const len = countChars(line);
      if (len < 1 || len > ENTRY_LIMIT) {
        throw new Error(
          `entry is ${len} characters, outside the 1 to ${ENTRY_LIMIT} limit`,
        );
      }
    },
  },
  {
    name: "no leading or trailing whitespace",
    test: (line) => {
      if (line.trim() !== line) {
        throw new Error("entry has leading or trailing whitespace");
      }
    },
  },
  {
    name: "a single line",
    test: (line) => {
      if (line.includes("\n") || line.includes("\r")) {
        throw new Error("entry must be a single line");
      }
    },
  },
  {
    name: "no control characters",
    test: (line) => {
      for (const ch of line) {
        if (ch.charCodeAt(0) < 0x20) {
          throw new Error("entry contains a control character");
        }
      }
    },
  },
];

// Every rule the contest imposes on the entry, checked up front.
function validateEntry(line: string): void {
  for (const rule of GATE_RULES) {
    rule.test(line);
  }
}

function resolveOutputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? DEFAULT_OUTPUT_DIR;
}

function emitEntry(line: string, dir: string): string {
  mkdirSync(dir, { recursive: true });
  const target = join(dir, OUTPUT_FILENAME);
  writeFileSync(target, line, "utf8");
  return target;
}

// Pipeline: validate first, then write, then report. Nothing is written
// until every check has passed, so a failed run leaves no output behind.
function main(): void {
  validateEntry(ENTRY);
  const target = emitEntry(ENTRY, resolveOutputDir());
  console.log(`wrote ${countChars(ENTRY)}-character entry to ${target}`);
}

main();
