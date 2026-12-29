// Boost-X Daily 20261229 validator for this make.fun bounty entry.
// Dependency-free and deterministic: verifies the recorded X posts, drafted
// quote texts, README badges, licence, and owner record; prints one
// PASS/FAIL line per check plus a summary; exits 0 only if all pass.
// Run: node main.ts   (MAKEFUN_OUTPUT_DIR copies POSTS.json there;
// MAKEFUN_BOT_DIR validates that copy of the kit instead of this one.)
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const FLOOR_ID = 2134386836470653401n;
const PLAY_CODE = "makefun-lemur-burrow-yak";
const POST_PATTERN = /^https:\/\/x\.com\/Arifegy2\/status\/(\d+)$/;
const TARGET_PATTERN = /^https:\/\/x\.com\/makefunai\/status\/(\d+)$/;
const MAX_WEIGHTED = 280;
const URL_WEIGHT = 23;
const POOL_TARGETS = [
  "https://x.com/makefunai/status/2137903835045847298",
  "https://x.com/makefunai/status/2137903343867416588",
  "https://x.com/makefunai/status/2137839125608964360",
  "https://x.com/makefunai/status/2137838597021593936",
];
const BOUNTY_URL = "https://make.fun/bounty/boost-x-daily-20261229-2000";
const BADGE_URLS = [
  "https://make.fun/badge/boost-x-daily-20261229-2000.svg",
  "https://make.fun/badge/boost-x-daily-20261229-2000/arifegy/boost-x-daily-20261229-2000-makefun/rank.svg",
  "https://make.fun/badge/boost-x-daily-20261229-2000/arifegy/boost-x-daily-20261229-2000-makefun/reward.svg",
];

