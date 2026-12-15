import type { Plugin } from "@opencode/plugin/tui"
import { Usage } from "./rpc.ts"
import type { UsageRow } from "./usage.ts"

function formatRow(row: UsageRow) {
  const ratio = row.limit > 0 ? Math.max(0, Math.min(1, 1 - row.used / row.limit)) : 0
  const filled = Math.round(ratio * 28)
  const bar = "█".repeat(filled) + "░".repeat(28 - filled)
  return [row.label, `${bar}  ${Math.round(ratio * 100)}% left`, row.resetHint].filter(Boolean).join("\n")
}

export default {
  id: "opencode-kimi-oauth-usage",
  setup(api) {
    let pending = false
    api.keymap.layer(() => ({
      mode: "global",
      commands: [{
        id: "kimi.usage",
        title: "Kimi usage",
        description: "Show Kimi Code subscription usage",
        group: "Kimi",
        palette: true,
        slash: { name: "kimi:usage", aliases: ["kimi_usage"] },
        async run() {
          if (pending) return
          pending = true
          try {
            const result = await api.client.rpc(Usage).usage({})
            if (!result || typeof result !== "object" || !("rows" in result) || !Array.isArray(result.rows)) {
              throw new Error("Invalid Kimi usage response")
            }
            await api.ui.dialog.alert({
              title: "Kimi Usage",
              message: result.rows.map(formatRow).join("\n\n") || "No usage data available.",
            })
          } catch (error) {
            api.ui.toast.show({
              message: error instanceof Error ? error.message : "Failed to fetch Kimi usage.",
              variant: "error",
              duration: 6000,
            })
          } finally {
            pending = false
          }
        },
      }],
    }))
  },
} satisfies Plugin.Definition
