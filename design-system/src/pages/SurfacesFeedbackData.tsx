import { type ReactNode } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Info,
  TriangleAlert,
} from 'lucide-react';

import { PERSONA_TOKENS, SEMANTIC_TOKENS } from '@/tokens';
import { UsageNote } from '@/components/UsageNote';
import { Button } from '@/ui/button';
import { Separator } from '@/ui/separator';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/ui/card';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/ui/sheet';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/ui/tooltip';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/ui/accordion';
import { Badge, type BadgeTone } from '@/ui/badge';
import { Alert, AlertDescription, AlertTitle, type AlertTone } from '@/ui/alert';
import { Progress } from '@/ui/progress';
import { Skeleton } from '@/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/table';
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
} from '@/ui/avatar';
import { DataList, DataListItem } from '@/ui/data-list';
import { Toaster } from '@/ui/sonner';
import { toast } from 'sonner';

/**
 * Surfaces, Feedback & Data gallery (REA-7). Surface/feedback/data primitives
 * shown live, every tone and elevation visible. Modeled on FormsAndNav.tsx;
 * all spacing/layout comes from generated utilities mapped to DS tokens.
 */
export function SurfacesFeedbackData() {
  return (
    <TooltipProvider>
      <div data-ds-surfaces-feedback className="flex flex-col gap-12">
        <header className="flex flex-col gap-2">
          <h1 className="m-0 font-serif text-4xl font-semibold tracking-[var(--ds-tracking-tight)]">
            Surfaces, Feedback &amp; Data
          </h1>
          <p className="m-0 max-w-[60ch] text-[var(--ds-text-muted)]">
            Surface containment, feedback signals, and data display — the
            "expensive" elevation treatment and tone system rendered live.
            Toggle the theme to confirm polish in light and dark.
          </p>
        </header>

        <SurfacesSection />
        <FeedbackSection />
        <DataSection />
      </div>
      <Toaster />
    </TooltipProvider>
  );
}

/* ============================================================== Surfaces */

