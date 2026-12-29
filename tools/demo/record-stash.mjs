import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Run after `npm run build` and the release build with the `e2e` feature.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const destination = path.join(root, "docs/assets/stash-save-restore.gif");
const video = path.join(
  fs.mkdtempSync(path.join(os.tmpdir(), "gitcanvas-stash-demo-")),
  "stash.mp4",
);

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { cwd: root, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} exited with code ${String(result.status)}`);
  }
}

function makeGif(maxColors, fps) {
  run("ffmpeg", [
    "-y",
    "-i",
    video,
    "-filter_complex",
    `[0:v]fps=${fps},scale=800:-1:flags=lanczos,split[base][palette];[palette]palettegen=max_colors=${maxColors}[colors];[base][colors]paletteuse=dither=bayer:bayer_scale=3`,
    "-loop",
    "0",
    destination,
  ]);
}

run(
  "npx",
  ["wdio", "run", "./wdio.conf.ts", "--spec", "./tools/demo/record-stash.ts"],
  {
    ...process.env,
    GITCANVAS_E2E_FIXTURE_KIND: "stash-writes",
    GITCANVAS_CAPTURE_OUTPUT: video,
  },
);
makeGif(64, 8);
if (fs.statSync(destination).size > 1_000_000) makeGif(48, 6);
const size = fs.statSync(destination).size;
if (size > 1_000_000) {
  throw new Error(`Generated GIF is too large (${size} bytes; limit 1 MB)`);
}
console.log(`Created ${destination} (${size} bytes); video in ${video}`);
