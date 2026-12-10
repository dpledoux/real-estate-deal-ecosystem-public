import { useState, type ReactNode } from 'react';
import { Bell, FileText, Settings, User } from 'lucide-react';

import { UsageNote } from '@/components/UsageNote';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Textarea } from '@/ui/textarea';
import { Label } from '@/ui/label';
import { Checkbox } from '@/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/ui/radio-group';
import { Switch } from '@/ui/switch';
import { Slider } from '@/ui/slider';
import { Combobox, type ComboboxOption } from '@/ui/combobox';
import { NavItem } from '@/ui/nav-item';
import { Separator } from '@/ui/separator';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/tabs';
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/ui/breadcrumb';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/ui/dropdown-menu';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/ui/navigation-menu';

/**
 * Forms & Navigation gallery (REA-6). Every form + navigation primitive shown
 * with all variants and states (default / hover / focus / disabled / error)
 * visible at once. Controlled examples use local state. Custom layout uses
 * logical spacing utilities (ps, pe, gap) to stay RTL-safe.
 */
export function FormsAndNav() {
  return (
    <div data-ds-forms-nav className="flex flex-col gap-12">
      <header className="flex flex-col gap-2">
        <h1 className="m-0 font-serif text-[length:var(--ds-text-3xl)] font-semibold tracking-[var(--ds-tracking-tight)]">
          Forms &amp; Navigation
        </h1>
        <p className="m-0 max-w-[60ch] text-[var(--ds-text-muted)]">
          The form and navigation primitive library, every variant and state
          rendered live. Toggle the theme to confirm polish in light and dark.
        </p>
      </header>

      <ButtonSection />
      <InputSection />
      <TextareaSection />
      <LabelSection />
      <SelectSection />
      <ComboboxSection />
      <CheckboxSection />
      <RadioGroupSection />
      <SwitchSection />
      <SliderSection />
      <TabsSection />
      <BreadcrumbSection />
      <DropdownMenuSection />
      <NavigationSection />
    </div>
  );
}

/* ---------------------------------------------------------------- Buttons */

function ButtonSection() {
  return (
    <Section
      title="Button"
      usage="triggering an action or submitting a form. Default for the primary action, outline/secondary for supporting ones, ghost for low-emphasis toolbars."
      dont="using more than one default (filled) button in the same action group — it dilutes the primary path."
    >
      <Row>
        <Button>Default</Button>
        <Button variant="destructive">Destructive</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="link">Link</Button>
      </Row>
      <Row>
        <Button disabled>Disabled</Button>
        <Button variant="outline" disabled>
          Disabled
        </Button>
        <Button size="icon" aria-label="Settings">
          <Settings />
        </Button>
        <Button variant="outline" size="icon" aria-label="Notifications">
          <Bell />
        </Button>
        <Button>
          <User /> With icon
        </Button>
      </Row>
    </Section>
  );
}

/* ----------------------------------------------------------------- Inputs */

function InputSection() {
  return (
    <Section
      title="Input"
      usage="capturing a single line of text or a number. Always pair with a Label and, for errors, wire aria-invalid + aria-describedby."
      dont="using an input for multi-line content — reach for Textarea instead."
    >
      <FieldGrid>
        <Field>
          <Label htmlFor="in-default">Default</Label>
          <Input id="in-default" placeholder="Enter a value" />
        </Field>
        <Field>
          <Label htmlFor="in-help">Property name</Label>
          <Input id="in-help" placeholder="Bridgewater Flats" />
          <Help>The marketing name shown to investors.</Help>
        </Field>
        <Field>
          <Label htmlFor="in-disabled">Disabled</Label>
          <Input id="in-disabled" placeholder="Unavailable" disabled />
        </Field>
        <Field>
          <Label htmlFor="in-error">Email</Label>
          <Input
            id="in-error"
            defaultValue="not-an-email"
            aria-invalid
            aria-describedby="in-error-msg"
          />
          <ErrorMsg id="in-error-msg">Enter a valid email address.</ErrorMsg>
        </Field>
        <Field>
          <Label htmlFor="in-long">Long value</Label>
          <Input
            id="in-long"
            defaultValue="123 Bridgewater Boulevard, Suite 4500, Metropolis, NY 10101-2345"
          />
        </Field>
      </FieldGrid>
    </Section>
  );
}

/* -------------------------------------------------------------- Textareas */

