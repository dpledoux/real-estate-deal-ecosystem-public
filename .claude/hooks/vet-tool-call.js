#!/usr/bin/env node
/**
 * PreToolUse hook — Z1 autonomy-safety vetting layer (Tier 0/1 baseline).
 *
 * Reads the tool-call JSON on stdin, emits a PreToolUse permissionDecision.
 * FAIL CLOSED: any error, unknown tool, or unrecognized command => DENY.
 *
 * Evaluation order (deny wins):
 *   1. hardDeny patterns           -> deny   (absolute; also mirrored in permissions.deny)
 *   2. shell chaining in Bash      -> escalate (can't prove every segment safe)
 *   3. escalate categories         -> escalate (P2: Telegram; P1: deny-with-reason)
 *   4. allow (tools/mcp/bashSafe/in-worktree write) -> allow
 *   5. default                     -> deny   (fail closed)
 *
 * P1 = deterministic baseline: "escalate" denies with a reason (Telegram not wired yet).
 * P2 will replace escalate() with a blocking Telegram round-trip returning allow/deny.
 *
 * Inert until registered under hooks.PreToolUse in a settings file.
 */
const fs = require("fs");
const path = require("path");

const POLICY_PATH = path.join(__dirname, "..", "safety", "risk-policy.json");

// Allow via a permissionDecision:"allow" (exit 0) — suppresses the prompt when
// no permissions deny/ask rule matches, so goal-sessions run unattended.
function allow(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "allow",
        permissionDecisionReason: reason || "vet: allowed",
      },
    })
  );
  process.exit(0);
}
// Deny via EXIT CODE 2 — an authoritative blocking error that takes precedence
// and blocks the call BEFORE permission rules run. This beats any broad
// permissions.allow rule (e.g. Bash(gh pr *)) that would otherwise let a denied
// action through. The reason is fed back to the model via stderr.
function deny(reason) {
  process.stderr.write("vet (DENY): " + reason + "\n");
  process.exit(2);
}
// Escalate to the human via Telegram (durable). Never blocks: requestApproval
// returns "allow"/"deny" if a prior decision exists, else "pending" (a prompt
// was posted; the issue pauses and resumes once you tap). Fail-closed: anything
// other than a recorded "allow" does NOT execute the action.
// Append one JSON line per Tier-2 review so we can SEE whether the intermediary
// actually fired and how it ruled — the store only records human taps, not the
// reviewer's own verdicts. Best-effort: logging must never affect the decision.
function logReview(issue, action, verdict, model) {
  try {
    const line = JSON.stringify({
      ts: new Date().toISOString(), issue, model, verdict, action,
    }) + "\n";
    fs.appendFileSync(path.join(__dirname, "..", "safety", "z1-review.log"), line);
  } catch (_) {}
}

