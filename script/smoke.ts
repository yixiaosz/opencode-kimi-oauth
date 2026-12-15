import assert from "node:assert/strict"
import plugin from "opencode-kimi-oauth"
import server from "opencode-kimi-oauth/server"
import tui from "opencode-kimi-oauth/tui"
import { Usage } from "opencode-kimi-oauth/rpc"

assert.equal(plugin, server)
assert.equal(typeof server.setup, "function")
let dialog
let command
tui.setup({
  keymap: {
    layer(factory) {
      const layer = factory()
      assert.equal(layer.mode, "global")
      command = layer.commands.find(item => item.slash?.name === "kimi:usage")
    },
  },
  client: {
    rpc(contract) {
      assert.equal(contract, Usage)
      return { usage: async () => ({ rows: [{ label: "Weekly", used: 1, limit: 4 }] }) }
    },
  },
  ui: { dialog: { alert: async value => { dialog = value } } },
})
await command.run()
assert.match(dialog.message, /Weekly[\s\S]*75% left/)
