// Validator Boost-X 20261229 — written fresh for this edition.
// Validates POSTS.json (empty skeleton, or 4 quote-post URLs from
// @Arifegy2) against POST_TEXTS.md (4 drafted quote texts, each aimed
// at a distinct @makefunai pool post above the floor). Every text must
// carry make.fun and @makefunai, end with the play code as its last
// word, contain that code exactly once, and fit 280 X-weighted chars.
// Prints PASS/FAIL per check plus an "N/N PASS" summary; exits nonzero
// on any failure. When MAKEFUN_OUTPUT_DIR is set, POSTS.json is also
// copied there (the grader's /output stand-in).

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PLAY_CODE = "makefun-lemur-burrow-yak";
const FLOOR_ID = 2134386836470653401n;
const LIMIT = 280;

const root = dirname(fileURLToPath(import.meta.url));
let passed = 0;
let total = 0;

function check(name: string, ok: boolean, detail = ""): void {
  total += 1;
  if (ok) passed += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`);
}

// X weighted length: a URL counts 23; code points in the weight-1
// ranges (0-4351, 8192-8205, 8208-8223, 8242-8247) count 1, the rest 2.
function weightedLength(text: string): number {
  const plain = (s: string): number => {
    let n = 0;
    for (const ch of s) {
      const cp = ch.codePointAt(0) as number;
      const light =
        cp <= 4351 ||
        (cp >= 8192 && cp <= 8205) ||
        (cp >= 8208 && cp <= 8223) ||
        (cp >= 8242 && cp <= 8247);
      n += light ? 1 : 2;
    }
    return n;
  };
  let length = 0;
  let cursor = 0;
  for (const m of text.matchAll(/https?:\/\/\S+/g)) {
    length += plain(text.slice(cursor, m.index)) + 23;
    cursor = (m.index as number) + m[0].length;
  }
  return length + plain(text.slice(cursor));
}

// --- POSTS.json ------------------------------------------------------------
const parsed: unknown = JSON.parse(readFileSync(join(root, "POSTS.json"), "utf8"));
const postUrls: string[] =
  parsed !== null &&
  typeof parsed === "object" &&
  Array.isArray((parsed as { posts?: unknown }).posts)
    ? ((parsed as { posts: string[] }).posts as string[])
    : [];

check(
  "POSTS.json holds 0 (skeleton) or 4 URLs",
  postUrls.length === 0 || postUrls.length === 4,
  `found ${postUrls.length}`,
);

const quoteIds: bigint[] = [];
postUrls.forEach((url, i) => {
  const m = url.match(/^https:\/\/x\.com\/Arifegy2\/status\/(\d+)$/);
  check(`quote URL ${i + 1} is https://x.com/Arifegy2/status/<id>`, m !== null, url);
  if (m !== null) quoteIds.push(BigInt(m[1]));
});

check(
  "quote URLs unique",
  new Set(postUrls).size === postUrls.length &&
    new Set(quoteIds.map(String)).size === quoteIds.length,
);

let ascending = quoteIds.length === postUrls.length;
for (let i = 1; i < quoteIds.length; i += 1) {
  if (quoteIds[i] <= quoteIds[i - 1]) ascending = false;
}
check("quote IDs strictly ascending", ascending);

// --- POST_TEXTS.md ---------------------------------------------------------
const md = readFileSync(join(root, "POST_TEXTS.md"), "utf8");

const texts = [...md.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
check("POST_TEXTS.md carries exactly 4 quoted texts", texts.length === 4, `found ${texts.length}`);

const targetIds = [...md.matchAll(/https:\/\/x\.com\/makefunai\/status\/(\d+)/g)].map((m) =>
  BigInt(m[1]),
);
check(
  "POST_TEXTS.md names exactly 4 @makefunai targets",
  targetIds.length === 4,
  `found ${targetIds.length}`,
);

texts.forEach((text, i) => {
  const label = `text ${i + 1}`;
  check(`${label} contains make.fun`, text.includes("make.fun"));
  check(`${label} contains @makefunai`, text.includes("@makefunai"));
  const words = text.trim().split(/\s+/);
  check(
    `${label} last word is the play code`,
    words[words.length - 1] === PLAY_CODE,
    `last=${words[words.length - 1]}`,
  );
  const len = weightedLength(text);
  check(`${label} weighted length <= ${LIMIT}`, len <= LIMIT, `weighted=${len}`);
  check(
    `${label} play code exactly once`,
    text.split(PLAY_CODE).length - 1 === 1,
    `count=${text.split(PLAY_CODE).length - 1}`,
  );
});

check("quote texts unique", new Set(texts).size === texts.length, `unique=${new Set(texts).size}/${texts.length}`);

// Each quote must be newer than the pool post it answers (paired by order).
const pairs = Math.min(quoteIds.length, targetIds.length);
for (let i = 0; i < pairs; i += 1) {
  check(
    `quote ${i + 1} ID above target ${i + 1} ID`,
    quoteIds[i] > targetIds[i],
    `${quoteIds[i]} > ${targetIds[i]}`,
  );
}

check(
  "target IDs unique",
  new Set(targetIds.map(String)).size === targetIds.length,
);
targetIds.forEach((id, i) => {
  check(`target ${i + 1} ID above floor ${FLOOR_ID}`, id > FLOOR_ID, id.toString());
});

// --- Optional copy for the grader ------------------------------------------
const outDir = process.env.MAKEFUN_OUTPUT_DIR;
if (outDir) {
  mkdirSync(outDir, { recursive: true });
  copyFileSync(join(root, "POSTS.json"), join(outDir, "POSTS.json"));
  check("POSTS.json copied to MAKEFUN_OUTPUT_DIR", existsSync(join(outDir, "POSTS.json")));
}

console.log(`${passed}/${total} PASS`);
process.exit(passed === total ? 0 : 1);
