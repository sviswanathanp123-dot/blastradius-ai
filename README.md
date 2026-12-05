# 🛡️ BlastRadius AI
> **Pre-Merge Semantic Risk & Architecture Guard for Jira, Confluence, and Rovo**  
> Built for **Atlassian Codegeist 2026** (*Apps for Software Teams*)

---

## 🚨 The Problem
Senior architects document critical guardrails in Confluence ADRs (e.g., *"Payment timeout must stay at 30s — lowering to 5s causes thread-pool exhaustion and server crashes"*). When a developer picks up a Jira task phrased differently (e.g., *"Reduce payment loading time to 5s"*), keyword searches miss the rule, leading to preventable P1 outages and blocked Epics.

## 💡 Our Solution
**BlastRadius AI** sits directly inside the Jira Issue Panel (`jira:issuePanel`) and acts as a pre-merge safety net:
1. **Semantic Intent Matching:** Uses AI meaning-matching (`"payment loading time" ≈ "payment timeout"`, 94% confidence) rather than brittle keyword matching.
2. **Interactive Blast-Radius Graph:** Visualizes connected Confluence ADRs, past JSM production incidents, and downstream Jira Epics using React Flow (`@xyflow/react`).
3. **Autonomous Rovo Protection (`@BlastRadiusGuard`):** Calculates a real-time Risk Score (`0–100`) and lets developers or tech leads trigger `@BlastRadiusGuard` to block risky PRs and auto-create a Tech Lead review sub-task.

---

## 🏗️ Architecture & Tech Stack
- **Frontend (`blastradius-ui`):** React, Vite, `@xyflow/react`, `lucide-react`, `@forge/bridge`
- **Backend & AI:** Atlassian Forge, Rovo Assignable Agent (`@BlastRadiusGuard`), Teamwork Graph API, `rovo:mcp` server + `skill.md`

---

## 👥 Team
- **Frontend & UI/UX:** V Swathilakshmi (`sviswanathanp123-dot`)
- **Backend, Rovo Agent & MCP:** Sri Nidhi J (`jsrinidhi870-crypto`)

