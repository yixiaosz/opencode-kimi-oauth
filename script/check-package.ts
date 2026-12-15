import { execFileSync } from "node:child_process"
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import pkg from "../package.json"

// Run outside the checkout so missing files and undeclared dependencies cannot
// resolve through the repository's node_modules.
const dir = mkdtempSync(join(tmpdir(), "kimi-pack-"))
try {
  const npm = (args: string[], cwd: string) => {
    const command = process.platform === "win32" ? ["cmd.exe", "/d", "/c", "npm"] : ["npm"]
    execFileSync(command[0]!, [...command.slice(1), ...args], { cwd, stdio: "inherit" })
  }
  npm(["pack", "--ignore-scripts", "--pack-destination", dir], process.cwd())
  writeFileSync(join(dir, "package.json"), '{"private":true,"type":"module"}')
  npm(["install", "--ignore-scripts", "--no-audit", "--no-fund", `./${pkg.name}-${pkg.version}.tgz`,
    `@opencode/plugin@${pkg.devDependencies["@opencode/plugin"]}`], dir)
  copyFileSync("script/smoke.ts", join(dir, "smoke.ts"))
  execFileSync(process.execPath, ["smoke.ts"], { cwd: dir, stdio: "inherit" })
} finally {
  rmSync(dir, { recursive: true, force: true })
}
