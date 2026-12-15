import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const outDir = path.join(rootDir, "dist-ssr");
const viteCli = path.join(rootDir, "node_modules", "vite", "bin", "vite.js");
const entryPath = path.join(
  rootDir,
  "src",
  "components",
  "Markdown",
  "index.tsx",
);
const i18nPath = path.join(rootDir, "src", "i18n", "index.ts");

const BUDGET_MS = 500;
const FIXTURE_REPEATS = 1_048_570;

function readSysctl(key) {
  if (process.platform !== "darwin") return null;
  try {
    return execFileSync("/usr/sbin/sysctl", ["-n", key], {
      encoding: "utf8",
    }).trim();
  } catch {
    return null;
  }
}

try {
  rmSync(outDir, { recursive: true, force: true });

  const buildStart = performance.now();
  execFileSync(
    process.execPath,
    [
      viteCli,
      "build",
      "--ssr",
      entryPath,
      "--outDir",
      outDir,
      "--emptyOutDir",
      "--logLevel",
      "silent",
    ],
    {
      cwd: rootDir,
      env: { ...process.env, NODE_ENV: "production" },
      stdio: "inherit",
    },
  );
  execFileSync(
    process.execPath,
    [
      viteCli,
      "build",
      "--ssr",
      i18nPath,
      "--outDir",
      path.join(outDir, "i18n"),
      "--emptyOutDir",
      "--logLevel",
      "silent",
    ],
    {
      cwd: rootDir,
      env: { ...process.env, NODE_ENV: "production" },
      stdio: "inherit",
    },
  );
  const buildMs = Number((performance.now() - buildStart).toFixed(2));

  await import(pathToFileURL(path.join(outDir, "i18n", "index.js")).href);
  const { SafeMarkdown } = await import(
    pathToFileURL(path.join(outDir, "index.js")).href
  );

  // Warm up module caches and JIT with a small input before measuring the 2 MiB fixture.
  renderToStaticMarkup(
    React.createElement(SafeMarkdown, {
      markdown: "> warmup",
      policy: "file",
    }),
  );

  const fixture = `${"> ".repeat(FIXTURE_REPEATS)}nested text`;
  const fixtureBytes = Buffer.byteLength(fixture, "utf8");

  const start = performance.now();
  const html = renderToStaticMarkup(
    React.createElement(SafeMarkdown, {
      markdown: fixture,
      policy: "file",
    }),
  );
  const durationMs = Number((performance.now() - start).toFixed(2));

  const blockquoteCount = (html.match(/<blockquote>/g) ?? []).length;
  const containsDeepText = html.includes("nested text");

  const cpus = os.cpus();
  const report = {
    benchmark: "SafeMarkdown production SSR (MV-D33 / criterion 59)",
    fixture: {
      pattern: '"> ".repeat(1_048_570) + "nested text"',
      bytes: fixtureBytes,
      maxAllowedBytes: 2 * 1024 * 1024,
    },
    render: {
      durationMs,
      budgetMs: BUDGET_MS,
      withinBudget: durationMs <= BUDGET_MS,
      blockquoteDepth: blockquoteCount,
      maxNesting: 64,
      containsDeepText,
      htmlBytes: Buffer.byteLength(html, "utf8"),
    },
    build: {
      mode: "vite build --ssr (NODE_ENV=production)",
      entry: "src/components/Markdown/index.tsx",
      buildDurationMs: buildMs,
    },
    environment: {
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      osRelease: os.release(),
      hwModel: readSysctl("hw.model"),
      macosProductVersion:
        process.platform === "darwin"
          ? execFileSync("/usr/bin/sw_vers", ["-productVersion"], {
              encoding: "utf8",
            }).trim()
          : null,
      cpuModel: cpus[0]?.model ?? "unknown",
      cpuCores: cpus.length,
      totalMemoryGiB: Number((os.totalmem() / 1024 ** 3).toFixed(2)),
    },
  };

  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);

  if (
    fixtureBytes > 2 * 1024 * 1024 ||
    !containsDeepText ||
    blockquoteCount > 64 ||
    durationMs > BUDGET_MS
  ) {
    process.exitCode = 1;
  }
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
