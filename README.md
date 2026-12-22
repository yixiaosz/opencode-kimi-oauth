# opencode-kimi-oauth

[English](./README.md) | [简体中文](./README_zh.md)

Use **Kimi For Coding** in [opencode](https://opencode.ai) through Kimi's official device-flow OAuth, the same way the official `kimi-cli` does.

> **OAuth only.** If you have a Kimi API key, use opencode's built-in `kimi-for-coding` provider instead.

> **Version 1.6.0 is the last release compatible with OpenCode v1.** If you use OpenCode 1.x, pin `opencode-kimi-oauth@1.6.0` in both your server and TUI configs. Plugin 2.x requires OpenCode v2.

Compared with a stock OpenAI-compatible Kimi setup, this plugin:

- logs in with the official Kimi OAuth device flow and stores tokens in opencode's auth store
- sends kimi-cli's `User-Agent` and seven `X-Msh-*` fingerprint headers (including the shared `~/.kimi/device_id`)
- adds `prompt_cache_key` and `reasoning_effort` for Kimi coding models
- discovers your account's real model slug and per-model context/image/video limits from `/coding/v1/models`

Contributor and reference documentation lives in [`AGENTS.md`](./AGENTS.md).

---

## Supported models

| Model id | Model | Context | Reasoning | Multimodal input | Availability |
|---|---|---|---|---|---|
| `k3.2-flash` | K3.2 Flash | up to 1M | `low` / `high` / `max` (default `high`; thinking cannot be disabled) | image, video | Plus/Andante+ |
| `k3.1-pro` | K3.1 Pro | up to 1M | `low` / `high` / `max` (default `high`; thinking cannot be disabled) | image, video | Plus/Moderato+; 1M context at Pro/Allegretto+ |
| `k3.1-pro-highspeed` | K3.1 Pro Highspeed | up to 1M | `low` / `high` / `max` (default `high`; thinking cannot be disabled) | image, video | Pro/Allegretto+ |
| `k3` | K3 | up to 1M | `low` / `high` / `max` (default `high`) | image, video | Plus/Moderato+; 1M context at Pro/Allegretto+ |
| `k3-256k` | K3 | 256K | `low` / `high` / `max` (default `high`) | image | Plus/Moderato+ |
| `kimi-for-coding` | K2.8 Preview | 1M | `low` / `high` / `max` (default `max`) | image, video | All members |
| `kimi-for-coding-highspeed` | K2.7 Code HighSpeed | 256K | always thinking | image, video | Pro/Allegretto+ |

> This table matches [Kimi's OAuth model configuration](https://www.kimi.com/code/docs/en/kimi-code/models.html) (last updated 12/2026; the docs mark `k3` and `k3-256k` as retiring soon). Actual context length is account-specific and is backfilled at runtime from `/coding/v1/models`.

---

## Quick start

**Requirements:** OpenCode **2.5.1 or later in the 2.x series** and an active Kimi For Coding subscription.

### 1. Configure the plugin and provider

Merge the full example below into `~/.config/opencode/opencode.jsonc` **before login**. Keep your existing provider block if upgrading. Replace the old plugin entry rather than registering it twice. For a local checkout, replace the npm spec with the absolute path to the plugin directory.

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["opencode-kimi-oauth@2"],
  "provider": {
    // copy the provider from the full example below
  }
}
```

<details>
<summary>Full config example</summary>

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["opencode-kimi-oauth@2"],
  "provider": {
    "kimi-for-coding-oauth": {
      "name": "Kimi For Coding (OAuth)",
      "npm": "@ai-sdk/openai-compatible",
      "options": {
        "baseURL": "https://api.kimi.com/coding/v1"
      },
      "models": {
        "kimi-for-coding": {
          "name": "Kimi For Coding",
          "attachment": true,
          "reasoning": true,
          "modalities": {
            "input": ["text", "image"],
            "output": ["text"]
          },
          "options": {},
          "variants": {
            "off":    { "reasoning_effort": "off" },
            "auto":   { "reasoning_effort": "auto" },
            "low":    { "reasoning_effort": "low" },
            "medium": { "reasoning_effort": "medium" },
            "high":   { "reasoning_effort": "high" },
            "max":    { "reasoning_effort": "max" }
          }
        },
        "k3.2-flash": {
          "name": "K3.2 Flash",
          "attachment": true,
          "reasoning": true,
          "modalities": {
            "input": ["text", "image", "video"],
            "output": ["text"]
          },
          "options": {},
          "variants": {
            "auto": { "reasoning_effort": "auto" },
            "low":  { "reasoning_effort": "low" },
            "high": { "reasoning_effort": "high" },
            "max":  { "reasoning_effort": "max" }
          }
        },
        "k3.1-pro": {
          "name": "K3.1 Pro",
          "attachment": true,
          "reasoning": true,
          "modalities": {
            "input": ["text", "image", "video"],
            "output": ["text"]
          },
          "options": {},
          "variants": {
            "auto": { "reasoning_effort": "auto" },
            "low":  { "reasoning_effort": "low" },
            "high": { "reasoning_effort": "high" },
            "max":  { "reasoning_effort": "max" }
          }
        },
        "k3.1-pro-highspeed": {
          "name": "K3.1 Pro Highspeed",
          "attachment": true,
          "reasoning": true,
          "modalities": {
            "input": ["text", "image", "video"],
            "output": ["text"]
          },
          "options": {},
          "variants": {
            "auto": { "reasoning_effort": "auto" },
            "low":  { "reasoning_effort": "low" },
            "high": { "reasoning_effort": "high" },
            "max":  { "reasoning_effort": "max" }
          }
        },
        "k3": {
          "name": "K3",
          "attachment": true,
          "reasoning": true,
          "modalities": {
            "input": ["text", "image", "video"],
            "output": ["text"]
          },
          "options": {},
          "variants": {
            "off":  { "reasoning_effort": "off" },
            "auto": { "reasoning_effort": "auto" },
            "low":  { "reasoning_effort": "low" },
            "high": { "reasoning_effort": "high" },
            "max":  { "reasoning_effort": "max" }
          }
        },
        "k3-256k": {
          "name": "K3-256k",
          "attachment": true,
          "reasoning": true,
          "modalities": {
            "input": ["text", "image"],
            "output": ["text"]
          },
          "options": {},
          "variants": {
            "off":  { "reasoning_effort": "off" },
            "auto": { "reasoning_effort": "auto" },
            "low":  { "reasoning_effort": "low" },
            "high": { "reasoning_effort": "high" },
            "max":  { "reasoning_effort": "max" }
          }
        },
        "kimi-for-coding-highspeed": {
          "name": "Kimi For Coding HighSpeed",
          "attachment": true,
          "reasoning": true,
          "modalities": {
            "input": ["text", "image", "video"],
            "output": ["text"]
          },
          "options": {}
        }
      }
    }
  }
}
```

</details>

### 2. Connect and select a model

Run `/reload` if needed. Run `/connect`, choose **Kimi For Coding (OAuth)** and approve the device code in your browser. Reconnect here if your v1 login isn't available.

Select one of these in opencode:

- `kimi-for-coding-oauth/k3.2-flash` — K3.2 Flash (latest flagship, up to 1M context)
- `kimi-for-coding-oauth/k3.1-pro` — K3.1 Pro (previous flagship, up to 1M context)
- `kimi-for-coding-oauth/k3.1-pro-highspeed` — K3.1 Pro Highspeed
- `kimi-for-coding-oauth/k3` — K3 with up to 1M context
- `kimi-for-coding-oauth/k3-256k` — K3 with 256K context
- `kimi-for-coding-oauth/kimi-for-coding` — K2.8 Preview
- `kimi-for-coding-oauth/kimi-for-coding-highspeed` — K2.7 Code HighSpeed

## Variant cycle

opencode's default variant-cycle keybind is **Ctrl+T**:

- `off` — disables thinking (not available on K3.2 Flash or K3.1 Pro, which reject disabled thinking with HTTP 400)
- `auto` — lets the server choose the model default (`high` for K3.2 Flash/K3.1 Pro/K3, `max` for K2.8)
- `low` / `medium` / `high` / `max` — asks for that reasoning effort

Kimi's coding backend accepts `low` / `high` / `max`; opencode's `xhigh` maps to `max`. K3.2 Flash and K3.1 Pro models are thinking-only and have no `off` variant. `kimi-for-coding-highspeed` has no variants. Every request also sets `prompt_cache_key` to opencode's session id so follow-up turns can reuse Kimi's prompt cache.

## Usage command

The `/kimi:usage` TUI command shows your Kimi Code subscription usage (weekly and 5-hour limits).

## Troubleshooting

<details>
<summary><strong>Unknown provider "kimi-for-coding-oauth"</strong></summary>

opencode did not load the plugin, so the OAuth flow never started. This is usually because:

- the plugin or provider entry is missing
- you edited a local checkout but opencode isn't pointed at that checkout path
- the plugin is in a project-local `.opencode/opencode.jsonc` but you launched OpenCode from another directory

Check the global config against the full example, run `/reload` and retry `/connect`.

</details>

<details>
<summary><strong>Config file is not valid JSON</strong></summary>

`~/.config/opencode/opencode.jsonc` can only have **one** top-level `{ ... }` object. Check whether the provider block was pasted as a second object.

Fix: merge them into one object — `plugins` and `provider` are sibling keys:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["opencode-kimi-oauth@2"],
  "provider": { /* ... */ }
}
```

</details>

<details>
<summary><strong>Images not working / "this model does not support image input"</strong></summary>

opencode gates image input on model metadata. Your config's model entries must include `"attachment": true` and `"modalities"`. Update your config block to match the [full config example](#quick-start) above. The plugin also backfills these capabilities at runtime from `/coding/v1/models`, but the static config must be correct for the first request.

</details>

## Reference

- Request fields, headers, files touched, and architecture: see [`AGENTS.md`](./AGENTS.md).
- State: `~/.kimi/device_id` (a UUID shared with kimi-cli) and opencode's auth store. Credentials are never written to `~/.kimi/credentials/` — that path belongs to kimi-cli.

## Credits

Forked from [opencode-kimi-full](https://github.com/lemon07r/opencode-kimi-full) by lemon07r. The original is no longer maintained and ships outdated config.

## License

MIT.
