<div align="center">

# DeliverAI

### An operating system for software delivery, where AI agents work beside engineers

<img src="https://img.shields.io/badge/Multi--agent-6A1B9A?style=for-the-badge" alt="Multi-agent"> <img src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js"> <img src="https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma"> <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">

<sub>AI-native product · delivery platform</sub>

</div>

---

## Overview

DeliverAI starts where a project starts: the first client conversation. A discovery agent turns that conversation into a scoped estimate. Once the work is planned, role-based agents for business analysis, project management, development, QA and DevOps pick up tickets on the same board as the human team, and people review and approve their output.

## How work flows

```mermaid
flowchart TB
  C["💬 Client conversation"] --> D["🔎 Discovery agent"]
  D --> E["📊 Estimate and scope"]
  E --> B[("Shared ticket board")]
  B --> BA["BA agent"]
  B --> PM["PM agent"]
  B --> DEV["Dev agent"]
  B --> QA["QA agent"]
  B --> OPS["DevOps agent"]
  B --> H["👩‍💻 Engineers"]
  BA & PM & DEV & QA & OPS --> R{"Human review"}
  R -->|approved| B
```

## Highlights

- 🧭 **Discovery to estimate:** the first call becomes structured scope and an estimate the team can check.
- 🧑‍🤝‍🧑 **Agents as teammates:** each agent has a role, picks up tickets that fit it, and hands work back for review.
- ✅ **People approve:** agent output moves forward only after a person accepts it.
- 📋 **One board:** human and agent work sit side by side, so status is never split across tools.

## Samples

Selected modules and examples. Click to expand.

<details>
<summary><b>docs/agent-roles.md</b> · What each agent role picks up and hands back</summary>

```markdown
# Agent roles

| Role | Picks up | Hands back for review |
|---|---|---|
| Discovery | The first client conversation | Scope, assumptions and an estimate |
| Business analyst | New or unclear requirements | Requirements with acceptance criteria and open questions |
| Project manager | Planning and status tickets | Sprint plan, risks and status updates |
| Developer | Build and bug tickets | A change with evidence that it works |
| QA | Testing tickets | Test results and bug reports with evidence |
| DevOps | Environment and release tickets | Release notes and deploy checklists |

Every hand-back waits for a person to accept it before the ticket moves on.
```

</details>

## Run it

Node.js 22.6+, no dependencies. This repository holds the board, the agent step and the discovery estimate.

```bash
npm test
```

| Path | What it is |
|---|---|
| [`src/board.ts`](src/board.ts) | Tickets, roles, allowed moves and the human review rule |
| [`src/agents.ts`](src/agents.ts) | One agent step: take the next ticket, do the work, hand it back for review |
| [`src/discovery.ts`](src/discovery.ts) | Conversation to scope and an estimate, with checks and contingency in code |

---

<div align="center">

<sub>This repository holds the core design, documentation and selected modules. The full system runs in a private repository.</sub><br>
<sub>Built by <a href="https://github.com/vikasappdeft-afk">Vikas Kumawat</a> · AI Innovation and Engineering Lead</sub>

</div>
