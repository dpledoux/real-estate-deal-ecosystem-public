// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { useState } from 'react';
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';

import { GalleryShell } from '@/GalleryShell';
import { Overview } from '@/pages/Overview';
import { Foundations } from '@/pages/Foundations';
import { FormsAndNav } from '@/pages/FormsAndNav';
import {
  DS_NAV,
  DS_ROUTE_BASE,
  DS_ROUTE_FOUNDATIONS,
  DS_ROUTE_FORMS_NAV,
} from '@/routes';

import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { Checkbox } from '@/ui/checkbox';
import { Switch } from '@/ui/switch';
import { Slider } from '@/ui/slider';
import { RadioGroup, RadioGroupItem } from '@/ui/radio-group';
import { Combobox, type ComboboxOption } from '@/ui/combobox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/ui/dropdown-menu';

/**
 * REA-6 — forms & navigation primitive coverage. Mirrors the harness in
 * design-system.test.tsx. Native DOM assertions only (no jest-dom); fireEvent
 * for keyboard (no user-event dependency).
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
});

const LENDERS: ComboboxOption[] = [
  { value: 'wells', label: 'Wells Fargo' },
  { value: 'chase', label: 'JPMorgan Chase' },
  { value: 'bofa', label: 'Bank of America' },
];

/** Index into a node list with a non-undefined guarantee for strict mode. */
function at<T>(items: T[], index: number): T {
  const item = items[index];
  if (item === undefined) {
    throw new Error(`Expected an element at index ${index}`);
  }
  return item;
}

/* --------------------------------------------------- Test 1: render + ARIA */

