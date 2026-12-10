/**
 * Design System — CONSUMER library entry (REA: prototype consumption).
 *
 * This is the surface other apps (the prototype, and eventually the real app)
 * import from `@rede/design-system`. It deliberately exports ONLY the
 * reusable design surface — patterns, primitives' tokens, the `cn` helper, and
 * the theme provider — and NOT the gallery shell / router / pages (those are
 * the standalone showcase app, never consumed downstream).
 *
 * The single source of visual truth cascades downstream THROUGH this entry:
 * a change to a pattern or token here flows to every consumer on rebuild.
 *
 * Styling: consumers must ALSO import the bundled stylesheet once at their app
 * root:  `import '@rede/design-system/styles.css'`  and wrap the app (or the
 * DS-consuming subtree) in an element carrying `data-ds-root` plus
 * `data-theme="light|dark"`, so the `[data-ds-root]`-scoped tokens resolve.
 */

// Bundled DS stylesheet (Tailwind utilities + tokens + fonts). Importing it
// here makes the Vite lib build emit a single `styles.css` asset.
import './styles/ds-tokens.css';

// Domain pattern library (PageHeader, MetricTile, DealsDataTable, StatusPill,
// DealSummaryCard, PartyAvatar, EmptyState, DealStageTimeline, …) plus the
// shared mock-data + format helpers they expose.
export * from './patterns';

// Base UI primitives consumed directly downstream (shadcn-derived). Button is
// the first primitive promoted to the consumer surface (REA-35: ThemeSwitcher).
export { Button, buttonVariants } from './ui/button';
export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
} from './ui/card';
export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarBadge,
  AvatarGroup,
  AvatarGroupCount,
} from './ui/avatar';
export { Badge, badgeVariants, type BadgeTone } from './ui/badge';
export { Progress } from './ui/progress';
export {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from './ui/tooltip';

// Design tokens (the TS catalog mirroring ds-tokens.css).
export * from './tokens';

// Table primitives (shadcn-derived, data-slot marked). Used by conformance
// stories that replace bare <table> elements with DS primitives.
export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
} from './ui/table';

// Class-name helper used across DS components.
export { cn } from './lib/utils';

// Theme provider + hook (DS-scoped theme state).
export {
  DesignSystemThemeProvider,
  useDsTheme,
  type DsThemeContextValue,
} from './theme/DesignSystemThemeProvider';
