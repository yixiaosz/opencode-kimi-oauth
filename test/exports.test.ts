import { test, expect } from "bun:test"
import fs from "node:fs"
import type { Plugin } from "@opencode/plugin/tui"
import * as mod from "../src/index.ts"
import * as tuiMod from "../src/tui.ts"

test("src/index.ts exports exactly one default v2 plugin", () => {
  const keys = Object.keys(mod)
  expect(keys).toEqual(["default"])
  const plugin = (mod as { default: unknown }).default
  expect(typeof plugin).toBe("object")
  expect(plugin).not.toBeNull()
  const obj = plugin as Record<string, unknown>
  expect(typeof obj.setup).toBe("function")
  expect("id" in obj).toBe(true)
})

test("package exposes a separate TUI entrypoint", () => {
  const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
    exports?: Record<string, string>
  }
  expect(pkg.exports?.["./tui"]).toBe("./src/tui.ts")
  expect(fs.existsSync(new URL("../src/tui.ts", import.meta.url))).toBe(true)
})

test("TUI entry exposes one plugin module and registers kimi:usage", async () => {
  expect(Object.keys(tuiMod)).toEqual(["default"])
  expect(tuiMod.default.id).toBe("opencode-kimi-oauth-usage")
  expect(typeof tuiMod.default.setup).toBe("function")

  let registered: Parameters<Plugin.Context["keymap"]["layer"]>[0] | undefined
  const api = {
    keymap: {
      layer(cb: NonNullable<typeof registered>) {
        registered = cb
        return () => {}
      },
    },
  } as unknown as Plugin.Context

  await tuiMod.default.setup(api)
  expect(registered).toBeDefined()
  const command = registered?.().commands?.find((item) => item.id === "kimi.usage")
  expect(registered?.().mode).toBe("global")
  expect(command?.slash?.name).toBe("kimi:usage")
  expect(typeof command?.run).toBe("function")
})

test("TUI entry keeps runtime imports visible to opencode's node_modules prescan", () => {
  const source = fs.readFileSync(new URL("../src/tui.ts", import.meta.url), "utf8")
  const patterns = [
    /from\s+["']([^"']+)["']/g,
    /import\s+["']([^"']+)["']/g,
    /import\s*\(\s*["']([^"']+)["']\s*\)/g,
    /require\s*\(\s*["']([^"']+)["']\s*\)/g,
  ]
  const bare = new Set<string>()
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      const specifier = match[1]
      if (specifier && !specifier.startsWith(".")) bare.add(specifier)
    }
  }

  expect([...bare]).toEqual(["@opencode/plugin/tui"])
  expect(source).not.toContain("@jsxImportSource")
})
