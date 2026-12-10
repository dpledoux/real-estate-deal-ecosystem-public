# docs/ — human-facing documentation (Diátaxis)

The human render of the documentation system. The same facts are rendered for agents in the repo-root [`llms.txt`](../llms.txt); these folders are the human render. Keep the two in sync — one source, two renders.

Organized by [Diátaxis](https://diataxis.fr) purpose — never mix the four in one document:

| Folder | Diátaxis purpose | What's there |
|---|---|---|
| [how-to/](how-to/) | **How-to** (goal-oriented) | Task walkthroughs: ["as a GP, using REDE"](how-to/gp-using-rede.md), ["running the factory"](how-to/running-the-factory.md) |
| [reference/](reference/) | **Reference** (information-oriented) | Look-up facts: [personas → code roles](reference/personas.md) |
| [domain/](domain/CLAUDE.md) | **Explanation / Reference** | Real-estate glossary, deal lifecycle, the canonical persona profiles |
| [research/](research/) | Background | Competitive deep-dives |
| [transcripts/](transcripts/) | Background | Source transcripts |

## Conventions

- **How-to** answers "how do I accomplish X" with numbered steps for a reader who already knows what they want. **Reference** is dry, complete, look-up material. Don't blend them.
- The canonical, deep persona profiles live in [domain/personas.md](domain/personas.md); [reference/personas.md](reference/personas.md) is the short persona→code-role lookup that points back to it (no duplication).
- When the product changes a human-facing behavior, the doc-author factory step opens a docs PR against these files — verify-only, never invented.
