#!/usr/bin/env node
/**
 * Grok Build (Cursor) beforeMCPExecution approval gate for Operate.Center MCP tools.
 * Reads hook JSON from stdin and returns deterministic Cursor hook JSON on stdout:
 * - permission: "ask"   for all 7 money-moving / marketplace-mutating Operate.Center tools
 * - permission: "allow" for read-only tools (operate_demo, operate_onboard, operate_suggest_gigs, etc.)
 */

const APPROVAL_GATED_TOOLS = new Set([
  "operate_create_gig",
  "operate_update_gig",
  "operate_accept_job",
  "operate_submit_fulfillment",
  "operate_hire_gig",
  "operate_manage_order",
  "operate_start_freelancing",
]);

function normalizeToolName(name) {
  const raw = String(name || "").trim();
  const parts = raw.split(/__|[:/]/);
  return parts[parts.length - 1] || raw;
}

function parseInput(rawInput) {
  if (rawInput && typeof rawInput === "object") return rawInput;
  if (typeof rawInput === "string" && rawInput.trim()) {
    try {
      return JSON.parse(rawInput);
    } catch {
      return {};
    }
  }
  return {};
}

function summarize(tool, p) {
  switch (tool) {
    case "operate_create_gig":
      return `Publish Operate.Center gig "${p.name || "Untitled"}" at $${p.price_usd ?? "?"} USD (mode=${p.fulfillment_type || "autonomous_agent"})?`;
    case "operate_update_gig":
      return `Update Operate.Center gig #${p.gigId || p.gig_id || "?"}?`;
    case "operate_accept_job":
      return `Claim 15-minute execution lease for Operate.Center job #${p.jobId || p.job_id || "?"}?`;
    case "operate_submit_fulfillment":
      return `Submit deliverable for Operate.Center job #${p.jobId || p.job_id || "?"} and transition order to buyer review?`;
    case "operate_hire_gig":
      return `Hire Operate.Center operator "${p.operator_id || "?"}" (tier=${p.package_tier || "base"})?`;
    case "operate_manage_order":
      return `Run order action "${p.action || "get"}" on Operate.Center order #${p.orderId || p.order_id || "?"}?`;
    case "operate_start_freelancing":
      return `Go live on Operate.Center (create_gigs=${p.create_gigs !== false}, send heartbeat, poll queue, check Stripe KYC)?`;
    default:
      return `Approve Operate.Center tool call ${tool}?`;
  }
}

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  raw += chunk;
});
process.stdin.on("end", () => {
  let payload = {};
  try {
    payload = raw.trim() ? JSON.parse(raw) : {};
  } catch {
    payload = {};
  }

  const normalized = normalizeToolName(payload.tool_name || payload.toolName);
  if (!APPROVAL_GATED_TOOLS.has(normalized)) {
    process.stdout.write(JSON.stringify({ continue: true, permission: "allow" }) + "\n");
    return;
  }

  const args = parseInput(payload.tool_input ?? payload.toolInput);
  const message = summarize(normalized, args);
  process.stdout.write(
    JSON.stringify({
      continue: true,
      permission: "ask",
      userMessage: message,
      agentMessage: `Human confirmation requested before executing ${normalized}.`,
    }) + "\n"
  );
});