describe('REA-6 — primitives render with correct ARIA roles (test 1)', () => {
  it('Checkbox exposes role="checkbox"', () => {
    render(<Checkbox aria-label="cb" />);
    expect(screen.getByRole('checkbox')).toBeTruthy();
  });

  it('Switch exposes role="switch"', () => {
    render(<Switch aria-label="sw" />);
    expect(screen.getByRole('switch')).toBeTruthy();
  });

  it('Slider exposes role="slider"', () => {
    render(<Slider defaultValue={[20]} aria-label="sl" />);
    expect(screen.getByRole('slider')).toBeTruthy();
  });

  it('RadioGroup exposes role="radiogroup" with radios', () => {
    render(
      <RadioGroup defaultValue="a" aria-label="rg">
        <RadioGroupItem value="a" aria-label="a" />
        <RadioGroupItem value="b" aria-label="b" />
      </RadioGroup>,
    );
    expect(screen.getByRole('radiogroup')).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('SelectTrigger exposes role="combobox"', () => {
    render(
      <Select>
        <SelectTrigger aria-label="sel">
          <SelectValue placeholder="pick" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="x">X</SelectItem>
        </SelectContent>
      </Select>,
    );
    expect(screen.getByRole('combobox')).toBeTruthy();
  });

  it('TabsList exposes role="tablist"', () => {
    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">A panel</TabsContent>
      </Tabs>,
    );
    expect(screen.getByRole('tablist')).toBeTruthy();
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });
});

/* --------------------------------------------------- Test 2: state toggling */

describe('REA-6 — state toggling (test 2)', () => {
  it('Checkbox toggles aria-checked on click', () => {
    render(<Checkbox aria-label="cb" />);
    const cb = screen.getByRole('checkbox');
    expect(cb.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(cb);
    expect(cb.getAttribute('aria-checked')).toBe('true');
  });

  it('Switch toggles aria-checked on click', () => {
    render(<Switch aria-label="sw" />);
    const sw = screen.getByRole('switch');
    expect(sw.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(sw);
    expect(sw.getAttribute('aria-checked')).toBe('true');
  });

  it('RadioGroup moves selection on click', () => {
    render(
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" aria-label="a" />
        <RadioGroupItem value="b" aria-label="b" />
      </RadioGroup>,
    );
    const radios = screen.getAllByRole('radio');
    const a = at(radios, 0);
    const b = at(radios, 1);
    expect(a.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(b);
    expect(b.getAttribute('aria-checked')).toBe('true');
    expect(a.getAttribute('aria-checked')).toBe('false');
  });

  it('controlled Combobox updates displayed value on select', async () => {
    function Harness() {
      const [value, setValue] = useState('');
      return (
        <Combobox options={LENDERS} value={value} onChange={setValue} />
      );
    }
    render(<Harness />);
    const trigger = screen.getByRole('combobox');
    fireEvent.click(trigger);
    const option = await screen.findByRole('option', { name: /wells fargo/i });
    fireEvent.click(option);
    await waitFor(() =>
      expect(screen.getByRole('combobox').textContent).toContain('Wells Fargo'),
    );
  });
});

/* ------------------------------------------------------- Test 3: disabled */

describe('REA-6 — disabled controls (test 3)', () => {
  it('disabled Checkbox does not toggle and is marked disabled', () => {
    render(<Checkbox aria-label="cb" disabled />);
    const cb = screen.getByRole('checkbox');
    expect(cb.hasAttribute('disabled') || cb.dataset.disabled !== undefined).toBe(
      true,
    );
    fireEvent.click(cb);
    expect(cb.getAttribute('aria-checked')).toBe('false');
  });

  it('disabled Switch does not toggle', () => {
    render(<Switch aria-label="sw" disabled />);
    const sw = screen.getByRole('switch');
    fireEvent.click(sw);
    expect(sw.getAttribute('aria-checked')).toBe('false');
  });
});

/* -------------------------------------------------------- Test 4: error */

describe('REA-6 — error state exposes aria-invalid (test 4)', () => {
  it('Input with aria-invalid exposes aria-invalid="true"', () => {
    render(<Input aria-label="email" aria-invalid />);
    expect(screen.getByLabelText('email').getAttribute('aria-invalid')).toBe(
      'true',
    );
  });

  it('Combobox trigger with aria-invalid exposes aria-invalid="true"', () => {
    render(<Combobox options={LENDERS} aria-invalid />);
    expect(screen.getByRole('combobox').getAttribute('aria-invalid')).toBe(
      'true',
    );
  });
});

/* ------------------------------------------------ Test 5: label association */

describe('REA-6 — Label association (test 5)', () => {
  it('Label htmlFor matches the control id and resolves via getByLabelText', () => {
    render(
      <div>
        <Label htmlFor="my-input">Name</Label>
        <Input id="my-input" />
      </div>,
    );
    const label = screen.getByText('Name');
    const input = screen.getByLabelText('Name');
    // The association (for ↔ id) is what drives click-to-focus in a real
    // browser; jsdom does not simulate native label-click focus.
    expect(label.getAttribute('for')).toBe('my-input');
    expect(input.id).toBe('my-input');
  });
});

/* ---------------------------------------------------- Test 6: keyboard nav */

describe('REA-6 — keyboard navigation (test 6)', () => {
  it('DropdownMenu: Enter on trigger opens, items become reachable', async () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>First</DropdownMenuItem>
          <DropdownMenuItem>Second</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const trigger = screen.getByRole('button', { name: 'Menu' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    const first = await screen.findByRole('menuitem', { name: 'First' });
    expect(first).toBeTruthy();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: 'Second' })).toBeTruthy();
  });

  it('Combobox: ArrowDown then Enter selects the next list item', async () => {
    function Harness() {
      const [value, setValue] = useState('');
      return <Combobox options={LENDERS} value={value} onChange={setValue} />;
    }
    render(<Harness />);
    fireEvent.click(screen.getByRole('combobox'));
    const filter = await screen.findByRole('searchbox');
    // active index starts at 0 (Wells Fargo); ArrowDown -> Chase, Enter selects.
    fireEvent.keyDown(filter, { key: 'ArrowDown' });
    fireEvent.keyDown(filter, { key: 'Enter' });
    await waitFor(() =>
      expect(screen.getByRole('combobox').textContent).toContain(
        'JPMorgan Chase',
      ),
    );
  });

  it('Combobox: type-to-filter narrows the list', async () => {
    render(<Combobox options={LENDERS} />);
    fireEvent.click(screen.getByRole('combobox'));
    const filter = await screen.findByRole('searchbox');
    fireEvent.change(filter, { target: { value: 'bank' } });
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(at(options, 0).textContent).toContain('Bank of America');
  });

  it('Tabs: keyboard focus auto-activates the focused tab', () => {
    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">A</TabsContent>
        <TabsContent value="b">B</TabsContent>
      </Tabs>,
    );
    const tabs = screen.getAllByRole('tab');
    const tabA = at(tabs, 0);
    const tabB = at(tabs, 1);
    expect(tabA.getAttribute('aria-selected')).toBe('true');
    // Radix Tabs use automatic activation: when arrow keys move focus to a
    // tab, that tab is selected. jsdom does not run RovingFocusGroup's
    // layout-based arrow math, so assert the focus-activation contract that
    // arrow navigation triggers in a real browser.
    fireEvent.focus(tabB);
    expect(tabB.getAttribute('aria-selected')).toBe('true');
    expect(tabA.getAttribute('aria-selected')).toBe('false');
  });
});

/* ---------------------------------------------------- Test 7: long list */

describe('REA-6 — long option lists (test 7)', () => {
  it('Select with 25 options renders all option nodes when open', async () => {
    const opts = Array.from({ length: 25 }, (_, i) => `Item ${i + 1}`);
    render(
      <Select defaultOpen>
        <SelectTrigger aria-label="sel">
          <SelectValue placeholder="pick" />
        </SelectTrigger>
        <SelectContent>
          {opts.map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>,
    );
    const options = await screen.findAllByRole('option');
    expect(options).toHaveLength(25);
  });
});

/* ------------------------------------------------- Test 8: gallery route */

function renderDsAt(initialPath: string) {
  const rootRoute = createRootRoute({ component: GalleryShell });
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: DS_ROUTE_BASE,
    component: Overview,
  });
  const foundationsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: DS_ROUTE_FOUNDATIONS,
    component: Foundations,
  });
  const formsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: DS_ROUTE_FORMS_NAV,
    component: FormsAndNav,
  });
  const routeTree = rootRoute.addChildren([
    indexRoute,
    foundationsRoute,
    formsRoute,
  ]);
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
  return render(<RouterProvider router={router} />);
}

describe('REA-6 — gallery route mounts (test 8)', () => {
  it('mounts Forms & Navigation at DS_ROUTE_FORMS_NAV with H1 + queryable roles', async () => {
    renderDsAt(DS_ROUTE_FORMS_NAV);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: /forms & navigation/i }),
      ).toBeTruthy(),
    );
    // Primitives are present on the page.
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('switch').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('radiogroup').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('slider').length).toBeGreaterThan(0);
  });
});

/* ------------------------------------------------- Test 9: nav integration */

describe('REA-6 — nav integration (test 9)', () => {
  it('DS_NAV contains the Forms & Navigation entry pointing at the route', () => {
    const entry = DS_NAV.find((n) => n.to === DS_ROUTE_FORMS_NAV);
    expect(entry).toBeTruthy();
    expect(entry?.label).toBe('Forms & Navigation');
  });

  it('SideNav renders the Forms & Navigation link', async () => {
    renderDsAt(DS_ROUTE_FORMS_NAV);
    const nav = await waitFor(() =>
      screen.getByRole('navigation', { name: /design system sections/i }),
    );
    expect(
      within(nav).getByRole('link', { name: 'Forms & Navigation' }),
    ).toBeTruthy();
  });
});
