// Usage: node update-posts.mjs <url1> [url2] [url3] [url4]
// Rewrites POSTS.json with the given X post URLs.
import { writeFileSync } from "node:fs";

const urls = process.argv.slice(2);
if (urls.length < 1 || urls.length > 4) {
  console.error("expected 1 to 4 post URLs");
  process.exit(1);
}
writeFileSync("POSTS.json", JSON.stringify({ posts: urls }, null, 2) + "\n");
console.log(`POSTS.json updated with ${urls.length} post(s)`);
