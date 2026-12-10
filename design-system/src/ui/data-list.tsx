import * as React from 'react';

import { cn } from '@/lib/utils';

/**
 * DataList — a semantic `<dl>` key/value list. No shadcn equivalent exists, so
 * this is hand-authored on native description-list elements, mirroring the
 * `cn` + `data-slot` conventions of `card.tsx`.
 *
 *   <DataList>
 *     <DataListItem term="Purchase price" detail="$42,500,000" />
 *   </DataList>
 *
 * Renders a two-column grid: `term` -> `<dt>` (muted), `detail` -> `<dd>`.
 */
function DataList({ className, ...props }: React.ComponentProps<'dl'>) {
  return (
    <dl
      data-slot="data-list"
      className={cn(
        'grid grid-cols-[minmax(8rem,auto)_1fr] gap-x-6 gap-y-3 text-sm',
        className,
      )}
      {...props}
    />
  );
}

function DataListItem({
  className,
  term,
  detail,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> & {
  term: React.ReactNode;
  detail: React.ReactNode;
}) {
  return (
    <div
      data-slot="data-list-item"
      className={cn('contents', className)}
      {...props}
    >
      <dt
        data-slot="data-list-term"
        className="text-[var(--ds-text-muted)]"
      >
        {term}
      </dt>
      <dd data-slot="data-list-detail" className="m-0 font-medium">
        {detail}
      </dd>
    </div>
  );
}

export { DataList, DataListItem };
