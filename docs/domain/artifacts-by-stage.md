# Per-Stage Artifact Inventory

> **Redacted in the public copy.** The original document was produced by mining a private archive of real
> multifamily syndication deals (2020-2025) and listed real deal names, investor entities and counterparties
> verbatim, so it is not published here.

**What it was, and why it mattered:** before designing any screen, an agent walked the folder structure of
real past deals and inventoried every artifact produced at each lifecycle stage (sourcing -> underwriting -> LOI ->
due diligence -> capital raise -> closing -> asset management -> exit), plus the tools that produced them
(Excel underwriting models, DocuSign, CoStar, property-management exports). That evidence, not guesswork,
grounded the stage model in [`deal-lifecycle`](./) docs, the persona-visibility matrix, and the mock data the
prototype runs on. Key findings that shaped the product:

- Capital raise is a real parallel workstream alongside due diligence, not a step after it.
- Investor-facing artifacts lived in pitch decks/PDFs, not portals, which pointed to an investor-portal gap.
- Exit/disposition had no artifacts in the archive, so that stage is modeled from domain research rather than evidence.
- Deal-type variations (e.g. affordable-housing regulatory workstreams) exist and must be representable.
