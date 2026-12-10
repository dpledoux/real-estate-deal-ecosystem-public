---
name: design-system-html
description: Maintain design/design-system.html as the living, single-file source of truth for design tokens, type, spacing, and core components. Reference it (or pass it to Claude as context) at the start of any UI work. Pulls inspiration from refero MCP for token palettes.
---

# design-system-html

## Philosophy & when to use

A design system that lives in Figma needs a meeting to consult. A design system that lives in `design.md` is unreadable. A design system that lives as an HTML page is **both** machine-readable (Claude can extract tokens) **and** human-engaging (you can see the components rendered).

**Invoke when:**
- The system needs a new token, component, or variant.
- A new feature surface needs a fresh sub-system (e.g., persona-specific accent colors).
- Starting a new UI session — pass the file as context.

## Structural rules

`design/design-system.html` MUST have these sections:

1. **Hero** — system name, version, last-updated.
2. **Tokens** — colors (with swatches), type (rendered samples), spacing (visual scale), radius, shadows.
3. **Type ramp** — h1 through caption, with size/line-height/weight visible.
4. **Components** — each rendered live (button, input, card, table row, badge, etc.), with code snippet alongside.
5. **Variants** — per-component variations (sizes, states, intents).
6. **Persona accent palette** — one accent color per persona (investor, broker, lender, attorney, title) so UI views are visually distinguishable.
7. **Do / don't** examples for tricky components.

## Visual & styling rules

- **Single self-contained HTML file** with inline `<style>` and `<script>`.
- **Component snippets** rendered live AND shown as code in a `<pre><code>` block beside them. Reader can copy and verify.
- **Tokens defined as CSS custom properties** in `:root` so they're extractable: `--color-accent: #d97757`.
- **Tailwind-equivalent values** noted next to tokens so the prototype's Tailwind config can be derived: e.g., `--space-4: 16px /* tw: p-4 */`.

## refero integration

When designing or refining the system, use the refero MCP to pull style references:
- `mcp__refero__refero_search_styles` for palette / type inspiration matching the brand mood.
- `mcp__refero__refero_get_style` to extract token values from a chosen style.
- `mcp__refero__refero_search_screens` for layout patterns matching the persona view you're designing for.

Cite the refero source in a `<!-- via refero: <id> -->` comment so the choice is auditable.

## Worked example structure

```html
<section id="tokens-color">
  <h2>Color tokens</h2>
  <div class="swatch-grid">
    <div class="swatch" style="background: var(--surface)">
      <code>--surface</code><span>#232323</span>
    </div>
    <!-- more swatches -->
  </div>
</section>

<section id="components-button">
  <h2>Button</h2>
  <div class="example">
    <button class="primary">Primary</button>
    <button class="ghost">Ghost</button>
    <button class="danger">Danger</button>
  </div>
  <pre><code>&lt;button class="primary"&gt;Primary&lt;/button&gt;</code></pre>
</section>
```

## Quality checklist

Before saving the design system file:

- [ ] Hero includes a version number (semver) and last-updated date.
- [ ] Every token has a name, a value, AND a visual representation.
- [ ] Each component is rendered live (not just shown as code).
- [ ] Each component has at least 2 variants demonstrated.
- [ ] Persona accent palette is present and used in at least one example.
- [ ] At least 3 refero references cited in HTML comments.
- [ ] Tailwind-equivalent comments next to spacing/color tokens.
- [ ] File is self-contained — opens in a browser, no missing fonts/images.

## Update protocol

When a new feature introduces a new token or component variant:
1. Update `design/design-system.html` FIRST.
2. Bump the version (minor for additions, patch for refinements, major for breaking changes).
3. Then implement the feature using the updated tokens.

This keeps the system from drifting silently feature-by-feature.

## Related

- Agent: `designer` owns this file.
- Commands: invoked manually; or auto-suggested by `/new-feature` when UI work is in scope.
- Reference: refero MCP for style/screen/flow inspiration.
