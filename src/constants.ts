// Values mirror kimi-cli v1.52.0 1:1. When upstream bumps, update here and
// nothing else in the codebase should hard-code these strings.
//
// Source of truth: research/kimi-cli/src/kimi_cli/constant.py,
// research/kimi-cli/src/kimi_cli/auth/oauth.py
//
// NOTE: client_id is a public constant shipped inside the official CLI, not a
// secret.

export const KIMI_CLI_VERSION = "1.52.0"
// Upstream: research/kimi-cli/src/kimi_cli/constant.py get_user_agent() →
// f"KimiCLI/{get_version()}". This must match verbatim — Moonshot's
// `kimi-for-coding` backend 403s on any other UA prefix
// ("access_terminated_error: only available for Coding Agents").
export const USER_AGENT = `KimiCLI/${KIMI_CLI_VERSION}`

export const OAUTH_HOST = "https://auth.kimi.com"
export const OAUTH_DEVICE_AUTH_URL = `${OAUTH_HOST}/api/oauth/device_authorization`
export const OAUTH_TOKEN_URL = `${OAUTH_HOST}/api/oauth/token`
export const OAUTH_CLIENT_ID = "17e5f671-d194-4dfb-9706-5516cb48c098"
export const OAUTH_DEVICE_GRANT = "urn:ietf:params:oauth:grant-type:device_code"
export const OAUTH_REFRESH_GRANT = "refresh_token"

export const API_BASE_URL = "https://api.kimi.com/coding/v1"
export const MODEL_ID = "kimi-for-coding"

// K3.2 Flash, K3.1 Pro, K3, K3-256k, and the HighSpeed variants are served
// by the same coding backend. Unlike MODEL_ID (a stable opencode-side alias
// that gets rewritten to the discovered wire slug), these config ids ARE the
// wire slugs — requests pass through unrewritten.
export const K3_2_FLASH_MODEL_ID = "k3.2-flash"
export const K3_1_PRO_MODEL_ID = "k3.1-pro"
export const K3_1_PRO_HIGHSPEED_MODEL_ID = "k3.1-pro-highspeed"
export const K3_MODEL_ID = "k3"
export const K3_256K_MODEL_ID = "k3-256k"
export const HIGHSPEED_MODEL_ID = "kimi-for-coding-highspeed"
// Model ids that get the Kimi-specific request fields (prompt_cache_key,
// thinking, reasoning_effort). Anything outside this set must pass through
// untouched.
export const KIMI_MODEL_IDS: ReadonlySet<string> = new Set([
  MODEL_ID,
  K3_2_FLASH_MODEL_ID,
  K3_1_PRO_MODEL_ID,
  K3_1_PRO_HIGHSPEED_MODEL_ID,
  K3_MODEL_ID,
  K3_256K_MODEL_ID,
  HIGHSPEED_MODEL_ID,
])

// K3.2 Flash and K3.1 Pro models only support thinking mode. The coding
// backend rejects requests with thinking disabled (HTTP 400), unlike the
// K3/K2.8 models which silently fall back to K2.8 without thinking.
export const THINKING_REQUIRED_MODEL_IDS: ReadonlySet<string> = new Set([
  K3_2_FLASH_MODEL_ID,
  K3_1_PRO_MODEL_ID,
  K3_1_PRO_HIGHSPEED_MODEL_ID,
])

// Provider id the user must use in their opencode config. Intentionally NOT
// "kimi-for-coding" — models.dev publishes an entry under that id (static
// KIMI_API_KEY flow via a different SDK / auth shape), and sharing the id
// would surface two auth methods under one `opencode auth login` entry and
// silently route users onto the wrong integration path. See AGENTS.md rule 7.
export const PROVIDER_ID = "kimi-for-coding-oauth"

// Refresh a bit before the server-reported expiry so we never race it.
export const REFRESH_SAFETY_WINDOW_MS = 60_000
