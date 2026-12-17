#!/usr/bin/env node
/**
 * Sync public metadata from the learning sources into packages/knowledge/data.
 *
 * We deliberately store only factual metadata (titles, ids, categories, URLs,
 * short roadmap descriptions) plus provenance. Problem statements, articles and
 * visualizer assets are NOT mirrored; users open the original source.
 *
 * Usage:
 *   node infrastructure/scripts/sync-knowledge.mjs            # curated snapshot
 *   node infrastructure/scripts/sync-knowledge.mjs --pages 8  # more OJ pages
 *   node infrastructure/scripts/sync-knowledge.mjs --full     # every OJ page (slow)
 */
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const DATA = join(ROOT, "packages", "knowledge", "data");
const UA =
  "CPLearningStudio/0.1 (educational catalog; contact: local developer) Mozilla/5.0 (Windows NT 10.0; Win64; x64)";

const args = process.argv.slice(2);
const full = args.includes("--full");
const pagesArg = args.indexOf("--pages");
const pages = full ? Number.POSITIVE_INFINITY : pagesArg >= 0 ? Number(args[pagesArg + 1] ?? 8) : 8;
const delayMs = 350;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(url) {
  const response = await fetch(url, { headers: { "user-agent": UA, accept: "text/html" } });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

function stableId(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function decodeEntities(value) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .trim();
}

async function writeJson(name, payload) {
  await mkdir(DATA, { recursive: true });
  const body = `${JSON.stringify(payload, null, 2)}\n`;
  await writeFile(join(DATA, name), body, "utf8");
  const checksum = createHash("sha256").update(body).digest("hex").slice(0, 16);
  const rows =
    payload.items?.length ??
    payload.sections?.length ??
    Object.values(payload.sources ?? {}).reduce(
      (sum, source) => sum + (source.items?.length ?? 0),
      0,
    );
  console.log(`wrote ${name} (${rows} rows, sha256:${checksum})`);
}

async function syncRoadmap() {
  const url = "https://wiki.vnoi.info/roadmap/general-roadmap";
  console.log(`fetch ${url}`);
  const html = await get(url);
  const match = html.match(/<roadmap-view roadmap="([^"]+)"/);
  if (!match) throw new Error("roadmap payload not found");
  const raw = JSON.parse(Buffer.from(match[1], "base64").toString("utf8"));
  const used = new Map();
  const sections = raw.sections
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((section) => {
      const sectionSlug = stableId(section.title);
      return {
        id: sectionSlug,
        titleVi: section.title,
        sortOrder: section.sortOrder,
        topics: section.nodes
          .slice()
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((node) => {
            const base = `${sectionSlug}-${stableId(node.title)}`;
            const count = (used.get(base) ?? 0) + 1;
            used.set(base, count);
            return {
              id: count === 1 ? base : `${base}-${count}`,
              titleVi: node.title,
              summaryVi: node.description ?? "",
              difficulty: Math.min(5, Math.max(1, node.difficulty ?? 1)),
              articleUrl: node.articlePath ? `https://wiki.vnoi.info/${node.articlePath}` : "",
              externalUrl: node.externalUrl ?? "",
            };
          }),
      };
    });
  await writeJson("vnoi-roadmap.json", {
    sourceUrl: url,
    fetchedAt: new Date().toISOString(),
    attributionVi: "Tiêu đề, mô tả ngắn và liên kết lộ trình thuộc VNOI Wiki.",
    sections,
  });
}

async function syncCses() {
  const url = "https://cses.fi/problemset/";
  console.log(`fetch ${url}`);
  const html = await get(url);
  const items = [];
  let category = "CSES";
  const token =
    /<h2[^>]*>([^<]+)<\/h2>|<a href="\/problemset\/task\/(\d+)">([^<]+)<\/a><span class="detail">(\d+)\s*\/\s*(\d+)<\/span>/g;
  for (const match of html.matchAll(token)) {
    if (match[1]) {
      category = decodeEntities(match[1]);
      continue;
    }
    const id = match[2];
    const title = match[3];
    const solved = match[4];
    const attempts = match[5];
    if (!id || !title) continue;
    const solvedCount = Number(solved ?? 0);
    const attemptsCount = Number(attempts ?? 0);
    items.push({
      externalId: id,
      title: decodeEntities(title),
      category,
      url: `https://cses.fi/problemset/task/${id}`,
      solvedCount,
      solvedRate: attemptsCount > 0 ? Math.round((solvedCount / attemptsCount) * 1000) / 10 : 0,
    });
  }
  await writeJson("cses-problems.json", {
    sourceUrl: url,
    fetchedAt: new Date().toISOString(),
    items,
  });
}

