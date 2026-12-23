#!/usr/bin/env node
/**
 * Refuses files that do not belong in this repository. It runs on every pull request.
 *
 *  1. No program, archive or library, anywhere.
 *  2. Everything in public/ is a known kind of file, its content is what its name says, and
 *     nothing is hidden after the end of a picture.
 *  3. Everything in public/, outside public/game/, is used by a page. The game builds its
 *     file names while it runs, so a search for a name cannot answer for its files.
 *
 * "Used by a page" means that the file's name stands in a source file that a page reaches
 * through its imports. A name in a component that no page imports does not count.
 *
 * scripts/unused-files.txt lists the unused files that are kept on purpose.
 *
 * usage: node scripts/check-files.mjs
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";

const KINDS = {
  png: "png", jpg: "jpeg", jpeg: "jpeg", webp: "webp", gif: "gif", ico: "ico", svg: "text",
  pdf: "pdf", ttf: "font", woff2: "font", mp3: "mp3", ogg: "ogg", wav: "wav",
  json: "text", pal: "text", txt: "text",
};
// Raw map data of the game. It has no signature to check, so it is allowed only there.
const RAW_DATA = /^public\/game\/.*\.bin$/;
// Files that browsers and crawlers ask for by a fixed name.
const FIXED_NAMES = new Set(["robots.txt", "favicon.ico"]);

const ascii = (b, from, to) => b.toString("latin1", from, to);

/** What the bytes are, whatever the name says. */
export function kindOf(b) {
  const four = ascii(b, 0, 4);
  if (four === "\x89PNG") return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (four === "RIFF" && ascii(b, 8, 12) === "WEBP") return "webp";
  if (four === "RIFF" && ascii(b, 8, 12) === "WAVE") return "wav";
  if (four === "GIF8") return "gif";
  if (four === "OggS") return "ogg";
  if (four === "%PDF") return "pdf";
  if (four === "\0\0\x01\0") return "ico";
  if (["\0\x01\0\0", "true", "OTTO", "wOF2"].includes(four)) return "font";
  if (/^PK(\x03\x04|\x05\x06)/.test(four)) return "archive";
  if (/^(\x1f\x8b|BZh|7z\xbc\xaf|Rar!|\xfd7zX|\x28\xb5\x2f\xfd)/.test(four)) return "archive";
  if (ascii(b, 257, 262) === "ustar") return "archive";
  if (/^(\x7fELF|\xca\xfe\xba\xbe|[\xce\xcf]\xfa\xed\xfe|\xfe\xed\xfa[\xce\xcf]|\0asm|!<ar)/.test(four)) return "program";
  if (ascii(b, 0, 2) === "MZ" && b.length > 64) return "program";
  if (ascii(b, 0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return "mp3";
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(b);
    if (text.startsWith("#!")) return "script";
    return text.includes("\0") ? "unknown" : "text";
  } catch {
    return "unknown";
  }
}

/** How many bytes follow the end of a PNG or JPEG. -1 means that it has no end. */
function bytesAfterEnd(b, kind) {
  if (kind === "png") {
    for (let at = 8; at + 12 <= b.length; ) {
      const next = at + 12 + b.readUInt32BE(at);
      if (ascii(b, at + 4, at + 8) === "IEND") return b.length - next;
      at = next;
    }
    return -1;
  }
  if (kind === "jpeg") {
    const end = b.lastIndexOf(Buffer.from([0xff, 0xd9]));
    return end < 0 ? -1 : b.length - end - 2;
  }
  return 0;
}

/** What is wrong with one file, or null. */
export function contentProblem(path, b, executable = false) {
  const kind = kindOf(b);
  if (kind === "archive" || kind === "program") return `is ${kind === "archive" ? "an archive" : "a program"}`;
  // A zip or jar is read from its end, so one can stand behind a picture and still open.
  if (b.subarray(-65_557).includes("PK\x05\x06")) return "has an archive inside it";
  if (/\.(jar|war|exe|dll|dmg|pkg|msi|apk|class|so|dylib|scr|bat|cmd|ps1|vbs)$/i.test(path)) {
    return "has the name of a program";
  }
  if (!path.startsWith("public/")) return null;

  if (executable) return "is marked as a program (its executable bit is set)";
  if (RAW_DATA.test(path)) return kind === "script" ? "is a script" : null;
  const extension = basename(path).split(".").pop().toLowerCase();
  const wanted = KINDS[extension];
  if (!wanted) return `is not a kind of file that belongs in public/ (.${extension})`;
  if (kind !== wanted) return `is named .${extension} and its content is ${kind}`;
  const after = bytesAfterEnd(b, kind);
  if (after !== 0) return after < 0 ? "is a picture with no end" : `has ${after} bytes hidden after the end of the picture`;
  if (extension === "svg" && /<script|<foreignObject|\son\w+\s*=|javascript:/i.test(b.toString("utf8"))) {
    return "is a picture that holds a script";
  }
  return null;
}

/** The text of every source file that a page reaches through its imports. */
export function reachableText(paths, read) {
  const known = new Set(paths);
  const SOURCE = /\.(astro|tsx?|jsx?|mjs|mdx?|css|json)$/;
  const queue = paths.filter(
    (p) => /^src\/(pages|content)\//.test(p) || ["src/middleware.ts", "astro.config.mjs"].includes(p),
  );
  const seen = new Set();
  let text = "";
  while (queue.length > 0) {
    const path = queue.pop();
    if (seen.has(path) || !SOURCE.test(path)) continue;
    seen.add(path);
    const code = read(path).toString("utf8");
    text += `\n${code}`;
    for (const [, name] of code.matchAll(/(?:from|import|import\()\s*["']([^"']+)["']/g)) {
      const base = name.startsWith("@/")
        ? `src/${name.slice(2)}`
        : name.startsWith(".")
          ? normalize(join(dirname(path), name))
          : null;
      if (!base) continue;
      const found = ["", ".ts", ".tsx", ".js", ".mjs", ".astro", "/index.ts", "/index.tsx"]
        .map((end) => base + end)
        .find((p) => known.has(p));
      if (found) queue.push(found);
    }
  }
  return text;
}

/** Files in public/, outside the game, whose name no page's code holds. */
export function unusedFiles(paths, text) {
  return paths.filter((path) => {
    if (!path.startsWith("public/") || path.startsWith("public/game/")) return false;
    const name = basename(path);
    if (FIXED_NAMES.has(name) && dirname(path) === "public") return false;
    return !text.includes(name) && !text.includes(encodeURIComponent(name));
  });
}

function main() {
  const listed = execFileSync("git", ["ls-files", "-s", "-z"], { maxBuffer: 1 << 28 })
    .toString("utf8")
    .split("\0")
    .filter(Boolean)
    .map((row) => ({ mode: row.slice(0, 6), path: row.slice(row.indexOf("\t") + 1) }))
    .filter(({ path }) => existsSync(path) && statSync(path).isFile());
  const paths = listed.map(({ path }) => path);
  const problems = [];

  for (const { mode, path } of listed) {
    const problem = mode === "120000" ? "is a link to another file" : contentProblem(path, readFileSync(path), mode === "100755");
    if (problem) problems.push(`${path} ${problem}`);
  }

  const kept = new Set(
    readFileSync("scripts/unused-files.txt", "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")),
  );
  const unused = new Set(unusedFiles(paths, reachableText(paths, (p) => readFileSync(p))));
  for (const path of unused) if (!kept.has(path)) problems.push(`${path} is used by no page`);
  for (const path of kept) {
    if (!unused.has(path)) problems.push(`${path} is in scripts/unused-files.txt, and it is used now or gone, so take it off the list`);
  }

  if (problems.length > 0) {
    console.error(`${problems.length} problems in ${paths.length} files`);
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
  const shown = paths.filter((p) => p.startsWith("public/")).length;
  console.log(`${paths.length} files checked, ${shown} of them public, no problems (${kept.size} unused files kept on purpose)`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
