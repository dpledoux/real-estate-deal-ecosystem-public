/**
 * GOLDEN FIXTURE (negative) for intent-gate.mjs — the SATURABLE-PROXY shape the post-mortem caught.
 *
 * This is NOT run by vitest (eval-suite/ is outside both package test roots). It exists only so
 * intent-gate can prove it FLAGS a box-model-only gate: it asserts the rendered box-model against DS
 * tokens and NOTHING behavioral — no interaction, no journey, no content/role assertion. A 100% pass
 * here tells you the padding is right; it tells you nothing about whether the product works. That is
 * exactly the Goodhart failure Move 5 demotes.
 */
import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { DealCard } from "../src/components/DealCard";

test("DealCard conforms to the DS box-model", () => {
  const { getByTestId } = render(<DealCard />);
  const card = getByTestId("deal-card");
  const cs = getComputedStyle(card);
  // box-model conformance only — the DS token values, asserted exactly
  expect(cs.padding).toBe("16px");      // --ds-space-4
  expect(cs.rowGap).toBe("16px");       // --ds-space-4
  expect(cs.borderRadius).toBe("8px");  // --ds-radius-2
  expect(card).toHaveStyle({ marginTop: "0px" });
});
