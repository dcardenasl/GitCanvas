import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const destination = path.join(root, "docs/assets/remote-setup-first-push.gif");
const tempRoot = fs.mkdtempSync(path.join("/tmp", "gitcanvas-remote-demo-"));
const connectVideo = path.join(tempRoot, "connect.mp4");
const pushVideo = path.join(tempRoot, "first-push.mp4");
const joinedVideo = path.join(tempRoot, "remote-setup.mp4");
const repository = path.join(tempRoot, "repository");
const environment = {
  ...process.env,
  PATH: `${path.join(os.homedir(), ".cargo/bin")}:${process.env.PATH ?? ""}`,
};

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { cwd: root, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} exited with code ${String(result.status)}`);
  }
}

function makeGif(inputVideo, maxColors, fps) {
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      inputVideo,
      "-filter_complex",
      `[0:v]fps=${fps},scale=800:-1:flags=lanczos,split[base][palette];[palette]palettegen=max_colors=${maxColors}[colors];[base][colors]paletteuse=dither=bayer:bayer_scale=3`,
      "-loop",
      "0",
      destination,
    ],
    { stdio: "inherit" },
  );
}

function git(...args) {
  execFileSync("git", ["-C", repository, ...args], { stdio: "pipe" });
}

function createPushFixture() {
  fs.mkdirSync(repository, { recursive: true });
  execFileSync("git", ["init", "-b", "main", repository], { stdio: "pipe" });
  git("config", "user.name", "GitCanvas Demo");
  git("config", "user.email", "demo@example.test");
  fs.writeFileSync(
    path.join(repository, "README.md"),
    "# Atlas Storefront\n\nA small project ready to share.\n",
  );
  git("add", "README.md");
  git("commit", "-m", "Add the project README");
  const bare = path.join(tempRoot, "remote.git");
  execFileSync("git", ["init", "--bare", "-b", "main", bare], {
    stdio: "pipe",
  });
  fs.symlinkSync(bare, path.join(repository, ".git", "e2e-remote.git"), "dir");
  git("remote", "add", "origin", bare);
}

function record(stage, video, fixtureKind, repo = undefined) {
  const variables = {
    ...environment,
    GITCANVAS_E2E_FIXTURE_KIND: fixtureKind,
    GITCANVAS_DEMO_STAGE: stage,
    GITCANVAS_CAPTURE_OUTPUT: video,
  };
  if (repo !== undefined) variables.GITCANVAS_E2E_REPO = repo;
  run(
    "npx",
    [
      "wdio",
      "run",
      "./wdio.conf.ts",
      "--spec",
      "./tools/demo/record-remote-setup.ts",
    ],
    variables,
  );
}

try {
  if (process.env.GITCANVAS_SKIP_APP_BUILD !== "1") {
    run("npm", ["run", "build"]);
    run(
      "cargo",
      ["build", "--release", "--features", "e2e,tauri/custom-protocol"],
      environment,
    );
  }
  createPushFixture();
  if (process.env.GITCANVAS_DEMO_STAGE_ONLY === "first-push") {
    record("first-push", pushVideo, "history", repository);
    fs.copyFileSync(pushVideo, joinedVideo);
  } else {
    record("connect", connectVideo, "remote-setup");
    if (process.env.GITCANVAS_DEMO_STAGE_ONLY === "connect") {
      fs.copyFileSync(connectVideo, joinedVideo);
    } else {
      record("first-push", pushVideo, "history", repository);
      const concatList = path.join(tempRoot, "clips.txt");
      fs.writeFileSync(
        concatList,
        `file '${connectVideo}'\nfile '${pushVideo}'\n`,
      );
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-f",
          "concat",
          "-safe",
          "0",
          "-i",
          concatList,
          "-c",
          "copy",
          joinedVideo,
        ],
        { stdio: "inherit" },
      );
    }
  }

  fs.mkdirSync(path.dirname(destination), { recursive: true });
  makeGif(joinedVideo, 64, 8);
  if (fs.statSync(destination).size > 1_000_000) {
    makeGif(joinedVideo, 48, 6);
  }
  const size = fs.statSync(destination).size;
  if (size > 1_000_000) {
    throw new Error(`Generated GIF is too large (${size} bytes; limit 1 MB)`);
  }
  console.log(`Created ${destination} (${size} bytes)`);
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}