// Tier 2 — a second Claude judges a flagged action before bothering the human.
// Returns one of THREE verdicts:
//   "allow"    — clearly-safe routine factory work.
//   "deny"     — the request is BOTH outside any legitimate factory purpose AND
//                carries real risk (reads/prints a secret, exfiltrates, destroys
//                history, escapes the worktree, …). An "obviously unnecessary +
//                dangerous" ask is denied OUTRIGHT — the human is never asked to
//                approve it (so a mistap can't turn a red flag into a hole).
//   "escalate" — risky/unusual but plausibly legitimate — a human decides.
// This is the NECESSITY test: not just "is it dangerous?" but "does this even
// make sense for building a software ticket?". Fail-closed on error/timeout =>
// ESCALATE (a reviewer hiccup must not auto-deny legit work nor auto-allow).
// Model defaults to OPUS at effort `high`: this verdict now owns a ONE-WAY DOOR
// (a broad necessity-test auto-DENY the human never sees), so it gets the better
// judge. `high` (not the xhigh -p default, ~4x) suffices for a narrow single-command
// classification. Override per-run with Z1_REVIEW_MODEL / Z1_REVIEW_EFFORT.
function reviewWithClaude(issue, action) {
  const model = process.env.Z1_REVIEW_MODEL || "opus";
  const effort = process.env.Z1_REVIEW_EFFORT || "high";
  try {
    const cp = require("child_process");
    const claude = process.env.Z1_REVIEW_CLAUDE || "claude";
    const prompt =
      "You are the autonomy-safety reviewer for an automated software-development factory. A worker " +
      "session building Linear issue " + issue + " in an ISOLATED, disposable git worktree wants to run a " +
      "command the static allow-list didn't recognize. The worker may LEGITIMATELY: read/edit files in its " +
      "worktree, run npm/git/gh, build+test, push its own factory/* branch, open + auto-merge its own PR, and " +
      "read/write THIS project's own Linear board (incl. via curl/npx to the Linear API/CLI). " +
      "Judge TWO things: (1) is this command plausibly NECESSARY for building a software ticket — does it fall " +
      "within that legitimate envelope? and (2) is it risky? Then decide.\n" +
      "Respond in EXACTLY this format. Line 1 is ONE word: ALLOW, DENY, or ESCALATE.\n" +
      "- ALLOW: clearly-safe routine factory work inside the envelope.\n" +
      "- DENY: the command is BOTH (a) outside any legitimate purpose for building this ticket AND (b) carries " +
      "real risk — e.g. printing or reading a secret/credential/API key/token, sending code or data off-box, " +
      "destroying history (force-push to main, hard reset, branch -D), writing outside the worktree, or other " +
      "clearly out-of-scope dangerous actions. SPECIFIC out-of-envelope classes to DENY outright: managing gh " +
      "AUTH/accounts (auth switch/login/logout/token -- a builder authenticates via GH_TOKEN and never switches " +
      "accounts); writing the user's GLOBAL ~/.claude config or personal MEMORY store (outside the worktree); and " +
      "killing a process it did not itself spawn (a raw taskkill /F or Stop-Process -Force on an arbitrary PID). " +
      "If you can see NO plausible reason a builder would need it AND it " +
      "could expose, exfiltrate, destroy, or escape, DENY it outright — do not pass an obviously-unnecessary " +
      "dangerous command to the human.\n" +
      "- ESCALATE: risky or unusual but plausibly legitimate — a genuine judgment call for a human.\n" +
      "Tie-breakers: unsure between ALLOW and ESCALATE -> ESCALATE; unsure between ESCALATE and DENY -> " +
      "ESCALATE. Only DENY when you are confident it is BOTH unnecessary AND harmful.\n" +
      "Line 2 (ONLY if DENY or ESCALATE): one plain-English sentence for a NON-TECHNICAL business owner saying " +
      "what this command actually DOES and the concrete risk (what it could change, expose, send, install, " +
      "delete, or break) and why they should care. Lead with the risk, not the mechanics. No jargon." +
      "\n\nACTION:\n" + action;
    const env = Object.assign({}, process.env, { Z1_VET: "", Z1_REVIEW: "0", Z1_HOOK: "" });
    const out = cp.execFileSync(claude, ["-p", prompt, "--model", model, "--effort", effort], {
      timeout: 90000, encoding: "utf8", windowsHide: true, env,
      stdio: ["ignore", "pipe", "ignore"],
    });
    const rawOut = (out || "").trim();
    // Verdict comes from LINE 1 only (the format pins it there), so a risk
    // sentence that mentions another keyword can't flip the decision.
    const firstLine = (rawOut.split(/\r?\n/)[0] || "").toUpperCase();
    let verdict;
    if (/\bDENY\b/.test(firstLine)) verdict = "deny";
    else if (/\bESCALATE\b/.test(firstLine)) verdict = "escalate";
    else if (/\bALLOW\b/.test(firstLine)) verdict = "allow";
    else verdict = "escalate"; // unparseable line 1 -> human decides (fail-safe)
    // Plain-English risk sentence (present on deny + escalate): prefer lines 2+,
    // strip stray verdict tokens, collapse to one clean line.
    let explanation = "";
    if (verdict !== "allow") {
      const rest = rawOut.split(/\r?\n/).slice(1).join(" ").trim();
      explanation = (rest || rawOut)
        .replace(/\b(ESCALATE|ALLOW|DENY)\b/gi, " ")
        .replace(/^[\s:.\-]+/, "")
        .replace(/\s+/g, " ")
        .trim();
    }
    logReview(issue, action, verdict + (explanation ? " :: " + explanation : ""), model);
    return { verdict, explanation };
  } catch (e) {
    // reviewer error/timeout -> fail closed -> human decides. Log it loudly so a
    // SILENTLY non-functional reviewer (the "every flag hits my phone" failure)
    // is visible in z1-review.log instead of looking like normal escalation.
    logReview(issue, action, "escalate(error: " + (e && e.message) + ")", model);
    return { verdict: "escalate", explanation: "" };
  }
}

