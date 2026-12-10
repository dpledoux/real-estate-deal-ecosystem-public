# skills-incoming -- auto-vetted third-party skill drop zone

Drop a candidate third-party skill **folder** here (a directory containing a
`SKILL.md`, plus any scripts it references) when you want it vetted before you
trust it. The factory heartbeat (`factory-heartbeat.ps1` -> `Vet-IncomingSkills`)
picks it up on its next wake (~5 min) and:

1. **Scans** -- claims it into `scanning/<skill>/` and launches a Z1-vetted
   detached session that runs the **skill-security-auditor** skill on it (treating
   the folder's contents as untrusted data). That session only *judges*: it writes
   a one-word `.verdict` (`SAFE` | `SUSPICIOUS` | `REJECT`) and `.verdict-findings.md`.
   It never installs anything.
2. **Routes deterministically** (the heartbeat, not the LLM, does this):
   - **SAFE** -> installs the folder to `~/.claude/skills/<skill>` (active
     everywhere) and posts a Telegram notice. A name collision with an existing
     skill is **never overwritten** -> it is held instead.
   - **SUSPICIOUS | REJECT** -> moves it to `held/<skill>` (with the findings) and
     posts a Telegram notice so you can review before trusting it.

**No human tap is needed for a SAFE skill.** You asked for it, the auditor cleared
it, and every tool call in any autonomous session is still vetted at runtime by the
Z1 hook (the backstop that makes a static SAFE verdict safe to act on). A human is
pulled in only for the SUSPICIOUS/REJECT case -- the one place the decision matters.

`scanning/`, `held/`, scan logs, and this README are ignored by the watcher (and by
git -- see `.gitignore`).

To scope SAFE installs to **this project** instead of globally, set `$SkillVetTarget`
in `factory-heartbeat.ps1` to `"$ProjectRoot\.claude\skills"`.
