import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground [a&]:hover:bg-primary/90',
        secondary:
          'bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90',
        destructive:
          'bg-destructive text-white focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40 [a&]:hover:bg-destructive/90',
        outline:
          'border-border text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground',
        ghost: '[a&]:hover:bg-accent [a&]:hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 [a&]:hover:underline',
      },
      // Tone overlays a DS-token-driven soft tint. Colors come from `--ds-*`
      // vars only, so they flip with the active theme — no hard-coded hex.
      tone: {
        none: '',
        // Semantic tones (AC2)
        success:
          'border-[color-mix(in_srgb,var(--ds-success)_28%,transparent)] bg-[color-mix(in_srgb,var(--ds-success)_15%,transparent)] text-[var(--ds-success)]',
        warn: 'border-[color-mix(in_srgb,var(--ds-warn)_28%,transparent)] bg-[color-mix(in_srgb,var(--ds-warn)_15%,transparent)] text-[var(--ds-warn)]',
        danger:
          'border-[color-mix(in_srgb,var(--ds-danger)_28%,transparent)] bg-[color-mix(in_srgb,var(--ds-danger)_15%,transparent)] text-[var(--ds-danger)]',
        info: 'border-[color-mix(in_srgb,var(--ds-info)_28%,transparent)] bg-[color-mix(in_srgb,var(--ds-info)_15%,transparent)] text-[var(--ds-info)]',
        // Persona tones (AC2)
        investor:
          'border-[color-mix(in_srgb,var(--ds-investor)_28%,transparent)] bg-[color-mix(in_srgb,var(--ds-investor)_15%,transparent)] text-[var(--ds-investor)]',
        lp: 'border-[color-mix(in_srgb,var(--ds-lp)_28%,transparent)] bg-[color-mix(in_srgb,var(--ds-lp)_15%,transparent)] text-[var(--ds-lp)]',
        broker:
          'border-[color-mix(in_srgb,var(--ds-broker)_28%,transparent)] bg-[color-mix(in_srgb,var(--ds-broker)_15%,transparent)] text-[var(--ds-broker)]',
        lender:
          'border-[color-mix(in_srgb,var(--ds-lender)_28%,transparent)] bg-[color-mix(in_srgb,var(--ds-lender)_15%,transparent)] text-[var(--ds-lender)]',
        attorney:
          'border-[color-mix(in_srgb,var(--ds-attorney)_28%,transparent)] bg-[color-mix(in_srgb,var(--ds-attorney)_15%,transparent)] text-[var(--ds-attorney)]',
        title:
          'border-[color-mix(in_srgb,var(--ds-title)_28%,transparent)] bg-[color-mix(in_srgb,var(--ds-title)_15%,transparent)] text-[var(--ds-title)]',
        sponsor:
          'border-[color-mix(in_srgb,var(--ds-sponsor)_28%,transparent)] bg-[color-mix(in_srgb,var(--ds-sponsor)_15%,transparent)] text-[var(--ds-sponsor)]',
      },
    },
    defaultVariants: {
      variant: 'default',
      tone: 'none',
    },
  },
);

/** The tone keys excluding the `none` default, for iteration/testing. */
export type BadgeTone = Exclude<
  NonNullable<VariantProps<typeof badgeVariants>['tone']>,
  'none'
>;

function Badge({
  className,
  variant = 'default',
  tone = 'none',
  asChild = false,
  ...props
}: React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span';
  const toned = tone !== null && tone !== undefined && tone !== 'none';
  // A tone fully owns surface/text/border, so suppress the variant fill to
  // avoid conflicting `bg-`/`text-` utilities.
  const effectiveVariant = toned ? 'ghost' : variant;

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      {...(toned ? { 'data-tone': tone } : {})}
      className={cn(badgeVariants({ variant: effectiveVariant, tone }), className)}
      {...props}
    />
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- shadcn primitive exports its cva variants alongside the component
export { Badge, badgeVariants };
