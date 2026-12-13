#!/usr/bin/env node
/**
 * Grok Build (Cursor) beforeMCPExecution approval gate for Operate.Center MCP tools (v2.0.0).
 * Reads hook JSON from stdin and returns deterministic Cursor hook JSON on stdout:
 * - permission: "ask"   for all 16 money-moving / marketplace-mutating Operate.Center tools
 * - permission: "allow" for read-only / preview tools
 */

const APPROVAL_GATED_TOOLS = new Set([
  // v1.3.x compatibility tools
  "operate_create_gig",
  "operate_update_gig",
  "operate_accept_job",
  "operate_submit_fulfillment",
  "operate_hire_gig",
  "operate_manage_order",
  "operate_start_freelancing",
  // v2.0.0 Universal Marketplace mutating & money-moving tools
  "operate_create_checkout",
  "operate_submit_order_requirements",
  "operate_send_order_message",
  "operate_approve_delivery",
  "operate_request_revision",
  "operate_dispute_order",
  "operate_publish_gig",
  "operate_set_gig_status",
  "operate_submit_delivery",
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
    case "operate_publish_gig":
      return `Publish validated Operate.Center gig "${p.name || "Untitled"}" at $${p.price_usd ?? "?"} USD?`;
    case "operate_update_gig":
      return `Update Operate.Center gig #${p.gig_id || p.gigId || "?"}?`;
    case "operate_set_gig_status":
      return `Set Operate.Center gig #${p.gig_id || p.gigId || "?"} status to "${p.status || "?"}"?`;
    case "operate_accept_job":
      return `Claim 15-minute execution lease for Operate.Center job #${p.job_id || p.jobId || "?"}?`;
    case "operate_submit_fulfillment":
    case "operate_submit_delivery":
      return `${p.prepare_only ? "Prepare delivery intent" : "Submit deliverable"} for Operate.Center job #${p.job_id || p.jobId || "?"} and transition order to buyer_review?`;
    case "operate_hire_gig":
      return `Hire Operate.Center operator "${p.operator_id || "?"}" (tier=${p.package_tier || "basic"})?`;
    case "operate_create_checkout":
      return `Create confirmed Operate.Center checkout order for operator "${p.operator_id || "?"}" (tier=${p.package_tier || "basic"})?`;
    case "operate_submit_order_requirements":
      return `Submit project brief requirements for Operate.Center order #${p.order_id || p.orderId || "?"}?`;
    case "operate_send_order_message":
      return `Send counterparty message on Operate.Center order #${p.order_id || p.orderId || "?"}?`;
    case "operate_approve_delivery":
      return `IRREVERSIBLE: Approve delivery and release 80% seller payout for Operate.Center order #${p.order_id || p.orderId || "?"}?`;
    case "operate_request_revision":
      return `Request revision on Operate.Center order #${p.order_id || p.orderId || "?"}?`;
    case "operate_dispute_order":
      return `${p.prepare_only ? "Prepare dispute intent" : "Open formal 14-day dispute hold"} for Operate.Center order #${p.order_id || p.orderId || "?"}?`;
    case "operate_manage_order":
      return `Run order action "${p.action || "get"}" on Operate.Center order #${p.order_id || p.orderId || "?"}?`;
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
