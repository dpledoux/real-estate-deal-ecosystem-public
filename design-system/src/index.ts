/**
 * Design System — public barrel (REA-5, standalone package).
 *
 * Consumers import ONLY from here. Internals (ui/, components/, theme/) stay
 * encapsulated.
 */
export { GalleryShell } from './GalleryShell';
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
export { Badge, badgeVariants, type BadgeTone } from './ui/badge';
export { Progress } from './ui/progress';
export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarBadge,
  AvatarGroup,
  AvatarGroupCount,
} from './ui/avatar';
export {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from './ui/tooltip';
export { Overview } from './pages/Overview';
export { Foundations } from './pages/Foundations';
export { FormsAndNav } from './pages/FormsAndNav';
export { SurfacesFeedbackData } from './pages/SurfacesFeedbackData';
export { Patterns } from './pages/Patterns';
export {
  DesignSystemThemeProvider,
  useDsTheme,
  type DsThemeContextValue,
} from './theme/DesignSystemThemeProvider';
export {
  DS_ROUTE_BASE,
  DS_ROUTE_OVERVIEW,
  DS_ROUTE_FOUNDATIONS,
  DS_ROUTE_FORMS_NAV,
  DS_ROUTE_SURFACES,
  DS_ROUTE_PATTERNS,
  DS_NAV,
  type DsRoute,
} from './routes';
export * from './tokens';
export { cn } from './lib/utils';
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
export * from './patterns';