function SurfacesSection() {
  return (
    <Section
      title="Surfaces"
      usage="containing related content. Card for inline grouping, Dialog for focused decisions, Sheet for secondary flows, Popover/Tooltip for lightweight overlays."
      dont="stacking modal surfaces (Dialog over Sheet) — it traps focus and disorients the user."
    >
      <Row>
        <Card className="w-72" data-testid="default-card">
          <CardHeader>
            <CardTitle>Default card</CardTitle>
            <CardDescription>Resting elevation (shadow-sm).</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="m-0 text-sm text-[var(--ds-text-muted)]">
              The baseline surface for grouped content.
            </p>
          </CardContent>
        </Card>

        {/*
          The base Card ships `shadow-sm`, which Tailwind v4 emits LATER in
          source order than the arbitrary `shadow-[…]` utility. At equal
          specificity the later rule wins, so the elevation token would be
          overridden and the lift collapses to the resting shadow. The `!`
          important modifier lets the --ds-shadow-2 token win the cascade
          while staying a token-mapped utility (no inline style), keeping the
          Elevated card visibly distinct from Default in both themes (REA-23). */}
        <Card
          className="w-72 shadow-[var(--ds-shadow-2)]!"
          data-testid="elevated-card"
        >
          <CardHeader>
            <CardTitle>Elevated card</CardTitle>
            <CardDescription>Lifted with shadow-2.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="m-0 text-sm text-[var(--ds-text-muted)]">
              The "expensive" treatment for emphasized surfaces.
            </p>
          </CardContent>
          <CardFooter>
            <Badge tone="info" data-testid="featured-badge">Featured</Badge>
          </CardFooter>
        </Card>
      </Row>

      <Row>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline">Open sheet</Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Deal participants</SheetTitle>
              <SheetDescription>
                A right-side panel for secondary flows.
              </SheetDescription>
            </SheetHeader>
            <div className="px-4 text-sm text-[var(--ds-text-muted)]">
              Sheet body content lives here.
            </div>
            <SheetFooter>
              <SheetClose asChild>
                <Button>Done</Button>
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>

        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline">Open dialog</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm action</DialogTitle>
              <DialogDescription>
                Modal surface for focused decisions.
              </DialogDescription>
            </DialogHeader>
            <p className="m-0 text-sm text-[var(--ds-text-muted)]">
              This dialog uses the shadow-2 elevation treatment.
            </p>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button>Confirm</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline">Open popover</Button>
          </PopoverTrigger>
          <PopoverContent>
            <PopoverHeader>
              <PopoverTitle>Quick info</PopoverTitle>
              <PopoverDescription>
                Lightweight overlay (shadow-1).
              </PopoverDescription>
            </PopoverHeader>
          </PopoverContent>
        </Popover>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline">Hover for tooltip</Button>
          </TooltipTrigger>
          <TooltipContent>Tooltip on shadow-1 elevation.</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" data-testid="long-tooltip-trigger">
              Hover for long tooltip
            </Button>
          </TooltipTrigger>
          <TooltipContent data-testid="long-tooltip-content">
            1234 Northwest Overlook Terrace, Building C, Suite 4500, Lake
            Oswego, OR 97035
          </TooltipContent>
        </Tooltip>
      </Row>

      <Accordion type="single" collapsible defaultValue="item-1" className="max-w-lg">
        <AccordionItem value="item-1">
          <AccordionTrigger>What is in due diligence?</AccordionTrigger>
          <AccordionContent>
            Title review, environmental reports, and lease audits.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-2">
          <AccordionTrigger>Who signs the LOI?</AccordionTrigger>
          <AccordionContent>
            The sponsor and broker, countersigned by the seller.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-3">
          <AccordionTrigger>When does escrow close?</AccordionTrigger>
          <AccordionContent>
            After lender conditions and recording are cleared.
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <Row>
        <span className="text-sm text-[var(--ds-text-muted)]">Horizontal</span>
        <div className="w-48">
          <Separator />
        </div>
        <div className="flex h-6 items-center gap-3">
          <span className="text-sm text-[var(--ds-text-muted)]">Vertical</span>
          <Separator orientation="vertical" />
          <span className="text-sm text-[var(--ds-text-muted)]">divider</span>
        </div>
      </Row>
    </Section>
  );
}

/* ============================================================== Feedback */

const SEMANTIC_ICON: Record<string, ReactNode> = {
  success: <CheckCircle2 />,
  warn: <TriangleAlert />,
  danger: <AlertCircle />,
  info: <Info />,
};

function FeedbackSection() {
  return (
    <Section
      title="Feedback"
      usage="signalling state. Badge for inline status/persona, Alert for in-context messages, toast for transient confirmations, Progress/Skeleton for loading."
      dont="using a danger tone for a neutral status — reserve semantic color for genuine success/warn/danger meaning."
    >
      <div className="flex flex-col gap-3">
        <span className="text-sm text-[var(--ds-text-muted)]">
          Semantic tones
        </span>
        <Row>
          {SEMANTIC_TOKENS.map(({ id }) => (
            <Badge key={id} tone={id as BadgeTone}>
              {id}
            </Badge>
          ))}
        </Row>
        <span className="text-sm text-[var(--ds-text-muted)]">
          Persona tones
        </span>
        <Row>
          {PERSONA_TOKENS.map(({ id }) => (
            <Badge key={id} tone={id as BadgeTone}>
              {id}
            </Badge>
          ))}
        </Row>
      </div>

      <div className="flex flex-col gap-3">
        {SEMANTIC_TOKENS.map(({ id }) => (
          <Alert key={id} tone={id as AlertTone}>
            {SEMANTIC_ICON[id]}
            <AlertTitle className="capitalize">{id}</AlertTitle>
            <AlertDescription>
              A {id} alert sourced from the DS {`--ds-${id}`} token.
            </AlertDescription>
          </Alert>
        ))}
      </div>

      <Row>
        <Button
          variant="outline"
          onClick={() =>
            toast('Deal saved', {
              description: 'Bridgewater Flats moved to Due Diligence.',
            })
          }
        >
          <Bell /> Show toast
        </Button>
      </Row>

      <div className="flex max-w-md flex-col gap-4">
        <Progress value={0} aria-label="0 percent" />
        <Progress value={40} aria-label="40 percent" />
        <Progress value={100} aria-label="100 percent" />
      </div>

      <Card className="w-72">
        <CardHeader>
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </CardContent>
      </Card>
    </Section>
  );
}

