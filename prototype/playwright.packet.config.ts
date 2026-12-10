import baseConfig from './playwright.config';
import { defineConfig } from '@playwright/test';

// Packet capture config (Move 2.2 of the outcome-altitude loop). Extends the base e2e config with
// VIDEO + end-of-test SCREENSHOT capture so `eval-suite/epic-packet.mjs` can record a ~60s
// walkthrough over the DoD journeys and pull a handful of curated stills. Separate `outputDir` so
// the capture artifacts never collide with the normal e2e run. The driver invokes this config and
// then collects the per-test `video.webm` + `*.png` from the output dir into `packet/<epic>/`.
//
// P1c (Wave-2 loop-hardening): the dark-only, viewport-clipped capture made the evaluator
// THEME-BLIND and CLIP-LIMITED — it missed a broken light mode a human sees first (LOI backtest).
// Two fixes here:
//   1. THEME — `PACKET_COLOR_SCHEME` (dark|light) drives `use.colorScheme`. The app's default theme
//      preference is `system`, which follows `prefers-color-scheme`, so this re-themes the whole app.
//      epic-packet.mjs runs the capture once per theme so the packet shows BOTH.
//   2. FULL PAGE — a tall viewport. The stage layouts are `height:100%` + internal scroll, so a tall
//      viewport renders the whole page (no internal scroll) into the end-of-test screenshot, instead
//      of a clipped viewport-height still.
const PACKET_COLOR_SCHEME = process.env.PACKET_COLOR_SCHEME === 'light' ? 'light' : 'dark';

export default defineConfig({
  ...baseConfig,
  outputDir: process.env.PACKET_OUTPUT_DIR ?? './test-results/packet',
  // One worker so the recorded clips are sequential (a coherent walkthrough, not interleaved).
  workers: 1,
  fullyParallel: false,
  use: {
    ...baseConfig.use,
    colorScheme: PACKET_COLOR_SCHEME,
    // Tall viewport so the end-of-test screenshot captures the whole stage (height:100% layouts with
    // internal scroll fit fully instead of clipping). Width matches the desktop e2e device.
    viewport: { width: 1320, height: 2400 },
    video: 'on',
    screenshot: 'on',
  },
});
