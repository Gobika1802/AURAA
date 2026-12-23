import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const wasmDir = path.join(projectRoot, "node_modules", "@next", "swc-wasm-nodejs");
const env = { ...process.env };

if (!env.NEXT_TEST_WASM_DIR && existsSync(path.join(wasmDir, "wasm.js"))) {
  env.NEXT_TEST_WASM_DIR = wasmDir;
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Usage: node scripts/run-next.mjs <dev|build|start> [...args]");
  process.exit(1);
}

const nextBin = path.join(
  projectRoot,
  "node_modules",
  "next",
  "dist",
  "bin",
  "next",
);

const child = spawn(process.execPath, [nextBin, ...args], {
  stdio: "inherit",
  env,
  cwd: projectRoot,
  shell: false,
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
