/**
 * GOLDEN FIXTURE (positive) for intent-gate.mjs — the shape Move 5 wants by DEFAULT.
 *
 * Not run by vitest (eval-suite/ is outside both package test roots). It encodes a BEHAVIORAL outcome
 * (a user interaction + an accessible-content assertion) AND VISUAL coherence (it renders in both
 * themes), and keeps a box-model conformance check ALONGSIDE — which is the correct, encouraged role
 * for the proxy: a secondary check, never the only one. intent-gate must classify this `ok`.
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { DealCard } from "../src/components/DealCard";

test.each([["dark"], ["light"]])("DealCard expands its terms in %s theme (behavioral + visual)", async (theme) => {
  document.documentElement.setAttribute("data-theme", theme); // visual-coherence axis: both themes
  render(<DealCard />);

  // behavioral outcome: the user opens the terms panel and sees the content
  await userEvent.click(screen.getByRole("button", { name: /view terms/i }));
  const panel = screen.getByRole("region", { name: /terms/i });
  expect(within(panel).getByText(/purchase price/i)).toBeVisible();

  // box-model conformance kept as a SECONDARY check (legal alongside behavior, never alone)
  expect(getComputedStyle(panel).padding).toBe("16px"); // --ds-space-4
});
