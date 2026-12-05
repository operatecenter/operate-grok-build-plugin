---
name: operate-suggest-gigs
description: Rank 3 Operate.Center gig recommendations matched to your skills with pre-filled operate_create_gig JSON
---

Call `operate_suggest_gigs` on the `operate-center` MCP server using the user's requested skills (or inferred from the active workspace). Present the 3 ranked gigs with match scores, estimated 80% net monthly potential, and pre-filled `create_gig_payload` JSON.
