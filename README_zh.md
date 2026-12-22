# opencode-kimi-oauth

[English](./README.md) | [简体中文](./README_zh.md)

通过 Kimi 官方的设备流 OAuth，在 [opencode](https://opencode.ai) 中使用 **Kimi For Coding**，与官方 `kimi-cli` 使用相同的协议。

> **仅支持 OAuth。** 如果你使用按量计费的 Kimi API 密钥，请改用 opencode 内置的 `kimi-for-coding`。

> **1.6.0 是最后一个兼容 OpenCode v1 的版本。** 如果仍在使用 OpenCode 1.x，请在服务端和 TUI 配置中都固定使用 `opencode-kimi-oauth@1.6.0`。插件 2.x 需要 OpenCode v2。

与常规的 OpenAI 兼容 Kimi 配置相比，本插件：

- 使用 Kimi 官方 OAuth 设备流登录，并将令牌存储在 opencode 中
- 发送 kimi-cli 的 `User-Agent` 和七个 `X-Msh-*` 指纹请求头（包括共用的 `~/.kimi/device_id`）
- 为 Kimi 编程模型添加 `prompt_cache_key` 和 `reasoning_effort`
- 通过 `/coding/v1/models` 发现你的账户实际使用的模型标识，以及每个模型的上下文长度和图像/视频支持情况

贡献者文档和参考资料位于 [`AGENTS.md`](./AGENTS.md)。

---

## 支持的模型

| 模型 ID | 模型 | 上下文 | 推理 | 多模态输入 | 可用范围 |
|---|---|---|---|---|---|
| `k3.2-flash` | K3.2 Flash | 最高 1M | `low` / `high` / `max`（默认 `high`；不能禁用思考） | 图像、视频 | Plus/Andante 及以上 |
| `k3.1-pro` | K3.1 Pro | 最高 1M | `low` / `high` / `max`（默认 `high`；不能禁用思考） | 图像、视频 | Plus/Moderato 及以上；Pro/Allegretto 及以上支持 1M 上下文 |
| `k3.1-pro-highspeed` | K3.1 Pro Highspeed | 最高 1M | `low` / `high` / `max`（默认 `high`；不能禁用思考） | 图像、视频 | Pro/Allegretto 及以上 |
| `k3` | K3 | 最高 1M | `low` / `high` / `max`（默认 `high`） | 图像、视频 | Plus/Moderato 及以上；Pro/Allegretto 及以上支持 1M 上下文 |
| `k3-256k` | K3 | 256K | `low` / `high` / `max`（默认 `high`） | 图像 | Plus/Moderato 及以上 |
| `kimi-for-coding` | K2.8 Preview | 1M | `low` / `high` / `max`（默认 `max`） | 图像、视频 | 所有会员 |
| `kimi-for-coding-highspeed` | K2.7 Code HighSpeed | 256K | 始终启用思考 | 图像、视频 | Pro/Allegretto 及以上 |

> 此表与 [Kimi 的 OAuth 模型配置](https://www.kimi.com/code/docs/en/kimi-code/models.html)一致（最后更新于 2026 年 12 月；官方文档已将 `k3` 和 `k3-256k` 标记为即将下线）。实际上下文长度因账户而异，并会在运行时从 `/coding/v1/models` 回填。

---

## 快速开始

**要求：** OpenCode **2.5.1 或更高的 2.x 版本**，并已开通 Kimi 会员订阅。

### 1. 配置插件和 Provider

**登录前**，请将下方完整示例合并到 `~/.config/opencode/opencode.jsonc`。升级时可保留现有的 provider 配置，替换旧插件条目，避免重复注册。如需使用本地代码，请将 npm 包名和版本替换为插件目录的绝对路径。

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["opencode-kimi-oauth@2"],
  "provider": {
    // 从下方完整示例复制 provider 配置
  }
}
```

<details>
<summary>完整配置示例</summary>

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

### 2. 登录并选择模型

如有需要，运行 `/reload`。运行 `/connect`，选择 **Kimi For Coding (OAuth)**，然后在浏览器中确认设备代码。如果 v1 登录状态不可用，请在此重新登录。

在 opencode 中选择以下任一模型：

- `kimi-for-coding-oauth/k3.2-flash` — K3.2 Flash（最新旗舰，最高 1M 上下文）
- `kimi-for-coding-oauth/k3.1-pro` — K3.1 Pro（上一代旗舰，最高 1M 上下文）
- `kimi-for-coding-oauth/k3.1-pro-highspeed` — K3.1 Pro Highspeed
- `kimi-for-coding-oauth/k3` — 最高 1M 上下文的 K3
- `kimi-for-coding-oauth/k3-256k` — 上下文长度为 256K 的 K3
- `kimi-for-coding-oauth/kimi-for-coding` — K2.8 Preview
- `kimi-for-coding-oauth/kimi-for-coding-highspeed` — K2.7 Code HighSpeed

## 变体切换

opencode 默认的变体切换快捷键是 **Ctrl+T**：

- `off` — 禁用思考（K3.2 Flash 和 K3.1 Pro 不支持；禁用思考的请求会返回 HTTP 400）
- `auto` — 由服务器选择模型默认值（K3.2 Flash/K3.1 Pro/K3 为 `high`，K2.8 为 `max`）
- `low` / `medium` / `high` / `max` — 请求使用相应的推理强度

Kimi 编程后端接受 `low` / `high` / `max`；opencode 的 `xhigh` 会映射为 `max`。K3.2 Flash 和 K3.1 Pro 模型只支持思考模式，没有 `off` 变体。`kimi-for-coding-highspeed` 没有变体。每个请求还会将 `prompt_cache_key` 设置为 opencode 的会话 ID，以便后续轮次复用 Kimi 的提示词缓存。

## 用量命令

在 opencode 中输入 TUI 命令 `/kimi:usage` 会显示你的 Kimi 订阅用量（每周和每 5 小时限额）。

## 故障排除

<details>
<summary><strong>Unknown provider "kimi-for-coding-oauth"</strong></summary>

opencode 未能加载插件，因此 OAuth 流程没有启动。常见原因包括：

- 缺少插件或 provider 配置
- 你编辑了本地检出的代码，但 opencode 并未指向该检出路径
- 插件配置位于项目本地的 `.opencode/opencode.jsonc` 中，但你在另一个目录启动了 OpenCode

对照完整示例检查全局配置，运行 `/reload` 后再次运行 `/connect`。

</details>

<details>
<summary><strong>Config file is not valid JSON</strong></summary>

`~/.config/opencode/opencode.jsonc` 只能包含**一个**顶层 `{ ... }` 对象。请检查是否将 `provider` 配置块粘贴成了第二个对象。

解决方法：将它们合并为一个对象，`plugins` 和 `provider` 应为同级键：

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

opencode 根据模型元数据决定是否允许图像输入。配置中的模型条目必须包含 `"attachment": true` 和 `"modalities"`。请更新配置块，使其与上方的[完整配置示例](#快速开始)一致。插件也会在运行时通过 `/coding/v1/models` 回填这些能力，但首次请求所用的静态配置必须正确。

</details>

## 参考资料

- 请求字段、请求头、涉及的文件和架构：请参阅 [`AGENTS.md`](./AGENTS.md)。
- 状态文件：`~/.kimi/device_id`（与 kimi-cli 共用的 UUID）以及 opencode 的认证存储。凭据绝不会写入 `~/.kimi/credentials/`，该路径属于 kimi-cli。

## 致谢

本项目 fork 自 lemon07r 的 [opencode-kimi-full](https://github.com/lemon07r/opencode-kimi-full)。原项目已停止维护，且附带的配置已经过时。

## 许可证

MIT。
