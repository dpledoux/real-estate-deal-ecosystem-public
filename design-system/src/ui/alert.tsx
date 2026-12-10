import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const alertVariants = cva(
  "relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border px-4 py-3 text-sm has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current",
  {
    variants: {
      variant: {
        default: 'bg-card text-card-foreground',
        destructive:
          'bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90 [&>svg]:text-current',
      },
      // Tone tints the alert surface + icon/title color from DS tokens only,
      // so the treatment flips with the active theme — no hard-coded hex.
      tone: {
        none: '',
        // Semantic tones (AC2)
        success:
          'border-[color-mix(in_srgb,var(--ds-success)_30%,transparent)] bg-[color-mix(in_srgb,var(--ds-success)_10%,transparent)] text-[var(--ds-success)] [&>svg]:text-[var(--ds-success)] *:data-[slot=alert-title]:text-[var(--ds-success)]',
        warn: 'border-[color-mix(in_srgb,var(--ds-warn)_30%,transparent)] bg-[color-mix(in_srgb,var(--ds-warn)_10%,transparent)] text-[var(--ds-warn)] [&>svg]:text-[var(--ds-warn)] *:data-[slot=alert-title]:text-[var(--ds-warn)]',
        danger:
          'border-[color-mix(in_srgb,var(--ds-danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--ds-danger)_10%,transparent)] text-[var(--ds-danger)] [&>svg]:text-[var(--ds-danger)] *:data-[slot=alert-title]:text-[var(--ds-danger)]',
        info: 'border-[color-mix(in_srgb,var(--ds-info)_30%,transparent)] bg-[color-mix(in_srgb,var(--ds-info)_10%,transparent)] text-[var(--ds-info)] [&>svg]:text-[var(--ds-info)] *:data-[slot=alert-title]:text-[var(--ds-info)]',
        // Persona tones (AC2)
        investor:
          'border-[color-mix(in_srgb,var(--ds-investor)_30%,transparent)] bg-[color-mix(in_srgb,var(--ds-investor)_10%,transparent)] text-[var(--ds-investor)] [&>svg]:text-[var(--ds-investor)] *:data-[slot=alert-title]:text-[var(--ds-investor)]',
        lp: 'border-[color-mix(in_srgb,var(--ds-lp)_30%,transparent)] bg-[color-mix(in_srgb,var(--ds-lp)_10%,transparent)] text-[var(--ds-lp)] [&>svg]:text-[var(--ds-lp)] *:data-[slot=alert-title]:text-[var(--ds-lp)]',
        broker:
          'border-[color-mix(in_srgb,var(--ds-broker)_30%,transparent)] bg-[color-mix(in_srgb,var(--ds-broker)_10%,transparent)] text-[var(--ds-broker)] [&>svg]:text-[var(--ds-broker)] *:data-[slot=alert-title]:text-[var(--ds-broker)]',
        lender:
          'border-[color-mix(in_srgb,var(--ds-lender)_30%,transparent)] bg-[color-mix(in_srgb,var(--ds-lender)_10%,transparent)] text-[var(--ds-lender)] [&>svg]:text-[var(--ds-lender)] *:data-[slot=alert-title]:text-[var(--ds-lender)]',
        attorney:
          'border-[color-mix(in_srgb,var(--ds-attorney)_30%,transparent)] bg-[color-mix(in_srgb,var(--ds-attorney)_10%,transparent)] text-[var(--ds-attorney)] [&>svg]:text-[var(--ds-attorney)] *:data-[slot=alert-title]:text-[var(--ds-attorney)]',
        title:
          'border-[color-mix(in_srgb,var(--ds-title)_30%,transparent)] bg-[color-mix(in_srgb,var(--ds-title)_10%,transparent)] text-[var(--ds-title)] [&>svg]:text-[var(--ds-title)] *:data-[slot=alert-title]:text-[var(--ds-title)]',
        sponsor:
          'border-[color-mix(in_srgb,var(--ds-sponsor)_30%,transparent)] bg-[color-mix(in_srgb,var(--ds-sponsor)_10%,transparent)] text-[var(--ds-sponsor)] [&>svg]:text-[var(--ds-sponsor)] *:data-[slot=alert-title]:text-[var(--ds-sponsor)]',
      },
    },
    defaultVariants: {
      variant: 'default',
      tone: 'none',
    },
  },
);

/** The tone keys excluding the `none` default, for iteration/testing. */
export type AlertTone = Exclude<
  NonNullable<VariantProps<typeof alertVariants>['tone']>,
  'none'
>;

function Alert({
  className,
  variant,
  tone = 'none',
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  const toned = tone !== null && tone !== undefined && tone !== 'none';

  return (
    <div
      data-slot="alert"
      role="alert"
      {...(toned ? { 'data-tone': tone } : {})}
      className={cn(alertVariants({ variant, tone }), className)}
      {...props}
    />
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        'col-start-2 line-clamp-1 min-h-4 font-medium tracking-tight',
        className,
      )}
      {...props}
    />
  );
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        'col-start-2 grid justify-items-start gap-1 text-sm text-muted-foreground [&_p]:leading-relaxed',
        className,
      )}
      {...props}
    />
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- shadcn primitive exports its cva variants alongside the component
export { Alert, AlertTitle, AlertDescription, alertVariants };
