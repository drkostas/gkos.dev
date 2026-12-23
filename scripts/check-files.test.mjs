// Planted files for scripts/check-files.mjs. Run with: node --test scripts/check-files.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { contentProblem, reachableText, unusedFiles } from "./check-files.mjs";

const png = readFileSync("public/favicon.png");
const jpeg = readFileSync("public/kostas_neurips_square.jpg");
// The smallest zip file: an empty one, which is only the record that ends every zip and jar.
const zip = Buffer.concat([Buffer.from("PK\x05\x06"), Buffer.alloc(18)]);
const bytes = (start, length = 400) => Buffer.concat([Buffer.from(start, "latin1"), Buffer.alloc(length)]);

test("real pictures pass", () => {
  assert.equal(contentProblem("public/a.png", png), null);
  assert.equal(contentProblem("public/a.jpg", jpeg), null);
  assert.equal(contentProblem("public/a.svg", Buffer.from('<svg><path d="M0 0"/></svg>')), null);
});

for (const [name, path, content, reason] of [
  ["a jar", "public/a.jar", bytes("PK\x03\x04"), /archive/],
  ["a jar named .png", "public/a.png", bytes("PK\x03\x04"), /archive/],
  ["a jar outside public", "src/lib/a.dat", bytes("PK\x03\x04"), /archive/],
  ["a jar behind a png", "public/a.png", Buffer.concat([png, zip]), /archive inside/],
  ["a jar behind a jpeg", "public/a.jpg", Buffer.concat([jpeg, zip]), /archive inside/],
  ["a gzip", "public/a.png", bytes("\x1f\x8b\x08"), /archive/],
  ["a Mac program", "public/a.png", bytes("\xcf\xfa\xed\xfe"), /program/],
  ["a Linux program", "scripts/tool", bytes("\x7fELF"), /program/],
  ["a Windows program", "public/a.ico", bytes("MZ"), /program/],
  ["a Java class", "public/a.jpg", bytes("\xca\xfe\xba\xbe"), /program/],
  ["a WebAssembly file", "src/a.bin", bytes("\0asm"), /program/],
  ["a shell script named .png", "public/a.png", Buffer.from("#!/bin/sh\necho hi\n"), /content is script/],
  ["a script in the game's raw data", "public/game/a.bin", Buffer.from("#!/bin/sh\n"), /script/],
  ["raw data outside the game", "public/a.bin", bytes("\x01\x02"), /not a kind of file/],
  ["a web page", "public/a.html", Buffer.from("<html></html>"), /not a kind of file/],
  ["javascript", "public/a.js", Buffer.from("alert(1)"), /not a kind of file/],
  ["a jpeg named .png", "public/a.png", jpeg, /content is jpeg/],
  ["text behind a png", "public/a.png", Buffer.concat([png, Buffer.from("secret")]), /6 bytes hidden/],
  ["text behind a jpeg", "public/a.jpg", Buffer.concat([jpeg, Buffer.from("secret")]), /6 bytes hidden/],
  ["a cut picture", "public/a.png", png.subarray(0, 60), /no end/],
  ["an svg with a script tag", "public/a.svg", Buffer.from("<svg><script>x</script></svg>"), /script/],
  ["an svg with a handler", "public/a.svg", Buffer.from('<svg onload="x()"></svg>'), /script/],
]) {
  test(`refuses ${name}`, () => assert.match(contentProblem(path, content) ?? "accepted", reason));
}

test("refuses a picture that is marked as a program", () => {
  assert.match(contentProblem("public/a.png", png, true), /marked as a program/);
});

test("an unused file is one that no page reaches", () => {
  const files = {
    "src/pages/index.astro": 'import Card from "@/components/Card.astro";',
    "src/components/Card.astro": 'import { icon } from "./icons";',
    "src/components/icons.ts": 'export const icon = "/used.png";',
    "src/components/Dead.astro": '<img src="/only-in-dead-code.png" />',
    "src/content/blog/post.mdx": 'imageName: "blog/with space.png"',
  };
  const pictures = ["used.png", "only-in-dead-code.png", "blog/with space.png", "nowhere.png", "game/x.png", "robots.txt"].map(
    (name) => `public/${name}`,
  );
  const paths = [...Object.keys(files), ...pictures];
  const text = reachableText(paths, (path) => Buffer.from(files[path]));
  assert.deepEqual(unusedFiles(paths, text), ["public/only-in-dead-code.png", "public/nowhere.png"]);
});
