// Installs git hooks for developers; a no-op in Docker builds and other checkouts without .git.
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";

if (existsSync(".git") && !process.env.CI) {
  execSync("lefthook install", { stdio: "inherit" });
}
