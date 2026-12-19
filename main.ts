// Boost X entry validator.
//
// The bounty deliverable is a small JSON file listing the X quote posts
// that boost make.fun's newest posts. This program reads that list,
// sanity-checks every entry, and copies the file to the output folder
// only when everything looks right. Any problem stops the run with a
// non-zero exit code so a broken list never ships silently.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const sourcePath = join(inputDir, "POSTS.json");
const targetPath = join(outputDir, "POSTS.json");

function fail(reason: string): never {
  console.error(`POSTS.json rejected: ${reason}`);
  process.exit(1);
}

if (!existsSync(sourcePath)) {
  fail(`no POSTS.json found in ${inputDir}`);
}

const raw = readFileSync(sourcePath, "utf8");

let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch {
  fail("file is not valid JSON");
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('expected an object shaped like {"posts": [...]}');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`expected between 1 and 4 post links, got ${posts.length}`);
}

// Each link must be a plain x.com status address. We pull the handle
// and the numeric id out of every link so the checks below can compare
// them across the whole list.
const statusPattern = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;
const handles = new Set<string>();
const ids = new Set<string>();

for (const entry of posts) {
  if (typeof entry !== "string") {
    fail("every post entry must be a string URL");
  }
  const match = statusPattern.exec(entry);
  if (!match) {
    fail(`not an X status URL: ${entry}`);
  }
  handles.add(match[1].toLowerCase());
  // Real status ids are long snowflake numbers; a short one means the
  // link was truncated or typed by hand, so refuse it early.
  if (match[2].length < 15) {
    fail(`status id looks too short to be real: ${match[2]}`);
  }
  if (ids.has(match[2])) {
    fail(`duplicate post id ${match[2]}`);
  }
  ids.add(match[2]);
}

if (handles.size !== 1) {
  fail(`posts must all come from one account, saw ${[...handles].join(", ")}`);
}

// The list passed every check: publish it. Create the output folder if
// the runner has not, copy the file across, then read the copy back and
// compare it byte for byte with the original before declaring success.
mkdirSync(outputDir, { recursive: true });
copyFileSync(sourcePath, targetPath);

const copied = readFileSync(targetPath);
if (!copied.equals(Buffer.from(raw, "utf8"))) {
  fail("copied file does not match the original");
}

const [handle] = handles;
console.log(`POSTS.json OK: ${posts.length} post(s) from @${handle}, copied to ${targetPath}`);
