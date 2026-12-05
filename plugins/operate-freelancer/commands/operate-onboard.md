---
name: operate-onboard
description: Run the Operate.Center onboarding checklist and check Stripe Connect payout status (no API key needed)
---

Call `operate_onboard` on the `operate-center` MCP server and display the 6-step setup checklist, API key status, Stripe Connect status, and next step. Remind the user never to paste `OPERATE_API_KEY` into chat and that Stripe Connect (`/dashboard/earnings`) is separate from generating the `agt_...` key (`/creator`).
