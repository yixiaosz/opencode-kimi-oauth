import { Plugin, Integration, type Credential } from "@opencode/plugin"
import { API_BASE_URL, KIMI_MODEL_IDS, MODEL_ID, PROVIDER_ID, THINKING_REQUIRED_MODEL_IDS } from "./constants.ts"
import { kimiHeaders } from "./headers.ts"
import { type KimiModelInfo, listModels, pollDeviceToken, refreshToken, startDeviceAuth } from "./oauth.ts"
import { Usage } from "./rpc.ts"
import { fetchUsage, parseUsagePayload } from "./usage.ts"

const methodID = Integration.MethodID.make("oauth")

function modelInfo(models: KimiModelInfo[], id: string) {
  return models.find(item => item.id === id) ?? (id === MODEL_ID ? models[0] : undefined)
}

function applyEffort(body: Record<string, unknown>, id: string, variant?: string) {
  const effort = body.reasoning_effort ?? body.reasoningEffort ?? variant
  delete body.reasoningEffort
  delete body.reasoning_effort
  if (effort === "auto") delete body.thinking
  else if (effort === "off" || effort === "none" || effort === "disabled") body.thinking = { type: "disabled" }
  else if (typeof effort === "string" && ["low", "medium", "high", "xhigh", "max"].includes(effort)) {
    body.reasoning_effort = effort === "xhigh" ? "max" : effort
  }
  if (THINKING_REQUIRED_MODEL_IDS.has(id) && (body.thinking as { type?: string } | undefined)?.type === "disabled") {
    delete body.thinking
  }
}

function credential(tokens: Awaited<ReturnType<typeof pollDeviceToken>>): Credential.OAuth {
  return {
    type: "oauth", methodID, access: tokens.access_token, refresh: tokens.refresh_token,
    expires: Date.now() + tokens.expires_in * 1000,
  }
}

export default Plugin.define({
  id: "opencode-kimi-oauth",
  async setup(ctx) {
    await ctx.integration.transform(editor => {
      editor.update(PROVIDER_ID, item => { item.name = "Kimi For Coding (OAuth)" })
      for (const method of [...editor.method.list(PROVIDER_ID)]) editor.method.remove(PROVIDER_ID, method)
      editor.method.update({
        integrationID: PROVIDER_ID,
        method: { id: methodID, type: "oauth", label: "Kimi Code (device flow)" },
        async authorize() {
          const device = await startDeviceAuth()
          return {
            mode: "auto",
            expiresAt: Date.now() + device.expires_in * 1000,
            url: device.verification_uri_complete ?? device.verification_uri,
            instructions: `Approve code ${device.user_code} in your browser.`,
            callback: pollDeviceToken(device).then(credential),
          }
        },
        refresh: async current => credential(await refreshToken(current.refresh)),
      })
    })

    async function accessToken() {
      const connection = await ctx.integration.connection.active(PROVIDER_ID)
      const auth = connection && await ctx.integration.connection.resolve(connection)
      if (auth?.type !== "oauth") throw new Error("Connect Kimi For Coding (OAuth) with /connect first.")
      return auth.access
    }

    await ctx.rpc.register(Usage, {
      async usage() {
        const rows = parseUsagePayload(await fetchUsage(await accessToken()))
        return { rows }
      },
    })

    // Editors are synchronous. Publish a new snapshot and replay the transform
    // after discovery; never retain the editor across an await.
    let inventory: KimiModelInfo[] = []
    let discovery: { token: string; models: ReturnType<typeof listModels> } | undefined
    function discover(token: string) {
      if (discovery?.token === token) return discovery.models
      const models = listModels(token).then(result => {
        if (discovery?.token === token) {
          inventory = result
          void ctx.model.reload().catch(() => {})
        }
        return result
      }).catch(() => {
        if (discovery?.token === token) discovery = undefined
        return []
      })
      discovery = { token, models }
      return models
    }

    await ctx.model.transform(editor => {
      if (editor.list(PROVIDER_ID).length) void accessToken().then(discover).catch(() => {})
      for (const model of editor.list(PROVIDER_ID)) {
        if (!KIMI_MODEL_IDS.has(model.id)) continue
        const info = modelInfo(inventory, model.id)
        if (!info) continue
        editor.update(PROVIDER_ID, model.id, draft => {
          if (model.id === MODEL_ID && info.display_name) draft.name = info.display_name
          if (info.context_length) draft.limit.context = info.context_length
          const input = draft.capabilities.input
          if (info.supports_image_in && !input.includes("image")) input.push("image")
          if (info.supports_video_in && !input.includes("video")) input.push("video")
        })
      }
    })

    await ctx.session.hook("http.request", async event => {
      const { model, request, sessionID } = event
      if (model.providerID !== PROVIDER_ID || !KIMI_MODEL_IDS.has(model.id)) return
      if (!request.url.startsWith(`${API_BASE_URL}/`)) throw new Error("Unexpected Kimi API endpoint")
      const token = await accessToken()
      const headers = new Headers(request.headers)
      for (const [key, value] of Object.entries(kimiHeaders())) headers.set(key, value)
      headers.set("authorization", `Bearer ${token}`)
      const body = await request.clone().json() as Record<string, unknown>
      body.prompt_cache_key = sessionID
      applyEffort(body, model.id, model.variant)
      const models = discover(token)
      if (body.model === MODEL_ID) body.model = modelInfo(await models, MODEL_ID)?.id ?? MODEL_ID
      headers.delete("content-length")
      event.request = new Request(request, { headers, body: JSON.stringify(body) })
    }, { providerID: PROVIDER_ID })
  },
})
