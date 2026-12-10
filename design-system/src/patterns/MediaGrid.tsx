import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/ui/skeleton';
import { EmptyState } from './EmptyState';

/** A single photo entry for a MediaGrid. */
export interface MediaPhoto {
  id: string;
  src: string;
  alt: string;
}

export interface MediaGridItemProps {
  photo: MediaPhoto;
  className?: string;
}

export interface MediaGridProps {
  photos: MediaPhoto[];
  loading?: boolean;
  columns?: 2 | 3 | 4;
  'aria-label'?: string;
  className?: string;
}

const COLS_CLASS: Record<2 | 3 | 4, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-2 sm:grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4',
};

/**
 * MediaGridItem — a single photo cell.
 *
 * When the image fails to load (`onError`), the broken `<img>` is unmounted
 * and replaced by a fallback `<div>` — preventing any secondary errors from
 * an unresolved src while still surfacing a visible affordance.
 */
export function MediaGridItem({ photo, className }: MediaGridItemProps) {
  const [broken, setBroken] = useState(false);

  return (
    <div
      data-slot="media-grid-item"
      className={cn(
        'relative aspect-video overflow-hidden rounded-[var(--ds-radius)] bg-muted',
        className,
      )}
    >
      {broken ? (
        <div
          data-slot="media-grid-fallback"
          role="img"
          aria-label={photo.alt}
          className="absolute inset-0 flex items-center justify-center text-[var(--ds-text-muted)]"
        >
          <ImageOff aria-hidden className="size-8 opacity-40" />
        </div>
      ) : (
        <img
          src={photo.src}
          alt={photo.alt}
          onError={() => setBroken(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </div>
  );
}

/**
 * MediaGrid (REA-93) — responsive property-photo grid.
 *
 * Graceful states: loading (skeletons), empty (EmptyState), broken src
 * (per-item fallback). All chrome from DS tokens — no hardcoded literals.
 * The grid region is labelable via `aria-label`; each image carries a
 * meaningful `alt` from the caller.
 */
export function MediaGrid({
  photos,
  loading = false,
  columns = 3,
  'aria-label': ariaLabel = 'Property photos',
  className,
}: MediaGridProps) {
  if (loading) {
    return (
      <div
        data-slot="media-grid"
        aria-label={ariaLabel}
        role="region"
        className={cn(
          `grid gap-[var(--ds-space-3)] ${COLS_CLASS[columns]}`,
          className,
        )}
      >
        {Array.from({ length: columns * 2 }).map((_, i) => (
          <Skeleton
            key={i}
            data-slot="media-grid-skeleton"
            className="aspect-video w-full rounded-[var(--ds-radius)]"
          />
        ))}
      </div>
    );
  }

  if (photos.length === 0) {
    return (
      <div
        data-slot="media-grid"
        data-empty=""
        aria-label={ariaLabel}
        role="region"
        className={className}
      >
        <EmptyState
          title="No photos"
          description="Property photos will appear here once uploaded."
        />
      </div>
    );
  }

  return (
    <div
      data-slot="media-grid"
      aria-label={ariaLabel}
      role="region"
      className={cn(
        `grid gap-[var(--ds-space-3)] ${COLS_CLASS[columns]}`,
        className,
      )}
    >
      {photos.map((photo) => (
        <MediaGridItem key={photo.id} photo={photo} />
      ))}
    </div>
  );
}
