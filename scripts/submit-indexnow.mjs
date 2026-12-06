#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_INDEXNOW_BASE_URL,
  buildIndexNowUrlBatches,
  filterRecentSitemapEntries,
  parseSitemapEntries,
} from "./indexnow-core.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const args = {
    baseUrl: DEFAULT_INDEXNOW_BASE_URL,
    sitemapFile: null,
    keyFile: path.join(ROOT, "public", "indexnow-key.txt"),
    dryRun: false,
    printJson: false,
    full: false,
    sinceHours: 72,
    maxBatchSize: 5000,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--dry-run") args.dryRun = true;
    else if (token === "--print-json") args.printJson = true;
    else if (token === "--full") args.full = true;
    else if (token === "--since-hours" && argv[i + 1]) {
      args.sinceHours = Number(argv[++i]) || 72;
    } else if (token === "--base-url" && argv[i + 1]) args.baseUrl = argv[++i];
    else if (token === "--sitemap-file" && argv[i + 1]) {
      args.sitemapFile = argv[++i];
    } else if (token === "--key-file" && argv[i + 1]) args.keyFile = argv[++i];
    else if (token === "--batch-size" && argv[i + 1]) {
      args.maxBatchSize = Number(argv[++i]) || 5000;
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const baseUrl = args.baseUrl.replace(/\/$/, "");
  const host = new URL(baseUrl).host;

  if (!fs.existsSync(args.keyFile)) {
    throw new Error(`IndexNow key file not found: ${args.keyFile}`);
  }
  const key = fs.readFileSync(args.keyFile, "utf8").trim();
  if (!key) throw new Error("IndexNow key file is empty");
  const keyLocation = `${baseUrl}/${key}.txt`;

  let sitemapXml;
  if (args.sitemapFile) {
    sitemapXml = fs.readFileSync(args.sitemapFile, "utf8");
  } else {
    const response = await fetch(`${baseUrl}/sitemap.xml`, {
      headers: { "User-Agent": "HerbAlly-IndexNow/1.0" },
    });
    if (!response.ok) {
      throw new Error(
        `Failed to fetch ${baseUrl}/sitemap.xml: HTTP ${response.status}`
      );
    }
    sitemapXml = await response.text();
  }

  const sitemapEntries = parseSitemapEntries(sitemapXml);
  const sitemapUrls = args.full
    ? sitemapEntries.map((e) => e.url)
    : filterRecentSitemapEntries(sitemapEntries, {
        sinceHours: args.sinceHours,
      });
  const batches = buildIndexNowUrlBatches(sitemapUrls, {
    baseUrl,
    maxBatchSize: args.maxBatchSize,
  });

  if (args.printJson) {
    const payloads = batches.map((urlList) => ({
      host,
      key,
      keyLocation,
      urlList,
    }));
    process.stdout.write(JSON.stringify(payloads, null, 2));
    return;
  }

  const totalUrls = batches.reduce((sum, b) => sum + b.length, 0);
  console.log(
    `[indexnow] Parsed ${sitemapUrls.length} sitemap URLs -> ${totalUrls} total URLs across ${batches.length} batch(es)`
  );

  if (args.dryRun) {
    console.log("[indexnow] Dry run enabled; skipping POST.");
    return;
  }

  for (let i = 0; i < batches.length; i += 1) {
    const payload = {
      host,
      key,
      keyLocation,
      urlList: batches[i],
    };
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });
    const body = await res.text().catch(() => "");
    console.log(
      `[indexnow] Batch ${i + 1}/${batches.length} (${batches[i].length} URLs) -> HTTP ${res.status}${body ? ` ${body.slice(0, 120)}` : ""}`
    );
    if (!res.ok) {
      throw new Error(`IndexNow batch ${i + 1} failed with HTTP ${res.status}`);
    }
  }
}

main().catch((err) => {
  console.error("[indexnow] Error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
