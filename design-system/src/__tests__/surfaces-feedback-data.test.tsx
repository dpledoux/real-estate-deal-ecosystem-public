// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';

import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/ui/alert';
import { Badge } from '@/ui/badge';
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
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/ui/accordion';
import { DataList, DataListItem } from '@/ui/data-list';
import { PERSONA_TOKENS, SEMANTIC_TOKENS } from '@/tokens';

/**
 * REA-7 — surfaces / feedback / data primitive coverage. Native DOM assertions
 * only (no jest-dom); fireEvent for keyboard. The polyfill block is copied
 * verbatim from forms-and-nav.test.tsx so Radix primitives mount in jsdom.
 */

// jsdom polyfills the Radix primitives rely on.
beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {};
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('data-theme');
  vi.restoreAllMocks();
});

/* --------------------------------------------------- Test 1: Dialog open/close */

describe('REA-7 — Dialog (test 1)', () => {
  it('opens to role="dialog" and closes on Escape', async () => {
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogTitle>Title</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeTruthy();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

/* --------------------------------------------------- Test 2: Sheet open/close */

describe('REA-7 — Sheet (test 2)', () => {
  it('opens to sheet content and closes on Escape', async () => {
    render(
      <Sheet>
        <SheetTrigger>Open sheet</SheetTrigger>
        <SheetContent>
          <SheetTitle>Sheet title</SheetTitle>
        </SheetContent>
      </Sheet>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open sheet' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog.getAttribute('data-slot')).toBe('sheet-content');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

/* --------------------------------------------------- Test 3: Alert + Progress ARIA */

describe('REA-7 — Alert + Progress ARIA (test 3)', () => {
  it('Alert exposes role="alert"', () => {
    render(<Alert>Heads up</Alert>);
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('Progress exposes role="progressbar" with aria-valuenow', () => {
    render(<Progress value={40} aria-label="loading" />);
    const bar = screen.getByRole('progressbar');
    expect(bar).toBeTruthy();
    expect(bar.getAttribute('aria-valuenow')).toBe('40');
  });
});

/* --------------------------------------------------- Test 4: Table semantics */

describe('REA-7 — Table (test 4)', () => {
  it('renders table / columnheader / row semantics', () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Deal</TableHead>
            <TableHead>Stage</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Bridgewater Flats</TableCell>
            <TableCell>Due Diligence</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getAllByRole('columnheader')).toHaveLength(2);
    expect(screen.getAllByRole('row').length).toBeGreaterThanOrEqual(2);
  });
});

/* --------------------------------------------------- Test 5: Accordion toggle */

describe('REA-7 — Accordion (test 5)', () => {
  it('opens on trigger click and closes on a second click', async () => {
    render(
      <Accordion type="single" collapsible>
        <AccordionItem value="a">
          <AccordionTrigger>Section A</AccordionTrigger>
          <AccordionContent>Panel A</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const trigger = screen.getByRole('button', { name: 'Section A' });
    expect(trigger.getAttribute('data-state')).toBe('closed');
    fireEvent.click(trigger);
    await waitFor(() =>
      expect(trigger.getAttribute('data-state')).toBe('open'),
    );
    fireEvent.click(trigger);
    await waitFor(() =>
      expect(trigger.getAttribute('data-state')).toBe('closed'),
    );
  });
});

/* --------------------------------------------------- Test 6: tone variants */

const TONE_IDS = [
  ...PERSONA_TOKENS.map((t) => t.id),
  ...SEMANTIC_TOKENS.map((t) => t.id),
] as const;

describe('REA-7 — Badge tones (test 6a)', () => {
  it.each(TONE_IDS)('Badge tone "%s" mounts with data-tone', (id) => {
    render(
      <Badge tone={id} data-testid={`badge-${id}`}>
        {id}
      </Badge>,
    );
    const el = screen.getByTestId(`badge-${id}`);
    expect(el.getAttribute('data-tone')).toBe(id);
  });
});

describe('REA-7 — Alert tones (test 6b)', () => {
  it.each(TONE_IDS)('Alert tone "%s" mounts with data-tone', (id) => {
    render(
      <Alert tone={id} data-testid={`alert-${id}`}>
        <AlertTitle>{id}</AlertTitle>
        <AlertDescription>desc</AlertDescription>
      </Alert>,
    );
    const el = screen.getByTestId(`alert-${id}`);
    expect(el.getAttribute('data-tone')).toBe(id);
  });
});

/* --------------------------------------------------- Test 7: Table empty state */

describe('REA-7 — Table empty state (test 7)', () => {
  it('renders empty-state text when there are no data rows', () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Deal</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>No deals in this pipeline yet.</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByText('No deals in this pipeline yet.')).toBeTruthy();
  });
});

/* --------------------------------------------------- Test 8: Skeleton slot */

describe('REA-7 — Skeleton (test 8)', () => {
  it('rendered nodes carry data-slot="skeleton"', () => {
    render(
      <div>
        <Skeleton className="h-4 w-10" />
        <Skeleton className="h-4 w-20" />
      </div>,
    );
    const nodes = document.querySelectorAll('[data-slot="skeleton"]');
    expect(nodes).toHaveLength(2);
  });
});

/* --------------------------------------------------- Test 9: DataList dl/dt/dd */

describe('REA-7 — DataList (test 9)', () => {
  it('renders a <dl> with matching <dt>/<dd> counts', () => {
    render(
      <DataList data-testid="dl">
        <DataListItem term="Purchase price" detail="$42,500,000" />
        <DataListItem term="Cap rate" detail="5.8%" />
      </DataList>,
    );
    const dl = screen.getByTestId('dl');
    expect(dl.tagName).toBe('DL');
    expect(dl.querySelectorAll('dt')).toHaveLength(2);
    expect(dl.querySelectorAll('dd')).toHaveLength(2);
  });
});

/* --------------------------------------------------- Test 10: Toast spy */

vi.mock('sonner', async () => {
  const actual = await vi.importActual<typeof import('sonner')>('sonner');
  return { ...actual, toast: vi.fn() };
});

describe('REA-7 — Toast (test 10)', () => {
  it('clicking the trigger calls toast()', async () => {
    const { toast } = await import('sonner');
    function Harness() {
      return (
        <button type="button" onClick={() => toast('Saved')}>
          Show toast
        </button>
      );
    }
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Show toast' }));
    expect(toast).toHaveBeenCalledWith('Saved');
  });
});
