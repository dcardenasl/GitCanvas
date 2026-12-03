import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { $, browser, expect } from "@wdio/globals";
import { e2eDataDir } from "../wdio.conf";
import { waitForHistory } from "./history";

/** Measurements are reported, not compared against hardware-dependent CI timings. */
describe("large repository graph", () => {
  it("keeps a twelve-trajectory, ten-thousand-commit history virtualized while scrolling", async () => {
    await waitForHistory(10);
    await $('[aria-label="Acciones de main"]').click();
    await $('[role="menuitem"]*=Usar como principal visual').click();
    const started = Date.now();
    let samples = 0;
    let maxNodes = 0;
    let maxPaths = 0;
    // Tauri's WebKit view can be backgrounded by the desktop test runner, which
    // throttles requestAnimationFrame to a stop. Separate WebDriver turns let
    // scroll events and React updates run while keeping this probe bounded.
    for (let sample = 0; sample < 180; sample += 1) {
      const counts = await browser.execute((scrollTop) => {
        const table = document.querySelector<HTMLElement>(".commit-table");
        if (table !== null) table.scrollTop = scrollTop;
        return {
          nodes: document.querySelectorAll(".graph-canvas circle").length,
          paths: document.querySelectorAll(".graph-canvas__edge").length,
        };
      }, sample * 32);
      samples += 1;
      maxNodes = Math.max(maxNodes, counts.nodes);
      maxPaths = Math.max(maxPaths, counts.paths);
    }
    const result = {
      samples,
      elapsed: Date.now() - started,
      maxNodes,
      maxPaths,
    };
    expect(result.maxNodes).toBeLessThan(100);
    expect(result.maxPaths).toBeGreaterThan(12);
    const report = {
      fixture: "10000 commits plus 11 branch tips; 12 concurrent trajectories",
      platform: process.platform,
      architecture: process.arch,
      viewport: await browser.getWindowSize(),
      ...result,
      scrollSamplesPerSecond: (result.samples * 1000) / result.elapsed,
    };
    fs.writeFileSync(
      path.join(os.tmpdir(), "gitcanvas-v04-performance.json"),
      JSON.stringify(report, null, 2),
    );
    // The Rust logger records reference and first-page data durations separately.
    const logs = path.join(e2eDataDir, "logs");
    if (fs.existsSync(logs)) {
      fs.writeFileSync(
        path.join(os.tmpdir(), "gitcanvas-v04-performance-backend.log"),
        fs
          .readdirSync(logs)
          .map((name) => fs.readFileSync(path.join(logs, name), "utf8"))
          .join("\n"),
      );
    }
    await browser.saveScreenshot(
      path.join(os.tmpdir(), "gitcanvas-v04-large-graph.png"),
    );
  });
});
