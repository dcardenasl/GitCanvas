import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const cargoHome = process.env.USERPROFILE ?? process.env.HOME;
const env = { ...process.env };

if (cargoHome) {
  env.PATH = [path.join(cargoHome, ".cargo", "bin"), env.PATH]
    .filter(Boolean)
    .join(path.delimiter);
}
if (process.platform === "win32") {
  // Git Bash does not reliably translate the PATH exported by PowerShell.
  env.GITCANVAS_NODE_DIR = path.dirname(process.execPath);
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    env,
    stdio: "inherit",
  });
  if (result.error) {
    console.error(`Could not start ${command}: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("cargo", ["build", "--release", "--features", "e2e,tauri/custom-protocol"]);

const bash =
  process.platform === "win32"
    ? path.join(
        process.env.ProgramFiles ?? "C:\\Program Files",
        "Git",
        "bin",
        "bash.exe",
      )
    : "bash";
// Spec files named on the command line are the only ones run.
run(bash, ["scripts/run-e2e.sh", ...process.argv.slice(2)]);
