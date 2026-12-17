import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createServer } from "vite";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../../../..");
const projectId = process.env.FIREBASE_CONTENT_PROJECT_ID || "recording-1f600";
const databaseURL =
  process.env.FIREBASE_CONTENT_DATABASE_URL ||
  "https://recording-1f600-default-rtdb.asia-southeast1.firebasedatabase.app";
const instance = new URL(databaseURL).hostname.split(".")[0];
const firebaseCli = resolve(
  repoRoot,
  "infrastructure/firebase/node_modules/firebase-tools/lib/bin/firebase.js",
);
const apply = process.argv.includes("--apply");
const force = process.argv.includes("--force");

if (force && !apply) {
  throw new Error("--force requires --apply.");
}

const vite = await createServer({
  configFile: resolve(repoRoot, "apps/desktop/vite.config.ts"),
  root: repoRoot,
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

try {
  const knowledge = await vite.ssrLoadModule("@platform/knowledge");
  const articles = knowledge.WIKI_ARTICLES;
  if (!Array.isArray(articles) || articles.length === 0) {
    throw new Error("The Wiki catalog is empty; refusing to publish.");
  }

  const ids = new Set();
  const documents = articles.map((article) => {
    if (!article || typeof article.id !== "string" || !article.id) {
      throw new Error("Every Wiki article must have a non-empty id.");
    }
    if ([".", "#", "$", "[", "]", "/"].some((character) => article.id.includes(character))) {
      throw new Error(`Wiki article id is not a valid Realtime Database key: ${article.id}`);
    }
    if (ids.has(article.id)) throw new Error(`Duplicate Wiki article id: ${article.id}`);
    ids.add(article.id);

    const data = JSON.parse(JSON.stringify(article));
    const bytes = Buffer.byteLength(JSON.stringify(data), "utf8");
    if (bytes >= 900 * 1024) {
      throw new Error(
        `Wiki article ${article.id} is too large for safe Realtime Database storage.`,
      );
    }
    return { id: article.id, data, bytes };
  });

  console.log(
    `${apply ? "Publishing" : "Dry run"} ${documents.length} Wiki articles to project ${projectId}.`,
  );
  console.log(
    `Largest document: ${Math.max(...documents.map((document) => document.bytes))} bytes.`,
  );
  if (!apply) {
    console.log("No cloud writes made. Add --apply to publish missing documents.");
    console.log("Existing documents are preserved unless --force is also specified.");
  } else {
    const response = await fetch(`${databaseURL}/wikiArticles.json`);
    if (!response.ok) {
      throw new Error(`Could not read existing Wiki data (HTTP ${response.status}).`);
    }
    const current = await response.json();
    if (current !== null && (typeof current !== "object" || Array.isArray(current))) {
      throw new Error("Existing wikiArticles node is not an object; refusing to replace it.");
    }
    const existingIds =
      current && typeof current === "object" && !Array.isArray(current)
        ? new Set(Object.keys(current))
        : new Set();
    const pending = documents.filter(({ id }) => force || !existingIds.has(id));

    if (pending.length > 0) {
      const updates = Object.fromEntries(pending.map(({ id, data }) => [id, data]));
      const tempDirectory = mkdtempSync(join(tmpdir(), "cp-wiki-publish-"));
      const inputFile = join(tempDirectory, "wiki-articles.json");
      try {
        writeFileSync(inputFile, JSON.stringify(updates), "utf8");
        const result = spawnSync(
          process.execPath,
          [
            firebaseCli,
            "database:update",
            "/wikiArticles",
            inputFile,
            "--project",
            projectId,
            "--instance",
            instance,
            "--force",
          ],
          {
            encoding: "utf8",
            maxBuffer: 8 * 1024 * 1024,
            windowsHide: true,
          },
        );
        if (result.error) throw result.error;
        if (result.status !== 0) {
          throw new Error(
            result.stderr.trim() ||
              result.stdout.trim() ||
              `Firebase CLI exited with status ${result.status}.`,
          );
        }
        if (result.stdout.trim()) console.log(result.stdout.trim());
      } finally {
        rmSync(tempDirectory, { recursive: true, force: true });
      }
    }

    console.log(
      `Published ${pending.length}; preserved ${documents.length - pending.length} existing articles.`,
    );
  }
} finally {
  await vite.close();
}
