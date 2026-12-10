#!/usr/bin/env node
/**
 * epic-packet.mjs -- the 60-SECOND GROKABLE EVIDENCE PACKET (Move 2.2 of the outcome-altitude loop;
 * plans/2026-06-12-outcome-loop-build-plan.html).
 *
 * At epic completion the outcome-evaluator judges the merged product against the epic's `dod.yaml`.
 * This driver turns that into something a human can judge "right / not right" in <60s WITHOUT reading
 * code: a single self-contained HTML packet (openable in Lavish) whose front page is the per-criterion
 * DoD verdict, with a short Playwright WALKTHROUGH VIDEO over the DoD journeys + a handful of curated
 * STILLS at the cohesion-critical surfaces.
 *
 * Usage:
 *   node eval-suite/epic-packet.mjs --dod <path> [--epic <id>]            # render the verdict packet (no capture; free)
 *   node eval-suite/epic-packet.mjs --dod <path> --epic <id> --run        # ALSO capture video+stills over the journeys
 *   node eval-suite/epic-packet.mjs --dod <path> --verdict <eval.json>    # populate results from the evaluator's block
 *
 * Output: packet/<epic>/index.html (+ verdict.json, + walkthrough/*.webm & stills/*.png when --run).
 * Capture is FAIL-SOFT: if Playwright/the dev server/browsers aren't available, the packet still
 * renders with the verdict + a "capture skipped" note, so the artifact shape is always produced.
 * Zero runtime dependencies (shares the eval-suite's own YAML reader).
 */
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, copyFileSync, rmSync, statSync } from "node:fs";
import { resolve, dirname, join, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { parseYaml } from "./lib/yaml.mjs";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// ---- args ----
const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const val = (f, d) => { const i = argv.indexOf(f); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const DOD = val("--dod", null);
const RUN = has("--run");
const VERDICT_PATH = val("--verdict", null);
if (!DOD) { console.error("usage: node eval-suite/epic-packet.mjs --dod <path> [--epic <id>] [--run] [--verdict <eval.json>]"); process.exit(2); }

const dodPath = resolve(process.cwd(), DOD);
if (!existsSync(dodPath)) { console.error(`epic-packet: dod not found: ${DOD}`); process.exit(2); }
const dod = parseYaml(readFileSync(dodPath, "utf8"));
const EPIC = val("--epic", null) || basename(DOD).replace(/\.ya?ml$/i, "");

const OUT = join(REPO_ROOT, "packet", EPIC);
const WALK = join(OUT, "walkthrough");
const STILLS = join(OUT, "stills");
mkdirSync(OUT, { recursive: true });

// ---- normalize the dod ----
const journeys = Array.isArray(dod.journeys) ? dod.journeys : [];
const criteria = Array.isArray(dod.criteria) ? dod.criteria : [];

// ---- verdict: from the evaluator's block if given, else a "pending" stub built from the dod ----
function buildVerdict() {
  if (VERDICT_PATH && existsSync(resolve(process.cwd(), VERDICT_PATH))) {
    try { return JSON.parse(readFileSync(resolve(process.cwd(), VERDICT_PATH), "utf8")); }
    catch (e) { console.error(`epic-packet: could not parse --verdict (${e.message}); falling back to pending stub`); }
  }
  return {
    epic: EPIC,
    dod: DOD,
    verdict: "pending",
    criteria: criteria.map((c) => ({
      id: c.id || "?",
      kind: (c.check && c.check.kind) || "?",
      result: "pending",
      confidence: null,
      evidence: c.statement || "",
      divergence: { class: "none", route: "none", detail: "" },
    })),
    packet: `packet/${EPIC}/index.html`,
    escalate: false,
    escalation_reason: "none",
  };
}
const verdict = buildVerdict();

// ---- capture (opt-in, fail-soft) ----
// P1c (Wave-2 loop-hardening): capture BOTH themes. The dark-only capture made the evaluator
// theme-blind — it missed a broken light mode (LOI backtest). We run the journeys once per theme
// (PACKET_COLOR_SCHEME drives the packet config's use.colorScheme; the app default `system` follows
// it) and label every artifact `<journeyId>__<theme>` so the packet shows light AND dark.
const THEMES = ["dark", "light"];

function captureTheme(theme) {
  const media = { videos: [], stills: [], note: "" };
  const specs = [...new Set(journeys.map((j) => j.spec).filter(Boolean))];
  if (!specs.length) { media.note = "no journeys with a spec to capture"; return media; }
  const grep = journeys.map((j) => j.test).filter(Boolean).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const tmp = join(OUT, `.pw-${theme}`);
  mkdirSync(WALK, { recursive: true });
  mkdirSync(STILLS, { recursive: true });
  try { rmSync(tmp, { recursive: true, force: true }); } catch {}
  const cmd =
    `npx playwright test --config playwright.packet.config.ts ` +
    specs.map((s) => `"${s.replace(/^prototype\//, "")}"`).join(" ") +
    (grep ? ` -g "${grep}"` : "");
  try {
    execSync(cmd, {
      cwd: join(REPO_ROOT, "prototype"),
      env: { ...process.env, PACKET_OUTPUT_DIR: tmp, PACKET_COLOR_SCHEME: theme },
      stdio: "pipe",
      timeout: 8 * 60 * 1000,
    });
  } catch (e) {
    // A failing journey still records video -- collect whatever exists; note the failure.
    media.note = "capture run reported failures (a journey may have failed); collected available artifacts";
  }
  // collect .webm + .png from the output tree, label by index/journey order + theme
  if (existsSync(tmp)) {
    const found = [];
    const walk = (dir) => {
      for (const e of readdirSync(dir)) {
        const p = join(dir, e);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(webm|png)$/i.test(e)) found.push(p);
      }
    };
    walk(tmp);
    let vi = 0, si = 0;
    for (const f of found.sort()) {
      if (/\.webm$/i.test(f)) {
        const j = journeys[Math.min(vi, journeys.length - 1)] || {};
        const id = j.id || `J${vi + 1}`;
        const name = `${id}__${theme}.webm`;
        copyFileSync(f, join(WALK, name));
        media.videos.push({ id, theme, name: j.name || "", file: `walkthrough/${name}` });
        vi++;
      } else {
        const j2 = journeys[Math.min(si, journeys.length - 1)] || {};
        const id = j2.id || `S${si + 1}`;
        const name = `${id}__${theme}.png`;
        copyFileSync(f, join(STILLS, name));
        media.stills.push({ id, theme, name: j2.name || "", file: `stills/${name}` });
        si++;
      }
    }
    try { rmSync(tmp, { recursive: true, force: true }); } catch {}
  }
  return media;
}

function capture() {
  const merged = { videos: [], stills: [], captured: false, note: "" };
  const notes = [];
  for (const theme of THEMES) {
    const m = captureTheme(theme);
    merged.videos.push(...m.videos);
    merged.stills.push(...m.stills);
    if (m.note) notes.push(`${theme}: ${m.note}`);
  }
  merged.captured = merged.videos.length > 0 || merged.stills.length > 0;
  merged.note = notes.join("; ");
  if (!merged.captured && !merged.note) merged.note = "no artifacts produced (Playwright/dev-server/browsers unavailable?)";
  return merged;
}
// On render-only re-runs, pick up media already captured on disk so re-rendering the verdict (e.g.
// once the evaluator's --verdict block is ready) doesn't drop an existing walkthrough. Filenames are
// `<journeyId>__<theme>.<ext>` (P1c); parse the id + theme back out.
function existingMedia() {
  const m = { videos: [], stills: [], captured: false, note: "render-only (no --run)" };
  const collect = (dir, re) => {
    if (!existsSync(dir)) return [];
    return readdirSync(dir).filter((f) => re.test(f)).sort();
  };
  const parse = (f, ext) => { const base = f.replace(ext, ""); const [id, theme = ""] = base.split("__"); return { id, theme }; };
  const nameOf = (id) => { const j = journeys.find((x) => x.id === id); return j ? j.name : ""; };
  for (const f of collect(WALK, /\.webm$/i)) { const { id, theme } = parse(f, /\.webm$/i); m.videos.push({ id, theme, name: nameOf(id), file: `walkthrough/${f}` }); }
  for (const f of collect(STILLS, /\.png$/i)) { const { id, theme } = parse(f, /\.png$/i); m.stills.push({ id, theme, name: nameOf(id), file: `stills/${f}` }); }
  m.captured = m.videos.length > 0 || m.stills.length > 0;
  if (m.captured) m.note = "render-only: reused media already on disk";
  else m.note = "render-only (no --run): verdict packet without capture — run with --run to record the walkthrough";
  return m;
}
const media = RUN ? capture() : existingMedia();

// ---- render the one-screen packet (DS-token styled, self-contained, Lavish-openable) ----
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const RESULT = {
  met: { c: "#7fbf7b", t: "MET" }, failed: { c: "#d96a6a", t: "FAILED" },
  unsure: { c: "#e0b34a", t: "UNSURE" }, pending: { c: "#6e6a63", t: "PENDING" },
};
const VERDICT_BADGE = {
  "dod-met": { c: "#7fbf7b", t: "DoD MET" }, diverged: { c: "#d96a6a", t: "DIVERGED" },
  ambiguous: { c: "#e0b34a", t: "AMBIGUOUS — sharpen the DoD" }, pending: { c: "#6e6a63", t: "PENDING EVALUATION" },
};
const vb = VERDICT_BADGE[verdict.verdict] || VERDICT_BADGE.pending;

const critRows = (verdict.criteria || []).map((c) => {
  const r = RESULT[c.result] || RESULT.pending;
  const div = c.divergence && c.divergence.class && c.divergence.class !== "none"
    ? `<div class="div"><b>${esc(c.divergence.class)}</b> → ${esc(c.divergence.route)}${c.divergence.detail ? ": " + esc(c.divergence.detail) : ""}</div>` : "";
  return `<tr>
    <td class="id">${esc(c.id)}</td>
    <td>${esc(c.evidence || "")}${div}</td>
    <td class="kind">${esc(c.kind)}</td>
    <td><span class="badge" style="background:${r.c}22;color:${r.c};border-color:${r.c}55">${r.t}</span>${c.confidence != null ? `<div class="conf">conf ${Number(c.confidence).toFixed(2)}</div>` : ""}</td>
  </tr>`;
}).join("\n");

const themeTag = (t) => t ? ` <span class="theme">${esc(t)}</span>` : "";
const videoBlock = media.videos.length
  ? media.videos.map((v) => `<figure><video controls preload="metadata" src="${esc(v.file)}"></video><figcaption>${esc(v.id)}${themeTag(v.theme)} — ${esc(v.name)}</figcaption></figure>`).join("\n")
  : `<p class="note">No walkthrough captured. ${esc(media.note)} Re-run with <code>--run</code> (needs Playwright + the dev server).</p>`;
const stillBlock = media.stills.length
  ? media.stills.map((s) => `<figure><img loading="lazy" src="${esc(s.file)}" alt="${esc(s.id)} ${esc(s.theme)}"><figcaption>${esc(s.id)}${themeTag(s.theme)} — ${esc(s.name)}</figcaption></figure>`).join("\n")
  : "";

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Epic packet — ${esc(EPIC)} · DoD verdict</title>
<style>
:root{--bg:#1a1a1a;--surface:#232323;--surface2:#2a2a2a;--border:#3a3a3a;--ink:#ebe8df;--muted:#9a948a;--dim:#6e6a63;--accent:#d97757;--mono:ui-monospace,"Cascadia Code",Consolas,monospace;--sans:-apple-system,"Segoe UI",system-ui,sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--sans);line-height:1.55}
.wrap{max-width:1040px;margin:0 auto;padding:0 24px}
header{padding:40px 0 22px;border-bottom:1px solid var(--border);background:radial-gradient(130% 150% at 0 0,#262220,var(--bg) 60%)}
.eyebrow{font-family:var(--mono);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--dim)}
h1{font-size:27px;margin:10px 0 8px;letter-spacing:-.01em}
.outcome{color:var(--muted);max-width:780px;margin:0}
.vbadge{display:inline-block;margin-top:16px;font-family:var(--mono);font-size:14px;font-weight:700;padding:6px 14px;border-radius:8px;border:1px solid ${vb.c}66;background:${vb.c}1f;color:${vb.c}}
section{padding:26px 0;border-bottom:1px solid var(--border)}
h2{font-size:16px;font-family:var(--mono);letter-spacing:.05em;text-transform:uppercase;color:var(--muted);margin:0 0 14px}
table{width:100%;border-collapse:collapse;font-size:14px}
th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--border);vertical-align:top}
th{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--dim);background:var(--surface)}
td.id{font-family:var(--mono);color:var(--accent);font-weight:700;white-space:nowrap}
td.kind{font-family:var(--mono);font-size:12px;color:var(--muted)}
.badge{display:inline-block;font-family:var(--mono);font-size:11px;font-weight:700;padding:3px 9px;border-radius:6px;border:1px solid}
.conf{font-family:var(--mono);font-size:10.5px;color:var(--dim);margin-top:4px}
.div{margin-top:6px;font-size:12.5px;color:#e0b34a;font-family:var(--mono)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}
figure{margin:0;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:10px}
video,img{width:100%;border-radius:6px;display:block;background:#000}
figcaption{font-family:var(--mono);font-size:12px;color:var(--muted);margin-top:8px}
.theme{display:inline-block;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;padding:1px 6px;border-radius:5px;border:1px solid var(--border);color:var(--accent);vertical-align:middle}
.note{color:var(--muted);font-size:13.5px}code{font-family:var(--mono);background:#141414;border:1px solid #313131;border-radius:5px;padding:.1em .4em;font-size:.86em}
.cohesion{color:var(--muted);max-width:820px}
footer{padding:30px 0 70px;color:var(--dim);font-size:12.5px;font-family:var(--mono)}
</style></head><body>
<header><div class="wrap">
  <div class="eyebrow">Epic packet · 60-second grokable verdict · ${esc(new Date().toISOString().slice(0, 16).replace("T", " "))} UTC</div>
  <h1>${esc(EPIC)}</h1>
  <p class="outcome">${esc(dod.outcome || "")}</p>
  <span class="vbadge">${vb.t}</span>
</div></header>
<main class="wrap">
  <section><h2>Definition-of-Done verdict</h2>
    <table><thead><tr><th>Criterion</th><th>Statement / evidence</th><th>Check</th><th>Result</th></tr></thead>
    <tbody>${critRows || `<tr><td colspan="4" class="note">No criteria in the DoD.</td></tr>`}</tbody></table>
  </section>
  <section><h2>Walkthrough (the journeys a real user takes)</h2>
    <div class="grid">${videoBlock}</div>
  </section>
  ${stillBlock ? `<section><h2>Cohesion stills</h2><div class="grid">${stillBlock}</div></section>` : ""}
  <section><h2>Cohesion bar (the whole-product eye-test)</h2>
    <p class="cohesion">${esc(dod.cohesion_bar || "(none specified)")}</p>
  </section>
</main>
<footer>packet/${esc(EPIC)}/index.html · generated by eval-suite/epic-packet.mjs · escalate=${verdict.escalate} (${esc(verdict.escalation_reason || "none")})</footer>
</body></html>`;

writeFileSync(join(OUT, "index.html"), html);
writeFileSync(join(OUT, "verdict.json"), JSON.stringify(verdict, null, 2));

console.log(`epic-packet: ${EPIC}`);
console.log(`  dod        : ${DOD}`);
console.log(`  journeys   : ${journeys.length}   criteria: ${criteria.length}`);
console.log(`  capture    : ${RUN ? (media.captured ? `${media.videos.length} video(s), ${media.stills.length} still(s)` : "attempted, none produced") : "skipped (no --run)"}${media.note ? `  [${media.note}]` : ""}`);
console.log(`  packet     : packet/${EPIC}/index.html`);
console.log(`  verdict    : ${verdict.verdict}`);