function TextareaSection() {
  return (
    <Section
      title="Textarea"
      usage="collecting multi-line free text such as notes, memos, or descriptions."
      dont="using it for short structured values that belong in an Input or Select."
    >
      <FieldGrid>
        <Field>
          <Label htmlFor="ta-default">Notes</Label>
          <Textarea id="ta-default" placeholder="Add deal notes…" />
        </Field>
        <Field>
          <Label htmlFor="ta-help">Memo</Label>
          <Textarea id="ta-help" placeholder="Investment thesis…" />
          <Help>Visible to all deal participants.</Help>
        </Field>
        <Field>
          <Label htmlFor="ta-disabled">Disabled</Label>
          <Textarea id="ta-disabled" placeholder="Locked" disabled />
        </Field>
        <Field>
          <Label htmlFor="ta-error">Description</Label>
          <Textarea
            id="ta-error"
            defaultValue="Too short"
            aria-invalid
            aria-describedby="ta-error-msg"
          />
          <ErrorMsg id="ta-error-msg">
            Description must be at least 50 characters.
          </ErrorMsg>
        </Field>
      </FieldGrid>
    </Section>
  );
}

/* ----------------------------------------------------------------- Labels */

function LabelSection() {
  return (
    <Section
      title="Label"
      usage="naming every form control. Bind via htmlFor so clicking the label focuses the control."
      dont="relying on placeholder text as the only label — it disappears on input."
    >
      <FieldGrid>
        <Field>
          <Label htmlFor="lbl-input">Attached to an input</Label>
          <Input id="lbl-input" placeholder="Click the label to focus me" />
        </Field>
        <div className="flex items-center gap-2">
          <Checkbox id="lbl-cb" />
          <Label htmlFor="lbl-cb">Attached to a checkbox</Label>
        </div>
        <div className="group flex items-center gap-2" data-disabled="true">
          <Checkbox id="lbl-disabled" disabled />
          <Label htmlFor="lbl-disabled">Peer-disabled label</Label>
        </div>
      </FieldGrid>
    </Section>
  );
}

/* ---------------------------------------------------------------- Selects */

const STATES = [
  'Sourcing',
  'Underwriting',
  'LOI',
  'Due Diligence',
  'Closing',
  'Asset Management',
];

