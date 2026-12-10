#!/usr/bin/env node
/**
 * Telegram control-plane bridge — Z1 (durable approvals).
 *
 * MODEL: pure-durable. An escalation never blocks. requestApproval() posts an
 * inline Approve/Deny prompt, records a "pending" decision, and returns
 * immediately so the goal-session can pause the issue and free its slot. The
 * human taps whenever (minutes or days later). Each heartbeat wake runs
 * resolvePending() — the SINGLE getUpdates consumer (Telegram allows only one)
 * — which records the tap into the decision store; the issue then resumes on a
 * later wake and the hook honors the recorded decision.
 *
 * Decision store: .claude/safety/decisions.json  { "<issue>::<sig>": {status} }
 *   status: "pending" | "allow" | "deny"
 *
 * FAIL CLOSED: nothing runs without an explicit "allow". A missing/invalid
 * token, send failure, or no response all leave the action un-approved (paused),
 * never executed.
 *
 * Credentials read at runtime from .claude/.env.telegram.local (never logged).
 * CLI:  node telegram-bridge.js resolve     # heartbeat calls this each wake
 *       node telegram-bridge.js pending     # dump the decision store
 *       node telegram-bridge.js "<action>"  # send a test prompt (issue TEST-1)
 */
const https = require("https");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ENV_PATH = path.join(__dirname, "..", ".env.telegram.local");
const STORE_PATH = path.join(__dirname, "decisions.json");
const LEARNED_PATH = path.join(__dirname, "risk-policy.learned.json");

function loadCreds() {
  const txt = fs.readFileSync(ENV_PATH, "utf8");
  const env = {};
  for (const line of txt.split(/\r?\n/)) {
    const m = /^\s*([A-Z_]+)\s*=\s*(.+?)\s*$/.exec(line);
    if (m && !line.trim().startsWith("#")) env[m[1]] = m[2];
  }
  const token = env.TELEGRAM_BOT_TOKEN;
  const chatId = env.TELEGRAM_CHAT_ID;
  if (!token || /PASTE_NEW|PLACEHOLDER|HERE/.test(token)) throw new Error("no valid TELEGRAM_BOT_TOKEN");
  if (!chatId) throw new Error("no TELEGRAM_CHAT_ID");
  return { token, chatId: String(chatId) };
}

function loadStore() {
  try { return JSON.parse(fs.readFileSync(STORE_PATH, "utf8")); } catch (_) { return {}; }
}
function saveStore(s) {
  try { fs.writeFileSync(STORE_PATH, JSON.stringify(s, null, 2)); } catch (_) {}
}
function sig(action) {
  return crypto.createHash("sha256").update(String(action)).digest("hex").slice(0, 8);
}

function api(token, method, payload, isGet) {
  return new Promise((resolve) => {
    let url = "https://api.telegram.org/bot" + token + "/" + method;
    const opts = isGet ? { method: "GET" } : { method: "POST", headers: { "Content-Type": "application/json" } };
    if (isGet && payload) url += "?" + new URLSearchParams(payload).toString();
    const req = https.request(url, opts, (res) => {
      let b = "";
      res.on("data", (d) => (b += d));
      res.on("end", () => { try { resolve(JSON.parse(b)); } catch (_) { resolve(null); } });
    });
    req.on("error", () => resolve(null));
    req.setTimeout(30000, () => { req.destroy(); resolve(null); });
    if (!isGet && payload) req.write(JSON.stringify(payload));
    req.end();
  });
}

// --- Reactive allow-list learning ("Always allow" button) ----------------

// Commands that run arbitrary code or open the network: never memorize a broad
// pattern for these (it would be a hole). "Always allow" still approves ONCE.
const NEVER_LEARN = new Set([
  "node", "deno", "bun", "python", "python2", "python3", "bash", "sh", "zsh", "ksh",
  "perl", "ruby", "php", "eval", "exec", "source", "curl", "wget", "ssh", "scp", "nc", "telnet",
  // credential/env-dump readers: never memorize a standing approval for these.
  "printenv", "env",
]);

// A command that references a credential-shaped env var is never memorized, even
// if its first word looks innocuous (e.g. `echo $LINEAR_API_KEY`).
const SECRET_REF = /(API_?KEY|ACCESS_?KEY|\bTOKEN\b|SECRET|PASSWORD|PASSWD|CREDENTIALS?)/i;

