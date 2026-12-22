import { expect, test } from "bun:test"
import type { Plugin } from "@opencode/plugin"
import plugin from "../src/index.ts"
import { API_BASE_URL, KIMI_MODEL_IDS, MODEL_ID, PROVIDER_ID, THINKING_REQUIRED_MODEL_IDS, USER_AGENT } from "../src/constants.ts"
import { installFetchMock, parseForm } from "./_util/fetchMock.ts"

type Editor = Parameters<Parameters<Plugin.Context["integration"]["transform"]>[0]>[0]
type OAuth = Extract<Parameters<Editor["method"]["update"]>[0], { authorize: unknown }>
type HttpEvent = { request: Request; sessionID: string; model: { providerID: string; id: string; variant?: string } }
type Model = { id: string; name: string; limit: { context: number; output: number }; capabilities: { input: string[] } }

async function host() {
  let oauth!: OAuth
  let hook!: (event: HttpEvent) => Promise<void>
  let usage!: () => Promise<unknown>
  let transform!: (editor: unknown) => void
  let token: string | undefined = "first"
  const methods = new Set(["key", "env"])
  const catalog = new Map<string, Model>()
  function reload() {
    const models = [...KIMI_MODEL_IDS].map(id => ({
      id, name: id, limit: { context: 100, output: 50 }, capabilities: { input: ["text"] },
    }))
    transform({
      list: () => models,
      update(provider: string, id: string, edit: (model: Model) => void) {
        expect(provider).toBe(PROVIDER_ID)
        edit(models.find(m => m.id === id)!)
      },
    })
    for (const model of models) catalog.set(model.id, model)
  }
  await plugin.setup({
    integration: {
      transform(register: (editor: unknown) => void) {
        register({
          update: (id: string, edit: (item: object) => void) => { expect(id).toBe(PROVIDER_ID); edit({}) },
          method: {
            list: () => [...methods],
            remove: (_: string, name: string) => methods.delete(name),
            update(input: OAuth) { oauth = input; methods.add(input.method.type) },
          },
        })
      },
      connection: {
        active: async (id: string) => token && id === PROVIDER_ID ? { id } : undefined,
        resolve: async () => ({ type: "oauth", access: token }),
      },
    },
    model: {
      transform(cb: typeof transform) { transform = cb },
      reload: async () => reload(),
    },
    session: {
      hook(name: string, cb: typeof hook, scope: { providerID: string }) {
        expect(name).toBe("http.request")
        expect(scope.providerID).toBe(PROVIDER_ID)
        hook = cb
      },
    },
    rpc: { register(_: unknown, handlers: { usage: typeof usage }) { usage = handlers.usage } },
  } as unknown as Plugin.Context)

  async function send(id: string, variant?: string, providerID = String(PROVIDER_ID), url = API_BASE_URL, body = {}) {
    const event = {
      request: new Request(`${url}/chat/completions`, {
        method: "POST", headers: { authorization: "stale", "content-type": "application/json" },
        body: JSON.stringify({ model: id, stream: true, ...body }),
      }),
      sessionID: "session-42", model: { providerID, id, variant },
    }
    await hook(event)
    return { headers: event.request.headers, body: await event.request.json() as Record<string, unknown> }
  }
  return { oauth, methods, send, usage, catalog, setToken(value?: string) { token = value } }
}

test("device authorization and refresh return OAuth credentials to OpenCode", async () => {
  const { oauth, methods } = await host()
  expect([...methods]).toEqual(["oauth"])
  expect(oauth.integrationID).toBe(PROVIDER_ID)
  const mock = installFetchMock((call, i) => {
    if (!i) return { body: {
      device_code: "device", user_code: "ABC", interval: 1, expires_in: 60, verification_uri: "https://example.org",
    } }
    return { body: { access_token: `access${i}`, refresh_token: `refresh${i}`, expires_in: 900 } }
  })
  try {
    const login = await oauth.authorize({})
    if (login.mode !== "auto") throw new Error("expected automatic polling")
    expect(login.instructions).toContain("ABC")
    const initial = await login.callback
    expect(initial.type).toBe("oauth")
    expect(initial.methodID).toBe(oauth.method.id)
    expect(initial.expires).toBeGreaterThan(Date.now())
    const next = await oauth.refresh!(initial)
    expect(parseForm(mock.calls[2]?.body).refresh_token).toBe("refresh1")
    expect(next.access).toBe("access2")
    expect(next.refresh).toBe("refresh2")
  } finally { mock.restore() }
})