/* ============================================================== Data */

interface DealRow {
  name: string;
  stage: string;
  persona: BadgeTone;
  amount: string;
}

const DEAL_ROWS: DealRow[] = [
  {
    name: 'Bridgewater Flats',
    stage: 'Due Diligence',
    persona: 'investor',
    amount: '$42,500,000',
  },
  {
    name: 'Harborline Logistics',
    stage: 'Underwriting',
    persona: 'broker',
    amount: '$18,900,000',
  },
  {
    name: 'Cedar Ridge Retail',
    stage: 'Closing',
    persona: 'lender',
    amount: '$7,250,000',
  },
];

function DataSection() {
  return (
    <Section
      title="Data display"
      usage="presenting structured records. Table for scannable rows with a sticky header, DataList for key/value detail, Avatar for parties. Always provide an empty state."
      dont="leaving a table blank when there is no data — render an explicit empty-state row instead."
    >
      <div className="max-w-2xl">
        <Table>
          <TableHeader className="sticky top-0 bg-card">
            <TableRow>
              <TableHead>Deal</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Lead</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {DEAL_ROWS.map((row) => (
              <TableRow key={row.name}>
                <TableCell className="font-medium">{row.name}</TableCell>
                <TableCell>{row.stage}</TableCell>
                <TableCell>
                  <Badge tone={row.persona}>{row.persona}</Badge>
                </TableCell>
                <TableCell className="text-right">{row.amount}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="max-w-2xl">
        <span className="text-sm text-[var(--ds-text-muted)]">
          Empty state
        </span>
        <Table>
          <TableHeader className="sticky top-0 bg-card">
            <TableRow>
              <TableHead>Deal</TableHead>
              <TableHead>Stage</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell
                colSpan={2}
                className="py-8 text-center text-[var(--ds-text-muted)]"
              >
                No deals in this pipeline yet.
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <Row>
        <Avatar>
          <AvatarFallback>JP</AvatarFallback>
        </Avatar>
        <AvatarGroup>
          <Avatar size="sm">
            <AvatarFallback>AM</AvatarFallback>
          </Avatar>
          <Avatar size="sm">
            <AvatarFallback>BK</AvatarFallback>
          </Avatar>
          <Avatar size="sm">
            <AvatarFallback>CT</AvatarFallback>
          </Avatar>
          <AvatarGroupCount className="size-6 text-xs">+3</AvatarGroupCount>
        </AvatarGroup>
      </Row>

      <Card className="w-96">
        <CardContent>
          <DataList>
            <DataListItem term="Property" detail="Bridgewater Flats" />
            <DataListItem term="Purchase price" detail="$42,500,000" />
            <DataListItem term="Cap rate" detail="5.8%" />
            <DataListItem term="Stage" detail="Due Diligence" />
            <DataListItem term="Close date" detail="Aug 14, 2026" />
          </DataList>
        </CardContent>
      </Card>
    </Section>
  );
}

/* ---------------------------------------------------------------- layout */

function Section({
  title,
  usage,
  dont,
  children,
}: {
  title: string;
  usage?: string;
  dont?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="m-0 font-serif text-[length:var(--ds-text-2xl)] font-semibold tracking-[var(--ds-tracking-snug)]">
          {title}
        </h2>
        {usage ? <UsageNote when={usage} dont={dont} /> : null}
      </div>
      <Separator />
      {children}
    </section>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-4">{children}</div>;
}
