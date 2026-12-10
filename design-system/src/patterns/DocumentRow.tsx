import {
  FileText,
  FileSpreadsheet,
  Scale,
  FileCheck2,
  Image as ImageIcon,
  File as FileIcon,
  type LucideIcon,
} from 'lucide-react';

import { Badge } from '@/ui/badge';
import { cn } from '@/lib/utils';
import type { DocSeed } from './mock-data';

const KIND_ICON: Record<DocSeed['kind'], LucideIcon> = {
  om: FileText,
  financial: FileSpreadsheet,
  legal: Scale,
  title: FileCheck2,
  image: ImageIcon,
  other: FileIcon,
};

export interface DocumentRowProps {
  doc: DocSeed;
  className?: string;
}

/**
 * DocumentRow (REA-8) — a document line item: kind icon + name + version badge
 * + uploadedBy/uploadedAt meta. Name truncates; meta stays single-line.
 */
export function DocumentRow({ doc, className }: DocumentRowProps) {
  const Icon = KIND_ICON[doc.kind];
  return (
    <div
      data-slot="document-row"
      className={cn(
        'flex items-center gap-3 rounded-[var(--ds-radius-sm)] border bg-card px-3 py-2',
        className,
      )}
    >
      <Icon className="size-4 shrink-0 text-[var(--ds-text-muted)]" aria-hidden />
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-medium text-foreground">{doc.name}</span>
        <span className="truncate text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
          {doc.uploadedBy} · {doc.uploadedAt}
        </span>
      </div>
      <Badge variant="secondary" className="ml-auto shrink-0">
        {doc.version}
      </Badge>
    </div>
  );
}