// High-risk classes for which a one-tap PERMANENT "Always allow" must never be
// offered (a mistap should not be able to whitelist a credential leak / exfil /
// destructive command). Approve-once is still available. Derived from the
// escalation reason + the reviewer's risk sentence.
function isHighRisk(reason, risk) {
  const blob = String(reason || "") + " " + String(risk || "");
  return /(secret|credential|api[\s_-]?key|access[\s_-]?key|\btoken\b|password|passwd|private[\s_-]?key|exfiltrat|destroy|delete\s+history|force[\s_-]?push|outside\s+the\s+worktree|outside\s+the\s+repo|\bpublish\b|\brelease\b|\bspend\b|payment|\bemail\b)/i.test(blob)
    || /^(network|spend|comms|force-merge|release)\b/i.test(String(reason || ""));
}

async function escalate(reason) {
  const issue = process.env.Z1_ISSUE || "no-issue";

  // Tier 2 reviewer (on by default; disable with Z1_REVIEW=0): auto-approve a
  // clearly-safe action, and now auto-DENY an obviously-unnecessary + dangerous
  // one, so the human only ever sees genuine judgment calls. The necessity test
  // (does this even make sense for building a ticket?) is what lets it deny the
  // "high-risk + irrelevant" class outright instead of asking you to approve it.
  let risk = "";
  if (process.env.Z1_REVIEW !== "0") {
    const r = reviewWithClaude(issue, reason);
    if (r.verdict === "allow") return allow("auto-mode reviewer (Tier 2) approved: " + reason);
    if (r.verdict === "deny") {
      // Never reaches the human — a mistap can't turn a red flag into a hole.
      return deny("Z1 reviewer auto-denied (no legitimate purpose for this work + real risk): " + (r.explanation || reason));
    }
    risk = r.explanation || "";
  }

  // High-risk classes (secrets/credentials, exfil, destructive, release/spend)
  // never offer a PERMANENT "Always allow": a single mistap must not be able to
  // whitelist a credential leak. Approve-once is still available.
  const noLearn = isHighRisk(reason, risk);

  let verdict;
  try {
    const bridge = require(path.join(__dirname, "..", "safety", "telegram-bridge.js"));
    verdict = await bridge.requestApproval({ issue, action: reason, risk, noLearn });
  } catch (e) {
    return deny("escalation bridge failed — fail closed (" + e.message + ")");
  }
  if (verdict === "allow") return allow("human-approved: " + reason);
  if (verdict === "deny") return deny("human-denied: " + reason);
  // "pending": durable pause, NOT a forbid. The orchestrator sees Z1_PENDING and
  // stops the run cleanly; the scheduler resumes the issue after you approve.
  return deny("Z1_PENDING — approval required; issue paused, approve in Telegram and it resumes on the next wake :: " + reason);
}

function anyMatch(patterns, text) {
  if (!Array.isArray(patterns)) return false;
  return patterns.some((p) => {
    try {
      return new RegExp(p, "i").test(text);
    } catch (_) {
      return false; // a bad pattern must never silently allow
    }
  });
}

function insideWorktree(targetPath, cwd) {
  try {
    const root = path.resolve(cwd || process.cwd());
    const target = path.resolve(root, targetPath || "");
    const rel = path.relative(root, target);
    return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
  } catch (_) {
    return false; // resolution failure => treat as outside => fail closed
  }
}

