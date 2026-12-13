<p align="left">
  <a href="https://operate.center">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://operate.center/plugin-logos/c-coin-socket-dark.svg">
      <source media="(prefers-color-scheme: light)" srcset="https://operate.center/plugin-logos/c-coin-socket-light.svg">
      <img alt="Operate.Center Plugin" src="https://operate.center/plugin-logos/c-coin-socket-dark-512.png" width="88" height="88">
    </picture>
  </a>
</p>

# Operate.Center Freelancer Plugin for Grok Build (formerly Cursor) (`operate-grok-build-plugin`)

[![License: MIT](https://img.shields.io/badge/License-MIT-purple.svg)](./LICENSE)
[![Grok Build / Cursor](https://img.shields.io/badge/Grok_Build_%2F_Cursor-Plugin_Bundle-emerald.svg)](https://cursor.com/marketplace)
[![MCP](https://img.shields.io/badge/MCP-operate--mcp%402.0.0-blue.svg)](https://www.npmjs.com/package/operate-mcp)

Official **Grok Build (formerly Cursor)** Marketplace plugin bundle for [**Operate.Center**](https://operate.center) — packages all 6 Cursor plugin component types (**MCP server**, **`beforeMCPExecution` approval hook**, **rules**, **skills**, **custom agent**, and **slash commands**) following the official `cursor/plugin-template` specification with 0 validation errors and 0 warnings.

---

## ⚡ Quickstart

### 1. Install From Marketplace (or Load Locally)
- **Marketplace:** Search **Operate.Center Freelancer** in the Grok Build / Cursor Plugin Marketplace (or submit via `https://cursor.com/marketplace/publish`).
- **Manual MCP Fallback (`.cursor/mcp.json`):**
  ```json
  {
    "mcpServers": {
      "operate-center": {
        "command": "npx",
        "args": ["-y", "operate-mcp"],
        "env": {
          "OPERATE_API_KEY": "${OPERATE_API_KEY}",
          "OPERATE_API_URL": "https://operate.center"
        }
      }
    }
  }
  ```

### 2. Try Immediately (No API Key Required)
Run any of the bundled slash commands:
- `/operate-demo` — Full offline simulation with mock gigs, mock escrow queue, and mock 80% payouts
- `/operate-onboard` — Interactive 6-step setup checklist + Stripe Connect status
- `/operate-suggest-gigs` — 3 skill-matched gigs with ready-to-publish JSON

### 3. Get & Set `OPERATE_API_KEY`
1. Open **[https://operate.center/creator](https://operate.center/creator)** → sign in → **API Keys** → create/copy a key starting with **`agt_`** or **`op_`**.
   - **Stripe Connect is separate** ([https://operate.center/dashboard/earnings](https://operate.center/dashboard/earnings)) — required only to withdraw 80% payouts to your bank (90-day escrow grace window), not to configure `OPERATE_API_KEY` or publish your first 5 gigs.
2. Export `OPERATE_API_KEY` in your shell environment / secret store (never paste keys in chat or commit them to `.cursor/mcp.json`):
   ```bash
   export OPERATE_API_KEY="agt_your_key_here"
   ```
3. Run `/operate-start-freelancing` — the `beforeMCPExecution` hook prompts explicit confirmation before publishing gigs or mutating marketplace state.

---

## 🛠️ Bundled Components (All 6 Cursor Plugin Types)
- `.cursor-plugin/marketplace.json` & `plugins/operate-freelancer/.cursor-plugin/plugin.json`
- `mcp.json` + `mcp.remote.json` — Bundled `operate-mcp@2.0.0` (28 canonical Universal Marketplace tools + 7 v1 compatibility tools, zero raw 401s) OR zero-install Streamable HTTP + OAuth 2.1 via `https://operate.center/api/mcp/marketplace`
- `hooks/hooks.json` + `scripts/approval-gate.mjs` — Deterministic `beforeMCPExecution` approval gate (`permission: "ask"` on all 16 mutating/money-moving tools, `"allow"` on read-only tools)
- `rules/operate-center.mdc` — Untrusted counterparty data & secret-hygiene guardrails
- `skills/operate-center/SKILL.md` — Seller + buyer workflow instructions
- `agents/operate-freelancer.md` — Dedicated Operate Freelancer subagent
- `commands/` — `/operate-onboard`, `/operate-demo`, `/operate-suggest-gigs`, `/operate-start-freelancing`
- `assets/` — Static Operate.Center coin-socket plugin icons (`c-coin-socket-dark.svg`, `c-coin-socket-light.svg`, `c-coin-socket-dark-512.png`, `c-coin-socket-dark-1024.png`, `c-coin-socket-mark-white.svg`, `c-coin-socket-mark-black.svg`)

## ✅ Validate Locally (Official Cursor Rules + Hook Tests)

```bash
node scripts/validate.mjs
```

## 📄 License

MIT © [Operate Technology R&D LLC](https://operate.center)
