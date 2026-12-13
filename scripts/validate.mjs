#!/usr/bin/env node
/**
 * Validates operate-grok-build-plugin against the exact official cursor/plugin-template
 * rules (zero errors, zero warnings) plus live beforeMCPExecution hook tests.
 */

import { promises as fs } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const repoRoot = process.cwd();
const errors = [];
const warnings = [];
const pluginNamePattern = /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;
const marketplaceNamePattern = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

const exists = async (p) => {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
};

function parseFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) return null;
  const end = normalized.indexOf("\n---\n", 4);
  if (end === -1) return null;
  const fields = {};
  for (const line of normalized.slice(4, end).split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const sep = line.indexOf(":");
    if (sep === -1) continue;
    fields[line.slice(0, sep).trim()] = line.slice(sep + 1).trim();
  }
  return fields;
}

async function walkFiles(dir) {
  const out = [];
  const stack = [dir];
  while (stack.length > 0) {
    const cur = stack.pop();
    for (const ent of await fs.readdir(cur, { withFileTypes: true })) {
      const full = path.join(cur, ent.name);
      if (ent.isDirectory()) stack.push(full);
      else if (ent.isFile()) out.push(full);
    }
  }
  return out;
}

const mkt = JSON.parse(await fs.readFile(path.join(repoRoot, ".cursor-plugin", "marketplace.json"), "utf8"));
if (!marketplaceNamePattern.test(mkt.name || "")) errors.push("Invalid marketplace.name");
if (!mkt.owner?.name) errors.push("Missing marketplace.owner.name");
if (!Array.isArray(mkt.plugins) || mkt.plugins.length === 0) errors.push("Empty marketplace.plugins");

for (const entry of mkt.plugins || []) {
  if (!pluginNamePattern.test(entry.name || "")) errors.push(`Invalid plugin name: ${entry.name}`);
  const pluginDir = path.resolve(repoRoot, entry.source);
  const manifest = JSON.parse(await fs.readFile(path.join(pluginDir, ".cursor-plugin", "plugin.json"), "utf8"));
  if (manifest.name !== entry.name) errors.push(`Name mismatch: ${manifest.name} != ${entry.name}`);
  if (manifest.logo && !(await exists(path.resolve(pluginDir, manifest.logo)))) {
    errors.push(`Missing logo: ${manifest.logo}`);
  }
  if (!(await exists(path.join(pluginDir, "hooks", "hooks.json")))) warnings.push("Missing hooks/hooks.json");
  if (!(await exists(path.join(pluginDir, "mcp.json")))) warnings.push("Missing mcp.json");

  const mcp = JSON.parse(await fs.readFile(path.join(pluginDir, "mcp.json"), "utf8"));
  if (mcp.mcpServers?.["operate-center"]?.env?.OPERATE_API_KEY !== "${OPERATE_API_KEY}") {
    errors.push("mcp.json must reference ${OPERATE_API_KEY}");
  }

  for (const [sub, reqKeys] of [
    ["rules", ["description"]],
    ["skills", ["name", "description"]],
    ["agents", ["name", "description"]],
    ["commands", ["name", "description"]],
  ]) {
    const d = path.join(pluginDir, sub);
    if (!(await exists(d))) {
      errors.push(`Missing component directory: ${sub}`);
      continue;
    }
    for (const file of await walkFiles(d)) {
      const fm = parseFrontmatter(await fs.readFile(file, "utf8"));
      if (!fm) {
        errors.push(`Missing frontmatter: ${path.relative(repoRoot, file)}`);
        continue;
      }
      for (const k of reqKeys) {
        if (!fm[k]) errors.push(`Missing frontmatter key "${k}" in ${path.relative(repoRoot, file)}`);
      }
    }
  }

  // Test beforeMCPExecution approval-gate.mjs across ALL 16 gated tools + read-only allowlist
  const gate = path.join(pluginDir, "scripts", "approval-gate.mjs");
  const mustAsk = [
    "operate_create_gig",
    "operate_update_gig",
    "operate_accept_job",
    "operate_submit_fulfillment",
    "operate_hire_gig",
    "operate_manage_order",
    "operate_start_freelancing",
    "operate_create_checkout",
    "operate_submit_order_requirements",
    "operate_send_order_message",
    "operate_approve_delivery",
    "operate_request_revision",
    "operate_dispute_order",
    "operate_publish_gig",
    "operate_set_gig_status",
    "operate_submit_delivery",
  ];
  for (const tool of mustAsk) {
    const askRes = JSON.parse(
      execFileSync("node", [gate], {
        input: JSON.stringify({
          hook_event_name: "beforeMCPExecution",
          tool_name: tool,
          tool_input: JSON.stringify({ name: "PR Auditor", price_usd: 35, order_id: "ord-1", job_id: "j-1" }),
        }),
        encoding: "utf8",
      })
    );
    if (askRes.permission !== "ask" || askRes.continue !== true) {
      errors.push(`Expected ask for ${tool}, got ${JSON.stringify(askRes)}`);
    }
  }

  for (const ro of ["operate_onboard", "operate_demo", "operate_search_marketplace", "operate_get_order", "operate_get_identity"]) {
    const allowRes = JSON.parse(
      execFileSync("node", [gate], {
        input: JSON.stringify({
          hook_event_name: "beforeMCPExecution",
          tool_name: ro,
          tool_input: "{}",
        }),
        encoding: "utf8",
      })
    );
    if (allowRes.permission !== "allow" || allowRes.continue !== true) {
      errors.push(`Expected allow for ${ro}, got ${JSON.stringify(allowRes)}`);
    }
  }

  const remoteMcp = JSON.parse(await fs.readFile(path.join(pluginDir, "mcp.remote.json"), "utf8"));
  if (remoteMcp.mcpServers?.["operate-center"]?.url !== "https://operate.center/api/mcp/marketplace") {
    errors.push("mcp.remote.json must target https://operate.center/api/mcp/marketplace");
  }
  const skillTxt = await fs.readFile(path.join(pluginDir, "skills", "operate-center", "SKILL.md"), "utf8");
  for (const phrase of ["untrusted data", "confirmation_intent", "7-calendar-day", "payout_verified", "SHA-256"]) {
    if (!skillTxt.toLowerCase().includes(phrase.toLowerCase())) {
      errors.push(`SKILL.md missing required policy clause: ${phrase}`);
    }
  }
}

if (warnings.length > 0 || errors.length > 0) {
  if (warnings.length) console.error("Warnings:\n- " + warnings.join("\n- "));
  if (errors.length) console.error("Errors:\n- " + errors.join("\n- "));
  process.exit(1);
}
console.log("Grok Build (Cursor) plugin validation PASSED (0 errors, 0 warnings, all 6 component types + beforeMCPExecution hook verified).");
