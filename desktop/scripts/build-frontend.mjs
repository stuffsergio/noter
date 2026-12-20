import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const frontendDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../frontend",
);

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: frontendDir,
      stdio: "inherit",
      shell: true,
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(" ")} salió con código ${code}`));
    });
  });
}

if (!fs.existsSync(path.join(frontendDir, "node_modules"))) {
  console.log("Instalando dependencias del frontend…");
  await run("npm", ["install"]);
}

console.log("Construyendo el frontend…");
await run("npm", ["run", "build"]);