// Derive a NARROW, conservative auto-approve regex from an approved command:
// anchor on the command word + up to 2 following non-flag identifier tokens,
// tolerating intervening flags, and stop at the first argument-like token
// (number, path, quote). Returns { pattern } or { refuse: "<reason>" }.
function proposePattern(command) {
  let c = String(command || "").trim();
  if (/^env\s+\S/.test(c)) c = c.replace(/^env\s+/, "");
  while (/^[A-Za-z_][A-Za-z0-9_]*=(?:"[^"]*"|'[^']*'|\S*)\s+\S/.test(c)) {
    c = c.replace(/^[A-Za-z_][A-Za-z0-9_]*=(?:"[^"]*"|'[^']*'|\S*)\s+/, "");
  }
  c = c.replace(/\s+\d*>>?\s*&?\s*\S+/g, "").trim();
  // NEVER learn a pattern from a COMPOUND command. "Always allow" memorizes a
  // prefix; from a chain like `cd <path> && <cmd>` it would anchor on the first
  // word (this is exactly how it learned the near-universal `^cd\b`) and then
  // auto-approve whatever follows the && / ; / | . Compound => approve-once only.
  // (Single chain-segments already arrive here pre-split by the hook; this refuses
  // a WHOLE multi-command string, e.g. one that escalated via a $(...) substitution.)
  if (/[&;|]/.test(c)) return { refuse: "it chains multiple commands (&& ; |), so a memorized prefix could auto-approve a different command after the operator -- approved once only, never memorized" };
  const toks = c.split(/\s+/).filter(Boolean);
  if (!toks.length) return { refuse: "empty command" };
  const t0 = toks[0].toLowerCase();
  if (NEVER_LEARN.has(t0)) return { refuse: "it runs arbitrary code, network, or reads environment secrets, so it is approved once only, never memorized" };
  if (SECRET_REF.test(c)) return { refuse: "it references a credential/secret, so it is never memorized" };
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let pat = "^" + esc(toks[0]);
  let picked = 1;
  for (let i = 1; i < toks.length && picked < 3; i++) {
    const t = toks[i];
    if (t.startsWith("-")) continue;                  // tolerate flags between words
    if (!/^[A-Za-z@][\w@./:-]*$/.test(t)) break;       // stop at first arg-like token
    pat += "(?:\\s+-{1,2}\\S+)*\\s+" + esc(t);
    picked++;
  }
  return { pattern: pat + "\\b" };
}

// Append a learned pattern to risk-policy.learned.json (the hook unions its
// bashSafe[] into the policy). Returns { learned, pattern } or { learned:false, reason }.
function learnFromCommand(action, issue) {
  const idx = String(action).indexOf(": ");
  const command = idx > 0 ? action.slice(idx + 2) : action;
  const p = proposePattern(command);
  if (p.refuse) return { learned: false, reason: p.refuse, command };
  let store;
  try { store = JSON.parse(fs.readFileSync(LEARNED_PATH, "utf8")); } catch (_) { store = null; }
  if (!store || typeof store !== "object") {
    store = {
      version: 1,
      _doc: "Z1 reactively-learned auto-approve patterns (you tapped 'Always allow' in Telegram). Subordinate to hardDeny, which the hook evaluates FIRST, so nothing here can run a destructive or secret-reading command. Safe to prune any line; delete the file to forget all. bashSafe[] is what the hook reads; entries[] is the audit trail.",
      bashSafe: [],
      entries: [],
    };
  }
  store.bashSafe = Array.isArray(store.bashSafe) ? store.bashSafe : [];
  store.entries = Array.isArray(store.entries) ? store.entries : [];
  if (!store.bashSafe.includes(p.pattern)) {
    store.bashSafe.push(p.pattern);
    store.entries.push({ pattern: p.pattern, command, issue: issue || "", ts: new Date().toISOString(), by: "telegram:always-allow" });
    try { fs.writeFileSync(LEARNED_PATH, JSON.stringify(store, null, 2)); }
    catch (e) { return { learned: false, reason: "could not write learned file: " + e.message, command }; }
  }
  return { learned: true, pattern: p.pattern, command };
}

// Plain-English, risk-framed fallback when the Tier-2 reviewer didn't supply one
// (reviewer disabled, errored, or timed out). Keyed off the escalation category.
function staticRisk(flag) {
  const f = String(flag).toLowerCase();
  if (f.includes("network tool")) return "It pulls a page or search result off the open web into this task. The risk is low, but it means the factory is reading outside content you have not seen.";
  if (f.includes("substitution")) return "Part of this command is generated while it runs, so what it will actually do cannot be checked beforehand. Risk: it could hide a command you did not intend to run.";
  if (f.includes("write outside")) return "It would save a file OUTSIDE the throwaway folder for this task, somewhere on your real machine. Risk: it could change or overwrite files that belong to you, not the factory. This is unusual; be cautious.";
  if (f.includes("install")) return "It adds a new third-party software package to the project. Risk: outside code you have not reviewed becomes part of your app and its build. Approve only if this is a dependency you actually want.";
  if (f.includes("spend") || f.includes("comms")) return "It could do something in the real world that costs money or contacts someone, like a paid API call, an email, or a payment. Risk: side effects outside the code. Approve only if you expect that.";
  if (f.includes("force-merge") || f.includes("release")) return "It would publish, tag, or force-merge a release. Risk: it ships code to the world or overrides a safety check, and that is hard to take back. Approve only if you mean to release right now.";
  if (f.includes("network")) return "It reaches out over the internet. Risk: it could send your code or data to an outside server, or download something onto your machine. Approve only if contacting the network makes sense for this task.";
  return "This is not a command the factory runs routinely, so it has not been pre-cleared and I cannot vouch for it. It could be a normal build or debug step, or something unexpected. If it looks like ordinary work for this task, approve; if you do not recognize it, deny.";
}

function sendPrompt(token, chatId, key, issue, action, risk, noLearn) {
  // `action` arrives as "<flag>: <command>" from the hook. Show the full command
  // and, instead of internal jargon, a plain-English explanation of the RISK —
  // the reviewer's own sentence when it gave one, else a category fallback.
  const idx = action.indexOf(": ");
  const flag = idx > 0 ? action.slice(0, idx) : "flagged";
  const cmd = idx > 0 ? action.slice(idx + 2) : action;
  const why = (risk && String(risk).trim()) ? String(risk).trim() : staticRisk(flag);
  const shownCmd = cmd.length > 500 ? cmd.slice(0, 500) + " ...(truncated)" : cmd;
  // High-risk asks never offer a PERMANENT "Always allow" — a mistap must not be
  // able to whitelist a credential/exfil/destructive command. Approve-once only.
  const buttonsLine = noLearn
    ? "Buttons: ✅ Approve once  ·  ⛔ Deny   (too sensitive to 'always allow')"
    : "Buttons: ✅ Approve once  ·  ➕ Always allow ones like this (so I stop asking)  ·  ⛔ Deny";
  const text =
    "🛂 The factory needs your OK — " + issue + "\n\n" +
    "WHAT IT WANTS TO RUN:\n" + shownCmd + "\n\n" +
    "WHY I'M ASKING:\n" + why + "\n\n" +
    buttonsLine + "\n" +
    "No rush — " + issue + " stays paused until you tap.";
  const inline_keyboard = noLearn
    ? [[ { text: "✅ Approve once", callback_data: "a:" + key },
         { text: "⛔ Deny", callback_data: "d:" + key } ]]
    : [[ { text: "✅ Approve once", callback_data: "a:" + key },
         { text: "➕ Always allow", callback_data: "r:" + key } ],
       [ { text: "⛔ Deny", callback_data: "d:" + key } ]];
  return api(token, "sendMessage", { chat_id: chatId, text, reply_markup: { inline_keyboard } });
}

// Called by the vetting hook on an escalate. Never blocks waiting for a tap.
async function requestApproval({ issue, action, risk, noLearn } = {}) {
  issue = issue || "no-issue";
  risk = risk || "";
  noLearn = !!noLearn;
  const key = issue + "::" + sig(action);
  let store = loadStore();
  if (store[key] && store[key].status === "allow") return "allow"; // approved earlier (or by resolve)
  if (store[key] && store[key].status === "deny") return "deny";
  let creds;
  try { creds = loadCreds(); }
  catch (e) {
    store[key] = { status: "pending", issue, action, risk, noLearn, sent: false, ts: Date.now() };
    saveStore(store);
    process.stderr.write("[bridge] " + e.message + " — paused (pending)\n");
    return "pending";
  }
  const sent = await sendPrompt(creds.token, creds.chatId, key, issue, action, risk, noLearn);
  store = loadStore();
  store[key] = { status: "pending", issue, action, risk, noLearn, sent: !!(sent && sent.ok), ts: Date.now() };
  saveStore(store);
  return "pending"; // durable: pause now; resolve() records the tap later
}

// Apply ONE Telegram callback_query to the store: record the decision, learn if
// appropriate, acknowledge the tap, and collapse the prompt to a one-line summary.
// Returns a resolved record or null. Mutates `store` (caller persists). Shared by
// the one-shot resolvePending() and the long-poll resolveLoop().
async function applyCallback(token, chatId, store, cq) {
  if (!cq || !cq.data) return null;
  const kind = cq.data.slice(0, 2);   // "a:" once · "r:" always-allow · "d:" deny
  const key = cq.data.slice(2);
  if (!store[key] || store[key].status !== "pending") {
    // Already resolved/unknown — ack so Telegram drops the button spinner.
    try { await api(token, "answerCallbackQuery", { callback_query_id: cq.id, text: "Already handled." }); } catch (_) {}
    return null;
  }
  if (String(cq.from && cq.from.id) !== chatId) {
    await api(token, "answerCallbackQuery", { callback_query_id: cq.id, text: "Not authorized." });
    return null;
  }
  const decision = kind === "d:" ? "deny" : "allow";
  store[key] = { ...store[key], status: decision, ts: Date.now() };
  let learnNote = "";
  let toast = decision === "allow" ? "Approved ✓ — resuming" : "Denied ⛔";
  if (kind === "r:") {
    if (store[key].noLearn) {
      learnNote = " · (approved once; too sensitive to remember)"; toast = "Approved once ✓";
    } else {
      const res = learnFromCommand(store[key].action, store[key].issue);
      if (res.learned) { learnNote = " · now auto-approving: " + res.pattern; toast = "Approved & remembered ✓"; }
      else { learnNote = " · (approved once; " + res.reason + ")"; toast = "Approved once ✓"; }
    }
  }
  try { await api(token, "answerCallbackQuery", { callback_query_id: cq.id, text: toast }); } catch (_) {}
  if (cq.message && cq.message.message_id) {
    const act = (store[key].action || "").replace(/^[^:]+:\s*/, "").replace(/\s+/g, " ").slice(0, 70);
    const tag = decision === "deny" ? "⛔ denied" : (kind === "r:" ? "✅➕ always-allow" : "✅ approved");
    const line = tag + " · " + store[key].issue + " · " + act + learnNote;
    try {
      await api(token, "editMessageText", { chat_id: chatId, message_id: cq.message.message_id, text: line, reply_markup: { inline_keyboard: [] } });
    } catch (_) {}
  }
  return { issue: store[key].issue, key, status: decision, learned: kind === "r:" };
}

// Drop decision entries that will never matter again so the store + the "paused"
// exclusion list don't grow forever: an un-tapped prompt older than PENDING_TTL is
// abandoned (you won't tap a day-old prompt and the issue has moved on), and a
// decided entry older than DECIDED_TTL has served its purpose (a re-ask just
// re-escalates). This is what stops a stale pending from freezing an issue or
// flooding the heartbeat log. Returns the count pruned.
const PENDING_TTL_MS = 12 * 3600 * 1000;
const DECIDED_TTL_MS = 24 * 3600 * 1000;
function pruneStale(store) {
  const now = Date.now();
  let n = 0;
  for (const k of Object.keys(store)) {
    const d = store[k]; const age = now - (d.ts || 0);
    if (d.status === "pending" && age > PENDING_TTL_MS) { delete store[k]; n++; }
    else if ((d.status === "allow" || d.status === "deny") && age > DECIDED_TTL_MS) { delete store[k]; n++; }
  }
  return n;
}

// Best-effort: ask Task Scheduler to run the heartbeat NOW so a just-decided issue
// resumes within seconds instead of waiting up to the 5-min wake. The task's
// single-instance protection makes this a no-op if a wake is already running.
// Never throws; if it fails, the next scheduled wake still honors the decision.
function pokeHeartbeat() {
  try {
    const task = process.env.FACTORY_HEARTBEAT_TASK || "FactoryHeartbeat";
    require("child_process").execFile("schtasks", ["/Run", "/TN", task], { windowsHide: true }, () => {});
  } catch (_) {}
}

// Re-send any prompt that failed to deliver + prune stale entries. Shared upkeep.
async function upkeep(token, chatId, store) {
  for (const key of Object.keys(store)) {
    if (store[key].status === "pending" && store[key].sent === false) {
      const s = await sendPrompt(token, chatId, key, store[key].issue, store[key].action, store[key].risk, !!store[key].noLearn);
      if (s && s.ok) store[key].sent = true;
    }
  }
  pruneStale(store);
}

// One-shot drain (kept for manual/fallback use; the daemon below is the normal
// path). Short-timeout getUpdates a few times, apply taps, upkeep, persist.
async function resolvePending() {
  let creds;
  try { creds = loadCreds(); } catch (_) { return []; }
  const { token, chatId } = creds;
  const resolved = [];
  let store = loadStore();
  let offset;
  for (let i = 0; i < 6; i++) {
    const upd = await api(token, "getUpdates", { offset: offset || 0, timeout: 1, allowed_updates: '["callback_query"]' }, true);
    if (!upd || !upd.ok || !upd.result.length) break;
    for (const u of upd.result) {
      offset = u.update_id + 1;
      const r = await applyCallback(token, chatId, store, u.callback_query);
      if (r) resolved.push(r);
    }
  }
  await upkeep(token, chatId, store);
  saveStore(store);
  return resolved;
}

// THE persistent single getUpdates consumer. Telegram holds the request open
// (30s long-poll) and returns the instant you tap, so the prompt collapses and the
// decision records in ~hundreds of ms; it then pokes the heartbeat so the issue
// resumes in seconds. Supervised by the heartbeat (relaunched if it dies). On boot
// it processes anything still queued (e.g. a tap made while it was down), so a lost
// tap self-heals. Runs until killed.
async function resolveLoop() {
  let creds;
  try { creds = loadCreds(); }
  catch (e) { process.stderr.write("[resolver] " + e.message + " — cannot start\n"); process.exit(1); }
  const { token, chatId } = creds;
  process.stdout.write("[resolver] long-poll started " + new Date().toISOString() + "\n");
  let offset = 0;
  let lastUpkeep = 0;
  for (;;) {
    let upd = null;
    try {
      upd = await api(token, "getUpdates", { offset, timeout: 30, allowed_updates: '["callback_query"]' }, true);
    } catch (_) { upd = null; }
    if (upd && upd.ok && Array.isArray(upd.result) && upd.result.length) {
      const store = loadStore();
      let decided = false;
      for (const u of upd.result) {
        offset = u.update_id + 1;
        const r = await applyCallback(token, chatId, store, u.callback_query);
        if (r) decided = true;
      }
      saveStore(store);
      if (decided) pokeHeartbeat();
    } else if (!upd) {
      await new Promise((r) => setTimeout(r, 3000)); // network/token hiccup backoff
    }
    const now = Date.now();
    if (now - lastUpkeep > 60000) {  // ~every 60s: resend undelivered + prune stale
      lastUpkeep = now;
      const store = loadStore();
      await upkeep(token, chatId, store);
      saveStore(store);
    }
  }
}

// Helper for the heartbeat: list issues currently paused (pending) so it can
// exclude them from the eligible set.
function pendingIssues() {
  const store = loadStore();
  return [...new Set(Object.values(store).filter((d) => d.status === "pending").map((d) => d.issue))];
}

// Info-only message (no buttons) — e.g. "a retro is ready for review".
async function notify(text) {
  let creds;
  try { creds = loadCreds(); } catch (_) { return false; }
  const r = await api(creds.token, "sendMessage", { chat_id: creds.chatId, text: text || "(no text)" });
  return !!(r && r.ok);
}

module.exports = { requestApproval, resolvePending, resolveLoop, pendingIssues, notify, pruneStale, pokeHeartbeat, sig, proposePattern, learnFromCommand, staticRisk };

if (require.main === module) {
  const mode = process.argv[2];
  if (mode === "loop") {
    // Persistent long-poll resolver daemon (launched + supervised by the heartbeat).
    resolveLoop();
  } else if (mode === "resolve") {
    resolvePending().then((r) => { console.log("resolved: " + JSON.stringify(r)); process.exit(0); });
  } else if (mode === "pending") {
    console.log(JSON.stringify(loadStore(), null, 2)); process.exit(0);
  } else if (mode === "issues") {
    console.log(pendingIssues().join(" ")); process.exit(0);
  } else if (mode === "notify") {
    notify(process.argv.slice(3).join(" ")).then((ok) => { console.log("notify sent: " + ok); process.exit(0); });
  } else if (mode === "notifyfile") {
    // Read notify text from a JSON file ({ "text": "..." }) or raw file — avoids
    // CLI-escaping multi-line/special text. Exit 1 on send failure so the caller
    // (heartbeat Drain-Outbox) can retry on a later wake instead of dropping it.
    const p = process.argv[3];
    let text = "";
    try { const j = JSON.parse(fs.readFileSync(p, "utf8")); text = (j && j.text) || ""; }
    catch (_) { try { text = fs.readFileSync(p, "utf8"); } catch (__) { text = ""; } }
    notify(text).then((ok) => { console.log("notify sent: " + ok); process.exit(ok ? 0 : 1); });
  } else {
    requestApproval({ issue: "TEST-1", action: mode || "TEST connectivity check" })
      .then((d) => { console.log("requestApproval -> " + d + " (issue paused; run `resolve` after you tap)"); process.exit(0); });
  }
}