// Check collector: the summary and exit code derive from these results.
const results: { label: string; ok: boolean }[] = [];
function check(label: string, ok: boolean, detail = ""): boolean {
  results.push({ label, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail ? ` (${detail})` : ""}`);
  return ok;
}

// Locate kit files: env override, else beside main.ts, else the cwd.
function resolveBaseDir(): string {
  const fromEnv = process.env.MAKEFUN_BOT_DIR;
  if (fromEnv && fromEnv.trim() !== "") return resolve(fromEnv);
  const here = dirname(fileURLToPath(import.meta.url));
  if (existsSync(join(here, "POSTS.json"))) return here;
  return existsSync(join(process.cwd(), "POSTS.json")) ? process.cwd() : here;
}
const BASE_DIR = resolveBaseDir();

function readText(relativePath: string): string | null {
  try { return readFileSync(join(BASE_DIR, relativePath), "utf8"); }
  catch { return null; }
}

function parseJson(raw: string): { ok: boolean; value: unknown } {
  try { return { ok: true, value: JSON.parse(raw) }; }
  catch { return { ok: false, value: null }; }
}

function field(value: unknown, key: string): unknown {
  if (value === null || typeof value !== "object") return undefined;
  return (value as Record<string, unknown>)[key];
}

function idFrom(url: string, pattern: RegExp): bigint | null {
  const match = pattern.exec(url);
  if (!match) return null;
  try { return BigInt(match[1]); } catch { return null; }
}

// X-weighted length: URLs count 23, wide CJK/emoji count 2, the rest 1.
function isWide(code: number): boolean {
  return (code >= 0x1100 && code <= 0x115f) || (code >= 0x2e80 && code <= 0xa4cf)
    || (code >= 0xac00 && code <= 0xd7a3) || (code >= 0xf900 && code <= 0xfaff)
    || (code >= 0xfe30 && code <= 0xfe4f) || (code >= 0xff00 && code <= 0xff60)
    || (code >= 0x1f300 && code <= 0x1f9ff) || (code >= 0x20000 && code <= 0x3fffd);
}

function weightedLength(text: string): number {
  let total = 0;
  const rest = text.replace(/https?:\/\/\S+/g, () => { total += URL_WEIGHT; return ""; });
  for (const char of rest) total += isWide(char.codePointAt(0) ?? 0) ? 2 : 1;
  return total;
}

function occurrences(haystack: string, needle: string): number {
  let count = 0;
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + needle.length)) count += 1;
  return count;
}

function normalised(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

function ownWordCount(text: string): number {
  const boilerplate = new Set([PLAY_CODE, "@makefunai", "make.fun"]);
  return text.split(/\s+/)
    .map((word) => word.replace(/^[.,;:!?]+|[.,;:!?]+$/g, ""))
    .filter((word) => word !== "" && !boilerplate.has(word.toLowerCase())).length;
}

// A text's own words: boilerplate (play code, @makefunai, make.fun)
// stripped before normalising, so distinctness below cannot be satisfied
// by the shared required tokens alone.
function ownWords(text: string): string[] {
  const stripped = text.toLowerCase()
    .replaceAll(PLAY_CODE, " ")
    .replaceAll("@makefunai", " ")
    .replaceAll("make.fun", " ");
  return normalised(stripped).split(" ").filter((word) => word !== "");
}

function quotedTexts(markdown: string): string[] {
  const texts: string[] = [];
  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.length >= 2 && line.startsWith('"') && line.endsWith('"')) texts.push(line.slice(1, -1));
  }
  return texts;
}

// POSTS.json: empty skeleton, or 4 distinct ascending URLs above the floor.
function validatePosts(): void {
  const raw = readText("POSTS.json");
  if (!check("POSTS.json is readable", raw !== null)) return;
  const parsed = parseJson(raw as string);
  if (!check("POSTS.json parses as JSON", parsed.ok)) return;
  const posts = field(parsed.value, "posts");
  if (!check("POSTS.json has a posts array", Array.isArray(posts))) return;
  const urls = posts as unknown[];
  const skeleton = urls.length === 0;
  check("POSTS.json is empty skeleton or has exactly 4 posts", skeleton || urls.length === 4, `${urls.length} post(s)`);
  if (skeleton) return;
  if (!check("every post entry is a string", urls.every((url) => typeof url === "string"))) return;
  const strings = urls as string[];
  check("post URLs are pairwise distinct", new Set(strings).size === strings.length);
  const ids = strings.map((url) => idFrom(url, POST_PATTERN));
  if (!check("every post URL matches https://x.com/Arifegy2/status/<digits>", ids.every((id) => id !== null))) return;
  const numeric = ids as bigint[];
  check("post ids are strictly ascending", numeric.every((id, i) => i === 0 || id > numeric[i - 1]));
  check("every post id is above the floor", numeric.every((id) => id > FLOOR_ID), `floor ${FLOOR_ID.toString()}`);
  // A quote post must postdate the pool post it quotes: every recorded
  // post id must exceed every pool target id, not just the bounty floor.
  const targetIds = POOL_TARGETS.map((target) => idFrom(target, TARGET_PATTERN));
  check("every post id is above every pool target id",
    targetIds.every((id) => id !== null)
      && numeric.every((id) => targetIds.every((targetId) => id > (targetId as bigint))));
}

// POST_TEXTS.md: the 4 pool targets plus 4 drafted quote texts.
function validatePostTexts(): void {
  const markdown = readText("POST_TEXTS.md");
  if (!check("POST_TEXTS.md is readable", markdown !== null)) return;
  const content = markdown as string;
  for (const target of POOL_TARGETS) {
    check(`POST_TEXTS.md contains pool target ${target}`, content.includes(target));
    const id = idFrom(target, TARGET_PATTERN);
    check(`pool target id above floor: ${target}`, id !== null && id > FLOOR_ID);
  }
  const texts = quotedTexts(content);
  check("exactly 4 drafted quote texts", texts.length === 4, `${texts.length} found`);
  texts.forEach((text, index) => {
    const n = index + 1;
    const words = text.trim().split(/\s+/);
    const length = weightedLength(text);
    const own = ownWordCount(text);
    check(`text ${n} mentions make.fun`, text.includes("make.fun"));
    check(`text ${n} mentions @makefunai`, text.includes("@makefunai"));
    check(`text ${n} ends with the play code as final word`, words[words.length - 1] === PLAY_CODE);
    check(`text ${n} contains the play code exactly once`, occurrences(text, PLAY_CODE) === 1);
    check(`text ${n} X-weighted length <= ${MAX_WEIGHTED}`, length <= MAX_WEIGHTED, `${length} weighted chars`);
    check(`text ${n} has at least 12 words of its own`, own >= 12, `${own} words`);
  });
  const forms = texts.map(normalised);
  check("quote texts are pairwise distinct", new Set(forms).size === forms.length);
  // Tightening: distinctness must hold on each text's own words alone
  // (boilerplate stripped), and no two texts may share an identical
  // 6-word sequence of own words — near-duplicate drafts with a word or
  // two swapped would pass the whole-text check above but fail here.
  const own = texts.map(ownWords);
  const ownForms = own.map((words) => words.join(" "));
  check("quote texts' own words are pairwise distinct",
    new Set(ownForms).size === ownForms.length);
  const shingleOwner = new Map<string, number>();
  let sharedShingles = 0;
  own.forEach((words, index) => {
    for (let at = 0; at + 6 <= words.length; at += 1) {
      const shingle = words.slice(at, at + 6).join(" ");
      const owner = shingleOwner.get(shingle);
      if (owner === undefined) shingleOwner.set(shingle, index);
      else if (owner !== index) sharedShingles += 1;
    }
  });
  check("no two quote texts share an identical 6-word sequence",
    sharedShingles === 0, `${sharedShingles} shared`);
}

// README.md bounty link and badges.
function validateReadme(): void {
  const readme = readText("README.md");
  if (!check("README.md is readable", readme !== null)) return;
  const content = readme as string;
  check("README.md contains the bounty URL", content.includes(BOUNTY_URL));
  for (const badge of BADGE_URLS) check(`README.md contains badge ${badge}`, content.includes(badge));
}

// LICENSE and .makefun/owner.json.
function validateLicenceAndOwner(): void {
  const licence = readText("LICENSE");
  if (check("LICENSE is readable", licence !== null)) {
    const content = licence as string;
    check("LICENSE mentions MIT", content.includes("MIT"));
    check("LICENSE names Arif Egy Cahyono", content.includes("Arif Egy Cahyono"));
  }
  const ownerRaw = readText(join(".makefun", "owner.json"));
  if (!check(".makefun/owner.json is readable", ownerRaw !== null)) return;
  const owner = parseJson(ownerRaw as string);
  if (!check(".makefun/owner.json parses as JSON", owner.ok)) return;
  const wallet = field(owner.value, "wallet");
  check("owner wallet is a string of length >= 32",
    typeof wallet === "string" && wallet.length >= 32,
    typeof wallet === "string" ? `${wallet.length} chars` : "missing");
}

// Optional byte-for-byte copy of POSTS.json into MAKEFUN_OUTPUT_DIR, so
// repeated runs leave identical bytes behind.
function copyToOutputDir(): void {
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (!outputDir || outputDir.trim() === "") return;
  try {
    mkdirSync(outputDir, { recursive: true });
    copyFileSync(join(BASE_DIR, "POSTS.json"), join(outputDir, "POSTS.json"));
    check("POSTS.json copied to MAKEFUN_OUTPUT_DIR", true, outputDir);
  } catch (error) {
    check("POSTS.json copied to MAKEFUN_OUTPUT_DIR", false,
      error instanceof Error ? error.message : String(error));
  }
}

function main(): void {
  validatePosts();
  validatePostTexts();
  validateReadme();
  validateLicenceAndOwner();
  copyToOutputDir();
  const passed = results.filter((result) => result.ok).length;
  const allPassed = passed === results.length;
  console.log(`${allPassed ? "PASS" : "FAIL"} summary: ${passed}/${results.length} checks passed`);
  process.exitCode = allPassed ? 0 : 1;
}

main();