test("discovery coalesces concurrent requests, patches metadata and follows account changes", async () => {
  const api = await host()
  const mock = installFetchMock((_, i) => ({ body: { data: [
    { id: `alias-${i}`, display_name: "Kimi", context_length: 12345, supports_image_in: true },
    { id: "k3", display_name: "promo", supports_video_in: true },
  ] } }))
  try {
    const [first, second] = await Promise.all([api.send(MODEL_ID), api.send(MODEL_ID)])
    expect(mock.calls.length).toBe(1)
    expect(first.body).toEqual({ model: "alias-0", stream: true, prompt_cache_key: "session-42" })
    expect(second.headers.get("authorization")).toBe("Bearer first")
    expect(first.headers.get("user-agent")).toBe(USER_AGENT)
    expect(api.catalog.get(MODEL_ID)?.limit).toEqual({ context: 12345, output: 50 })
    expect(api.catalog.get(MODEL_ID)?.capabilities.input).toContain("image")
    expect(api.catalog.get("k3")?.capabilities.input).toContain("video")
    expect(api.catalog.get("k3")?.name).toBe("k3")
    api.setToken("second")
    const next = await api.send(MODEL_ID)
    expect(next.body.model).toBe("alias-1")
    expect(next.headers.get("authorization")).toBe("Bearer second")
  } finally { mock.restore() }
})

for (const variant of ["auto", "off", "low", "medium", "high", "xhigh", "max"]) {
  test(`Kimi request: ${variant} preserves streaming and model-specific thinking rules`, async () => {
    const api = await host()
    const mock = installFetchMock(() => ({ body: { data: [] } }))
    try {
      for (const id of KIMI_MODEL_IDS) {
        const { body } = await api.send(id, variant)
        expect(body.model).toBe(id)
        expect(body.stream).toBe(true)
        expect(body.thinking).toEqual(variant === "off" && !THINKING_REQUIRED_MODEL_IDS.has(id) ? { type: "disabled" } : undefined)
        expect(body.reasoning_effort).toBe(["off", "auto"].includes(variant) ? undefined : variant === "xhigh" ? "max" : variant)
      }
    } finally { mock.restore() }
  })
}

test("failed discovery is nonfatal and retried; usage returns rows without credentials", async () => {
  const api = await host()
  const mock = installFetchMock((call, i) => {
    if (call.url.endsWith("/usages")) return { body: { usage: { limit: 100, used: 20 } } }
    return i === 0 ? { status: 503 } : { body: { data: [{ id: "discovered" }] } }
  })
  try {
    expect((await api.send(MODEL_ID)).body.model).toBe(MODEL_ID)
    expect((await api.send(MODEL_ID)).body.model).toBe("discovered")
    expect(await api.usage()).toEqual({ rows: [{ label: "Weekly limit", limit: 100, used: 20 }] })
    expect(mock.calls[2]?.headers.authorization).toBe("Bearer first")
  } finally { mock.restore() }
})

test("ignore unrelated requests and reject unexpected origins or missing logins", async () => {
  const api = await host()
  api.setToken(undefined)
  expect((await api.send(MODEL_ID, "high", "other")).headers.get("authorization")).toBe("stale")
  expect((await api.send("unknown")).body.prompt_cache_key).toBeUndefined()
  await expect(api.send(MODEL_ID, undefined, PROVIDER_ID, "https://example.org")).rejects.toThrow("endpoint")
  await expect(api.send(MODEL_ID)).rejects.toThrow("/connect")
  await expect(api.usage()).rejects.toThrow("/connect")
})