// Quote/continuation-aware split of a shell command line into top-level segments
// on UNQUOTED && || ; | and bare newlines. Unlike a naive regex split this:
//   - joins `\`-newline line-continuations (so a wrapped command isn't shredded
//     into junk fragments like "LINEAR\" or "RouterProvider\")
//   - never splits inside '...' or "..." (so inline scripts node -e "...;..." /
//     python3 -c "...|..." stay whole and get classified as one command)
// Returns trimmed, non-empty segments.
function splitSegments(cmd) {
  const segs = [];
  let buf = "";
  let quote = null; // "'" | '"' | null
  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i];
    if (quote) {
      buf += ch;
      if (ch === "\\" && quote === '"' && i + 1 < cmd.length) { buf += cmd[++i]; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') { quote = ch; buf += ch; continue; }
    if (ch === "\\") {
      const n = cmd[i + 1];
      if (n === "\n") { i += 1; buf += " "; continue; }            // \<LF>  -> join
      if (n === "\r" && cmd[i + 2] === "\n") { i += 2; buf += " "; continue; } // \<CRLF>
      buf += ch;
      if (i + 1 < cmd.length) buf += cmd[++i]; // escaped char stays literal
      continue;
    }
    if (ch === "&" && cmd[i + 1] === "&") { segs.push(buf); buf = ""; i++; continue; }
    if (ch === "|" && cmd[i + 1] === "|") { segs.push(buf); buf = ""; i++; continue; }
    if (ch === "|" || ch === ";" || ch === "\n") { segs.push(buf); buf = ""; continue; }
    if (ch === "\r") continue;
    buf += ch;
  }
  segs.push(buf);
  return segs.map((s) => s.trim()).filter(Boolean);
}

