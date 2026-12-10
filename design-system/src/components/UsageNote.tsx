/**
 * Gallery-only: a muted usage caption attached to a component group. Each
 * documents *when* to reach for a primitive and, optionally, the most common
 * misuse to avoid. Tests assert at least one `[data-usage-note]` per component
 * page, so the attribute is the contract — never remove it.
 */
export function UsageNote({
  when,
  dont,
}: {
  when: string;
  dont?: string | undefined;
}) {
  return (
    <p
      data-usage-note
      className="m-0 max-w-[68ch] text-[length:var(--ds-text-xs)] leading-relaxed text-[var(--ds-text-muted)]"
    >
      <span className="font-semibold text-[var(--ds-text)]">Use when:</span>{' '}
      {when}
      {dont ? (
        <>
          {' '}
          <span className="font-semibold text-[var(--ds-text)]">
            Avoid:
          </span>{' '}
          {dont}
        </>
      ) : null}
    </p>
  );
}