function numberFrom(value) {
  const parsed = Number((value ?? "").replace(",", ".").replace(/[^\d.]/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

/** Both OJs are DMOJ forks but ship different problem-list markup. */
function parseDmojRows(html) {
  const rows = [];

  // Classic DMOJ table (oj.vnoi.info).
  for (const row of html.split("<tr>").slice(1)) {
    const idMatch = row.match(/\/problem\/([^"/]+)"/);
    const titleMatch = row.match(/<td class="problem-name">\s*<a[^>]*>([\s\S]*?)<\/a>/);
    if (!idMatch?.[1] || !titleMatch?.[1]) continue;
    const categoryMatch = row.match(/<td class="category">([^<]*)<\/td>/);
    const pointsMatch = row.match(/<td class="p">([^<]*)<\/td>/);
    const rateMatch = row.match(/<td class="ac-rate">([^<]*)<\/td>/);
    const usersMatch = row.match(/<td class="users">[\s\S]*?(\d+)[\s\S]*?<\/td>/);
    rows.push({
      externalId: idMatch[1],
      title: decodeEntities(titleMatch[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")),
      category: decodeEntities(categoryMatch?.[1] ?? "Chưa phân loại"),
      points: numberFrom(pointsMatch?.[1]),
      solvedRate: numberFrom(rateMatch?.[1]),
      solvedCount: usersMatch?.[1] ? Number(usersMatch[1]) : null,
      sourceDifficulty: null,
    });
  }
  if (rows.length > 0) return rows;

  // Modern Chuyên Tin layout (div.row.row--problem).
  for (const row of html.split('<div class="row row--problem').slice(1)) {
    const idMatch = row.match(/<a href="\/problem\/([^"/]+)" class="pl-code">/);
    const titleMatch = row.match(/<div class="pl-name">\s*<a[^>]*>([\s\S]*?)<\/a>/);
    if (!idMatch?.[1] || !titleMatch?.[1]) continue;
    const categoryMatch = row.match(
      /<div class="pl-cat[^"]*">\s*<span class="dot"><\/span>\s*([\s\S]*?)\s*<\/div>/,
    );
    const pointsMatch = row.match(/<span class="pl-pts">[\s\S]*?([\d.,]+)<\/span>/);
    const rateMatch = row.match(/<span class="pct">([\d.,]+)%<\/span>/);
    const usersMatch = row.match(/<span class="pl-acn[^"]*">[\s\S]*?<a[^>]*>([\d.,]+)<\/a>/);
    const difficultyMatch = row.match(/<div class="pl-diff" data-d="(\d)">/);
    rows.push({
      externalId: idMatch[1],
      title: decodeEntities(titleMatch[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")),
      category: decodeEntities(categoryMatch?.[1] ?? "Chưa phân loại"),
      points: numberFrom(pointsMatch?.[1]),
      solvedRate: numberFrom(rateMatch?.[1]),
      solvedCount: numberFrom(usersMatch?.[1]),
      sourceDifficulty: difficultyMatch?.[1] ? Number(difficultyMatch[1]) : null,
    });
  }
  return rows;
}

async function syncDmoj(sourceId, base, limitPages, order) {
  const items = [];
  const seen = new Set();
  for (let page = 1; page <= limitPages; page += 1) {
    const url = `${base}/problems/?order=${order}&page=${page}`;
    console.log(`fetch ${sourceId} page ${page}`);
    const html = await get(url);
    let added = 0;
    for (const row of parseDmojRows(html)) {
      if (seen.has(row.externalId)) continue;
      seen.add(row.externalId);
      items.push({ ...row, url: `${base}/problem/${row.externalId}` });
      added += 1;
    }
    if (added === 0) break;
    if (!html.includes(`page=${page + 1}`)) break;
    await sleep(delayMs);
  }
  return items;
}

async function syncOj() {
  const vnoi = await syncDmoj("vnoi-oj", "https://oj.vnoi.info", pages, "-user_count");
  const chuyentin = await syncDmoj(
    "chuyentin-oj",
    "https://oj.chuyentin.pro",
    pages,
    "-user_count",
  );
  await writeJson("oj-problems.json", {
    fetchedAt: new Date().toISOString(),
    order: "sorted by solved count at fetch time",
    sources: {
      "vnoi-oj": { url: "https://oj.vnoi.info/problems/", items: vnoi },
      "chuyentin-oj": { url: "https://oj.chuyentin.pro/problems/", items: chuyentin },
    },
  });
}

async function main() {
  await syncRoadmap();
  await syncCses();
  await syncOj();
  console.log("done");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