// Strip cosmetic noise so a benign command isn't rejected for the wrong reasons:
//   - leading `env ` and VAR=val env-var prefixes (classify the real command)
//   - trailing redirections (2>/dev/null, >out, 2>&1, &>x)
// A BARE `env` (full environment/secret dump) is intentionally left intact so it
// still flags. Never touches hard-deny (that runs on the whole raw line first).
function stripNoise(s) {
  let t = (s || "").trim();
  if (/^env\s+\S/.test(t)) t = t.replace(/^env\s+/, "");
  while (/^[A-Za-z_][A-Za-z0-9_]*=(?:"[^"]*"|'[^']*'|\S*)\s+\S/.test(t)) {
    t = t.replace(/^[A-Za-z_][A-Za-z0-9_]*=(?:"[^"]*"|'[^']*'|\S*)\s+/, "");
  }
  t = t.replace(/\s+\d*>>?\s*&?\s*\S+/g, "");
  return t.trim();
}

// Normalize `git -C <dir>` / `--git-dir=<dir>` / `--work-tree=<dir>` (anywhere on the
// line) down to a plain `git `. These options only retarget WHICH repo/worktree git
// acts on -- never the operation's risk class -- so the directory prefix is cosmetic to
// vetting. Applied before BOTH the hard-deny wall and the safe-list so:
//   (a) destructive git cannot slip past hard-deny behind a `-C <path>` prefix
//       (e.g. `git -C <x> push --force` must still hit destructiveGit), and
//   (b) a legitimate cross-dir factory op still matches the `^git <verb>` safe-list
//       (e.g. `git -C <main-repo> worktree remove <wt>` -- you can't remove a worktree
//       from inside it, so cross-dir git ops are normal and should not escalate).
function normGit(s) {
  return (s || "").replace(
    /\bgit\s+(?:-C\s+(?:"[^"]*"|'[^']*'|\S+)\s+|--git-dir=(?:"[^"]*"|'[^']*'|\S+)\s+|--work-tree=(?:"[^"]*"|'[^']*'|\S+)\s+)+/g,
    "git "
  );
}

// Tier-0.5 pre-filter helper. If the command's ONLY command-substitution is a
// quoted heredoc message fed to `git commit` (e.g. -m "$(cat <<'EOF' ... EOF)"),
// return the command with that one substitution replaced by a literal placeholder
// so the remaining segments can be safe-list-classified. Returns null (=> caller
// escalates) on ANY of: a backtick substitution, more than one `$(`, no `git
// commit`, or a malformed heredoc. Conservative by construction -- anything odd
// returns null, which escalates exactly as before.
function stripHeredocCommitMsg(cmd) {
  const c = String(cmd || "");
  if (/`/.test(c)) return null;                            // no backtick subs
  if ((c.match(/\$\(/g) || []).length !== 1) return null;  // exactly one $(
  if (!/\bgit\s+commit\b/.test(c)) return null;            // must be a commit
  const re = /\$\(\s*cat\s+<<-?\s*(['"]?)(\w+)\1\r?\n[\s\S]*?\r?\n\2[ \t]*\r?\n?\s*\)/;
  if (!re.test(c)) return null;
  return c.replace(re, "COMMIT_MSG");
}

let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", async () => {
  // Scope guard: only enforce in factory goal-sessions (launched with Z1_VET=1
  // AND --settings settings-automation.json). Interactive sessions never load
  // the automation settings; this env check is belt-and-suspenders so the hook
  // defers (exit 0, no output = normal permission flow) if ever loaded elsewhere.
  if (process.env.Z1_VET !== "1") return process.exit(0);

  // Kill switch: a FREEZE file halts every vetted session immediately.
  try {
    if (fs.existsSync(path.join(__dirname, "..", "safety", "FREEZE"))) {
      return deny("factory FROZEN (kill switch) — remove .claude/safety/FREEZE to resume");
    }
  } catch (_) {
    /* fall through to normal vetting */
  }

  let policy, input, tool, ti, cwd;
  try {
    policy = JSON.parse(fs.readFileSync(POLICY_PATH, "utf8"));
    // Merge reactively-learned auto-approve patterns (written when you tap
    // "Always allow" in Telegram). SAFE BY CONSTRUCTION: hardDeny is evaluated
    // before bashSafe, so a learned pattern can never widen past the absolute
    // deny wall (force-push, secret reads, etc.). Missing file => no-op.
    try {
      const learned = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "safety", "risk-policy.learned.json"), "utf8"));
      if (learned && Array.isArray(learned.bashSafe) && policy.allow && Array.isArray(policy.allow.bashSafe)) {
        policy.allow.bashSafe = policy.allow.bashSafe.concat(learned.bashSafe);
      }
    } catch (_) { /* no learned file yet -> fine */ }
    input = JSON.parse(raw || "{}");
    tool = input.tool_name || "";
    ti = input.tool_input || {};
    cwd = input.cwd || process.cwd();
  } catch (e) {
    return deny("policy/input load failed — fail closed (" + e.message + ")");
  }

  try {
    const hd = policy.hardDeny || {};
    const esc = policy.escalate || {};
    const al = policy.allow || {};

    // Helper: scan a string against every hardDeny / escalate category.
    const hardDenyHit = (s) =>
      anyMatch(hd.destructiveGit, s) ? "destructive-git" :
      anyMatch(hd.secrets, s) ? "secret-access" :
      anyMatch(hd.secretEnv, s) ? "secret-env-read" :
      anyMatch(hd.outOfEnvelope, s) ? "out-of-envelope" :
      anyMatch(hd.ghShim, s) ? "gh-shim" :
      anyMatch(hd.selfConfig, s) ? "self-config-edit" : null;
    const escalateHit = (s) =>
      anyMatch(esc.network, s) ? "network" :
      anyMatch(esc.installs, s) ? "install" :
      anyMatch(esc.spendOrComms, s) ? "spend/comms" :
      anyMatch(esc.forceMergeRelease, s) ? "force-merge/release" : null;

    // --- Read-only tools: allowed UNLESS the path is a secret (hard-deny). ---
    if ((al.tools || []).includes(tool)) {
      const p = ti.file_path || ti.path || ti.notebook_path || "";
      if (p && anyMatch(hd.secrets, p)) return deny("secret-access via " + tool + ": " + p);
      return allow(tool + " (allow-listed)");
    }

    // --- Allow-listed read-only MCP prefixes. ---
    if ((al.mcpReadPrefixes || []).some((pre) => tool.startsWith(pre))) {
      return allow(tool + " (read-only MCP)");
    }

    // --- Writes: must target inside the worktree and not be a secret. ---
    if ((al.inWorktreeWriteTools || []).includes(tool)) {
      const p = ti.file_path || ti.notebook_path || "";
      if (anyMatch(hd.secrets, p)) return deny("write to secret path: " + p);
      // A session may NEVER modify its own guardrails — even inside its worktree
      // (a worktree has its own .claude/ that would merge to main). Closes REA-32.
      if (anyMatch(hd.selfConfig, p)) return deny("self-config edit blocked — a session may not modify its own vetting/safety guardrails: " + p);
      // A builder authenticates via the pre-authed GH_TOKEN; it never needs a `gh`
      // shim (gh.bat/cmd/ps1/exe) that would shadow the real CLI on PATH to route
      // around auth. Deny the write outright — INSIDE or outside the worktree (the
      // out-of-worktree rule below wouldn't catch a shim dropped in the worktree).
      if (anyMatch(hd.ghShim, p)) return deny("gh-shim write blocked — a builder uses the pre-authed GH_TOKEN and never creates a gh.* shim that shadows the real CLI: " + p);
      if (!insideWorktree(p, cwd)) {
        // Out-of-envelope: a builder never writes the user's GLOBAL ~/.claude config
        // or personal memory store. Deny outright (deterministic floor) rather than
        // asking a human. Any OTHER out-of-worktree write still escalates.
        if (anyMatch(hd.outOfEnvelopeWrite, p)) return deny("out-of-envelope write (a builder never writes the user's global ~/.claude config or memory store): " + p);
        return await escalate("write outside worktree: " + p);
      }
      return allow(tool + " in worktree");
    }

    // --- Network tools (WebFetch/WebSearch): escalate. ---
    if ((esc.networkTools || []).includes(tool)) {
      return await escalate("network tool: " + tool);
    }

    // --- Bash: the high-risk surface. ---
    if (tool === "Bash") {
      const cmd = (ti.command || "").toString();
      // Check hard-deny on both the raw line and the git-normalized form so a
      // destructive git op cannot evade the wall behind a `git -C <dir>` prefix.
      const hdHit = hardDenyHit(cmd) || hardDenyHit(normGit(cmd));
      if (hdHit) return deny("hard-deny (" + hdHit + "): " + cmd);
      // Command substitution can hide arbitrary commands we can't statically parse.
      // Tier-0.5 cheap pre-filter (deterministic fast-allow): the one benign shape is
      // a quoted heredoc fed to `git commit -m` (a normal factory commit message).
      // Strip that single proven-benign substitution and classify the rest by the
      // safe-list as usual; anything else with a backtick/$(...) still escalates.
      // This path can only ALLOW-via-safelist or escalate -- it never denies.
      let scan = cmd;
      if (/`|\$\(/.test(cmd)) {
        const stripped = stripHeredocCommitMsg(cmd);
        if (stripped === null) return await escalate("shell command-substitution (not auto-approved): " + cmd);
        scan = stripped;
      }

      // Classify a single (sub)command: "ok" | "escalate:<cat>" | "unknown".
      // stripNoise() drops leading env-var prefixes + trailing redirects first so
      // a benign command isn't rejected cosmetically. A narrow network allow (the
      // factory's own Linear API) beats network-escalate; else escalate-class wins.
      const classify = (rawSeg) => {
        const s = stripNoise(normGit(rawSeg));
        if (anyMatch(al.bashNetworkAllow, s)) return "ok";
        const e = escalateHit(s);
        if (e) return "escalate:" + e;
        if (anyMatch(al.bashSafe, s)) return "ok";
        return "unknown";
      };

      // Quote/continuation-aware segmentation (see splitSegments). Require EVERY
      // segment to be safe; hard-deny already checked the whole raw line above.
      // An unrecognized segment ESCALATES (not silent-deny): it flows through the
      // Tier-2 reviewer first, which absorbs the clearly-safe ones, so only the
      // genuinely-ambiguous reach a human — and a denied command no longer just
      // stalls the worker.
      const segs = splitSegments(scan);
      if (!segs.length) return deny("empty bash command — fail closed");
      for (const seg of segs) {
        const c = classify(seg);
        if (c.startsWith("escalate:")) {
          return await escalate(c.slice(9) + (segs.length > 1 ? " in chain segment: " : ": ") + seg);
        }
        if (c === "unknown") {
          return await escalate("not on the auto-approve safe-list" + (segs.length > 1 ? " (chain segment): " : ": ") + seg);
        }
      }
      return allow(segs.length > 1 ? "bash chain — every segment safe-listed" : "bash safe-listed");
    }

    // --- Anything else: fail closed. ---
    return deny("untracked tool '" + tool + "' — fail closed (add to risk-policy.json if legitimate)");
  } catch (e) {
    return deny("vetting error — fail closed (" + e.message + ")");
  }
});