function SelectSection() {
  const manyOptions = Array.from({ length: 24 }, (_, i) => `Option ${i + 1}`);
  return (
    <Section
      title="Select"
      usage="choosing one option from a short, known list (under ~12 items)."
      dont="using Select for a long, searchable list — reach for Combobox so users can type to filter."
    >
      <FieldGrid>
        <Field>
          <Label htmlFor="sel-closed">Deal stage (closed)</Label>
          <Select>
            <SelectTrigger id="sel-closed" className="w-full">
              <SelectValue placeholder="Pick a stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Lifecycle</SelectLabel>
                {STATES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <Label htmlFor="sel-prefilled">Pre-selected value</Label>
          <Select defaultValue="LOI">
            <SelectTrigger id="sel-prefilled" className="w-full">
              <SelectValue placeholder="Pick a stage" />
            </SelectTrigger>
            <SelectContent>
              {STATES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <Label htmlFor="sel-scroll">Long list (24 options)</Label>
          <Select>
            <SelectTrigger id="sel-scroll" className="w-full">
              <SelectValue placeholder="Scrollable" />
            </SelectTrigger>
            <SelectContent>
              {manyOptions.map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <Label htmlFor="sel-disabled">Disabled</Label>
          <Select disabled>
            <SelectTrigger id="sel-disabled" className="w-full">
              <SelectValue placeholder="Unavailable" />
            </SelectTrigger>
            <SelectContent>
              {STATES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </FieldGrid>
    </Section>
  );
}

/* -------------------------------------------------------------- Combobox */

const LENDERS: ComboboxOption[] = [
  { value: 'wells', label: 'Wells Fargo' },
  { value: 'chase', label: 'JPMorgan Chase' },
  { value: 'bofa', label: 'Bank of America' },
  { value: 'citi', label: 'Citibank' },
  { value: 'usbank', label: 'U.S. Bank' },
  { value: 'pnc', label: 'PNC Financial' },
  { value: 'truist', label: 'Truist' },
  { value: 'capone', label: 'Capital One' },
];

function ComboboxSection() {
  const [lender, setLender] = useState('chase');
  return (
    <Section
      title="Combobox"
      usage="selecting one option from a long list where typing to filter matters (lenders, counties, counterparties)."
      dont="using it for two or three options — a RadioGroup or Select is faster there."
    >
      <FieldGrid>
        <Field>
          <Label htmlFor="cmb-closed">Lender (controlled)</Label>
          <Combobox
            id="cmb-closed"
            options={LENDERS}
            value={lender}
            onChange={setLender}
            placeholder="Select a lender"
          />
          <Help>Open it, type to filter, arrow keys to navigate.</Help>
        </Field>
        <Field>
          <Label htmlFor="cmb-empty">Empty placeholder</Label>
          <Combobox
            id="cmb-empty"
            options={LENDERS}
            placeholder="Nothing selected yet"
          />
        </Field>
        <Field>
          <Label htmlFor="cmb-error">Error</Label>
          <Combobox
            id="cmb-error"
            options={LENDERS}
            placeholder="Required"
            aria-invalid
          />
          <ErrorMsg id="cmb-error-msg">Select a lender to continue.</ErrorMsg>
        </Field>
        <Field>
          <Label htmlFor="cmb-disabled">Disabled</Label>
          <Combobox
            id="cmb-disabled"
            options={LENDERS}
            placeholder="Unavailable"
            disabled
          />
        </Field>
      </FieldGrid>
    </Section>
  );
}

/* -------------------------------------------------------------- Checkboxes */

function CheckboxSection() {
  const [checked, setChecked] = useState(true);
  return (
    <Section
      title="Checkbox"
      usage="toggling an independent boolean or selecting several items from a set."
      dont="using checkboxes for mutually exclusive choices — that is a RadioGroup."
    >
      <Row>
        <div className="flex items-center gap-2">
          <Checkbox id="cb-unchecked" />
          <Label htmlFor="cb-unchecked">Unchecked</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            id="cb-checked"
            checked={checked}
            onCheckedChange={(v) => setChecked(v === true)}
          />
          <Label htmlFor="cb-checked">Controlled</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="cb-indeterminate" checked="indeterminate" />
          <Label htmlFor="cb-indeterminate">Indeterminate</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="cb-disabled" disabled />
          <Label htmlFor="cb-disabled">Disabled</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="cb-error" aria-invalid />
          <Label htmlFor="cb-error">Error</Label>
        </div>
      </Row>
    </Section>
  );
}

/* ------------------------------------------------------------- RadioGroup */

function RadioGroupSection() {
  const [value, setValue] = useState('investor');
  return (
    <Section
      title="RadioGroup"
      usage="picking exactly one option from a small, visible set of mutually exclusive choices."
      dont="using it when multiple selections are allowed — use Checkboxes."
    >
      <div className="flex flex-wrap gap-12">
        <RadioGroup value={value} onValueChange={setValue}>
          <div className="flex items-center gap-2">
            <RadioGroupItem id="rg-investor" value="investor" />
            <Label htmlFor="rg-investor">Investor</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem id="rg-broker" value="broker" />
            <Label htmlFor="rg-broker">Broker</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem id="rg-lender" value="lender" disabled />
            <Label htmlFor="rg-lender">Lender (disabled)</Label>
          </div>
        </RadioGroup>

        <RadioGroup defaultValue="" aria-invalid>
          <div className="flex items-center gap-2">
            <RadioGroupItem id="rg-err-a" value="a" aria-invalid />
            <Label htmlFor="rg-err-a">Error option A</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem id="rg-err-b" value="b" aria-invalid />
            <Label htmlFor="rg-err-b">Error option B</Label>
          </div>
          <ErrorMsg id="rg-error-msg">Pick one to proceed.</ErrorMsg>
        </RadioGroup>
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------- Switch */

function SwitchSection() {
  const [on, setOn] = useState(true);
  return (
    <Section
      title="Switch"
      usage="toggling a setting that takes effect immediately, with no separate save step."
      dont="using a Switch inside a form that requires submission — a Checkbox sets the right expectation."
    >
      <Row>
        <div className="flex items-center gap-2">
          <Switch id="sw-off" />
          <Label htmlFor="sw-off">Off</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="sw-on" checked={on} onCheckedChange={setOn} />
          <Label htmlFor="sw-on">Controlled</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="sw-disabled" disabled />
          <Label htmlFor="sw-disabled">Disabled</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="sw-disabled-on" defaultChecked disabled />
          <Label htmlFor="sw-disabled-on">Disabled on</Label>
        </div>
      </Row>
    </Section>
  );
}

/* ---------------------------------------------------------------- Slider */

function SliderSection() {
  const [value, setValue] = useState([65]);
  return (
    <Section
      title="Slider"
      usage="selecting an approximate value across a continuous range (LTV, allocation %)."
      dont="using a slider when a precise figure is required — pair with a numeric Input instead."
    >
      <FieldGrid>
        <Field>
          <Label htmlFor="sl-single">LTV — {value[0]}%</Label>
          <Slider
            id="sl-single"
            value={value}
            onValueChange={setValue}
            min={0}
            max={100}
            step={1}
          />
          <div className="flex justify-between text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
            <span>0%</span>
            <span>100%</span>
          </div>
        </Field>
        <Field>
          <Label htmlFor="sl-disabled">Disabled</Label>
          <Slider id="sl-disabled" defaultValue={[40]} disabled />
        </Field>
      </FieldGrid>
    </Section>
  );
}

/* ------------------------------------------------------------------ Tabs */

function TabsSection() {
  return (
    <Section
      title="Tabs"
      usage="switching between peer views of the same object without navigating away."
      dont="using tabs for a sequential workflow — that is a stepper or separate routes."
    >
      <Tabs defaultValue="overview" className="w-full max-w-md">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="financials">Financials</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="locked" disabled>
            Locked
          </TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="pt-3 text-sm">
          Deal overview and key metrics.
        </TabsContent>
        <TabsContent value="financials" className="pt-3 text-sm">
          Pro forma and underwriting figures.
        </TabsContent>
        <TabsContent value="documents" className="pt-3 text-sm">
          Offering memorandum and exhibits.
        </TabsContent>
      </Tabs>
    </Section>
  );
}

/* ------------------------------------------------------------ Breadcrumb */

function BreadcrumbSection() {
  return (
    <Section
      title="Breadcrumb"
      usage="showing where the current page sits in a deep hierarchy and offering one-click ancestors."
      dont="using breadcrumbs as primary navigation on a flat structure — they add noise there."
    >
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#">Deals</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbEllipsis />
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="#">Bridgewater Flats</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Due Diligence</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </Section>
  );
}

/* ---------------------------------------------------------- DropdownMenu */

function DropdownMenuSection() {
  const [showNotes, setShowNotes] = useState(true);
  const [showAudit, setShowAudit] = useState(false);
  return (
    <Section
      title="DropdownMenu"
      usage="grouping secondary actions or toggles behind a single trigger to keep toolbars clean."
      dont="hiding the primary action inside a dropdown — keep the main path a visible Button."
    >
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">Deal actions</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <DropdownMenuItem>Open deal</DropdownMenuItem>
          <DropdownMenuItem>Duplicate</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem
            checked={showNotes}
            onCheckedChange={setShowNotes}
          >
            Show notes
          </DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem
            checked={showAudit}
            onCheckedChange={setShowAudit}
          >
            Show audit trail
          </DropdownMenuCheckboxItem>
          <DropdownMenuSeparator />
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>Share with…</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Broker</DropdownMenuItem>
              <DropdownMenuItem>Lender</DropdownMenuItem>
              <DropdownMenuItem>Attorney</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive">Archive deal</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </Section>
  );
}

/* ------------------------------------------- NavigationMenu + NavItem */

function NavigationSection() {
  return (
    <Section
      title="NavigationMenu + NavItem"
      usage="NavigationMenu for top-level sections with rich previews; NavItem for the persistent sidebar list with an active state."
      dont="mixing the two idioms in one bar — pick the pattern that matches the navigation depth."
    >
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Lifecycle</NavigationMenuTrigger>
            <NavigationMenuContent>
              <ul className="grid w-[320px] gap-1 p-2">
                <li>
                  <NavigationMenuLink href="#">
                    <span className="text-sm font-medium">Sourcing</span>
                    <span className="text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
                      Pipeline intake and triage.
                    </span>
                  </NavigationMenuLink>
                </li>
                <li>
                  <NavigationMenuLink href="#">
                    <span className="text-sm font-medium">Underwriting</span>
                    <span className="text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
                      Pro forma and risk model.
                    </span>
                  </NavigationMenuLink>
                </li>
                <li>
                  <NavigationMenuLink href="#">
                    <span className="text-sm font-medium">Closing</span>
                    <span className="text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
                      Title, escrow, and recording.
                    </span>
                  </NavigationMenuLink>
                </li>
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>

      <div className="flex max-w-xs flex-col gap-0.5">
        <NavItem href="#" active icon={<FileText />}>
          Overview (active)
        </NavItem>
        <NavItem href="#" icon={<FileText />}>
          Documents
        </NavItem>
        <NavItem href="#" icon={<User />}>
          Participants
        </NavItem>
        <NavItem href="#" icon={<Settings />}>
          Settings
        </NavItem>
      </div>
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

function FieldGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-6">
      {children}
    </div>
  );
}

function Field({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-2">{children}</div>;
}

function Help({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 text-[length:var(--ds-text-xs)] text-[var(--ds-text-muted)]">
      {children}
    </p>
  );
}

function ErrorMsg({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p
      id={id}
      role="alert"
      className="m-0 text-[length:var(--ds-text-xs)] text-destructive"
    >
      {children}
    </p>
  );
}
