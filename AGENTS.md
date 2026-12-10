# AGENTS.md

**Agents: start at [`llms.txt`](llms.txt)** — the front-door index to the code graph, every folder's `CLAUDE.md`, the persona-visibility intent contract, and the human guides. This file is intentionally thin; `llms.txt` is the map. The full operating instructions are in [`CLAUDE.md`](CLAUDE.md).

## Rules of the road

1. **Stay on `main` here.** The factory builds only in out-of-repo worktrees; never build on a `factory/*` branch in this checkout.
2. **Orient with graphify before grepping.** `graphify query "<question>"` returns a scoped subgraph — usually far less than grep or `graphify-out/GRAPH_REPORT.md`. Run `graphify update .` after editing code.
3. **The design system is a hard gate.** Use DS tokens/primitives only (no hardcoded design literals); a UI change needs a computed-style conformance test against the DS's real values. Extend the DS before improvising a component.
4. **Persona visibility goes through `projectDeal(deal, viewer)` only** ([`prototype/documentation/permissions.md`](prototype/documentation/permissions.md)). Reading the raw `Deal` instead of a projection is a Critical risk.
