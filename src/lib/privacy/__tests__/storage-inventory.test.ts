import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  HERBALLY_EXACT_STORAGE_KEYS,
  HERBALLY_STORAGE_KEY_PREFIXES,
} from "../storage-inventory";
import { STACK_SESSION_KEY } from "@/lib/garden/regimen-sync";

function collectSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__" || entry.name === "node_modules") {
        continue;
      }
      collectSourceFiles(full, out);
      continue;
    }
    if (
      !/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry.name) ||
      /\.(test|spec)\./.test(entry.name) ||
      full.endsWith(path.join("privacy", "storage-inventory.ts"))
    ) {
      continue;
    }
    out.push(full);
  }
  return out;
}

function resolveKeyExpr(
  expr: string,
  constStrings: Map<string, string>,
  constTemplates: Map<string, string>
): string | null {
  const trimmed = expr.trim();
  const strMatch = /^["'`]([^"'`]+)["'`]$/.exec(trimmed);
  if (strMatch) return strMatch[1];

  const tplMatch = /^`([^$`]+)\$\{/.exec(trimmed);
  if (tplMatch) return tplMatch[1];

  if (constStrings.has(trimmed)) return constStrings.get(trimmed) ?? null;
  if (constTemplates.has(trimmed)) return constTemplates.get(trimmed) ?? null;
  if (trimmed === "STACK_SESSION_KEY") return STACK_SESSION_KEY;
  return null;
}

describe("client storage inventory guard", () => {
  it("tracks every localStorage, sessionStorage, and reload key used across src/", () => {
    const srcRoot = path.resolve(process.cwd(), "src");
    const files = collectSourceFiles(srcRoot);
    const exactSet = new Set<string>(HERBALLY_EXACT_STORAGE_KEYS);
    const prefixes = [...HERBALLY_STORAGE_KEY_PREFIXES];

    const discovered: Array<{ file: string; key: string }> = [];
    const unresolved: Array<{ file: string; expr: string }> = [];

    for (const file of files) {
      const code = fs.readFileSync(file, "utf8");
      const constStrings = new Map<string, string>();
      const constTemplates = new Map<string, string>();

      for (const m of code.matchAll(
        /\bconst\s+([A-Za-z0-9_]+)\s*=\s*["']([^"']+)["']/g
      )) {
        constStrings.set(m[1], m[2]);
      }
      for (const m of code.matchAll(
        /\bconst\s+([A-Za-z0-9_]+)\s*=\s*`([^$`]+)\$\{/g
      )) {
        constTemplates.set(m[1], m[2]);
      }

      for (const m of code.matchAll(
        /(?:localStorage|sessionStorage)\.(?:getItem|setItem|removeItem)\(\s*([^,)]+)/g
      )) {
        const expr = m[1].trim();
        if (
          expr === "key" &&
          file.endsWith(path.join("lib", "ads", "reload.ts"))
        ) {
          continue;
        }
        const key = resolveKeyExpr(expr, constStrings, constTemplates);
        if (!key) {
          unresolved.push({ file: path.relative(srcRoot, file), expr });
          continue;
        }
        discovered.push({ file: path.relative(srcRoot, file), key });
      }

      for (const m of code.matchAll(
        /reloadDocumentOnce\(\s*["']([^"']+)["']\s*\)/g
      )) {
        discovered.push({ file: path.relative(srcRoot, file), key: m[1] });
      }
    }

    expect(unresolved).toEqual([]);
    expect(discovered.length).toBeGreaterThan(10);

    const missing = discovered.filter(
      ({ key }) =>
        !exactSet.has(key) && !prefixes.some((prefix) => key.startsWith(prefix))
    );
    expect(missing).toEqual([]);
  });
});
