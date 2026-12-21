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
run(bash, ["scripts/run-e2e.sh"]);
